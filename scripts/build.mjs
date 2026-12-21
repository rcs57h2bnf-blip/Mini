import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'dist');
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
cpSync(resolve(root, 'index.html'), resolve(output, 'index.html'));
cpSync(resolve(root, 'styles.css'), resolve(output, 'styles.css'));
cpSync(resolve(root, 'src'), resolve(output, 'src'), { recursive: true });
console.log('Built the static app in dist/');
