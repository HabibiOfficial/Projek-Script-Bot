/**
 * susunkata.js
 * Game "Susun Kata" — susun huruf-huruf acak menjadi kata yang benar.
 * Data: database/gamedata/susunkata.json (356 soal)
 */

import { createRequire } from 'module';
import { startGame, endGame, isPlaying, buildHint } from '../../lib/gameHelper.js';
import { logWithTime } from '../../lib/utils.js';

const require = createRequire(import.meta.url);
const SOAL = require('../../database/gamedata/susunkata.json');

const WAKTU = 60;

async function handle(sock, messageInfo) {
  const { remoteJid, message } = messageInfo;

  if (isPlaying(remoteJid)) {
    return await sock.sendMessage(
      remoteJid,
      { text: '⚠️ Masih ada game yang berlangsung! Jawab dulu pertanyaan sebelumnya.' },
      { quoted: message }
    );
  }

  const item = SOAL[Math.floor(Math.random() * SOAL.length)];
  const { soal, jawaban, tipe } = item;

  const timer = setTimeout(async () => {
    if (!isPlaying(remoteJid)) return;
    endGame(remoteJid);
    await sock.sendMessage(
      remoteJid,
      { text: `⏰ *Waktu habis!*\nJawaban yang benar adalah: *${jawaban}*` },
      { quoted: message }
    );
  }, WAKTU * 1000);

  startGame(remoteJid, 'susunkata', {
    answer: jawaban,
    timer,
    tolerance: 1,
    winMessage: `✅ *Benar, @name!*\nJawabannya adalah: *@answer* 🎊`,
  });

  logWithTime('SusunKata', `Jawaban: ${jawaban}`);

  await sock.sendMessage(
    remoteJid,
    {
      text:
        `🔤 *GAME: SUSUN KATA*\n\n` +
        `📂 Kategori: *${tipe || 'Umum'}*\n` +
        `🔀 Huruf acak: *${soal}*\n\n` +
        `⏳ Waktu: ${WAKTU} detik\n\n` +
        `_Susun huruf-huruf di atas menjadi kata yang benar!_`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['susunkata', 'susun'],
  OnlyPremium: false,
  OnlyOwner: false,
};
