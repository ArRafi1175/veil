import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const source = readFileSync('dist/sw.js', 'utf8');
const version = createHash('sha256').update(source).update(readFileSync('dist/index.html')).digest('hex').slice(0, 16);
writeFileSync('dist/sw.js', source.replace('__BUILD_ID__', version));
