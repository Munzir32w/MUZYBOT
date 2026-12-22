const { default: makeWASocket, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const SESSION_DIR = path.join(__dirname, 'session');
const TEMP_DIR = path.join(__dirname, 'temp');

// Pastikan folder session dan temp ada
if (!fs.existsSync(SESSION_DIR)) {
  fs.mkdirSync(SESSION_DIR, { recursive: true });
}
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

async function connect() {
  const { state, saveCreds } = await useMultiFileAuthState(SESSION_DIR);

  const sock = makeWASocket({
    printQRInTerminal: true,
    auth: state,
  });

  // Simpan kredensial setiap kali ada perubahan
  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    // Tampilkan QR code saat perlu pairing
    if (qr) {
      console.log('\n=== SCAN QR CODE INI DENGAN WHATSAPP ===');
      console.log('WhatsApp -> Settings -> Linked Devices -> Link a device\n');
      qrcode.generate(qr, { small: true });
      console.log('========================================\n');
    }

    if (connection === 'open') {
      console.log('✅ Bot berhasil terhubung sebagai perangkat tertaut!');
    }

    if (connection === 'close') {
      const err = lastDisconnect?.error;
      if (err?.output?.statusCode !== 401) {
        console.log('⚠️ Koneksi terputus, mencoba kembali...', err?.message);
        setTimeout(connect, 5000);
      } else {
        console.log('❌ Sesi invalid (401), hapus folder session dan scan ulang QR code.');
      }
    }
  });

  // Helper: kirim stiker dari buffer gambar/video
  async function sendSticker(chatId, mediaBuffer, quoted) {
    const webpBuffer = await sharp(mediaBuffer)
      .resize(512, 512, { fit: 'cover', withoutEnlargement: true })
      .webp({ lossless: true })
      .toBuffer();

    const stickerPath = path.join(TEMP_DIR, `sticker_${Date.now()}.webp`);
    fs.writeFileSync(stickerPath, webpBuffer);

    await sock.sendMessage(chatId, {
      sticker: {
        mimetype: 'image/webp',
        fileName: 'sticker.webp',
        url: stickerPath,
      },
    }, { quoted });

    // Bersihkan file temp setelah 10 detik
    setTimeout(() => {
      try { fs.unlinkSync(stickerPath); } catch (_) {}
    }, 10000);
  }

  // Terima pesan masuk
  sock.ev.on('messages.upsert', async ({ messages }) => {
    for (const m of messages) {
      if (m.key.fromMe) continue; // abaikan pesan sendiri
      if (!m.message) continue;

      const chatId = m.key.remoteJid;
      const msg = m.message;

      // Ambil teks dari berbagai tipe pesan
      const text =
        msg.conversation ||
        msg.extendedTextMessage?.text ||
        '';

      const imageMsg = msg.imageMessage;
      const videoMsg = msg.videoMessage;
      const caption =
        (imageMsg?.caption || videoMsg?.caption || '').trim();

      console.log(`📩 Pesan dari ${chatId}: ${text || caption}`);

      // Contoh balasan otomatis untuk sapaan
      if (/^(halo|hai|hi|hello)$/i.test(text.trim())) {
        await sock.sendMessage(chatId, {
          text: 'Halo! Saya bot WhatsApp MuzyBot. Ada yang bisa saya bantu?',
        }, { quoted: m });
        continue;
      }

      // Fitur stiker: kirim foto/video dengan caption #stiker atau #sticker
      if (
        (imageMsg || videoMsg) &&
        /^(#stiker|#sticker|!stiker|!sticker)$/i.test(caption)
      ) {
        try {
          const mediaBuffer = await sock.downloadMediaMessage(m, 'buffer', {});
          await sendSticker(chatId, mediaBuffer, m);
          console.log('✅ Stiker berhasil dibuat dan dikirim');
        } catch (err) {
          console.error('❌ Gagal membuat stiker:', err.message);
          await sock.sendMessage(chatId, {
            text: 'Maaf, gagal membuat stiker. Pastikan kirim gambar atau video dengan caption #stiker.',
          }, { quoted: m });
        }
        continue;
      }
    }
  });

  // Simpan kredensial saat ada update
  sock.ev.on('creds.update', saveCreds);
}

connect().catch((err) => {
  console.error('Gagal menghubungkan bot:', err);
  process.exit(1);
});
