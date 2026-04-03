import mess from "../../strings.js";
import { findGroup, addAntilinkList, getAntilinkList } from "../../lib/group.js";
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

  const domain = content?.trim()?.toLowerCase();

  if (!domain) {
    const list = await getAntilinkList(remoteJid);
    const txt =
      `🔗 *ᴀᴅᴅ ᴀɴᴛɪʟɪɴᴋ*\n\n` +
      `> Masukkan domain/pattern link yang ingin diblokir\n\n` +
      `*Contoh:*\n` +
      `> \`${prefix}addantilink tiktok.com\`\n` +
      `> \`${prefix}addantilink instagram.com\`\n` +
      `> \`${prefix}addantilink discord.gg\`\n\n` +
      `> Total custom: *${list.length}* link\n` +
      `> Ketik \`${prefix}listantilink\` untuk melihat daftar`;
    await sock.sendMessage(remoteJid, { text: txt }, { quoted: message });
    return;
  }

  await findGroup(remoteJid);
  const result = await addAntilinkList(remoteJid, domain);

  if (result === "exists") {
    await sock.sendMessage(remoteJid, { text: `⚠️ Link \`${domain}\` sudah ada di daftar antilink!` }, { quoted: message });
    return;
  }

  if (!result) {
    await sock.sendMessage(remoteJid, { text: "❌ Gagal menambahkan antilink." }, { quoted: message });
    return;
  }

  const list = await getAntilinkList(remoteJid);
  await sock.sendMessage(remoteJid, {
    text:
      `✅ *ᴀɴᴛɪʟɪɴᴋ ᴅɪᴛᴀᴍʙᴀʜ*\n\n` +
      `> Link: \`${domain}\`\n` +
      `> Total: *${list.length}* custom link\n\n` +
      `> Pesan yang mengandung link ini akan dihapus otomatis\n` +
      `> Ketik \`${prefix}listantilink\` untuk melihat daftar`,
  }, { quoted: message });
}

export default {
  handle,
  Commands: ["addantilink", "addalink", "addblocklink"],
  OnlyPremium: false,
  OnlyOwner: false,
};
