/**
 * tebakdrakor.js
 * Game "Tebak Drakor" — tebak judul drama Korea dari gambar posternya.
 * Data: database/gamedata/tebakdrakor.json (37 drakor)
 */

import { createRequire } from 'module';
import fetch from 'node-fetch';
import { startGame, endGame, isPlaying, buildHint } from '../../lib/gameHelper.js';
import { logWithTime } from '../../lib/utils.js';

const require = createRequire(import.meta.url);
const SOAL = require('../../database/gamedata/tebakdrakor.json');

const WAKTU = 90;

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
  const { img, jawaban, deskripsi } = item;

  // Fetch image buffer
  let imgBuffer;
  try {
    const res = await fetch(img);
    if (!res.ok) throw new Error('Image fetch failed');
    imgBuffer = Buffer.from(await res.arrayBuffer());
  } catch (err) {
    return await sock.sendMessage(
      remoteJid,
      { text: `❌ Gagal memuat gambar drakor. Coba lagi!\n${err.message}` },
      { quoted: message }
    );
  }

  const timer = setTimeout(async () => {
    if (!isPlaying(remoteJid)) return;
    endGame(remoteJid);
    await sock.sendMessage(
      remoteJid,
      { text: `⏰ *Waktu habis!*\nDrakornya adalah: *${jawaban}*\n\n📖 ${deskripsi}` },
      { quoted: message }
    );
  }, WAKTU * 1000);

  startGame(remoteJid, 'tebakdrakor', {
    answer: jawaban,
    timer,
    tolerance: 3,
    winMessage: `✅ *Benar, @name!*\nDrakornya adalah: *@answer* 🎬\n\n📖 ${deskripsi}`,
  });

  logWithTime('TebakDrakor', `Jawaban: ${jawaban}`);

  const hint = buildHint(jawaban, 2);
  await sock.sendMessage(
    remoteJid,
    {
      image: imgBuffer,
      caption:
        `🎬 *GAME: TEBAK DRAKOR*\n\n` +
        `💡 *Hint:* ${hint}\n` +
        `⏳ Waktu: ${WAKTU} detik\n\n` +
        `_Drama Korea apa ini? Ketik jawabanmu!_`,
    },
    { quoted: message }
  );
}

export default {
  handle,
  Commands: ['tebakdrakor', 'drakor'],
  OnlyPremium: false,
  OnlyOwner: false,
};
