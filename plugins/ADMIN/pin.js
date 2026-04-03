import mess from "../../strings.js";
import { getGroupMetadata } from "../../lib/cache.js";

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender, content, isQuoted } = messageInfo;

  if (!isGroup) {
    await sock.sendMessage(remoteJid, { text: mess.general.isGroup || "Fitur ini hanya untuk grup." }, { quoted: message });
    return;
  }

  const groupMetadata = await getGroupMetadata(sock, remoteJid);
  const participants = groupMetadata.participants;
  const botNumber = sock.user?.id?.split(":")[0] + "@s.whatsapp.net";
  const isBotAdmin = participants.some((p) => p.id === botNumber && p.admin);
  const isAdmin = participants.some((p) => (p.phoneNumber === sender || p.id === sender) && p.admin);

  if (!isBotAdmin) {
    await sock.sendMessage(remoteJid, { text: mess.general.isBotAdmin || "Bot harus menjadi admin terlebih dahulu." }, { quoted: message });
    return;
  }

  if (!isAdmin) {
    await sock.sendMessage(remoteJid, { text: mess.general.isAdmin }, { quoted: message });
    return;
  }

  if (!isQuoted?.key?.id) {
    await sock.sendMessage(remoteJid, {
      text:
        `⚠️ *ᴘɪɴ ᴘᴇsᴀɴ*\n\n> Reply pesan yang ingin di-pin!\n\n*Cara:*\n> Reply pesan → ketik \`.pin\`\n> Optional: \`.pin 24\` (pin 24 jam, default: 24 jam)\n> Maks: 720 jam (30 hari)`,
    }, { quoted: message });
    return;
  }

  let duration = 86400;
  const hours = parseInt(content?.trim());
  if (!isNaN(hours) && hours >= 1 && hours <= 720) {
    duration = hours * 3600;
  }

  try {
    const pinKey = {
      remoteJid,
      fromMe: isQuoted.key?.fromMe || false,
      id: isQuoted.key.id,
      participant: isQuoted.key?.participant || isQuoted.sender,
    };

    await sock.sendMessage(remoteJid, { pin: pinKey, type: 1, time: duration });

    const durationText = duration >= 86400 ? `${Math.floor(duration / 86400)} hari` : `${Math.floor(duration / 3600)} jam`;
    await sock.sendMessage(remoteJid, { text: `📌 *Pesan berhasil di-pin* selama ${durationText}!` }, { quoted: message });
  } catch (error) {
    await sock.sendMessage(remoteJid, { text: `❌ *Gagal pin pesan*\n> ${error.message}` }, { quoted: message });
  }
}

export default {
  handle,
  Commands: ["pin", "pinmsg", "pinpesan"],
  OnlyPremium: false,
  OnlyOwner: false,
};
