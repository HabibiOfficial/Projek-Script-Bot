import mess from "../../strings.js";
import { getAntilinkList } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";

const DEFAULT_BLOCKED_LINKS = [
  "chat.whatsapp.com",
  "wa.me",
  "bit.ly",
  "t.me",
  "telegram.me",
  "discord.gg",
  "discord.com/invite",
];

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender, prefix } = messageInfo;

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

  const customList = await getAntilinkList(remoteJid);

  let txt = `🔗 *ᴅᴀꜰᴛᴀʀ ᴀɴᴛɪʟɪɴᴋ*\n\n`;

  txt += `╭┈┈⬡「 📌 *ᴅᴇꜰᴀᴜʟᴛ* 」\n`;
  DEFAULT_BLOCKED_LINKS.forEach((l, i) => {
    txt += `┃ ${i + 1}. \`${l}\`\n`;
  });
  txt += `╰┈┈┈┈┈┈┈┈⬡\n\n`;

  if (customList.length > 0) {
    txt += `╭┈┈⬡「 ➕ *ᴄᴜsᴛᴏᴍ* 」\n`;
    customList.forEach((l, i) => {
      txt += `┃ ${i + 1}. \`${l}\`\n`;
    });
    txt += `╰┈┈┈┈┈┈┈┈⬡\n\n`;
  } else {
    txt += `_Belum ada custom antilink_\n\n`;
  }

  txt += `> Default: *${DEFAULT_BLOCKED_LINKS.length}* link\n`;
  txt += `> Custom: *${customList.length}* link\n\n`;
  txt += `\`${prefix}addantilink <domain>\` untuk tambah\n`;
  txt += `\`${prefix}delantilink <domain>\` untuk hapus`;

  await sock.sendMessage(remoteJid, { text: txt }, { quoted: message });
}

export default {
  handle,
  Commands: ["listantilink", "antilinklist", "cekantilink"],
  OnlyPremium: false,
  OnlyOwner: false,
  DEFAULT_BLOCKED_LINKS,
};
