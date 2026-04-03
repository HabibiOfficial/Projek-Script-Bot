import mess from "../../strings.js";
import { getGroupMetadata } from "../../lib/cache.js";

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender, command, prefix } = messageInfo;

  if (!isGroup) {
    await sock.sendMessage(remoteJid, { text: mess.general.isGroup || "Fitur ini hanya untuk grup." }, { quoted: message });
    return;
  }

  const groupMetadata = await getGroupMetadata(sock, remoteJid);
  const participants = groupMetadata.participants;

  const botNumber = sock.user?.id?.split(":")[0] + "@s.whatsapp.net";
  const isBotAdmin = participants.some(
    (p) => (p.id === botNumber) && p.admin
  );
  const isAdmin = participants.some(
    (p) => (p.phoneNumber === sender || p.id === sender) && p.admin
  );

  if (!isBotAdmin) {
    await sock.sendMessage(remoteJid, { text: mess.general.isBotAdmin || "Bot harus menjadi admin terlebih dahulu." }, { quoted: message });
    return;
  }

  if (!isAdmin) {
    await sock.sendMessage(remoteJid, { text: mess.general.isAdmin }, { quoted: message });
    return;
  }

  if (command === "close" || command === "closegc") {
    if (groupMetadata.announce) {
      await sock.sendMessage(remoteJid, { text: "⚠️ Grup ini sudah dalam mode *tutup* (hanya admin yang bisa kirim pesan)!" }, { quoted: message });
      return;
    }
    await sock.groupSettingUpdate(remoteJid, "announcement");
    await sock.sendMessage(remoteJid, { text: "🔒 *Grup berhasil ditutup!*\nHanya admin yang bisa mengirim pesan." }, { quoted: message });
    return;
  }

  if (command === "open" || command === "opengc") {
    if (!groupMetadata.announce) {
      await sock.sendMessage(remoteJid, { text: "⚠️ Grup ini sudah dalam mode *buka* (semua member bisa kirim pesan)!" }, { quoted: message });
      return;
    }
    await sock.groupSettingUpdate(remoteJid, "not_announcement");
    await sock.sendMessage(remoteJid, { text: "🔓 *Grup berhasil dibuka!*\nSemua member bisa mengirim pesan kembali." }, { quoted: message });
    return;
  }
}

export default {
  handle,
  Commands: ["close", "closegc", "open", "opengc"],
  OnlyPremium: false,
  OnlyOwner: false,
};
