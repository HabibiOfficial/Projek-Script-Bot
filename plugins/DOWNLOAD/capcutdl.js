import { downloadToBuffer } from "../../lib/utils.js";
import fetch from "node-fetch";

async function handle(sock, messageInfo) {
  const { remoteJid, message, content, prefix, command } = messageInfo;

  const url = content?.trim();

  if (!url || !url.match(/capcut\.com/i)) {
    await sock.sendMessage(remoteJid, {
      text:
        `⚠️ *ᴄᴀᴘᴄᴜᴛ ᴅᴏᴡɴʟᴏᴀᴅᴇʀ*\n\n` +
        `> Masukkan link CapCut yang valid\n\n` +
        `*Contoh:*\n` +
        `> \`${prefix}${command} https://www.capcut.com/t/xxx\``,
    }, { quoted: message });
    return;
  }

  await sock.sendMessage(remoteJid, { react: { text: "⏳", key: message.key } });

  try {
    const apiUrl = `https://api.siputzx.my.id/api/d/capcut?url=${encodeURIComponent(url)}`;
    const res = await fetch(apiUrl);
    const data = await res.json();

    if (!data?.status || !data?.data?.videoUrl) {
      await sock.sendMessage(remoteJid, { react: { text: "❌", key: message.key } });
      await sock.sendMessage(remoteJid, { text: "❌ Gagal mengambil video. Coba link lain." }, { quoted: message });
      return;
    }

    const videoBuffer = await downloadToBuffer(data.data.videoUrl, "mp4");

    await sock.sendMessage(remoteJid, { video: videoBuffer, mimetype: "video/mp4", caption: `✅ *${data.data.title || "CapCut Video"}*` }, { quoted: message });
    await sock.sendMessage(remoteJid, { react: { text: "✅", key: message.key } });
  } catch (err) {
    await sock.sendMessage(remoteJid, { react: { text: "❌", key: message.key } });
    await sock.sendMessage(remoteJid, { text: `❌ *Gagal*\n> ${err.message}` }, { quoted: message });
  }
}

export default {
  handle,
  Commands: ["capcutdl", "ccdl", "capcut", "cc"],
  OnlyPremium: false,
  OnlyOwner: false,
};
