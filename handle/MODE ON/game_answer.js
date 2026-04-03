/**
 * game_answer.js
 * Pre-processor handler — detects answers & give-up for new HABIBI games.
 * Runs on EVERY incoming message (before plugin loop).
 * Returns false (stop processing) when a game answer is handled.
 */

import { getSession, endGame, isPlaying, isCorrect } from '../../lib/gameHelper.js';
import { findUser, updateUser } from '../../lib/users.js';

const HADIAH_DEFAULT = 10; // coin reward untuk jawaban benar

async function process(sock, messageInfo) {
  const { remoteJid, message, sender, pushName, fullText, prefix } = messageInfo;

  // Only intercept non-command messages (no prefix = plain reply)
  if (prefix) return true;

  // No active game in this chat → pass through
  if (!isPlaying(remoteJid)) return true;

  const session = getSession(remoteJid);
  if (!session || !session.answer) return true;

  const guess = fullText.trim().toLowerCase();
  if (!guess) return true;

  // --- NYERAH (give up) ---
  if (guess === 'nyerah' || guess === 'skip' || guess === 'lewat') {
    const jawaban = session.answer;
    endGame(remoteJid);
    await sock.sendMessage(
      remoteJid,
      {
        text:
          `🏳️ *Menyerah!*\nJawaban yang benar adalah: *${jawaban}*\n\n` +
          `_Ketik perintah game lagi untuk bermain!_`,
      },
      { quoted: message }
    );
    return false;
  }

  // --- CORRECT ANSWER CHECK ---
  if (isCorrect(guess, session.answer, session.tolerance ?? 2)) {
    const hadiah = session.hadiah ?? HADIAH_DEFAULT;
    endGame(remoteJid);

    // Give money reward
    try {
      const userData = await findUser(sender);
      if (userData) {
        const [, data] = userData;
        const newMoney = (data.money || 0) + hadiah;
        await updateUser(sender, { money: newMoney });
      }
    } catch (_) {}

    const name = pushName || sender.split('@')[0];
    const winMsg = session.winMessage
      ? session.winMessage.replace('@name', name).replace('@answer', session.answer)
      : `✅ *Benar, ${name}!*\nJawabannya: *${session.answer}*`;

    await sock.sendMessage(
      remoteJid,
      { text: `${winMsg}\n\n🪙 +${hadiah} coin` },
      { quoted: message }
    );
    return false;
  }

  // ❌ Wrong — silently pass through (don't spam the chat)
  return true;
}

export default {
  name: 'GameAnswer',
  priority: 5,
  process,
};
