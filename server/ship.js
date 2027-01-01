import fs from 'node:fs/promises';
import path from 'node:path';
import { copyOf, getContent } from './content.js';
import { collectUsed } from './schema.js';
import { findFile, shippedDir } from './storage.js';

/**
 * `npm run ship`: puts the published PDFs into the `shipped` folder, so that they go online with the
 * next push. The published text goes along, as a spare for when the database cannot be reached.
 * Drafts and everything else that visitors cannot see stay out.
 */
const copy = copyOf(await getContent({ latest: true }));
await fs.rm(shippedDir, { recursive: true, force: true });
await fs.mkdir(shippedDir, { recursive: true });

const index = {};
for (const id of collectUsed(copy).files) {
  const file = await findFile(id);
  if (!file) {
    console.warn(`A document is missing on this computer and was left out: ${id}`);
    continue;
  }
  const { path: source, mime, ...record } = file;
  index[id] = record;
  await fs.copyFile(source, path.join(shippedDir, `${id}.${record.ext}`));
}
await fs.writeFile(path.join(shippedDir, 'files.json'), `${JSON.stringify(index, null, 2)}\n`);
await fs.writeFile(path.join(shippedDir, 'site.json'), `${JSON.stringify(copy, null, 2)}\n`);
console.log(`Ready to push: ${Object.keys(index).length} document(s) and the published text.`);
process.exit(0);
