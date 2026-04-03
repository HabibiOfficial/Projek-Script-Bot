import mess from "../../strings.js";
import { findGroup } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";
import { DEFAULT_TOXIC_WORDS } from "./antitoxic.js";

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender, content, prefix } = messageInfo;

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

  const word = content?.trim().toLowerCase();
  if (!word) {
    return sock.sendMessage(
      remoteJid,
      {
        text: `❌ Masukkan kata yang ingin dihapus.\n> Contoh: \`${prefix}deltoxic bangsat\``,
      },
      { quoted: message }
    );
  }

  const groupData = await findGroup(remoteJid);
  if (!Array.isArray(groupData.toxicWords)) {
    groupData.toxicWords = [...DEFAULT_TOXIC_WORDS];
  }

  const idx = groupData.toxicWords.indexOf(word);
  if (idx === -1) {
    return sock.sendMessage(
      remoteJid,
      { text: `⚠️ Kata *${word}* tidak ditemukan di daftar toxic grup ini.` },
      { quoted: message }
    );
  }

  groupData.toxicWords.splice(idx, 1);
  await sock.sendMessage(
    remoteJid,
    { text: `✅ Kata *${word}* berhasil dihapus dari daftar toxic.\nSisa: *${groupData.toxicWords.length} kata*` },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ["deltoxic"],
  OnlyPremium: false,
  OnlyOwner: false,
};
