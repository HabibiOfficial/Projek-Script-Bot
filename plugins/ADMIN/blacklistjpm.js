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
    const status = groupData.fitur?.blacklistjpm ? "✅ ON" : "❌ OFF";
    const txt =
      `🚫 *ʙʟᴀᴄᴋʟɪsᴛᴊᴘᴍ*\n\n` +
      `> Status: *${status}*\n\n` +
      `_Jika aktif, grup ini tidak akan menerima pesan JPM dari bot._\n\n` +
      `*Command:*\n` +
      `> \`${prefix}blacklistjpm on\` — Aktifkan\n` +
      `> \`${prefix}blacklistjpm off\` — Nonaktifkan`;
    await sock.sendMessage(remoteJid, { text: txt }, { quoted: message });
    return;
  }

  if (subCommand === "on") {
    if (groupData.fitur?.blacklistjpm) {
      await sock.sendMessage(remoteJid, { text: "⚠️ *Blacklistjpm* di grup ini sudah aktif!" }, { quoted: message });
      return;
    }
    await updateGroup(remoteJid, { fitur: { blacklistjpm: true } });
    await sock.sendMessage(remoteJid, { text: "✅ *Blacklistjpm diaktifkan*\nGrup ini tidak akan menerima JPM dari bot." }, { quoted: message });
    return;
  }

  if (subCommand === "off") {
    if (!groupData.fitur?.blacklistjpm) {
      await sock.sendMessage(remoteJid, { text: "⚠️ *Blacklistjpm* di grup ini sudah tidak aktif!" }, { quoted: message });
      return;
    }
    await updateGroup(remoteJid, { fitur: { blacklistjpm: false } });
    await sock.sendMessage(remoteJid, { text: "❌ *Blacklistjpm dinonaktifkan*\nGrup ini akan menerima JPM dari bot kembali." }, { quoted: message });
    return;
  }

  await sock.sendMessage(remoteJid, { text: `❌ Sub-command tidak dikenal.\n> Ketik \`${prefix}blacklistjpm\` untuk melihat daftar command.` }, { quoted: message });
}

export default {
  handle,
  Commands: ["blacklistjpm", "blgc"],
  OnlyPremium: false,
  OnlyOwner: false,
};
