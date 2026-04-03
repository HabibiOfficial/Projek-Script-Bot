/**
 * asahotak.js
 * Game "Apa Sih Artinya?" — tebak arti kata/frasa dari deskripsi singkat.
 * Data: database/gamedata/asahotak.json (228 soal)
 */

import { createRequire } from 'module';
import { startGame, endGame, isPlaying, buildHint } from '../../lib/gameHelper.js';
import { logWithTime } from '../../lib/utils.js';

const require = createRequire(import.meta.url);
const SOAL = require('../../database/gamedata/asahotak.json');

const WAKTU = 60;

async function handle(sock, messageInfo) {
  const { remoteJid, message, sender, pushName } = messageInfo;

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

  startGame(remoteJid, 'asahotak', {
    answer: jawaban,
    timer,
    tolerance: jawaban.length <= 5 ? 1 : 2,
    winMessage: `✅ *Benar, @name!*\nJawabannya adalah: *@answer* 🎉`,
  });

  logWithTime('Asahotak', `Jawaban: ${jawaban}`);

  const hint = buildHint(jawaban, 1);
  await sock.sendMessage(
    remoteJid,
    {
      text:
        `🧠 *GAME: APA SIH ARTINYA?*\n\n` +
        `📝 *Soal:*\n${soal}\n\n` +
        `💡 *Hint:* ${hint}\n` +
        `⏳ Waktu: ${WAKTU} detik\n\n` +
        `_Ketik jawabanmu langsung!_`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['asahotak', 'asa'],
  OnlyPremium: false,
  OnlyOwner: false,
};
