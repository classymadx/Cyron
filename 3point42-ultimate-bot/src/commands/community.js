const {
  SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ActionRowBuilder,
  StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, ChannelType
} = require("discord.js");
const { pool } = require("../db/pool");
const { getRank, leaderboard, levelFromXp, xpForNextLevel } = require("../services/leveling");
const config = require("../config");

const helpPages = {
  community: { title: "👥 Community", body: "👋 `/welcome` — set welcome message\\n🚪 `/goodbye` — set leave message\\n📈 `/rank` — view XP rank\\n🏆 `/leaderboard` — server rankings\\n🎫 `/ticket-panel` — publish ticket panel\\n🔊 `/jointocreate` — configure temporary voice rooms" },
  moderation: { title: "🛡️ Moderation", body: "⚠️ `/warn` — warn a member\\n📋 `/warnings` — view warnings\\n⏳ `/timeout` — timeout member\\n👢 `/kick` — kick member\\n🔨 `/ban` — ban member\\n🧹 `/purge` — delete recent messages\\n🐢 `/slowmode` — set slowmode\\n📝 `/staffnote` — private staff note" },
  music: { title: "🎵 Music", body: "▶️ `/play` — play/search track\\n🔎 `/search` — search track\\n⏸️ `/pause` — pause\\n▶️ `/resume` — resume\\n⏭️ `/skip` — skip\\n⏹️ `/stop` — stop\\n📜 `/queue` — show queue\\n🔊 `/volume` — set volume" },
  utility: { title: "🧰 Utility", body: "🏓 `/ping` — bot latency\\n🖼️ `/avatar` — avatar image\\n👤 `/userinfo` — member details\\n🏠 `/serverinfo` — server details\\n📊 `/poll` — create a poll" }
};

function helpEmbed(key) {
  const p = helpPages[key] || helpPages.community;
  return new EmbedBuilder().setColor(0x8b5cf6).setTitle(`✨ 3POINT42 Help • ${p.title}`)
    .setDescription(p.body).setFooter({ text: "Select a category below to explore commands." });
}
function helpRow() {
  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
    .setCustomId("help:category").setPlaceholder("📚 Choose a command category")
    .addOptions(
      { label: "Community", value: "community", emoji: "👥", description: "Welcome, tickets, XP and voice rooms" },
      { label: "Moderation", value: "moderation", emoji: "🛡️", description: "Staff and moderation tools" },
      { label: "Music", value: "music", emoji: "🎵", description: "Music player controls" },
      { label: "Utilities", value: "utility", emoji: "🧰", description: "Useful server commands" }
    ));
}

