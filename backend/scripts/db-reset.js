import 'dotenv/config';
import { resetDatabase } from '../src/database/setup.js';

const url = process.argv[2] || process.env.DATABASE_URL;

try {
  await resetDatabase(url);
} catch (err) {
  console.error(`✖ ${err.message}`);
  process.exit(1);
}
