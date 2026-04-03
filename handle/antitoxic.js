import { findGroup } from "../lib/group.js";
import { DEFAULT_TOXIC_WORDS } from "../plugins/ADMIN/antitoxic.js";

function isToxic(text, toxicList) {
  if (!text || typeof text !== "string") return { toxic: false, word: null };

  const lowerText = text.toLowerCase().trim();
  if (!lowerText) return { toxic: false, word: null };

  const words =
    toxicList && toxicList.length > 0 ? toxicList : DEFAULT_TOXIC_WORDS;

  for (const word of words) {
    if (!word) continue;
    const lowerWord = word.toLowerCase().trim();
    if (!lowerWord) continue;

    const escapedWord = lowerWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(
      `(^|\\s|[^a-zA-Z0-9])${escapedWord}($|\\s|[^a-zA-Z0-9])`,
      "i"
    );

    if (regex.test(lowerText)) {
      return { toxic: true, word: lowerWord };
    }
  }

  return { toxic: false, word: null };
}

async function process(sock, messageInfo) {
  const { remoteJid, isGroup, sender, fullText, message } = messageInfo;

  if (!isGroup || !fullText) return true;

  try {
    const groupData = await findGroup(remoteJid);
    if (!groupData?.fitur?.antitoxic) return true;

    const toxicList = Array.isArray(groupData.toxicWords)
      ? groupData.toxicWords
      : DEFAULT_TOXIC_WORDS;

    const { toxic, word } = isToxic(fullText, toxicList);
    if (!toxic) return true;

    const maxWarn = groupData.toxicMaxWarn ?? 3;
    const method = groupData.toxicMethod ?? "kick";

    if (!groupData.toxicWarns) groupData.toxicWarns = {};
    const prevWarn = groupData.toxicWarns[sender] ?? 0;
    const warnCount = prevWarn + 1;
    groupData.toxicWarns[sender] = warnCount;

    try {
      await sock.sendMessage(remoteJid, { delete: message.key });
    } catch {}

    const senderTag = sender.split("@")[0];

    if (warnCount >= maxWarn) {
      if (method === "kick") {
        try {
          await sock.groupParticipantsUpdate(remoteJid, [sender], "remove");
        } catch {}
      }

      groupData.toxicWarns[sender] = 0;

      await sock.sendMessage(remoteJid, {
        text:
          `🚫 @${senderTag} di-${method} karena berkata kasar (${warnCount}/${maxWarn}).\n` +
          `_Kata terdeteksi: *${word}*_`,
        mentions: [sender],
      });
    } else {
      await sock.sendMessage(remoteJid, {
        text:
          `⚠️ @${senderTag} berkata kasar!\n` +
          `_Kata terdeteksi: *${word}*_\n` +
          `> Peringatan ke-*${warnCount}* dari *${maxWarn}*. Pelanggaran berikutnya akan di-${method}.`,
        mentions: [sender],
      });
    }

    return false;
  } catch (error) {
    console.error("Error dalam antitoxic handler:", error.message);
    return true;
  }
}

export default {
  name: "Antitoxic",
  priority: 6,
  process,
};
