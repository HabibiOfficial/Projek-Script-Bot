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
        text: `❌ Masukkan kata yang ingin ditambahkan.\n> Contoh: \`${prefix}addtoxic bangsat\``,
      },
      { quoted: message }
    );
  }

  const groupData = await findGroup(remoteJid);
  if (!Array.isArray(groupData.toxicWords)) {
    groupData.toxicWords = [...DEFAULT_TOXIC_WORDS];
  }

  if (groupData.toxicWords.includes(word)) {
    return sock.sendMessage(
      remoteJid,
      { text: `⚠️ Kata *${word}* sudah ada di daftar toxic.` },
      { quoted: message }
    );
  }

  groupData.toxicWords.push(word);
  await sock.sendMessage(
    remoteJid,
    { text: `✅ Kata *${word}* berhasil ditambahkan ke daftar toxic.\nTotal: *${groupData.toxicWords.length} kata*` },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ["addtoxic"],
  OnlyPremium: false,
  OnlyOwner: false,
};
