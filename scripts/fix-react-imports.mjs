import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

async function fixImports(directory) {
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      await fixImports(fullPath);
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      const content = await readFile(fullPath, 'utf8');
      const updated = content
        .replaceAll('react/jsx-runtime.js', 'react/jsx-runtime')
        .replaceAll('react/jsx-dev-runtime.js', 'react/jsx-dev-runtime');

      if (updated !== content) {
        await writeFile(fullPath, updated, 'utf8');
        console.log(`Fixed: ${fullPath}`);
      }
    }
  }
}

await fixImports('dist');