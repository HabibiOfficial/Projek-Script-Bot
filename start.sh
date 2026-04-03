#!/bin/bash

echo "=== HABIBI STORE AUTO START ==="

# Install PM2 kalau belum ada
if ! command -v pm2 &> /dev/null; then
  echo "[1/3] Install PM2..."
  npm install -g pm2
else
  echo "[1/3] PM2 sudah terinstall ✓"
fi

# Stop dulu kalau sudah jalan
pm2 stop habibi-store 2>/dev/null
pm2 delete habibi-store 2>/dev/null

# Start bot
echo "[2/3] Menjalankan bot..."
pm2 start index.js --name habibi-store --restart-delay=3000 --max-restarts=10

# Save supaya auto-start kalau VPS restart
echo "[3/3] Menyimpan konfigurasi..."
pm2 save

echo ""
echo "✅ Bot berhasil dijalankan!"
echo ""
echo "Perintah berguna:"
echo "  pm2 logs habibi-store    → lihat log"
echo "  pm2 status               → cek status"
echo "  pm2 restart habibi-store → restart bot"
echo "  pm2 stop habibi-store    → stop bot"
