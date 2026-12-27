require("dotenv").config();

function required(key) {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

module.exports = {
  token: required("DISCORD_TOKEN"),
  clientId: required("CLIENT_ID"),
  clientSecret: process.env.CLIENT_SECRET || "",
  guildId: process.env.GUILD_ID || "",
  databaseUrl: required("DATABASE_URL"),
  pgSsl: process.env.PGSSL === "true",
  dashboardPort: Number(process.env.DASHBOARD_PORT || 3000),
  dashboardUrl: process.env.DASHBOARD_URL || "http://localhost:3000",
  sessionSecret: process.env.SESSION_SECRET || "development-secret-change-me",
  dashboardAdminIds: (process.env.DASHBOARD_ADMIN_IDS || "").split(",").map(x => x.trim()).filter(Boolean),
  defaultVolume: Math.max(0, Math.min(100, Number(process.env.DEFAULT_VOLUME || 70))),
  status: process.env.BOT_STATUS || "3POINT42 Community",
  joinToCreateChannelId: process.env.JOIN_TO_CREATE_CHANNEL_ID || "",
  ticketCategoryId: process.env.TICKET_CATEGORY_ID || "",
  ticketSupportRoleId: process.env.TICKET_SUPPORT_ROLE_ID || "",
  welcomeChannelId: process.env.WELCOME_CHANNEL_ID || "",
  goodbyeChannelId: process.env.GOODBYE_CHANNEL_ID || "",
  logChannelId: process.env.LOG_CHANNEL_ID || ""
};
