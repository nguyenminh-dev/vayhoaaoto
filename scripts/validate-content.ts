import { readFile } from 'node:fs/promises';
import { snapshotSchema } from '../src/utils/content';
const filename = process.argv[2];
if (!filename) throw new Error('Usage: validate-content.ts snapshot.json');
const snapshot = snapshotSchema.parse(JSON.parse(await readFile(filename,'utf8')));
if (snapshot.demo) throw new Error('Demo snapshot cannot be approved');
console.log(`Valid snapshot ${snapshot.contentVersion}: ${snapshot.products.length} products, ${snapshot.looks.length} looks`);
