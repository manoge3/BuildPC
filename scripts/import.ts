import { readFileSync, existsSync } from 'node:fs';
import { ingest } from '../lib/ingest';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
ingest(JSON.parse(readFileSync(process.argv[2], 'utf8')), process.argv.includes('--check'))
  .then(console.log)
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
