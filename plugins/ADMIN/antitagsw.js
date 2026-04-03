import mess from "../../strings.js";
import { findGroup, updateGroup } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";
import { sendMessageWithMention } from "../../lib/utils.js";

async function handle(sock, messageInfo) {
  const {
    remoteJid,
    isGroup,
    message,
    sender,
    content,
    command,
    prefix,
    senderType,
  } = messageInfo;

  if (!isGroup) {
    await sock.sendMessage(
      remoteJid,
      { text: mess.general.isGroup || "Fitur ini hanya untuk grup." },
      { quoted: message }
    );
    return;
  }

  const groupMetadata = await getGroupMetadata(sock, remoteJid);
  const participants = groupMetadata.participants;
  const isAdmin = participants.some(
    (p) => (p.phoneNumber === sender || p.id === sender) && p.admin
  );

  if (!isAdmin) {
    await sock.sendMessage(
      remoteJid,
      { text: mess.general.isAdmin },
      { quoted: message }
    );
    return;
  }

  const isV2 = command === "antitagsw2";
  const fiturKey = isV2 ? "antitagsw2" : "antitagsw";
  const action = content?.trim().toLowerCase();
  const groupData = await findGroup(remoteJid);

  if (!action) {
    if (isV2) {
      const isOn2 = groupData.fitur?.antitagsw2 ?? false;
      await sendMessageWithMention(
        sock,
        remoteJid,
        `📢 *ᴀɴᴛɪᴛᴀɢsᴡ2 sᴇᴛᴛɪɴɢs*\n\n` +
          `> Status: *${isOn2 ? "✅ Aktif" : "❌ Nonaktif"}*\n\n` +
          `> Fitur ini menghapus pesan tag status + kick pengirim\n\n` +
          `> \`${prefix}antitagsw2 on\` → Aktifkan\n` +
          `> \`${prefix}antitagsw2 off\` → Nonaktifkan`,
        message,
        senderType
      );
    } else {
      const isOn = groupData.fitur?.antitagsw ?? false;
      const isOn2 = groupData.fitur?.antitagsw2 ?? false;

      let txt = `📢 *ᴀɴᴛɪᴛᴀɢsᴡ sᴇᴛᴛɪɴɢs*\n\n`;
      txt += `> Status: *${isOn ? "✅ Aktif" : "❌ Nonaktif"}*\n`;
      txt += `> Status v2 (+ kick): *${isOn2 ? "✅ Aktif" : "❌ Nonaktif"}*\n\n`;
      txt += `> Fitur ini menghapus pesan tag status\n`;
      txt += `> (groupStatusMentionMessage)\n\n`;
      txt += `\`\`\`━━━ ᴘɪʟɪʜᴀɴ ━━━\`\`\`\n`;
      txt += `> \`${prefix}antitagsw on\` → Aktifkan (hapus pesan)\n`;
      txt += `> \`${prefix}antitagsw off\` → Nonaktifkan\n`;
      txt += `> \`${prefix}antitagsw2 on\` → Aktifkan (hapus + kick)\n`;
      txt += `> \`${prefix}antitagsw2 off\` → Nonaktifkan v2`;

      await sendMessageWithMention(sock, remoteJid, txt, message, senderType);
    }
    return;
  }

  if (action === "on") {
    await updateGroup(remoteJid, { fitur: { [fiturKey]: true } });
    await sock.sendMessage(
      remoteJid,
      {
        text: isV2
          ? `✅ *ᴀɴᴛɪᴛᴀɢsᴡ2 ᴀᴋᴛɪꜰ*\n\n> Pesan tag status akan dihapus otomatis + pengirim dikick.`
          : `✅ *ᴀɴᴛɪᴛᴀɢsᴡ ᴀᴋᴛɪꜰ*\n\n> Anti tag status berhasil diaktifkan!\n> Pesan tag status akan dihapus otomatis.`,
      },
      { quoted: message }
    );
    return;
  }

  if (action === "off") {
    await updateGroup(remoteJid, { fitur: { [fiturKey]: false } });
    await sock.sendMessage(
      remoteJid,
      {
        text: isV2
          ? `❌ *ᴀɴᴛɪᴛᴀɢsᴡ2 ɴᴏɴᴀᴋᴛɪꜰ*\n\n> Anti tag status v2 berhasil dinonaktifkan.`
          : `❌ *ᴀɴᴛɪᴛᴀɢsᴡ ɴᴏɴᴀᴋᴛɪꜰ*\n\n> Anti tag status berhasil dinonaktifkan.`,
      },
      { quoted: message }
    );
    return;
  }

  await sock.sendMessage(
    remoteJid,
    {
      text:
        `❌ *ᴘɪʟɪʜᴀɴ ᴛɪᴅᴀᴋ ᴠᴀʟɪᴅ*\n\n` +
        `> Gunakan: \`${prefix}${command} on\` atau \`${prefix}${command} off\``,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ["antitagsw", "antitag", "antistatustag", "antitagsw2"],
  OnlyPremium: false,
  OnlyOwner: false,
};
