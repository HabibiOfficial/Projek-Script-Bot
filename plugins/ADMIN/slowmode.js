import mess from "../../strings.js";
import { findGroup, setSlowmode, getSlowmode } from "../../lib/group.js";
import { getGroupMetadata } from "../../lib/cache.js";

const PRESETS = {
  santai: 10,
  normal: 30,
  ketat: 60,
  superketat: 120,
  max: 300,
};

async function handle(sock, messageInfo) {
  const { remoteJid, isGroup, message, sender, content, prefix } = messageInfo;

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
  const args = content?.trim().split(/\s+/) || [];
  const subCmd = args[0]?.toLowerCase();
  const sm = await getSlowmode(remoteJid);

  if (!subCmd || subCmd === "status") {
    const presetList = Object.entries(PRESETS).map(([name, sec]) => `  \`${prefix}slowmode ${name}\` — ${sec}s`).join("\n");
    await sock.sendMessage(remoteJid, {
      text:
        `🐢 *sʟᴏᴡᴍᴏᴅᴇ*\n\n` +
        `Status: ${sm?.enabled ? `✅ ON (${sm.delay}s)` : "❌ OFF"}\n` +
        `Mode: *${sm?.mode || "all"}*\n\n` +
        `*Penggunaan:*\n` +
        `\`${prefix}slowmode on 30\` — semua pesan\n` +
        `\`${prefix}slowmode onlycommand 30\` — command only\n` +
        `\`${prefix}slowmode off\` — nonaktifkan\n\n` +
        `*Preset:*\n${presetList}\n\n` +
        `_Admin tidak terpengaruh slowmode_`,
    }, { quoted: message });
    return;
  }

  if (subCmd === "off") {
    await setSlowmode(remoteJid, { enabled: false });
    await sock.sendMessage(remoteJid, { text: "✅ Slowmode *dinonaktifkan*" }, { quoted: message });
    return;
  }

  let mode = "all";
  let delay;

  if (subCmd === "onlycommand" || subCmd === "oc") {
    mode = "onlycommand";
    delay = PRESETS[args[1]] || parseInt(args[1]) || 30;
  } else if (subCmd === "on" || subCmd === "set") {
    delay = PRESETS[args[1]] || parseInt(args[1]) || 30;
  } else if (PRESETS[subCmd]) {
    delay = PRESETS[subCmd];
    mode = args[1]?.toLowerCase() === "onlycommand" || args[1]?.toLowerCase() === "oc" ? "onlycommand" : "all";
  } else {
    delay = parseInt(subCmd);
    if (isNaN(delay)) {
      await sock.sendMessage(remoteJid, { text: `❌ Gunakan \`${prefix}slowmode on 30\` atau \`${prefix}slowmode onlycommand 30\`` }, { quoted: message });
      return;
    }
  }

  if (delay < 5 || delay > 600) {
    await sock.sendMessage(remoteJid, { text: "❌ Delay harus antara 5–600 detik" }, { quoted: message });
    return;
  }

  await setSlowmode(remoteJid, { enabled: true, delay, mode });

  const presetName = Object.entries(PRESETS).find(([, v]) => v === delay)?.[0];
  const label = presetName ? ` (${presetName})` : "";
  const modeDesc = mode === "onlycommand" ? "Hanya command yang di-delay, chat biasa bebas" : "Semua pesan dibatasi delay";

  await sock.sendMessage(remoteJid, {
    text:
      `✅ *Slowmode aktif*\n\n` +
      `> Delay: *${delay} detik*${label}\n` +
      `> Mode: *${mode}*\n` +
      `> ${modeDesc}\n\n` +
      `_Admin tidak terpengaruh_`,
  }, { quoted: message });
}

export default {
  handle,
  Commands: ["slowmode", "slow", "setslowmode"],
  OnlyPremium: false,
  OnlyOwner: false,
};
