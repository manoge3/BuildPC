import { readFileSync } from 'node:fs';
import { ingest } from '../lib/ingest';
ingest(JSON.parse(readFileSync(process.argv[2], 'utf8')), process.argv.includes('--check'))
  .then(console.log)
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
