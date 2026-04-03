/**
 * saldo.js
 * Cek saldo / coin milik sendiri atau mention orang lain.
 */

import { findUser, isUserRegistered } from '../../lib/users.js';

async function handle(sock, messageInfo) {
  const { remoteJid, message, sender, pushName, mentionedJid } = messageInfo;

  // Jika ada mention, cek saldo orang yang di-mention
  const targetJid = (mentionedJid && mentionedJid[0]) || sender;
  const isOther = targetJid !== sender;

  if (!isUserRegistered(targetJid)) {
    return await sock.sendMessage(
      remoteJid,
      {
        text: isOther
          ? '⚠️ Pengguna yang di-mention belum terdaftar.'
          : '⚠️ Kamu belum terdaftar! Ketik *.daftar* terlebih dahulu.',
      },
      { quoted: message }
    );
  }

  const userData = await findUser(targetJid);
  if (!userData) {
    return await sock.sendMessage(
      remoteJid,
      { text: '⚠️ Data pengguna tidak ditemukan.' },
      { quoted: message }
    );
  }

  const [, data] = userData;
  const money = data.money || 0;
  const name = isOther ? (targetJid.split('@')[0]) : (pushName || sender.split('@')[0]);

  await sock.sendMessage(
    remoteJid,
    {
      text:
        `💰 *CEK SALDO*\n\n` +
        `👤 Pengguna: *${name}*\n` +
        `🪙 Saldo: *${money} coin*`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['saldo', 'balance', 'coin', 'money'],
  OnlyPremium: false,
  OnlyOwner: false,
};
