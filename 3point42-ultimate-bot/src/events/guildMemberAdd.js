const { EmbedBuilder } = require("discord.js");
const { pool } = require("../db/pool");
module.exports = async member => {
  const { rows } = await pool.query("SELECT welcome_channel_id,welcome_message FROM guild_settings WHERE guild_id=$1", [member.guild.id]);
  const channelId = rows[0]?.welcome_channel_id || process.env.WELCOME_CHANNEL_ID;
  const channel = channelId && member.guild.channels.cache.get(channelId);
  if (!channel) return;
  const message = (rows[0]?.welcome_message || "👋 Welcome {user} to **{server}**!")
    .replaceAll("{user}", `${member}`).replaceAll("{username}", member.user.username)
    .replaceAll("{server}", member.guild.name).replaceAll("{memberCount}", String(member.guild.memberCount));
  await channel.send({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setDescription(message)
    .setThumbnail(member.user.displayAvatarURL()).setFooter({ text: "3POINT42 • Welcome" })
    .setTimestamp()] }).catch(console.error);
};
