/**
 * siapakahaku.js
 * Game "Siapakah Aku?" — tebak benda/tokoh dari deskripsi "Aku adalah...".
 * Data: database/gamedata/siapakahaku.json (268 soal)
 */

import { createRequire } from 'module';
import { startGame, endGame, isPlaying, buildHint } from '../../lib/gameHelper.js';
import { logWithTime } from '../../lib/utils.js';

const require = createRequire(import.meta.url);
const SOAL = require('../../database/gamedata/siapakahaku.json');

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
      { text: `⏰ *Waktu habis!*\nAku adalah: *${jawaban}*` },
      { quoted: message }
    );
  }, WAKTU * 1000);

  startGame(remoteJid, 'siapakahaku', {
    answer: jawaban,
    timer,
    tolerance: jawaban.length <= 5 ? 1 : 2,
    winMessage: `✅ *Benar, @name!*\nAku adalah: *@answer* 🎯`,
  });

  logWithTime('SiapakahAku', `Jawaban: ${jawaban}`);

  const hint = buildHint(jawaban, 1);
  await sock.sendMessage(
    remoteJid,
    {
      text:
        `🎭 *GAME: SIAPAKAH AKU?*\n\n` +
        `${soal}\n\n` +
        `💡 *Hint:* ${hint}\n` +
        `⏳ Waktu: ${WAKTU} detik\n\n` +
        `_Siapakah atau apakah aku?_`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['siapakahaku', 'siapa'],
  OnlyPremium: false,
  OnlyOwner: false,
};
