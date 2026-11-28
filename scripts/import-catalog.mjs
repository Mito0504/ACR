import { open, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { validateCatalog } from './catalog-validation.mjs';

const target = new URL('../data/catalog.json', import.meta.url);
const temp = new URL('catalog.json.tmp', target);
const lockFile = new URL('catalog.json.lock', target);
const keys = ['artists', 'works', 'exhibitions'];
const args = process.argv.slice(2);
const files = args.filter((arg) => arg !== '--revisar');
if (files.length !== 1) {
  console.error('Uso: npm run catalogo:importar -- archivo.json [--revisar]');
  process.exitCode = 1;
} else {
  let lock;
  try {
    const source = JSON.parse(await readFile(files[0], 'utf8'));
    if (!source || !keys.some((key) => source[key] != null) || Object.keys(source).some((key) => !keys.includes(key))) {
      throw new Error('El archivo debe contener al menos una de las listas artists, works o exhibitions.');
    }
    for (const key of keys) {
      if (source[key] != null && !Array.isArray(source[key])) throw new Error(`«${key}» debe ser una lista.`);
    }
    lock = await open(lockFile, 'wx');
    const current = JSON.parse(await readFile(target, 'utf8'));
    const result = Object.fromEntries(keys.map((key) => [key, [...current[key], ...(source[key] ?? [])]]));
    const { artists, works, shows } = validateCatalog(result);
    if (!args.includes('--revisar')) {
      await writeFile(temp, JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
      await rename(temp, target);
      console.log('Catálogo actualizado.');
    }
    console.log(`Catálogo resultante con ${works.size} obras, ${artists.size} artistas y ${shows.size} exposiciones.`);
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'Hay otra importación en curso.' : error.message);
    process.exitCode = 1;
  } finally {
    if (lock) {
      await lock.close();
      await rm(temp, { force: true });
      await rm(lockFile, { force: true });
    }
  }
}
