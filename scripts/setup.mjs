import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const SERVER_ENV_PATH = path.join(ROOT, 'server', '.env');
const CLIENT_ENV_PATH = path.join(ROOT, 'client', '.env');
const SERVICE_ACCOUNT_PATH = path.join(
  ROOT,
  'server',
  'config',
  'serviceAccountKey.json'
);

const SERVER_ENV_TEMPLATE = `# CivicFix Backend Environment Variables (server/.env)
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

# Google Gemini API (Server-side only — never expose in client/)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Firebase Admin SDK
FIREBASE_SERVICE_ACCOUNT_PATH=./config/serviceAccountKey.json
FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
`;

const CLIENT_ENV_TEMPLATE = `# CivicFix Frontend Environment Variables (client/.env)
VITE_API_BASE_URL=http://localhost:5000/api

# Firebase Web SDK Configuration
VITE_FIREBASE_API_KEY=your_firebase_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
`;

function ensureDependencies(dirName) {
  const nodeModulesPath = path.join(ROOT, dirName, 'node_modules');
  if (!fs.existsSync(nodeModulesPath)) {
    console.log(`[setup] Installing ${dirName} dependencies...`);
    execSync(`npm --prefix ${dirName} install`, {
      cwd: ROOT,
      stdio: 'inherit',
    });
  } else {
    console.log(`[setup] ${dirName}/node_modules already installed.`);
  }
}

function ensureEnvFile(filePath, template, label) {
  if (fs.existsSync(filePath)) {
    console.log(`[setup] ${label} already exists (preserved).`);
    return false;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, template, 'utf8');
  console.log(`[setup] Created ${label} from template.`);
  return true;
}

function hasPlaceholders(filePath, keysToCheck) {
  if (!fs.existsSync(filePath)) return keysToCheck;
  const content = fs.readFileSync(filePath, 'utf8');
  const map = new Map();
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    map.set(trimmed.slice(0, eq).trim(), trimmed.slice(eq + 1).trim());
  }

  return keysToCheck.filter((key) => {
    const val = map.get(key) || '';
    return !val || val.includes('your_') || val.includes('...');
  });
}

function main() {
  console.log('=== CivicFix Local Setup ===\n');

  ensureDependencies('server');
  ensureDependencies('client');

  ensureEnvFile(SERVER_ENV_PATH, SERVER_ENV_TEMPLATE, 'server/.env');
  ensureEnvFile(CLIENT_ENV_PATH, CLIENT_ENV_TEMPLATE, 'client/.env');

  const missingServer = hasPlaceholders(SERVER_ENV_PATH, ['GEMINI_API_KEY']);
  const missingClient = hasPlaceholders(CLIENT_ENV_PATH, [
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_APP_ID',
  ]);
  const hasServiceAccount = fs.existsSync(SERVICE_ACCOUNT_PATH);

  console.log('\n=== Configuration Checklist ===');
  if (missingServer.length === 0 && missingClient.length === 0 && hasServiceAccount) {
    console.log('All required environment files and Firebase Admin credentials are configured!');
    console.log('\nStart the app in two terminals:');
    console.log('  1. npm run server:dev');
    console.log('  2. npm run client:dev');
    return;
  }

  if (missingClient.length > 0) {
    console.log(`- client/.env needs real values for: ${missingClient.join(', ')}`);
  }
  if (missingServer.length > 0) {
    console.log(`- server/.env needs real values for: ${missingServer.join(', ')}`);
  }
  if (!hasServiceAccount) {
    console.log(
      '- server/config/serviceAccountKey.json is missing (copy the Firebase Admin JSON from your team lead).'
    );
  }

  console.log('\nOnce those files are filled in, start CivicFix with:');
  console.log('  1. npm run server:dev');
  console.log('  2. npm run client:dev');
}

main();
