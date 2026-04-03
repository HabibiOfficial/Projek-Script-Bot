async function handle(sock, messageInfo) {
  const { remoteJid, message, content, prefix, command } = messageInfo;

  const text = content?.trim() || "";

  if (!text) {
    await sock.sendMessage(remoteJid, {
      text:
        `⚠️ *ᴘᴏʟʟ / ᴠᴏᴛɪɴɢ*\n\n` +
        `> Format tidak valid!\n\n` +
        `*Format:*\n` +
        `> \`${prefix}${command} pertanyaan | opsi1, opsi2\`\n\n` +
        `*Contoh:*\n` +
        `> \`${prefix}poll Makan siang apa? | Nasi Goreng, Mie Ayam, Bakso\`\n\n` +
        `*Pilihan ganda:*\n` +
        `> \`${prefix}poll multi | pertanyaan | opsi1, opsi2, opsi3\``,
    }, { quoted: message });
    return;
  }

  let isMultiple = false;
  let parts = text.split("|").map((p) => p.trim());

  if (parts[0].toLowerCase() === "multi") {
    isMultiple = true;
    parts = parts.slice(1);
  }

  if (parts.length < 2) {
    await sock.sendMessage(remoteJid, { text: `⚠️ Format: \`pertanyaan | opsi1, opsi2, ...\`` }, { quoted: message });
    return;
  }

  const question = parts[0];
  const options = parts[1].split(",").map((o) => o.trim()).filter((o) => o);

  if (options.length < 2) {
    await sock.sendMessage(remoteJid, { text: "⚠️ Minimal 2 opsi pilihan!" }, { quoted: message });
    return;
  }
  if (options.length > 12) {
    await sock.sendMessage(remoteJid, { text: "⚠️ Maksimal 12 opsi pilihan!" }, { quoted: message });
    return;
  }
  if (question.length > 255) {
    await sock.sendMessage(remoteJid, { text: "⚠️ Pertanyaan terlalu panjang! Maksimal 255 karakter." }, { quoted: message });
    return;
  }

  try {
    await sock.sendMessage(remoteJid, { text: "📊 Membuat poll..." }, { quoted: message });
    await sock.sendMessage(remoteJid, {
      poll: {
        name: question,
        values: options,
        selectableCount: isMultiple ? options.length : 1,
      },
    });
  } catch (error) {
    await sock.sendMessage(remoteJid, { text: `❌ *Gagal membuat poll*\n> ${error.message}` }, { quoted: message });
  }
}

export default {
  handle,
  Commands: ["poll", "voting", "vote", "survei"],
  OnlyPremium: false,
  OnlyOwner: false,
};
