/**
 * tebakprofesi.js
 * Game "Tebak Profesi" — tebak nama profesi dari deskripsi pekerjaannya.
 * Data: database/gamedata/tebakprofesi.json (30 profesi)
 */

import { createRequire } from 'module';
import { startGame, endGame, isPlaying, buildHint } from '../../lib/gameHelper.js';
import { logWithTime } from '../../lib/utils.js';

const require = createRequire(import.meta.url);
const SOAL = require('../../database/gamedata/tebakprofesi.json');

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
  const { soal, jawaban } = item;

  const timer = setTimeout(async () => {
    if (!isPlaying(remoteJid)) return;
    endGame(remoteJid);
    await sock.sendMessage(
      remoteJid,
      { text: `⏰ *Waktu habis!*\nJawaban yang benar adalah: *${jawaban}*` },
      { quoted: message }
    );
  }, WAKTU * 1000);

  startGame(remoteJid, 'tebakprofesi', {
    answer: jawaban,
    timer,
    tolerance: 2,
    winMessage: `✅ *Benar, @name!*\nProfesinya adalah: *@answer* 👔`,
  });

  logWithTime('TebakProfesi', `Jawaban: ${jawaban}`);

  const hint = buildHint(jawaban, 1);
  await sock.sendMessage(
    remoteJid,
    {
      text:
        `👔 *GAME: TEBAK PROFESI*\n\n` +
        `📋 *Deskripsi:*\n${soal}\n\n` +
        `💡 *Hint:* ${hint}\n` +
        `⏳ Waktu: ${WAKTU} detik\n\n` +
        `_Ketik nama profesinya!_`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['tebakprofesi', 'profesi'],
  OnlyPremium: false,
  OnlyOwner: false,
};
