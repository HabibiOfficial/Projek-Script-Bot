import { reply } from "../../lib/utils.js";

async function handle(sock, messageInfo) {
  const { m, remoteJid, message, prefix, command, content } = messageInfo;

  try {
    if (!content) {
      return await reply(
        m,
        `_⚠️ Format Penggunaan:_ \n\n_💬 Contoh:_ _${prefix + command} https://whatsapp.com/channel/xxxxxxxxxxxxxxxx_`
      );
    }

    const regex = /https:\/\/whatsapp\.com\/channel\/([\w\d]+)/;
    const match = content.match(regex);
    if (!match || !match[1]) {
      return await reply(
        m,
        `_❌ Link channel tidak valid. Pastikan link seperti ini:_\nhttps://whatsapp.com/channel/xxxxxxxxxxxxxxxx`
      );
    }

    const inviteCode = match[1];
    const res = await sock.newsletterMetadata("invite", inviteCode);

    const info = [
      `📡 *INFO CHANNEL WHATSAPP*\n`,
      `🆔 *ID :* ${res.id}`,
      `📛 *Nama :* ${res.name}`,
      `👥 *Total Followers :* ${res.subscribers ?? "N/A"}`,
      `📌 *Status :* ${res.state ?? "N/A"}`,
      `✅ *Verified :* ${res.verification === "VERIFIED" ? "Ya ✔️" : "Tidak"}`,
    ].join("\n");

    return await reply(m, info);
  } catch (error) {
    console.error("Kesalahan di cekidch:", error);
    return await sock.sendMessage(
      remoteJid,
      { text: `_❌ Error: ${error.message || "Terjadi kesalahan tak dikenal."}_` },
      { quoted: message }
    );
  }
}

export default {
  handle,
  Commands: ["cekidch", "cekch", "cekchid"],
  OnlyPremium: false,
  OnlyOwner: false,
  limitDeduction: 1,
};
