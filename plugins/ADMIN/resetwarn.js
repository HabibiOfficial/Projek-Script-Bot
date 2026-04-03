import mess from "../../strings.js";
import { findGroup, resetWarnings, getMaxWarnings } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender, prefix, mentionedJid, isQuoted } = messageInfo;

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

  const targetUser = isQuoted?.sender || mentionedJid?.[0] || null;

  if (!targetUser) {
    await sock.sendMessage(remoteJid, {
      text: `⚠️ *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ*\n\n> Reply pesan user + \`${prefix}resetwarn\`\n> Atau: \`${prefix}resetwarn @user\``,
    }, { quoted: message });
    return;
  }

  await findGroup(remoteJid);
  const maxWarns = await getMaxWarnings(remoteJid);
  const prevCount = await resetWarnings(remoteJid, targetUser);
  const targetName = targetUser.split("@")[0];

  if (prevCount === "empty" || prevCount === false) {
    await sock.sendMessage(remoteJid, { text: `✅ @${targetName} tidak memiliki warning.`, mentions: [targetUser] }, { quoted: message });
    return;
  }

  await sock.sendMessage(remoteJid, {
    text: `✅ *ᴡᴀʀɴɪɴɢ ᴅɪʀᴇsᴇᴛ*\n\nWarning @${targetName} berhasil direset!\n> Sebelumnya: *${prevCount}/${maxWarns}*\n> Sekarang: *0/${maxWarns}*`,
    mentions: [targetUser],
  }, { quoted: message });
}

export default {
  handle,
  Commands: ["resetwarn", "clearwarn", "hapuswarn", "delwarn"],
  OnlyPremium: false,
  OnlyOwner: false,
};
