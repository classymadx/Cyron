const { Client, GatewayIntentBits, Partials, Collection, ActivityType } = require("discord.js");
const config = require("./config");
const { pool, migrate } = require("./db/pool");
const commands = require("./commands");
const registerCommands = require("./register-commands");
const { initMusic } = require("./services/music");
const dashboard = require("./dashboard/app");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildModeration
  ],
  partials: [Partials.Channel, Partials.Message, Partials.GuildMember]
});
client.commands = new Collection();
for (const command of commands) client.commands.set(command.data.name, command);
client.db = pool;

client.once("ready", async () => {
  console.log(`💜 Logged in as ${client.user.tag}`);
  client.user.setActivity(config.status, { type: ActivityType.Watching });
  try {
    const registered = await registerCommands(client.application, commands.map(c => c.data.toJSON()), config.guildId);
    console.log(`Registered ${registered.size} slash commands.`);
  } catch (e) { console.error("Slash command registration failed.", e); }
  try { await initMusic(client); console.log("🎵 Music player initialized."); }
  catch (e) { console.error("Music initialization failed; non-music features remain available.", e); }
  dashboard(client).listen(config.dashboardPort, () => console.log(`🌐 Dashboard listening on :${config.dashboardPort}`));
});

client.on("messageCreate", message => require("./events/messageCreate")(message));
client.on("voiceStateUpdate", (oldState,newState) => require("./events/voiceStateUpdate")(oldState,newState).catch(console.error));
client.on("guildMemberAdd", member => require("./events/guildMemberAdd")(member).catch(console.error));
client.on("guildMemberRemove", member => require("./events/guildMemberRemove")(member).catch(console.error));
client.on("interactionCreate", interaction => require("./events/interactionCreate")(interaction).catch(console.error));
client.on("guildMemberAdd", async member => {
  // Lightweight join-burst signal; send an alert only if a log channel is configured.
  const now = Date.now();
  client.joinTimes ||= new Map();
  const list = (client.joinTimes.get(member.guild.id) || []).filter(t => now - t < 15000);
  list.push(now); client.joinTimes.set(member.guild.id, list);
  if (list.length >= 8 && config.logChannelId) {
    const ch = member.guild.channels.cache.get(config.logChannelId);
    ch?.send(`🛡️ Join burst alert: ${list.length} members joined in 15 seconds. Review the server's verification settings.`).catch(() => {});
  }
});
client.on("error", console.error);
process.on("unhandledRejection", err => console.error("[unhandled rejection]", err));

(async () => {
  await migrate();
  await client.login(config.token);
})().catch(err => { console.error("Startup failed:", err); process.exit(1); });

process.on("SIGINT", async () => { await pool.end(); client.destroy(); process.exit(0); });
