const { Pool } = require("pg");
const config = require("../config");

const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: config.pgSsl ? { rejectUnauthorized: true } : false,
  max: 15,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});
pool.on("error", err => console.error("[postgres] pool error", err));

async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS guild_settings (
      guild_id TEXT PRIMARY KEY,
      welcome_channel_id TEXT,
      welcome_message TEXT DEFAULT '👋 Welcome {user} to **{server}**!',
      goodbye_channel_id TEXT,
      goodbye_message TEXT DEFAULT '👋 **{username}** has left **{server}**.',
      xp_enabled BOOLEAN DEFAULT TRUE,
      ticket_category_id TEXT,
      ticket_support_role_id TEXT,
      join_to_create_channel_id TEXT,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS user_stats (
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      messages BIGINT NOT NULL DEFAULT 0,
      xp BIGINT NOT NULL DEFAULT 0,
      voice_seconds BIGINT NOT NULL DEFAULT 0,
      weekly_messages BIGINT NOT NULL DEFAULT 0,
      weekly_voice_seconds BIGINT NOT NULL DEFAULT 0,
      week_started_at DATE DEFAULT date_trunc('week', CURRENT_DATE)::date,
      last_message_at TIMESTAMPTZ,
      PRIMARY KEY (guild_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS moderation_cases (
      id BIGSERIAL PRIMARY KEY,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      moderator_id TEXT NOT NULL,
      action TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS staff_notes (
      id BIGSERIAL PRIMARY KEY,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      note TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS dashboard_audit (
      id BIGSERIAL PRIMARY KEY,
      guild_id TEXT NOT NULL,
      actor_id TEXT NOT NULL,
      action TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS stats_xp_idx ON user_stats(guild_id, xp DESC);
    CREATE INDEX IF NOT EXISTS stats_messages_idx ON user_stats(guild_id, messages DESC);
    CREATE INDEX IF NOT EXISTS cases_user_idx ON moderation_cases(guild_id, user_id, created_at DESC);
  `);
}
module.exports = { pool, migrate };
