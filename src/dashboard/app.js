const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const config = require("../config");
const { pool } = require("../db/pool");

function dashboard(client) {
  const app = express();
  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(express.urlencoded({ extended: false }));
  app.use(session({ secret: config.sessionSecret, resave: false, saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: config.dashboardUrl.startsWith("https://"), maxAge: 86400000 } }));

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  const page = (title, body) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>
  body{margin:0;background:#090914;color:#f4f0ff;font:16px system-ui}main{max-width:980px;margin:40px auto;padding:24px}
  .card{background:#17152a;border:1px solid #39315e;border-radius:18px;padding:22px;margin:16px 0}
  a,button{color:white;background:#7546d8;border:0;border-radius:10px;padding:10px 15px;text-decoration:none;cursor:pointer}
  input,select{display:block;width:100%;box-sizing:border-box;margin:8px 0 16px;padding:12px;border-radius:9px;border:1px solid #514575;background:#0d0b19;color:white}
  small{color:#b9addb}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:10px;border-bottom:1px solid #39315e}
  </style></head><body><main><h1>💜 3POINT42 Dashboard</h1>${body}<p><small>Community control centre</small></p></main></body></html>`;
  const loggedIn = (req,res,next) => req.session.user ? next() : res.redirect("/");
  const fetchGuilds = async user => {
    const token = user.access_token;
    const response = await fetch("https://discord.com/api/users/@me/guilds", { headers: { Authorization: `Bearer ${token}` } });
    if (!response.ok) throw new Error("Could not fetch Discord guilds");
    return response.json();
  };

  app.get("/", (req,res) => {
    if (req.session.user) return res.redirect("/dashboard");
    res.send(page("Login", `<section class="card"><h2>Welcome to 3POINT42</h2><p>Sign in with Discord to manage servers where you have Manage Server permissions.</p><a href="/auth/discord">🔐 Login with Discord</a></section>`));
  });
  app.get("/auth/discord", (req,res) => {
    if (!config.clientSecret) return res.status(500).send("Set CLIENT_SECRET in .env first.");
    const params = new URLSearchParams({ client_id: config.clientId, redirect_uri: `${config.dashboardUrl}/auth/discord/callback`,
      response_type: "code", scope: "identify guilds" });
    res.redirect(`https://discord.com/oauth2/authorize?${params}`);
  });
  app.get("/auth/discord/callback", async (req,res) => {
    try {
      const tokenRes = await fetch("https://discord.com/api/oauth2/token", { method:"POST",
        headers: { "Content-Type":"application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id:config.clientId, client_secret:config.clientSecret,
          grant_type:"authorization_code", code:req.query.code, redirect_uri:`${config.dashboardUrl}/auth/discord/callback` }) });
      const token = await tokenRes.json();
      if (!token.access_token) return res.status(401).send("Discord OAuth login failed.");
      const userRes = await fetch("https://discord.com/api/users/@me", { headers:{ Authorization:`Bearer ${token.access_token}` } });
      const user = await userRes.json();
      req.session.user = { ...user, access_token:token.access_token };
      res.redirect("/dashboard");
    } catch (e) { console.error(e); res.status(500).send("Login error."); }
  });
  app.get("/logout", (req,res) => req.session.destroy(() => res.redirect("/")));

  app.get("/dashboard", loggedIn, async (req,res) => {
    try {
      const guilds = await fetchGuilds(req.session.user);
      const manageable = guilds.filter(g => (BigInt(g.permissions) & 0x20n) === 0x20n);
      const cards = manageable.map(g => `<section class="card"><h3>🏠 ${esc(g.name)}</h3><a href="/guild/${esc(g.id)}">Manage server →</a></section>`).join("");
      res.send(page("Dashboard", `<p>Signed in as <b>${esc(req.session.user.username)}</b> · <a href="/logout">Logout</a></p>${cards || "<p>No servers with Manage Server permission found.</p>"}`));
    } catch { res.status(500).send("Could not load servers. Please log in again."); }
  });

  app.get("/guild/:id", loggedIn, async (req,res) => {
    try {
      const guilds = await fetchGuilds(req.session.user);
      const g = guilds.find(x => x.id === req.params.id && (BigInt(x.permissions) & 0x20n) === 0x20n);
      if (!g || !client.guilds.cache.has(g.id)) return res.status(403).send("The bot must be in this server and you must have Manage Server permission.");
      const { rows } = await pool.query("SELECT * FROM guild_settings WHERE guild_id=$1", [g.id]);
      const s = rows[0] || {};
      const body = `<p><a href="/dashboard">← Servers</a> · <a href="/logout">Logout</a></p><section class="card"><h2>⚙️ ${esc(g.name)}</h2>
      <form method="post" action="/guild/${esc(g.id)}/settings">
      <label>Welcome channel ID</label><input name="welcome_channel_id" value="${esc(s.welcome_channel_id || "")}">
      <label>Welcome message</label><input name="welcome_message" value="${esc(s.welcome_message || "👋 Welcome {user} to {server}!")}" >
      <label>Goodbye channel ID</label><input name="goodbye_channel_id" value="${esc(s.goodbye_channel_id || "")}">
      <label>Goodbye message</label><input name="goodbye_message" value="${esc(s.goodbye_message || "👋 {username} left {server}.")}">
      <button>💾 Save settings</button></form></section>
      <section class="card"><h2>🏆 All-time message leaderboard</h2><a href="/guild/${esc(g.id)}/leaderboard">View leaderboard</a></section>`;
      res.send(page(g.name, body));
    } catch (e) { console.error(e); res.status(500).send("Could not load server settings."); }
  });
  app.post("/guild/:id/settings", loggedIn, async (req,res) => {
    try {
      const guilds = await fetchGuilds(req.session.user);
      const g = guilds.find(x => x.id === req.params.id && (BigInt(x.permissions) & 0x20n) === 0x20n);
      if (!g || !client.guilds.cache.has(g.id)) return res.status(403).send("Forbidden.");
      const values = ["welcome_channel_id","welcome_message","goodbye_channel_id","goodbye_message"].map(k => String(req.body[k] || "").slice(0, 1900) || null);
      await pool.query(`INSERT INTO guild_settings(guild_id,welcome_channel_id,welcome_message,goodbye_channel_id,goodbye_message)
        VALUES($1,$2,COALESCE($3,'👋 Welcome {user} to {server}!'),$4,COALESCE($5,'👋 {username} left {server}.'))
        ON CONFLICT(guild_id) DO UPDATE SET welcome_channel_id=$2,welcome_message=COALESCE($3,guild_settings.welcome_message),
        goodbye_channel_id=$4,goodbye_message=COALESCE($5,guild_settings.goodbye_message),updated_at=NOW()`,
        [g.id, ...values]);
      await pool.query("INSERT INTO dashboard_audit(guild_id,actor_id,action) VALUES($1,$2,$3)", [g.id, req.session.user.id, "Updated welcome/goodbye settings"]);
      res.redirect(`/guild/${g.id}`);
    } catch (e) { console.error(e); res.status(500).send("Could not save settings."); }
  });
  app.get("/guild/:id/leaderboard", loggedIn, async (req,res) => {
    try {
      const guilds = await fetchGuilds(req.session.user);
      const g = guilds.find(x => x.id === req.params.id && (BigInt(x.permissions) & 0x20n) === 0x20n);
      if (!g || !client.guilds.cache.has(g.id)) return res.status(403).send("Forbidden.");
      const { rows } = await pool.query("SELECT user_id,messages,xp,voice_seconds FROM user_stats WHERE guild_id=$1 ORDER BY messages DESC LIMIT 25", [g.id]);
      const table = rows.map((r,n) => `<tr><td>${n+1}</td><td>${esc(r.user_id)}</td><td>${Number(r.messages).toLocaleString()}</td><td>${Number(r.xp).toLocaleString()}</td><td>${Math.floor(Number(r.voice_seconds)/3600)}h</td></tr>`).join("");
      res.send(page("Leaderboard", `<p><a href="/guild/${esc(g.id)}">← Settings</a></p><section class="card"><h2>🏆 ${esc(g.name)} leaderboard</h2><table><tr><th>#</th><th>User ID</th><th>Messages</th><th>XP</th><th>Voice</th></tr>${table}</table></section>`));
    } catch (e) { console.error(e); res.status(500).send("Could not load leaderboard."); }
  });
  return app;
}
module.exports = dashboard;
