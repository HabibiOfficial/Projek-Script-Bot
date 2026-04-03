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
  const { remoteJid, message, content, prefix, command, isQuoted, type } = messageInfo;

  const prompt = content?.trim();
  const mediaType = isQuoted ? `${isQuoted.type}Message` : `${type}Message`;
  const isImage = mediaType === "imageMessage";

  if (!prompt || !isImage) {
    await sock.sendMessage(remoteJid, {
      text:
        `🖼️ *ᴇᴅɪᴛ ɪᴍᴀɢᴇ ᴀɪ*\n\n` +
        `> Edit gambar dengan instruksi teks AI\n\n` +
        `*Cara:*\n` +
        `> Kirim/reply gambar dengan caption:\n` +
        `> \`${prefix}${command} make it anime style\`\n` +
        `> \`${prefix}${command} add snow effect\`\n` +
        `> \`${prefix}${command} make background white\``,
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

    const apiUrl = `https://api-faa.my.id/faa/editfoto?url=${encodeURIComponent(imageUrl)}&prompt=${encodeURIComponent(prompt)}`;
    const resultRes = await fetch(apiUrl);
    if (!resultRes.ok) throw new Error(`API error: ${resultRes.status}`);
    const resultBuffer = Buffer.from(await resultRes.arrayBuffer());

    await sock.sendMessage(remoteJid, { image: resultBuffer, caption: `✅ *Edit selesai*\nPrompt: _${prompt}_` }, { quoted: message });
    await sock.sendMessage(remoteJid, { react: { text: "✅", key: message.key } });

    try { fs.unlinkSync(mediaPath); } catch {}
  } catch (error) {
    await sock.sendMessage(remoteJid, { react: { text: "❌", key: message.key } });
    await sock.sendMessage(remoteJid, { text: `❌ *Gagal*\n> ${error.message}\n\n_Coba lagi nanti_` }, { quoted: message });
  }
}

export default {
  handle,
  Commands: ["editimg", "editimage", "imgedit"],
  OnlyPremium: false,
  OnlyOwner: false,
};
