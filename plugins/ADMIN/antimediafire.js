import mess from "../../strings.js";
import { findGroup, updateGroup } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender, content, prefix, command } = messageInfo;

  if (!isGroup) {
    await sock.sendMessage(remoteJid, { text: mess.general.isGroup || "Fitur ini hanya untuk grup." }, { quoted: message });
    return;
  }

  const groupMetadata = await getGroupMetadata(sock, remoteJid);
  const participants = groupMetadata.participants;
  const isAdmin = participants.some(
    (p) => (p.phoneNumber === sender || p.id === sender) && p.admin
  );

  if (!isAdmin) {
    await sock.sendMessage(remoteJid, { text: mess.general.isAdmin }, { quoted: message });
    return;
  }

  const groupData = await findGroup(remoteJid);
  const args = content ? content.trim().split(/\s+/) : [];
  const subCommand = args[0]?.toLowerCase();

  if (!subCommand) {
    const status = groupData.fitur?.antimediafire ? "✅ ON" : "❌ OFF";
    const txt =
      `🔥 *ᴀɴᴛɪᴍᴇᴅɪᴀꜰɪʀᴇ*\n\n` +
      `> Status: *${status}*\n\n` +
      `_Jika aktif, pesan yang mengandung link Mediafire akan dihapus otomatis._\n` +
      `_Link yang terdeteksi: mediafire.com, mfire.co_\n\n` +
      `*Command:*\n` +
      `> \`${prefix}antimediafire on\` — Aktifkan\n` +
      `> \`${prefix}antimediafire off\` — Nonaktifkan`;
    await sock.sendMessage(remoteJid, { text: txt }, { quoted: message });
    return;
  }

  if (subCommand === "on") {
    if (groupData.fitur?.antimediafire) {
      await sock.sendMessage(remoteJid, { text: "⚠️ *Anti Link Mediafire* di grup ini sudah aktif!" }, { quoted: message });
      return;
    }
    await updateGroup(remoteJid, { fitur: { antimediafire: true } });
    await sock.sendMessage(remoteJid, { text: "✅ *Anti Link Mediafire diaktifkan*\nBot akan menghapus pesan yang mengandung link Mediafire." }, { quoted: message });
    return;
  }

  if (subCommand === "off") {
    if (!groupData.fitur?.antimediafire) {
      await sock.sendMessage(remoteJid, { text: "⚠️ *Anti Link Mediafire* di grup ini sudah tidak aktif!" }, { quoted: message });
      return;
    }
    await updateGroup(remoteJid, { fitur: { antimediafire: false } });
    await sock.sendMessage(remoteJid, { text: "❌ *Anti Link Mediafire dinonaktifkan*" }, { quoted: message });
    return;
  }

  await sock.sendMessage(remoteJid, { text: `❌ Sub-command tidak dikenal.\n> Ketik \`${prefix}antimediafire\` untuk melihat daftar command.` }, { quoted: message });
}

export default {
  handle,
  Commands: ["antimediafire", "antimf"],
  OnlyPremium: false,
  OnlyOwner: false,
};
