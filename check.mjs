import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

const requiredPaths = [
  'pendlo-backend/package.json',
  'pendlo-backend/server.js',
  'pendlo-frontend/package.json',
  'pendlo-frontend/src/App.jsx',
  'pendlo-frontend/public/service-worker.js',
  'PROGRESS-LOG.md',
  'README.md',
  'SETUP_GUIDE.md',
];

let failed = false;
for (const rel of requiredPaths) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    console.error(`MISSING: ${rel}`);
    failed = true;
  } else {
    console.log(`OK: ${rel}`);
  }
}

if (failed) {
  process.exit(1);
}
console.log('Pendlo structure check passed.');
