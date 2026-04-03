/**
 * slot.js
 * Mesin slot sederhana — taruh coin, putar slot, coba raih jackpot!
 * Penggunaan: .slot 100
 */

import { findUser, updateUser, isUserRegistered } from '../../lib/users.js';

const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣'];

const PRIZES = {
  '💎💎💎': 50,   // jackpot: 50x
  '7️⃣7️⃣7️⃣': 20,    // 20x
  '⭐⭐⭐': 10,    // 10x
  THREE_SAME: 5,    // 5x any triple
  TWO_SAME: 0,      // lose
  NONE: 0,
};

function spin() {
  return Array.from({ length: 3 }, () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
}

function getMultiplier(reels) {
  const [a, b, c] = reels;
  const line = reels.join('');
  if (line === '💎💎💎') return { mult: 50, label: '💎 JACKPOT DIAMOND! 💎' };
  if (line === '7️⃣7️⃣7️⃣') return { mult: 20, label: '🎰 LUCKY SEVEN!' };
  if (line === '⭐⭐⭐') return { mult: 10, label: '⭐ TRIPLE STAR!' };
  if (a === b && b === c) return { mult: 5, label: '🎊 TRIPLE!' };
  if (a === b || b === c || a === c) return { mult: 1.5, label: '✨ PAIR!' };
  return { mult: 0, label: '💨 Tidak ada kombinasi' };
}

async function handle(sock, messageInfo) {
  const { remoteJid, message, sender, content } = messageInfo;

  if (!isUserRegistered(sender)) {
    return await sock.sendMessage(
      remoteJid,
      { text: '⚠️ Kamu belum terdaftar! Ketik *.daftar* terlebih dahulu.' },
      { quoted: message }
    );
  }

  const taruhan = parseInt(content.trim());
  if (isNaN(taruhan) || taruhan < 10) {
    return await sock.sendMessage(
      remoteJid,
      {
        text:
          `⚠️ *Format salah!*\n\n` +
          `Penggunaan: *.slot <jumlah>*\n` +
          `Contoh: *.slot 200*\n\n` +
          `Taruhan minimal: *10 coin*`,
      },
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
  const money = data.money || 0;

  if (money < taruhan) {
    return await sock.sendMessage(
      remoteJid,
      {
        text: `❌ Saldo tidak cukup!\n\n💰 Saldo kamu: *${money} coin*\n🎯 Taruhan: *${taruhan} coin*`,
      },
      { quoted: message }
    );
  }

  // Spin the reels
  const reels = spin();
  const { mult, label } = getMultiplier(reels);

  let winAmount = 0;
  let newMoney;
  if (mult > 0) {
    winAmount = Math.floor(taruhan * mult);
    newMoney = money - taruhan + winAmount;
  } else {
    newMoney = money - taruhan;
  }

  await updateUser(sender, { money: newMoney });

  const reelDisplay = `┃ ${reels[0]} ${reels[1]} ${reels[2]} ┃`;

  await sock.sendMessage(
    remoteJid,
    {
      text:
        `🎰 *MESIN SLOT*\n\n` +
        `╔═══════════╗\n` +
        `${reelDisplay}\n` +
        `╚═══════════╝\n\n` +
        `${label}\n\n` +
        `${mult > 0
          ? `✅ *Menang!* +${winAmount} coin (${mult}x)`
          : `❌ *Kalah!* -${taruhan} coin`}\n\n` +
        `💰 Saldo sekarang: *${newMoney} coin*`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['slot', 'slots'],
  OnlyPremium: false,
  OnlyOwner: false,
};
