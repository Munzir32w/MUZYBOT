# MuzyBot WhatsApp (Linked Device)

Bot WhatsApp sederhana yang terhubung sebagai **perangkat tertaut (linked device / companion mode)** menggunakan [Baileys](https://github.com/WhiskeySockets/Baileys).

## ⚠️ Peringatan
Penggunaan klien WhatsApp non-resmi melanggar [Terms of Service WhatsApp](https://www.whatsapp.com/legal/) dan berisiko membuat nomor WhatsApp kamu **diblokir/di-ban**. Gunakan nomor sekunder, bukan nomor utama.

## Persyaratan
- Node.js terpasang
- Nomor WhatsApp aktif (bisa menerima SMS/panggilan untuk verifikasi awal)

## Instalasi

```bash
npm install
```

## Menjalankan bot

```bash
npm start
```

1. Akan muncul **QR code** di terminal.
2. Buka WhatsApp di ponsel → **Settings** → **Linked Devices** → **Link a device**.
3. Scan QR code tersebut.
4. Setelah terhubung, sesi disimpan di folder `session/` sehingga tidak perlu scan ulang setiap restart.

## Fitur contoh
- Balasan otomatis saat menerima kata sapaan (halo, hai, hi, hello).
- **Pembuatan stiker**: kirim foto atau video dengan caption `#stiker` atau `#sticker`, bot akan mengubahnya menjadi stiker WhatsApp (WebP 512×512).
- Koneksi otomatis mencoba kembali jika terputus.

## Struktur file
- `index.js` — kode utama bot
- `package.json` — dependensi proyek
- `session/` — penyimpanan kredensial sesi (dihasilkan otomatis, jangan di-commit ke git)
