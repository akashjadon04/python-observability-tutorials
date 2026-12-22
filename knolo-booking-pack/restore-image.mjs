import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const image = fileURLToPath(new URL('./artifacts/skills.v5', import.meta.url));
const encoded = fileURLToPath(new URL('./artifacts/skills.v5.b64', import.meta.url));
if (!existsSync(image)) writeFileSync(image, Buffer.from(readFileSync(encoded, 'utf8').trim(), 'base64'));
