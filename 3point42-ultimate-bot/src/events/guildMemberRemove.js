const { EmbedBuilder } = require("discord.js");
const { pool } = require("../db/pool");
module.exports = async member => {
  const { rows } = await pool.query("SELECT goodbye_channel_id,goodbye_message FROM guild_settings WHERE guild_id=$1", [member.guild.id]);
  const channelId = rows[0]?.goodbye_channel_id || process.env.GOODBYE_CHANNEL_ID;
  const channel = channelId && member.guild.channels.cache.get(channelId);
  if (!channel) return;
  const message = (rows[0]?.goodbye_message || "👋 **{username}** has left **{server}**.")
    .replaceAll("{username}", member.user.username).replaceAll("{server}", member.guild.name);
  await channel.send({ embeds: [new EmbedBuilder().setColor(0x64748b).setDescription(message)
    .setThumbnail(member.user.displayAvatarURL()).setFooter({ text: "3POINT42 • Goodbye" }).setTimestamp()] }).catch(console.error);
};
