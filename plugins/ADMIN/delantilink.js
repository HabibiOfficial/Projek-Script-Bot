import mess from "../../strings.js";
import { findGroup, removeAntilinkList, getAntilinkList } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender, content, prefix } = messageInfo;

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
    if (list.length === 0) {
      await sock.sendMessage(remoteJid, { text: "📋 Daftar custom antilink kosong!\nGunakan `.addantilink <domain>` untuk menambahkan." }, { quoted: message });
      return;
    }
    let txt = `🔗 *ᴅᴀꜰᴛᴀʀ ᴄᴜsᴛᴏᴍ ᴀɴᴛɪʟɪɴᴋ*\n\n`;
    list.forEach((l, i) => { txt += `> ${i + 1}. \`${l}\`\n`; });
    txt += `\n> Total: *${list.length}* link\n\n`;
    txt += `\`${prefix}delantilink <domain>\` untuk hapus`;
    await sock.sendMessage(remoteJid, { text: txt }, { quoted: message });
    return;
  }

  await findGroup(remoteJid);
  const result = await removeAntilinkList(remoteJid, domain);

  if (result === "notfound") {
    await sock.sendMessage(remoteJid, { text: `⚠️ Link \`${domain}\` tidak ditemukan di daftar antilink!` }, { quoted: message });
    return;
  }

  if (!result) {
    await sock.sendMessage(remoteJid, { text: "❌ Gagal menghapus antilink." }, { quoted: message });
    return;
  }

  const list = await getAntilinkList(remoteJid);
  await sock.sendMessage(remoteJid, {
    text:
      `✅ *ᴀɴᴛɪʟɪɴᴋ ᴅɪʜᴀᴘᴜs*\n\n` +
      `> Link: \`${domain}\`\n` +
      `> Sisa: *${list.length}* custom link`,
  }, { quoted: message });
}

export default {
  handle,
  Commands: ["delantilink", "delalink", "delblocklink", "remantilink"],
  OnlyPremium: false,
  OnlyOwner: false,
};
