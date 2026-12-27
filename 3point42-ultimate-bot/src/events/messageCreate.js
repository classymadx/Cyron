const { addMessage, getRank, levelFromXp } = require("../services/leveling");
const { EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const spam = new Map();

module.exports = async message => {
  if (!message.guild || message.author.bot) return;
  const now = Date.now(), key = `${message.guild.id}:${message.author.id}`;
  const history = (spam.get(key) || []).filter(t => now - t < 7000);
  history.push(now); spam.set(key, history);
  if (history.length >= 6 && !message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
    await message.delete().catch(() => {});
    const warn = await message.channel.send(`🛡️ ${message.author}, please slow down.`);
    setTimeout(() => warn.delete().catch(() => {}), 5000);
    return;
  }
  if ((message.mentions.users.size >= 6 || message.mentions.roles.size >= 4) &&
      !message.member.permissions.has(PermissionFlagsBits.MentionEveryone)) {
    await message.delete().catch(() => {});
    return;
  }

  const xp = await addMessage(message.guild.id, message.author.id).catch(console.error);
  if (xp) {
    const rank = await getRank(message.guild.id, message.author.id).catch(() => null);
    const level = levelFromXp(xp), oldLevel = levelFromXp(Math.max(0, xp - 20));
    if (rank && level > oldLevel) {
      message.channel.send({ embeds: [new EmbedBuilder().setColor(0x8b5cf6)
        .setDescription(`🎉 ${message.author} reached **Level ${level}**! Keep chatting!`)] }).catch(() => {});
    }
  }
};
