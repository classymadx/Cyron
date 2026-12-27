const { SlashCommandBuilder } = require("discord.js");
const { getPlayer, spotifyNotice } = require("../services/music");
const q = i => getPlayer()?.nodes.get(i.guildId);

module.exports = [
  {
    data: new SlashCommandBuilder().setName("play").setDescription("🎵 Play a song or playlist")
      .addStringOption(o => o.setName("query").setDescription("Song, YouTube URL, or Spotify URL").setRequired(true)),
    async execute(i) {
      const voice = i.member.voice.channel;
      if (!voice) return i.reply({ content: "🔊 Join a voice channel first.", ephemeral: true });
      await i.deferReply();
      const query = i.options.getString("query");
      try {
        const player = getPlayer(), result = await player.search(query, { requestedBy: i.user });
        if (!result.tracks.length) return i.editReply("❌ No playable track found.");
        const queue = player.nodes.create(i.guild, { metadata: { channel: i.channel }, volume: Number(process.env.DEFAULT_VOLUME || 70), leaveOnEmpty: true, leaveOnEmptyCooldown: 300000, leaveOnEnd: true, leaveOnEndCooldown: 60000 });
        if (!queue.connection) await queue.connect(voice);
        queue.addTrack(result.tracks[0]);
        if (!queue.isPlaying()) await queue.node.play();
        return i.editReply(`${spotifyNotice(query)}\\n🎶 Added **${result.tracks[0].title}** to the queue.`);
      } catch (e) {
        console.error("[music]", e); return i.editReply("❌ Music failed. Check FFmpeg, voice permissions and extractor availability.");
      }
    }
  },
  {
    data: new SlashCommandBuilder().setName("search").setDescription("🔎 Search for music")
      .addStringOption(o => o.setName("query").setDescription("Song name").setRequired(true)),
    async execute(i) {
      const result = await getPlayer().search(i.options.getString("query"), { requestedBy: i.user });
      const list = result.tracks.slice(0, 5).map((t,n) => `**${n+1}.** [${t.title}](${t.url}) • ${t.duration}`).join("\\n");
      return i.reply({ content: list || "No results found.", ephemeral: true });
    }
  },
  ...[
    ["pause","⏸️ Pause", async x => x.node.pause(), "Paused."],
    ["resume","▶️ Resume", async x => x.node.resume(), "Resumed."],
    ["skip","⏭️ Skip", async x => x.node.skip(), "Skipped."],
    ["stop","⏹️ Stop", async x => x.delete(), "Stopped and cleared the player."]
  ].map(([name,description,action,success]) => ({
    data: new SlashCommandBuilder().setName(name).setDescription(description),
    async execute(i) {
      const queue = q(i);
      if (!queue) return i.reply({ content: "No active music player.", ephemeral: true });
      await action(queue); return i.reply({ content: `✅ ${success}`, ephemeral: true });
    }
  })),
  {
    data: new SlashCommandBuilder().setName("queue").setDescription("📜 Show the music queue"),
    async execute(i) {
      const queue = q(i);
      if (!queue || !queue.tracks.size) return i.reply({ content: "The queue is empty.", ephemeral: true });
      const tracks = queue.tracks.toArray().slice(0, 10).map((t,n) => `${n+1}. **${t.title}** • ${t.duration}`).join("\\n");
      return i.reply({ content: `📜 **Up next**\\n${tracks}`, ephemeral: true });
    }
  },
  {
    data: new SlashCommandBuilder().setName("volume").setDescription("🔊 Set music volume")
      .addIntegerOption(o => o.setName("amount").setDescription("0-100").setMinValue(0).setMaxValue(100).setRequired(true)),
    async execute(i) {
      const queue = q(i);
      if (!queue) return i.reply({ content: "No active music player.", ephemeral: true });
      const amount = i.options.getInteger("amount"); queue.node.setVolume(amount);
      return i.reply({ content: `🔊 Volume set to ${amount}%.`, ephemeral: true });
    }
  }
];
