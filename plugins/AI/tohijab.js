import { downloadQuotedMedia, downloadMedia } from "../../lib/utils.js";
import fs from "fs";
import fetch from "node-fetch";
import FormData from "form-data";

async function uploadToTmpfiles(buffer, filename = "image.jpg") {
  const form = new FormData();
  form.append("file", buffer, { filename, contentType: "image/jpeg" });
  const res = await fetch("https://tmpfiles.org/api/v1/upload", {
    method: "POST",
    body: form,
    headers: form.getHeaders(),
  });
  const json = await res.json();
  if (!json?.data?.url) throw new Error("Upload gambar gagal");
  return json.data.url.replace("tmpfiles.org/", "tmpfiles.org/dl/");
}

async function handle(sock, messageInfo) {
  const { remoteJid, message, prefix, command, isQuoted, type } = messageInfo;

  const mediaType = isQuoted ? `${isQuoted.type}Message` : `${type}Message`;
  const isImage = mediaType === "imageMessage";

  if (!isImage) {
    await sock.sendMessage(remoteJid, {
      text: `🧕 *ᴛᴏ ʜɪᴊᴀʙ*\n\n> Kirim/reply gambar untuk ditambahkan hijab\n\n\`${prefix}${command}\``,
    }, { quoted: message });
    return;
  }

  await sock.sendMessage(remoteJid, { react: { text: "⏳", key: message.key } });

  try {
    const mediaFile = isQuoted ? await downloadQuotedMedia(message) : await downloadMedia(message);
    const mediaPath = `tmp/${mediaFile}`;

    if (!fs.existsSync(mediaPath)) throw new Error("File gambar tidak ditemukan");

    const buffer = fs.readFileSync(mediaPath);
    const imageUrl = await uploadToTmpfiles(buffer);

    const resultRes = await fetch(`https://api-faa.my.id/faa/tohijab?url=${encodeURIComponent(imageUrl)}`);
    if (!resultRes.ok) throw new Error(`API error: ${resultRes.status}`);
    const resultBuffer = Buffer.from(await resultRes.arrayBuffer());

    await sock.sendMessage(remoteJid, { image: resultBuffer, caption: "✅ *Hijab Style*" }, { quoted: message });
    await sock.sendMessage(remoteJid, { react: { text: "✅", key: message.key } });

    try { fs.unlinkSync(mediaPath); } catch {}
  } catch (error) {
    await sock.sendMessage(remoteJid, { react: { text: "❌", key: message.key } });
    await sock.sendMessage(remoteJid, { text: `❌ *Gagal*\n> ${error.message}\n\n_Coba lagi nanti_` }, { quoted: message });
  }
}

export default {
  handle,
  Commands: ["tohijab", "hijab", "hijabstyle", "addhijab"],
  OnlyPremium: false,
  OnlyOwner: false,
};
