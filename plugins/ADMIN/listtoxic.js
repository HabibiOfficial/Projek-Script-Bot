import mess from "../../strings.js";
import { findGroup } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";
import { DEFAULT_TOXIC_WORDS } from "./antitoxic.js";

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender } = messageInfo;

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

  const groupData = await findGroup(remoteJid);
  const words = Array.isArray(groupData.toxicWords)
    ? groupData.toxicWords
    : DEFAULT_TOXIC_WORDS;
  const isCustom = Array.isArray(groupData.toxicWords);

  let txt = `📋 *ʟɪsᴛ ᴋᴀᴛᴀ ᴛᴏxɪᴄ*\n`;
  txt += `> ${isCustom ? "Custom (dimodifikasi admin)" : "Default (sistem)"}\n`;
  txt += `> Total: *${words.length} kata*\n\n`;
  txt += words.map((w, i) => `${i + 1}. ${w}`).join("\n");

  await sock.sendMessage(remoteJid, { text: txt }, { quoted: message });
}

export default {
  handle,
  Commands: ["listtoxic", "cektoxic"],
  OnlyPremium: false,
  OnlyOwner: false,
};
