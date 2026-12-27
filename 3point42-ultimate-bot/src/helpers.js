const { EmbedBuilder } = require("discord.js");
const pages = {
  community: { title: "👥 Community", body: "👋 `/welcome` — configure join messages\n🚪 `/goodbye` — configure leave messages\n📈 `/rank` — view XP rank\n🏆 `/leaderboard` — all-time / weekly rankings\n🎫 `/ticket-panel` — post support panel\n🔊 `/jointocreate setup` — temporary voice rooms" },
  moderation: { title: "🛡️ Moderation", body: "⚠️ `/warn` — warn member\n📋 `/warnings` — warning history\n⏳ `/timeout` — timeout member\n👢 `/kick` — kick member\n🔨 `/ban` — ban member\n🧹 `/purge` — delete messages\n🐢 `/slowmode` — set slowmode\n📝 `/staffnote` — private staff note" },
  music: { title: "🎵 Music", body: "▶️ `/play` — play/search\n🔎 `/search` — search tracks\n⏸️ `/pause` — pause\n▶️ `/resume` — resume\n⏭️ `/skip` — skip\n⏹️ `/stop` — stop\n📜 `/queue` — show queue\n🔊 `/volume` — set volume" },
  utility: { title: "🧰 Utilities", body: "🏓 `/ping` — latency\n🖼️ `/avatar` — avatar\n👤 `/userinfo` — member details\n🏠 `/serverinfo` — server details\n📊 `/poll` — yes/no poll" }
};
function helpEmbed(key) {
  const page = pages[key] || pages.community;
  return new EmbedBuilder().setColor(0x8b5cf6).setTitle(`✨ 3POINT42 Help • ${page.title}`)
    .setDescription(page.body).setFooter({ text: "Choose another category from the menu." });
}
module.exports = { helpEmbed };
