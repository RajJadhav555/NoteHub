import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');
const backendDir = path.join(rootDir, 'notehub-backend');

const backendRequire = createRequire(path.join(backendDir, 'package.json'));
const dotenv = backendRequire('dotenv');

dotenv.config({ path: path.join(backendDir, '.env') });
dotenv.config({ path: path.join(rootDir, '.env') });

process.env.PORT = process.env.E2E_BACKEND_PORT || '5300';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173';

const existingAdmins = (process.env.ADMIN_EMAILS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
if (!existingAdmins.includes('e2e-admin@notehub.ac.nz')) {
  existingAdmins.push('e2e-admin@notehub.ac.nz');
}
process.env.ADMIN_EMAILS = existingAdmins.join(',');

backendRequire('./src/server.js');
