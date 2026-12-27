const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
module.exports = [
  { data: new SlashCommandBuilder().setName("ping").setDescription("🏓 Check bot latency"),
    async execute(i) { return i.reply(`🏓 Pong! API latency: ${Math.round(i.client.ws.ping)}ms`); } },
  { data: new SlashCommandBuilder().setName("avatar").setDescription("🖼️ Show a member avatar")
      .addUserOption(o => o.setName("user").setDescription("Member")),
    async execute(i) {
      const u = i.options.getUser("user") || i.user;
      return i.reply({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle(`🖼️ ${u.username}'s avatar`).setImage(u.displayAvatarURL({ size: 1024 }))] });
    } },
  { data: new SlashCommandBuilder().setName("userinfo").setDescription("👤 Show member information")
      .addUserOption(o => o.setName("user").setDescription("Member")),
    async execute(i) {
      const u = i.options.getUser("user") || i.user, m = await i.guild.members.fetch(u.id).catch(() => null);
      return i.reply({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle(`👤 ${u.tag}`)
        .setThumbnail(u.displayAvatarURL()).addFields(
          { name: "🆔 User ID", value: u.id, inline: true },
          { name: "📅 Account created", value: `<t:${Math.floor(u.createdTimestamp/1000)}:D>`, inline: true },
          { name: "📥 Joined server", value: m?.joinedTimestamp ? `<t:${Math.floor(m.joinedTimestamp/1000)}:D>` : "Unknown", inline: true }
        )] });
    } },
  { data: new SlashCommandBuilder().setName("serverinfo").setDescription("🏠 Show server information"),
    async execute(i) {
      const g = i.guild;
      return i.reply({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle(`🏠 ${g.name}`)
        .setThumbnail(g.iconURL({ size: 512 })).addFields(
          { name: "👥 Members", value: String(g.memberCount), inline: true },
          { name: "💬 Channels", value: String(g.channels.cache.size), inline: true },
          { name: "🎭 Roles", value: String(g.roles.cache.size), inline: true },
          { name: "🆔 Server ID", value: g.id, inline: true }
        )] });
    } },
  { data: new SlashCommandBuilder().setName("poll").setDescription("📊 Create a yes/no poll")
      .addStringOption(o => o.setName("question").setDescription("Poll question").setRequired(true)),
    async execute(i) {
      const msg = await i.channel.send({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle("📊 Community Poll")
        .setDescription(i.options.getString("question")).setFooter({ text: `Created by ${i.user.username}` })] });
      await msg.react("👍"); await msg.react("👎");
      return i.reply({ content: "✅ Poll created.", ephemeral: true });
    } }
];
