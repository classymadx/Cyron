const { ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");
const config = require("../config");

module.exports = async interaction => {
  if (interaction.isStringSelectMenu() && interaction.customId === "help:category") {
    const { helpEmbed } = require("../helpers");
    return interaction.update({ embeds: [helpEmbed(interaction.values[0])] });
  }

  if (interaction.isButton() && interaction.customId === "ticket:create") {
    const existing = interaction.guild.channels.cache.find(c => c.type === ChannelType.GuildText && c.topic === `ticket-owner:${interaction.user.id}`);
    if (existing) return interaction.reply({ content: `🎫 You already have an open ticket: ${existing}`, ephemeral: true });
    const { rows } = await interaction.client.db.query("SELECT ticket_category_id,ticket_support_role_id FROM guild_settings WHERE guild_id=$1", [interaction.guildId]);
    const categoryId = rows[0]?.ticket_category_id || config.ticketCategoryId || undefined;
    const supportRole = rows[0]?.ticket_support_role_id || config.ticketSupportRoleId;
    const overwrites = [
      { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles] },
      { id: interaction.client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ReadMessageHistory] }
    ];
    if (supportRole) overwrites.push({ id: supportRole, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] });
    const channel = await interaction.guild.channels.create({
      name: `ticket-${interaction.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 90),
      type: ChannelType.GuildText, parent: categoryId, topic: `ticket-owner:${interaction.user.id}`,
      permissionOverwrites: overwrites, reason: `Ticket opened by ${interaction.user.tag}`
    });
    const closeRow = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket:close")
      .setLabel("Close Ticket").setEmoji("🔒").setStyle(ButtonStyle.Danger));
    await channel.send({ content: `${interaction.user} ${supportRole ? `<@&${supportRole}>` : ""}`,
      embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle("🎫 Support Ticket")
        .setDescription("Please describe your issue. A staff member will assist you.")], components: [closeRow] });
    return interaction.reply({ content: `✅ Your ticket has been created: ${channel}`, ephemeral: true });
  }

  if (interaction.isButton() && interaction.customId === "ticket:close") {
    const isOwner = interaction.channel.topic === `ticket-owner:${interaction.user.id}`;
    const isStaff = interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
    if (!isOwner && !isStaff) return interaction.reply({ content: "⛔ Only the ticket owner or staff can close this ticket.", ephemeral: true });
    await interaction.reply("🔒 Ticket will close in 5 seconds.");
    setTimeout(() => interaction.channel.delete("Ticket closed").catch(() => {}), 5000);
  }

  if (interaction.isChatInputCommand()) {
    const command = interaction.client.commands.get(interaction.commandName);
    if (!command) return interaction.reply({ content: "Unknown command.", ephemeral: true });
    try { await command.execute(interaction); }
    catch (error) {
      console.error(`[command:${interaction.commandName}]`, error);
      const payload = { content: "❌ Something went wrong while running this command.", ephemeral: true };
      if (interaction.deferred || interaction.replied) await interaction.followUp(payload).catch(() => {});
      else await interaction.reply(payload).catch(() => {});
    }
  }
};
