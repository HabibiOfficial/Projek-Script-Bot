/**
 * gameHelper.js
 * Unified game session manager for new HABIBI STORE games.
 * Uses a Map to store active sessions per chat (remoteJid).
 * Supports levenshtein distance for fuzzy answer matching.
 */

const activeSessions = new Map();

/**
 * Start a new game session.
 * @param {string} remoteJid
 * @param {string} gameId  - e.g. 'asahotak', 'susunkata'
 * @param {object} data    - { answer, timer, extra... }
 */
function startGame(remoteJid, gameId, data) {
  activeSessions.set(remoteJid, { gameId, ...data });
}

/**
 * End the game session (clear timer too).
 * @param {string} remoteJid
 */
function endGame(remoteJid) {
  const session = activeSessions.get(remoteJid);
  if (session && session.timer) clearTimeout(session.timer);
  activeSessions.delete(remoteJid);
}

/**
 * Get the active session for a chat.
 * @param {string} remoteJid
 * @returns {object|null}
 */
function getSession(remoteJid) {
  return activeSessions.get(remoteJid) || null;
}

/**
 * Check if a chat has an active game.
 * @param {string} remoteJid
 * @returns {boolean}
 */
function isPlaying(remoteJid) {
  return activeSessions.has(remoteJid);
}

/**
 * Calculate Levenshtein distance between two strings.
 */
function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

/**
 * Check if user's guess is close enough to the answer.
 * Uses fuzzy matching: exact match OR levenshtein <= tolerance.
 * @param {string} guess
 * @param {string} answer
 * @param {number} tolerance - max edit distance (default 2)
 * @returns {boolean}
 */
function isCorrect(guess, answer, tolerance = 2) {
  const g = guess.toLowerCase().trim();
  const a = answer.toLowerCase().trim();
  if (g === a) return true;
  if (a.length <= 4) return g === a; // short answers must be exact
  return levenshtein(g, a) <= tolerance;
}

/**
 * Build a hint string from the answer: reveal first char + underscores.
 * @param {string} answer
 * @param {number} revealCount - how many chars to reveal (default 1)
 * @returns {string}
 */
function buildHint(answer, revealCount = 1) {
  return answer
    .split('')
    .map((c, i) => {
      if (c === ' ') return ' ';
      if (i < revealCount) return c;
      return '_';
    })
    .join(' ');
}

export { startGame, endGame, getSession, isPlaying, isCorrect, buildHint };
