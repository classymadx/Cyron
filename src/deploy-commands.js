const { REST, Routes } = require("discord.js");
const config = require("./config");
const commands = require("./commands");
const rest = new REST({ version: "10" }).setToken(config.token);
(async () => {
  const body = commands.map(c => c.data.toJSON());
  const route = config.guildId
    ? Routes.applicationGuildCommands(config.clientId, config.guildId)
    : Routes.applicationCommands(config.clientId);
  await rest.put(route, { body });
  console.log(`Deployed ${body.length} slash commands.`);
})().catch(err => { console.error(err); process.exit(1); });
