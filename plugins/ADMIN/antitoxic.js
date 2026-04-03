import mess from "../../strings.js";
import { findGroup, updateGroup } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";
import { sendMessageWithMention } from "../../lib/utils.js";

export const DEFAULT_TOXIC_WORDS = [
  "anjing", "bangsat", "kontol", "memek", "ngentot", "babi", "tolol",
  "goblok", "idiot", "bodoh", "kampret", "asu", "jancok", "bajingan",
  "keparat", "setan", "iblis", "tai", "brengsek", "sialan",
];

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

  const groupData = await findGroup(remoteJid);
  const args = content ? content.trim().split(/\s+/) : [];
  const subCommand = args[0]?.toLowerCase();

  if (!subCommand) {
    const status = groupData.fitur?.antitoxic ? "✅ ON" : "❌ OFF";
    const toxicCount =
      groupData.toxicWords?.length ?? DEFAULT_TOXIC_WORDS.length;
    const maxWarn = groupData.toxicMaxWarn ?? 3;
    const method = groupData.toxicMethod ?? "kick";

    let txt = `🛡️ *ᴀɴᴛɪᴛᴏxɪᴄ*\n\n`;
    txt += `> Status: *${status}*\n`;
    txt += `> Kata Toxic: *${toxicCount}*\n`;
    txt += `> Max Warn: *${maxWarn}x*\n`;
    txt += `> Metode: *${method}*\n\n`;
    txt += `*Command:*\n`;
    txt += `> \`${prefix}antitoxic on/off\`\n`;
    txt += `> \`${prefix}antitoxic warn <1-10>\`\n`;
    txt += `> \`${prefix}antitoxic metode kick/delete\`\n`;
    txt += `> \`${prefix}addtoxic <kata>\`\n`;
    txt += `> \`${prefix}deltoxic <kata>\`\n`;
    txt += `> \`${prefix}listtoxic\``;

    await sendMessageWithMention(sock, remoteJid, txt, message, senderType);
    return;
  }

  if (subCommand === "on") {
    await updateGroup(remoteJid, { fitur: { antitoxic: true } });
    await sock.sendMessage(
      remoteJid,
      { text: "✅ *Antitoxic diaktifkan*\nBot akan memantau kata-kata kasar di grup ini." },
      { quoted: message }
    );
    return;
  }

  if (subCommand === "off") {
    await updateGroup(remoteJid, { fitur: { antitoxic: false } });
    await sock.sendMessage(
      remoteJid,
      { text: "❌ *Antitoxic dinonaktifkan*" },
      { quoted: message }
    );
    return;
  }

  if (subCommand === "warn") {
    const count = parseInt(args[1]);
    if (!count || count < 1 || count > 10) {
      return sock.sendMessage(
        remoteJid,
        {
          text: `❌ Masukkan angka 1-10\n> Contoh: \`${prefix}antitoxic warn 5\``,
        },
        { quoted: message }
      );
    }
    groupData.toxicMaxWarn = count;
    await sock.sendMessage(
      remoteJid,
      { text: `✅ Max peringatan diubah ke *${count}x*` },
      { quoted: message }
    );
    return;
  }

  if (
    subCommand === "metode" ||
    subCommand === "method" ||
    subCommand === "mode"
  ) {
    const method = args[1]?.toLowerCase();
    if (!method || !["kick", "delete"].includes(method)) {
      return sock.sendMessage(
        remoteJid,
        {
          text: `❌ Pilih metode: *kick* atau *delete*\n> Contoh: \`${prefix}antitoxic metode kick\``,
        },
        { quoted: message }
      );
    }
    groupData.toxicMethod = method;
    await sock.sendMessage(
      remoteJid,
      { text: `✅ Metode antitoxic diubah ke *${method}*` },
      { quoted: message }
    );
    return;
  }

  await sock.sendMessage(
    remoteJid,
    {
      text: `❌ Sub-command tidak dikenal.\n> Ketik \`${prefix}antitoxic\` untuk melihat daftar command.`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ["antitoxic", "toxic", "antitoxik"],
  OnlyPremium: false,
  OnlyOwner: false,
};
