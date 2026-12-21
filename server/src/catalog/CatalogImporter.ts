import type { FastifyBaseLogger } from 'fastify';
import type { CatalogRepository } from './CatalogRepository.js';
import type { CatalogSource } from './CatalogSource.js';
import { TitleMapper } from './TitleMapper.js';

export interface ImportListener {
  OnCatalogImported(): Promise<void>;
}

export class CatalogImporter {
  private lastModified: number | null = null;
  private readonly mapper = new TitleMapper();

  constructor(
    private readonly source: CatalogSource,
    private readonly repository: CatalogRepository,
    private readonly listeners: ImportListener[],
    private readonly log: FastifyBaseLogger,
  ) {}

  async SyncIfChanged(): Promise<boolean> {
    const modified = await this.source.ModifiedAt();
    if (modified === null) {
      this.log.warn('catalogue introuvable');
      return false;
    }
    if (modified === this.lastModified) {
      return false;
    }
    const catalog = await this.source.Read();
    const records = [
      ...catalog.movies.map((movie) => this.mapper.FromMovie(movie)),
      ...catalog.series.map((series) => this.mapper.FromSeries(series)),
    ];
    await this.repository.Replace(records, catalog.generatedAt, catalog.movies.length, catalog.series.length);
    for (const listener of this.listeners) {
      await listener.OnCatalogImported();
    }
    this.lastModified = modified;
    this.log.info({ movies: catalog.movies.length, series: catalog.series.length }, 'catalogue importé');
    return true;
  }
}
