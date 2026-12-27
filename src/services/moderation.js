const { pool } = require("../db/pool");

async function recordCase(guildId, userId, moderatorId, action, reason) {
  const { rows } = await pool.query(
    `INSERT INTO moderation_cases(guild_id,user_id,moderator_id,action,reason)
     VALUES($1,$2,$3,$4,$5) RETURNING id`,
    [guildId, userId, moderatorId, action, reason || "No reason provided"]
  );
  return rows[0];
}
async function getWarnings(guildId, userId) {
  const { rows } = await pool.query(
    `SELECT * FROM moderation_cases WHERE guild_id=$1 AND user_id=$2 AND action='WARN'
     ORDER BY created_at DESC LIMIT 20`, [guildId, userId]
  );
  return rows;
}
module.exports = { recordCase, getWarnings };
