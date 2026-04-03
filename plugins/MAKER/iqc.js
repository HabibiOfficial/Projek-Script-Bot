/**
 * iqc.js
 * Buat gambar iPhone quoted chat.
 * API: brat.siputzx.my.id/iphone-quoted
 * (Menggantikan api-autoresbot IQC endpoint)
 */

import fetch from 'node-fetch';
import mess from '../../strings.js';

function getWIBTime() {
  const options = { timeZone: 'Asia/Jakarta', hour12: false };
  const formatter = new Intl.DateTimeFormat('id-ID', {
    ...options,
    hour: '2-digit',
    minute: '2-digit',
  });
  return formatter.format(new Date());
}

async function handle(sock, messageInfo) {
  const { remoteJid, message, content, isQuoted, prefix, command } = messageInfo;

  try {
    const text = (content && content.trim()) || isQuoted?.text || null;

    if (!text) {
      return await sock.sendMessage(
        remoteJid,
        {
          text:
            `⚠️ *Format Penggunaan:*\n\n` +
            `Ketik teks setelah perintah:\n` +
            `*${prefix + command} teks pesan kamu*\n\n` +
            `Atau reply pesan yang ingin dijadikan iPhone chat.`,
        },
        { quoted: message }
      );
    }

    await sock.sendMessage(remoteJid, {
      react: { text: '📱', key: message.key },
    });

    const time = getWIBTime();
    const apiUrl =
      `https://brat.siputzx.my.id/iphone-quoted` +
      `?time=${encodeURIComponent(time)}` +
      `&messageText=${encodeURIComponent(text)}`;

    const res = await fetch(apiUrl, { timeout: 15000 });
    if (!res.ok) throw new Error(`API error: HTTP ${res.status}`);

    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('image')) {
      const body = await res.text();
      throw new Error(`Response bukan gambar: ${body.slice(0, 120)}`);
    }

    const imgBuf = Buffer.from(await res.arrayBuffer());

    await sock.sendMessage(
      remoteJid,
      {
        image: imgBuf,
        caption: mess.general.success || '✅ Berhasil dibuat!',
      },
      { quoted: message }
    );
  } catch (error) {
    console.error('[IQC]', error);
    await sock.sendMessage(
      remoteJid,
      { text: `❌ Gagal membuat iPhone chat.\n${error.message}` },
      { quoted: message }
    );
  }
}

export default {
  handle,
  Commands: ['iqc', 'iphonechat', 'iphone'],
  OnlyPremium: false,
  OnlyOwner: false,
};
