/**
 * daily.js
 * Klaim reward harian — bisa diklaim 1x per hari (24 jam).
 */

import { findUser, updateUser, isUserRegistered } from '../../lib/users.js';

const REWARD_MIN = 500;
const REWARD_MAX = 1500;
const COOLDOWN_MS = 24 * 60 * 60 * 1000;

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function formatMs(ms) {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return `${h} jam ${m} menit`;
}

async function handle(sock, messageInfo) {
  const { remoteJid, message, sender } = messageInfo;

  if (!isUserRegistered(sender)) {
    return await sock.sendMessage(
      remoteJid,
      { text: '⚠️ Kamu belum terdaftar! Ketik *.daftar* terlebih dahulu.' },
      { quoted: message }
    );
  }

  const userData = await findUser(sender);
  if (!userData) {
    return await sock.sendMessage(
      remoteJid,
      { text: '⚠️ Data pengguna tidak ditemukan.' },
      { quoted: message }
    );
  }

  const [, data] = userData;
  const now = Date.now();
  const lastDaily = data.lastDaily || 0;
  const elapsed = now - lastDaily;

  if (elapsed < COOLDOWN_MS) {
    const remaining = COOLDOWN_MS - elapsed;
    return await sock.sendMessage(
      remoteJid,
      {
        text:
          `⏳ *Daily Reward*\n\n` +
          `Kamu sudah klaim hari ini!\n` +
          `⏱ Sisa cooldown: *${formatMs(remaining)}*`,
      },
      { quoted: message }
    );
  }

  const reward = randomInt(REWARD_MIN, REWARD_MAX);
  const newMoney = (data.money || 0) + reward;

  await updateUser(sender, { money: newMoney, lastDaily: now });

  await sock.sendMessage(
    remoteJid,
    {
      text:
        `🎁 *Daily Reward*\n\n` +
        `✅ Kamu mendapatkan: *${reward} coin*\n` +
        `💰 Total saldo: *${newMoney} coin*\n\n` +
        `_Kembali lagi besok untuk reward berikutnya!_`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['daily', 'reward'],
  OnlyPremium: false,
  OnlyOwner: false,
};
