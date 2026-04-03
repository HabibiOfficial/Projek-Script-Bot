/**
 * tebakkimia.js
 * Game "Tebak Kimia" — tebak nama unsur kimia dari lambang elemennya.
 * Data: database/gamedata/tebakkimia.json (125 unsur)
 */

import { createRequire } from 'module';
import { startGame, endGame, isPlaying, buildHint } from '../../lib/gameHelper.js';
import { logWithTime } from '../../lib/utils.js';

const require = createRequire(import.meta.url);
const SOAL = require('../../database/gamedata/tebakkimia.json');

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
  const { unsur, lambang } = item;

  const timer = setTimeout(async () => {
    if (!isPlaying(remoteJid)) return;
    endGame(remoteJid);
    await sock.sendMessage(
      remoteJid,
      { text: `⏰ *Waktu habis!*\nLambang *${lambang}* adalah: *${unsur}*` },
      { quoted: message }
    );
  }, WAKTU * 1000);

  startGame(remoteJid, 'tebakkimia', {
    answer: unsur,
    timer,
    tolerance: unsur.length <= 5 ? 1 : 2,
    winMessage: `✅ *Benar, @name!*\nLambang ${lambang} = *@answer* ⚗️`,
  });

  logWithTime('TebakKimia', `Lambang: ${lambang} | Jawaban: ${unsur}`);

  const hint = buildHint(unsur, 1);
  await sock.sendMessage(
    remoteJid,
    {
      text:
        `⚗️ *GAME: TEBAK KIMIA*\n\n` +
        `🔬 Apa nama unsur dengan lambang:\n\n` +
        `      *[ ${lambang} ]*\n\n` +
        `💡 *Hint:* ${hint}\n` +
        `⏳ Waktu: ${WAKTU} detik\n\n` +
        `_Ketik nama unsurnya!_`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['tebakkimia', 'kimia'],
  OnlyPremium: false,
  OnlyOwner: false,
};
