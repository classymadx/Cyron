const { ChannelType, PermissionFlagsBits } = require("discord.js");
const { pool } = require("../db/pool");
const voiceStarts = new Map();

module.exports = async (oldState, newState) => {
  const member = newState.member || oldState.member;
  if (!member || member.user.bot) return;
  const key = `${member.guild.id}:${member.id}`;
  if (!oldState.channelId && newState.channelId) voiceStarts.set(key, Date.now());
  if (oldState.channelId && !newState.channelId) {
    const start = voiceStarts.get(key);
    if (start) {
      const seconds = Math.max(0, Math.floor((Date.now() - start) / 1000));
      await pool.query(`INSERT INTO user_stats(guild_id,user_id,voice_seconds,weekly_voice_seconds,week_started_at)
        VALUES($1,$2,$3,$3,date_trunc('week',CURRENT_DATE)::date)
        ON CONFLICT(guild_id,user_id) DO UPDATE SET
          voice_seconds=user_stats.voice_seconds+$3,
          weekly_voice_seconds=CASE WHEN user_stats.week_started_at < date_trunc('week',CURRENT_DATE)::date
            THEN $3 ELSE user_stats.weekly_voice_seconds+$3 END,
          week_started_at=date_trunc('week',CURRENT_DATE)::date`,
        [member.guild.id, member.id, seconds]).catch(console.error);
      voiceStarts.delete(key);
    }
  }

  const { rows } = await pool.query("SELECT join_to_create_channel_id FROM guild_settings WHERE guild_id=$1", [member.guild.id]);
  const lobbyId = rows[0]?.join_to_create_channel_id;
  if (newState.channelId && lobbyId && newState.channelId === lobbyId) {
    const channel = await member.guild.channels.create({
      name: `🎙️ ${member.user.username}'s room`.slice(0, 95),
      type: ChannelType.GuildVoice,
      parent: newState.channel.parentId || undefined,
      permissionOverwrites: [
        { id: member.guild.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect] },
        { id: member.id, allow: [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers] }
      ],
      reason: "Join-to-create temporary voice room"
    }).catch(err => { console.error("[jointocreate]", err); return null; });
    if (channel) {
      await member.voice.setChannel(channel).catch(() => {});
      channel.topic = `Temporary room owner: ${member.id}`;
    }
  }

  if (oldState.channel && oldState.channel.name.startsWith("🎙️ ") && oldState.channel.members.size === 0) {
    await oldState.channel.delete("Empty temporary voice room").catch(() => {});
  }
};
