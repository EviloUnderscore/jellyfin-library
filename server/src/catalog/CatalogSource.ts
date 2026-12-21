import { readFile, stat } from 'node:fs/promises';
import type { RawCatalog } from './RawCatalog.js';

export class CatalogSource {
  constructor(private readonly file: string) {}

  async ModifiedAt(): Promise<number | null> {
    try {
      return (await stat(this.file)).mtimeMs;
    } catch {
      return null;
    }
  }

  async Read(): Promise<RawCatalog> {
    const text = await readFile(this.file, 'utf8');
    const json = text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
    const catalog = JSON.parse(json) as RawCatalog;
    if (!Array.isArray(catalog.movies) || !Array.isArray(catalog.series)) {
      throw new Error('Catalogue invalide : movies ou series manquant');
    }
    return catalog;
  }
}
