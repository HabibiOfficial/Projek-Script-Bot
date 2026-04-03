import mess from "../../strings.js";
import { findGroup, addWarning, getWarnings, resetWarnings, getMaxWarnings, setMaxWarnings } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender, content, prefix, command, mentionedJid, isQuoted } = messageInfo;

  if (!isGroup) {
    await sock.sendMessage(remoteJid, { text: mess.general.isGroup || "Fitur ini hanya untuk grup." }, { quoted: message });
    return;
  }

  const groupMetadata = await getGroupMetadata(sock, remoteJid);
  const participants = groupMetadata.participants;
  const isAdmin = participants.some((p) => (p.phoneNumber === sender || p.id === sender) && p.admin);

  if (!isAdmin) {
    await sock.sendMessage(remoteJid, { text: mess.general.isAdmin }, { quoted: message });
    return;
  }

  await findGroup(remoteJid);
  const maxWarns = await getMaxWarnings(remoteJid);
  const args = content?.trim().split(/\s+/) || [];

  // Ubah max warning
  if (args[0]?.toLowerCase() === "max") {
    const newMax = parseInt(args[1]);
    if (isNaN(newMax) || newMax < 1 || newMax > 20) {
      await sock.sendMessage(remoteJid, { text: `❌ Batas warning harus angka 1–20.\nContoh: \`${prefix}warn max 5\`` }, { quoted: message });
      return;
    }
    await setMaxWarnings(remoteJid, newMax);
    await sock.sendMessage(remoteJid, { text: `✅ Batas warning diubah menjadi *${newMax} kali*` }, { quoted: message });
    return;
  }

  // Tampilkan info jika tidak ada target
  const targetUser = isQuoted?.sender || mentionedJid?.[0] || null;
  if (!targetUser) {
    await sock.sendMessage(remoteJid, {
      text:
        `⚠️ *sɪsᴛᴇᴍ ᴡᴀʀɴɪɴɢ ɢʀᴜᴘ*\n\n` +
        `Sistem peringatan otomatis — member akan di-kick jika mencapai batas.\n` +
        `Batas saat ini: *${maxWarns} kali*\n\n` +
        `*Penggunaan:*\n` +
        `> \`${prefix}warn @user <alasan>\` — Beri peringatan\n` +
        `> \`${prefix}warn max <angka>\` — Ubah batas maks\n` +
        `> \`${prefix}listwarn\` — Lihat daftar member bermasalah\n` +
        `> \`${prefix}resetwarn @user\` — Reset warning member`,
    }, { quoted: message });
    return;
  }

  // Cek target bukan admin
  const targetParticipant = participants.find((p) => p.phoneNumber === targetUser || p.id === targetUser);
  if (targetParticipant?.admin) {
    await sock.sendMessage(remoteJid, { text: "❌ Tidak bisa memberi warning kepada admin grup." }, { quoted: message });
    return;
  }

  // Cek target bukan bot sendiri
  const botNumber = sock.user?.id?.split(":")[0] + "@s.whatsapp.net";
  if (targetUser === botNumber) {
    await sock.sendMessage(remoteJid, { text: "❌ Tidak bisa warn bot sendiri." }, { quoted: message });
    return;
  }

  const reasonRaw = isQuoted ? content?.trim() : content?.replace(/@\d+/g, "").trim();
  const reason = reasonRaw?.replace(/^warn\s*/i, "").trim() || "Tidak ada alasan";

  const warnCount = await addWarning(remoteJid, targetUser, reason, sender);
  const targetName = targetUser.split("@")[0];

  if (warnCount >= maxWarns) {
    try {
      await sock.groupParticipantsUpdate(remoteJid, [targetUser], "remove");
      await sock.sendMessage(remoteJid, {
        text: `🚨 *ᴍᴀx ᴡᴀʀɴɪɴɢ ᴛᴇʀᴄᴀᴘᴀɪ*\n\n@${targetName} telah dikeluarkan dari grup!\n\n> Warning: *${warnCount}/${maxWarns}*\n> Alasan terakhir: *${reason}*`,
        mentions: [targetUser],
      }, { quoted: message });
      await resetWarnings(remoteJid, targetUser);
    } catch (e) {
      await sock.sendMessage(remoteJid, { text: `❌ Gagal kick: ${e.message}` }, { quoted: message });
    }
  } else {
    await sock.sendMessage(remoteJid, {
      text: `⚠️ *ᴘᴇʀɪɴɢᴀᴛᴀɴ ᴅɪʙᴇʀɪᴋᴀɴ*\n\n@${targetName} mendapat Surat Peringatan (SP${warnCount})!\n\n> Warning ke: *${warnCount}/${maxWarns}*\n> Alasan: *${reason}*\n\n_${maxWarns - warnCount} warning lagi = KICK OTOMATIS_`,
      mentions: [targetUser],
    }, { quoted: message });
  }
}

export default {
  handle,
  Commands: ["warn", "warning", "peringatan"],
  OnlyPremium: false,
  OnlyOwner: false,
};