module.exports = [
  {
    data: new SlashCommandBuilder().setName("help").setDescription("Open the interactive bot help menu"),
    async execute(i) { return i.reply({ embeds: [helpEmbed("community")], components: [helpRow()], ephemeral: true }); }
  },
  {
    data: new SlashCommandBuilder().setName("rank").setDescription("Show a member's XP rank")
      .addUserOption(o => o.setName("user").setDescription("Member to inspect")),
    async execute(i) {
      const user = i.options.getUser("user") || i.user;
      const row = await getRank(i.guildId, user.id);
      if (!row) return i.reply({ content: "🌱 No activity recorded yet. Start chatting to earn XP!", ephemeral: true });
      const level = levelFromXp(row.xp);
      return i.reply({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle(`🏅 ${user.username}'s Rank`)
        .setThumbnail(user.displayAvatarURL()).addFields(
          { name: "⭐ Level", value: String(level), inline: true },
          { name: "✨ XP", value: `${row.xp} / ${xpForNextLevel(level)}`, inline: true },
          { name: "🏆 Server Rank", value: `#${row.rank}`, inline: true },
          { name: "💬 Messages", value: Number(row.messages).toLocaleString(), inline: true }
        )] });
    }
  },
  {
    data: new SlashCommandBuilder().setName("leaderboard").setDescription("Show a server leaderboard")
      .addStringOption(o => o.setName("type").setDescription("Ranking type").setRequired(true).addChoices(
        { name: "💬 All-time messages", value: "messages" }, { name: "📅 Weekly messages", value: "weekly" },
        { name: "🎙️ All-time voice", value: "voice" }, { name: "🗓️ Weekly voice", value: "weekly_voice" },
        { name: "✨ XP", value: "xp" })),
    async execute(i) {
      const type = i.options.getString("type"), rows = await leaderboard(i.guildId, type);
      const lines = await Promise.all(rows.map(async (r, n) => {
        const m = await i.guild.members.fetch(r.user_id).catch(() => null);
        const score = type.includes("voice") ? `${Math.floor(Number(r.score) / 3600)}h ${Math.floor(Number(r.score) % 3600 / 60)}m` : Number(r.score).toLocaleString();
        return `${["🥇","🥈","🥉"][n] || `**${n+1}.**`} ${m?.user.username || `<@${r.user_id}>`} — **${score}**`;
      }));
      return i.reply({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle(`🏆 ${type.replace("_", " ")} leaderboard`)
        .setDescription(lines.join("\\n") || "No rankings yet.").setFooter({ text: "3POINT42 Community" })] });
    }
  },
  {
    data: new SlashCommandBuilder().setName("welcome").setDescription("Configure the welcome message")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addChannelOption(o => o.setName("channel").setDescription("Welcome channel").addChannelTypes(ChannelType.GuildText).setRequired(true))
      .addStringOption(o => o.setName("message").setDescription("Use {user}, {username}, {server}, {memberCount}").setRequired(true)),
    async execute(i) {
      await pool.query(`INSERT INTO guild_settings(guild_id,welcome_channel_id,welcome_message) VALUES($1,$2,$3)
        ON CONFLICT(guild_id) DO UPDATE SET welcome_channel_id=$2,welcome_message=$3,updated_at=NOW()`,
        [i.guildId, i.options.getChannel("channel").id, i.options.getString("message")]);
      return i.reply({ content: "✅ Welcome system configured.", ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("goodbye").setDescription("Configure the goodbye message")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addChannelOption(o => o.setName("channel").setDescription("Goodbye channel").addChannelTypes(ChannelType.GuildText).setRequired(true))
      .addStringOption(o => o.setName("message").setDescription("Use {username}, {server}").setRequired(true)),
    async execute(i) {
      await pool.query(`INSERT INTO guild_settings(guild_id,goodbye_channel_id,goodbye_message) VALUES($1,$2,$3)
        ON CONFLICT(guild_id) DO UPDATE SET goodbye_channel_id=$2,goodbye_message=$3,updated_at=NOW()`,
        [i.guildId, i.options.getChannel("channel").id, i.options.getString("message")]);
      return i.reply({ content: "✅ Goodbye system configured.", ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("jointocreate").setDescription("Set the join-to-create voice lobby")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
      .addSubcommand(s => s.setName("setup").setDescription("Choose the voice lobby")
        .addChannelOption(o => o.setName("channel").setDescription("Voice lobby channel").addChannelTypes(ChannelType.GuildVoice).setRequired(true))),
    async execute(i) {
      const channel = i.options.getChannel("channel");
      await pool.query(`INSERT INTO guild_settings(guild_id,join_to_create_channel_id) VALUES($1,$2)
        ON CONFLICT(guild_id) DO UPDATE SET join_to_create_channel_id=$2,updated_at=NOW()`, [i.guildId, channel.id]);
      return i.reply({ content: `🔊 Join-to-create enabled using ${channel}. Members joining it get a temporary voice room.`, ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("ticket-panel").setDescription("Post the ticket creation panel")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    async execute(i) {
      const embed = new EmbedBuilder().setColor(0x8b5cf6).setTitle("🎫 Need help?")
        .setDescription("Press **Create Ticket** below to open a private support channel. Please explain your issue clearly.");
      const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket:create")
        .setLabel("Create Ticket").setEmoji("🎟️").setStyle(ButtonStyle.Primary));
      await i.channel.send({ embeds: [embed], components: [row] });
      return i.reply({ content: "✅ Ticket panel posted.", ephemeral: true });
    }
  }
];
