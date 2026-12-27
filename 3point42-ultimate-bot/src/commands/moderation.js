const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");
const { recordCase, getWarnings } = require("../services/moderation");
const reason = o => o.setName("reason").setDescription("Reason").setRequired(false);

module.exports = [
  {
    data: new SlashCommandBuilder().setName("warn").setDescription("⚠️ Warn a member").setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
      .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true)).addStringOption(reason),
    async execute(i) {
      const u = i.options.getUser("user"), why = i.options.getString("reason") || "No reason provided";
      const c = await recordCase(i.guildId, u.id, i.user.id, "WARN", why);
      return i.reply({ content: `⚠️ ${u.tag} warned. Case #${c.id}.`, ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("warnings").setDescription("📋 View warnings").setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
      .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true)),
    async execute(i) {
      const u = i.options.getUser("user"), rows = await getWarnings(i.guildId, u.id);
      return i.reply({ content: rows.length ? rows.map(x => `#${x.id} • ${x.reason}`).join("\\n") : "✅ No warnings found.", ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("timeout").setDescription("⏳ Timeout a member").setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
      .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
      .addIntegerOption(o => o.setName("minutes").setDescription("1-40320 minutes").setMinValue(1).setMaxValue(40320).setRequired(true))
      .addStringOption(reason),
    async execute(i) {
      const u = i.options.getUser("user"), m = await i.guild.members.fetch(u.id);
      if (u.id === i.user.id || u.id === i.client.user.id) return i.reply({ content: "❌ Invalid target.", ephemeral: true });
      const why = i.options.getString("reason") || "No reason provided";
      await m.timeout(i.options.getInteger("minutes") * 60000, why);
      const c = await recordCase(i.guildId, u.id, i.user.id, "TIMEOUT", why);
      return i.reply({ content: `⏳ ${u.tag} timed out. Case #${c.id}.`, ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("kick").setDescription("👢 Kick a member").setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
      .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true)).addStringOption(reason),
    async execute(i) {
      const u = i.options.getUser("user"), m = await i.guild.members.fetch(u.id);
      if (!m.kickable) return i.reply({ content: "❌ I cannot kick this member; check role hierarchy.", ephemeral: true });
      const why = i.options.getString("reason") || "No reason provided";
      await m.kick(why); const c = await recordCase(i.guildId, u.id, i.user.id, "KICK", why);
      return i.reply({ content: `👢 Kicked ${u.tag}. Case #${c.id}.`, ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("ban").setDescription("🔨 Ban a member").setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
      .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true)).addStringOption(reason),
    async execute(i) {
      const u = i.options.getUser("user"), why = i.options.getString("reason") || "No reason provided";
      await i.guild.members.ban(u.id, { reason: why }); const c = await recordCase(i.guildId, u.id, i.user.id, "BAN", why);
      return i.reply({ content: `🔨 Banned ${u.tag}. Case #${c.id}.`, ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("purge").setDescription("🧹 Delete recent messages").setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
      .addIntegerOption(o => o.setName("amount").setDescription("1-100").setMinValue(1).setMaxValue(100).setRequired(true)),
    async execute(i) {
      const deleted = await i.channel.bulkDelete(i.options.getInteger("amount"), true);
      return i.reply({ content: `🧹 Deleted ${deleted.size} messages.`, ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("slowmode").setDescription("🐢 Set channel slowmode").setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
      .addIntegerOption(o => o.setName("seconds").setDescription("0-21600").setMinValue(0).setMaxValue(21600).setRequired(true)),
    async execute(i) {
      await i.channel.setRateLimitPerUser(i.options.getInteger("seconds"));
      return i.reply({ content: "✅ Slowmode updated.", ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("staffnote").setDescription("📝 Add a private staff note").setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
      .addUserOption(o => o.setName("user").setDescription("Member").setRequired(true))
      .addStringOption(o => o.setName("note").setDescription("Private note").setRequired(true)),
    async execute(i) {
      await i.client.db.query("INSERT INTO staff_notes(guild_id,user_id,author_id,note) VALUES($1,$2,$3,$4)",
        [i.guildId, i.options.getUser("user").id, i.user.id, i.options.getString("note")]);
      return i.reply({ content: "📝 Staff note saved privately.", ephemeral: true });
    }
  }
];
