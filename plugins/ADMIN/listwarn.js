import mess from "../../strings.js";
import { findGroup, getWarnings, getMaxWarnings } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";

function formatDate(ts) {
  return new Date(ts).toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" });
}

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

  await findGroup(remoteJid);
  const maxWarns = await getMaxWarnings(remoteJid);
  const targetUser = isQuoted?.sender || mentionedJid?.[0] || null;

  if (targetUser) {
    const userWarnings = await getWarnings(remoteJid, targetUser);
    const targetName = targetUser.split("@")[0];

    if (userWarnings.length === 0) {
      await sock.sendMessage(remoteJid, { text: `✅ @${targetName} tidak memiliki warning.`, mentions: [targetUser] }, { quoted: message });
      return;
    }

    let txt = `⚠️ *ᴡᴀʀɴɪɴɢ @${targetName}*\n\n> Total: *${userWarnings.length}/${maxWarns}*\n\n`;
    userWarnings.forEach((w, i) => {
      txt += `*${i + 1}.* ${w.reason}\n   └ _${formatDate(w.time)}_\n`;
    });

    await sock.sendMessage(remoteJid, { text: txt, mentions: [targetUser] }, { quoted: message });
  } else {
    const allWarnings = await getWarnings(remoteJid);
    const usersWithWarnings = Object.keys(allWarnings).filter((u) => allWarnings[u]?.length > 0);

    if (usersWithWarnings.length === 0) {
      await sock.sendMessage(remoteJid, { text: "✅ Tidak ada member dengan warning di grup ini." }, { quoted: message });
      return;
    }

    let txt = `⚠️ *ᴅᴀꜰᴛᴀʀ ᴡᴀʀɴɪɴɢ*\n\n`;
    usersWithWarnings.forEach((user, i) => {
      txt += `*${i + 1}.* @${user.split("@")[0]} — *${allWarnings[user].length}/${maxWarns}*\n`;
    });
    txt += `\n> Ketik \`${prefix}listwarn @user\` untuk detail`;

    await sock.sendMessage(remoteJid, { text: txt, mentions: usersWithWarnings }, { quoted: message });
  }
}

export default {
  handle,
  Commands: ["listwarn", "warnings", "cekwarn", "warnlist"],
  OnlyPremium: false,
  OnlyOwner: false,
};
