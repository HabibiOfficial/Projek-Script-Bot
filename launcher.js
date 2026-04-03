import { execSync } from 'child_process';

// Install PM2 kalau belum ada
try {
  execSync('pm2 --version', { stdio: 'pipe' });
  console.log('[✔] PM2 sudah terinstall');
} catch {
  console.log('[...] Install PM2 dulu...');
  execSync('npm install -g pm2', { stdio: 'inherit' });
}

// Stop bot lama kalau masih jalan
try { execSync('pm2 delete habibi-store', { stdio: 'pipe' }); } catch {}

// Start bot dengan PM2
console.log('[✔] Menjalankan HABIBI STORE...');
execSync(
  'pm2 start index.js --name habibi-store --restart-delay=3000 --max-restarts=10 && pm2 save && pm2 logs habibi-store',
  { stdio: 'inherit' }
);
