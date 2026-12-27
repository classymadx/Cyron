const { Player } = require("discord-player");

let player;
async function initMusic(client) {
  player = new Player(client);
  await player.extractors.loadDefault();
  player.events.on("playerStart", (queue, track) => {
    const channel = queue.metadata?.channel;
    if (channel) channel.send(`🎶 Now playing: **${track.title}**`).catch(() => {});
  });
  player.events.on("error", (_, error) => console.error("[music] queue error", error));
  player.events.on("playerError", (_, error) => console.error("[music] track error", error));
  return player;
}
const getPlayer = () => player;
const spotifyNotice = q => /open\.spotify\.com/i.test(q)
  ? "🟣 Spotify link detected. I'll search for a playable match; Spotify's protected audio is not streamed."
  : "";
module.exports = { initMusic, getPlayer, spotifyNotice };
