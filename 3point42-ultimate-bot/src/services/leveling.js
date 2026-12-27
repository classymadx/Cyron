const { pool } = require("../db/pool");

const levelFromXp = xp => Math.floor(Math.sqrt(Math.max(0, Number(xp)) / 100));
const xpForNextLevel = level => (level + 1) ** 2 * 100;

async function addMessage(guildId, userId) {
  const { rows } = await pool.query(`
    INSERT INTO user_stats(guild_id,user_id,messages,xp,weekly_messages,week_started_at,last_message_at)
    VALUES($1,$2,1,floor(random()*11+15)::int,1,date_trunc('week',CURRENT_DATE)::date,NOW())
    ON CONFLICT(guild_id,user_id) DO UPDATE SET
      messages=user_stats.messages+1,
      xp=user_stats.xp+floor(random()*11+15)::int,
      weekly_messages=CASE WHEN user_stats.week_started_at < date_trunc('week',CURRENT_DATE)::date
        THEN 1 ELSE user_stats.weekly_messages+1 END,
      week_started_at=date_trunc('week',CURRENT_DATE)::date,
      last_message_at=NOW()
    RETURNING xp
  `, [guildId, userId]);
  return Number(rows[0].xp);
}

async function getRank(guildId, userId) {
  const { rows } = await pool.query(`
    SELECT s.*,(SELECT COUNT(*)+1 FROM user_stats x WHERE x.guild_id=s.guild_id AND x.xp>s.xp) AS rank
    FROM user_stats s WHERE guild_id=$1 AND user_id=$2
  `, [guildId, userId]);
  return rows[0] || null;
}

async function leaderboard(guildId, type) {
  const allowed = {
    messages: "messages", weekly: "weekly_messages",
    voice: "voice_seconds", weekly_voice: "weekly_voice_seconds", xp: "xp"
  };
  const col = allowed[type] || "messages";
  const { rows } = await pool.query(
    `SELECT user_id,${col} AS score FROM user_stats WHERE guild_id=$1 ORDER BY ${col} DESC LIMIT 10`,
    [guildId]
  );
  return rows;
}
module.exports = { addMessage, getRank, leaderboard, levelFromXp, xpForNextLevel };
