import * as baileys from 'baileys';
import crypto from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { downloadQuotedMedia, downloadMedia } from '../../lib/utils.js';
import { getGroupMetadata } from '../../lib/cache.js';
import mess from '../../strings.js';

async function sendGroupStatus(sock, jid, content) {
  const { backgroundColor } = content;
  delete content.backgroundColor;

  const inside = await baileys.generateWAMessageContent(content, {
    upload: sock.waUploadToServer,
    backgroundColor,
  });

  const messageSecret = crypto.randomBytes(32);

  const msg = baileys.generateWAMessageFromContent(
    jid,
    {
      messageContextInfo: { messageSecret },
      groupStatusMessageV2: {
        message: {
          ...inside,
          messageContextInfo: { messageSecret },
        },
      },
    },
    {},
  );

  await sock.relayMessage(jid, msg.message, { messageId: msg.key.id });
  return msg;
}

async function handle(sock, messageInfo) {
  const { remoteJid, message, content, type, isQuoted, isGroup, prefix, command, sender } = messageInfo;

  try {
    if (!isGroup) {
      return await sock.sendMessage(
        remoteJid,
        { text: '⚠️ Perintah ini hanya bisa digunakan di dalam grup.' },
        { quoted: message },
      );
    }

    const groupMetadata = await getGroupMetadata(sock, remoteJid);
    const participants = groupMetadata.participants;
    const isAdmin = participants.some(
      (p) => (p.phoneNumber === sender || p.id === sender) && p.admin,
    );

    if (!isAdmin) {
      return await sock.sendMessage(
        remoteJid,
        { text: mess.general.isAdmin },
        { quoted: message },
      );
    }

    let payload = {};
    const tempDir = path.join(process.cwd(), 'tmp');
    if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

    if (isQuoted && (isQuoted.type === 'image' || isQuoted.type === 'video')) {
      const mediaFile = await downloadQuotedMedia(message);
      if (!mediaFile) {
        return await sock.sendMessage(
          remoteJid,
          { text: '❌ Gagal mengambil media.' },
          { quoted: message },
        );
      }
      const mediaPath = path.join(tempDir, mediaFile);
      const buffer = fs.readFileSync(mediaPath);
      const caption = content?.trim() || '';

      if (isQuoted.type === 'image') {
        payload = { image: buffer, caption };
      } else {
        payload = { video: buffer, caption };
      }

      setTimeout(() => {
        try { fs.unlinkSync(mediaPath); } catch (e) {}
      }, 10000);

    } else if (type === 'image' || type === 'video') {
      const mediaFile = await downloadMedia(message);
      if (!mediaFile) {
        return await sock.sendMessage(
          remoteJid,
          { text: '❌ Gagal mengambil media.' },
          { quoted: message },
        );
      }
      const mediaPath = path.join(tempDir, mediaFile);
      const buffer = fs.readFileSync(mediaPath);
      const caption = content?.trim() || '';

      if (type === 'image') {
        payload = { image: buffer, caption };
      } else {
        payload = { video: buffer, caption };
      }

      setTimeout(() => {
        try { fs.unlinkSync(mediaPath); } catch (e) {}
      }, 10000);

    } else if (content && content.trim()) {
      payload = { text: content.trim() };
    } else {
      return await sock.sendMessage(
        remoteJid,
        {
          text:
            '\u26a0\ufe0f *Cara Pakai*\n\n' +
            '> `' + prefix + command + ' teks` \u2014 Story teks\n' +
            '> Reply gambar/video + `' + prefix + command + '` \u2014 Story media\n' +
            '> Kirim gambar/video + caption `' + prefix + command + '`',
        },
        { quoted: message },
      );
    }

    await sock.sendMessage(remoteJid, { react: { text: '\ud83d\udd50', key: message.key } });

    await sendGroupStatus(sock, remoteJid, payload);

    await sock.sendMessage(
      remoteJid,
      { text: '\u2705 Story grup berhasil diposting!' },
      { quoted: message },
    );

  } catch (err) {
    console.error('[SWGC ERROR]', err);
    await sock.sendMessage(
      remoteJid,
      { text: '\u274c Gagal memposting story: ' + err.message },
      { quoted: message },
    );
  }
}

export default {
  handle,
  Commands: ['upswgc', 'swgc', 'statusgrup', 'swgroup', 'groupstory', 'toswgc'],
  OnlyOwner: false,
  OnlyPremium: false,
};
