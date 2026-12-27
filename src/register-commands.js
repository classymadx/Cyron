// Registers slash commands to GUILD_ID when set. If Discord rejects that server
// (wrong ID, or the bot is not in it), registers globally so "/" still works.
const UNREACHABLE_GUILD = [10004, 50001, 50035]; // Unknown Guild, Missing Access, invalid ID

module.exports = async function registerCommands(application, body, guildId) {
  if (guildId) {
    try { return await application.commands.set(body, guildId); }
    catch (e) {
      if (!UNREACHABLE_GUILD.includes(e.code)) throw e;
      console.warn(`Cannot register commands in GUILD_ID (${e.message}). Registering globally instead; check GUILD_ID.`);
    }
  }
  return application.commands.set(body);
};
