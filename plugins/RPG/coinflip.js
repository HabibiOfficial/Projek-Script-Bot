/**
 * coinflip.js
 * Lempar koin — tebak heads atau tails, taruhkan coin.
 * Penggunaan: .coinflip heads 100  atau  .coinflip tails 500
 */

import { findUser, updateUser, isUserRegistered } from '../../lib/users.js';

async function handle(sock, messageInfo) {
  const { remoteJid, message, sender, content } = messageInfo;

  if (!isUserRegistered(sender)) {
    return await sock.sendMessage(
      remoteJid,
      { text: '⚠️ Kamu belum terdaftar! Ketik *.daftar* terlebih dahulu.' },
      { quoted: message }
    );
  }

  const args = content.trim().toLowerCase().split(/\s+/);
  const pilihan = args[0]; // heads / tails / angka / gambar
  const taruhan = parseInt(args[1]);

  const validChoices = ['heads', 'tails', 'angka', 'gambar'];
  if (!validChoices.includes(pilihan) || isNaN(taruhan) || taruhan < 10) {
    return await sock.sendMessage(
      remoteJid,
      {
        text:
          `⚠️ *Format salah!*\n\n` +
          `Penggunaan: *.coinflip <pilihan> <jumlah>*\n\n` +
          `Pilihan: *heads* (angka) / *tails* (gambar)\n` +
          `Contoh: *.coinflip heads 200*\n\n` +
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

  // Flip!
  const result = Math.random() < 0.5 ? 'heads' : 'tails';
  const resultEmoji = result === 'heads' ? '🔵' : '🟡';
  const resultLabel = result === 'heads' ? 'Angka (Heads)' : 'Gambar (Tails)';

  const pilihanNorm = pilihan === 'angka' ? 'heads' : pilihan === 'gambar' ? 'tails' : pilihan;
  const menang = pilihanNorm === result;
  const newMoney = menang ? money + taruhan : money - taruhan;

  await updateUser(sender, { money: newMoney });

  await sock.sendMessage(
    remoteJid,
    {
      text:
        `🪙 *COIN FLIP*\n\n` +
        `${resultEmoji} Hasil: *${resultLabel}*\n\n` +
        `${menang ? '✅ *MENANG!*' : '❌ *KALAH!*'}\n` +
        `${menang ? `+${taruhan}` : `-${taruhan}`} coin\n\n` +
        `💰 Saldo sekarang: *${newMoney} coin*`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['coinflip', 'flip'],
  OnlyPremium: false,
  OnlyOwner: false,
};
