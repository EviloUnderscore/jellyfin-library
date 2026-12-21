import type { Database } from '../db/Database.js';
import type { TitleRecord } from './TitleMapper.js';

const COLUMNS = [
  'id', 'kind', 'name', 'original_name', 'year', 'overview', 'genres', 'directors', 'actors', 'rating',
  'official_rating', 'original_language', 'tmdb_id', 'added_on', 'runtime', 'poster', 'backdrop', 'height', 'hdr',
  'audio_langs', 'subtitle_langs', 'check_status', 'end_year', 'series_status', 'episode_count', 'details',
];

export interface TitleSummary {
  id: string;
  kind: 'movie' | 'series';
  name: string;
  originalName: string | null;
  year: number | null;
  genres: string[];
  rating: number | null;
  originalLanguage: string | null;
  addedOn: string | null;
  runtime: number | null;
  poster: string | null;
  height: number | null;
  hdr: string | null;
  audioLangs: string[];
  subtitleLangs: string[];
  episodeCount: number | null;
  checkStatus: string;
}

export interface TitleDetail extends TitleSummary {
  overview: string | null;
  directors: string[];
  actors: string[];
  officialRating: string | null;
  tmdbId: string | null;
  backdrop: string | null;
  endYear: number | null;
  seriesStatus: string | null;
  details: unknown;
}

interface TitleRow {
  id: string;
  kind: 'movie' | 'series';
  name: string;
  original_name: string | null;
  year: number | null;
  overview: string | null;
  genres: string[];
  directors: string[];
  actors: string[];
  rating: string | null;
  official_rating: string | null;
  original_language: string | null;
  tmdb_id: string | null;
  added_on: Date | null;
  runtime: number | null;
  poster: string | null;
  backdrop: string | null;
  height: number | null;
  hdr: string | null;
  audio_langs: string[];
  subtitle_langs: string[];
  check_status: string;
  end_year: number | null;
  series_status: string | null;
  episode_count: number | null;
  details: unknown;
}

export class CatalogRepository {
  constructor(private readonly database: Database) {}

  async Replace(records: TitleRecord[], generatedAt: string, movieCount: number, seriesCount: number): Promise<void> {
    const placeholders = COLUMNS.map((_, index) => `$${index + 1}`).join(', ');
    const updates = COLUMNS.slice(1).map((column) => `${column} = EXCLUDED.${column}`).join(', ');
    await this.database.Transaction(async (client) => {
      for (const record of records) {
        await client.query(
          `INSERT INTO title (${COLUMNS.join(', ')}) VALUES (${placeholders})
           ON CONFLICT (id) DO UPDATE SET ${updates}, imported_at = now()`,
          this.Values(record),
        );
      }
      await client.query('DELETE FROM title WHERE NOT (id = ANY($1))', [records.map((record) => record.id)]);
      await client.query('INSERT INTO catalog_import (generated_at, movie_count, series_count) VALUES ($1, $2, $3)', [
        generatedAt,
        movieCount,
        seriesCount,
      ]);
    });
  }

  async List(): Promise<TitleSummary[]> {
    const rows = await this.database.Query<TitleRow>('SELECT * FROM title ORDER BY lower(name)');
    return rows.map((row) => this.Summary(row));
  }

  async Get(id: string): Promise<TitleDetail | null> {
    const row = (await this.database.Query<TitleRow>('SELECT * FROM title WHERE id = $1', [id]))[0];
    return row ? this.Detail(row) : null;
  }

  async LastImport(): Promise<{ generatedAt: string; importedAt: string } | null> {
    const rows = await this.database.Query<{ generated_at: Date; imported_at: Date }>(
      'SELECT generated_at, imported_at FROM catalog_import ORDER BY id DESC LIMIT 1',
    );
    const row = rows[0];
    return row ? { generatedAt: row.generated_at.toISOString(), importedAt: row.imported_at.toISOString() } : null;
  }

  private Values(record: TitleRecord): unknown[] {
    return [
      record.id, record.kind, record.name, record.originalName, record.year, record.overview, record.genres,
      record.directors, record.actors, record.rating, record.officialRating, record.originalLanguage, record.tmdbId,
      record.addedOn, record.runtime, record.poster, record.backdrop, record.height, record.hdr, record.audioLangs,
      record.subtitleLangs, record.checkStatus, record.endYear, record.seriesStatus, record.episodeCount,
      JSON.stringify(record.details),
    ];
  }

  private Summary(row: TitleRow): TitleSummary {
    return {
      id: row.id,
      kind: row.kind,
      name: row.name,
      originalName: row.original_name,
      year: row.year,
      genres: row.genres,
      rating: row.rating === null ? null : Number(row.rating),
      originalLanguage: row.original_language,
      addedOn: row.added_on ? row.added_on.toISOString().slice(0, 10) : null,
      runtime: row.runtime,
      poster: row.poster,
      height: row.height,
      hdr: row.hdr,
      audioLangs: row.audio_langs,
      subtitleLangs: row.subtitle_langs,
      episodeCount: row.episode_count,
      checkStatus: row.check_status,
    };
  }

  private Detail(row: TitleRow): TitleDetail {
    return {
      ...this.Summary(row),
      overview: row.overview,
      directors: row.directors,
      actors: row.actors,
      officialRating: row.official_rating,
      tmdbId: row.tmdb_id,
      backdrop: row.backdrop,
      endYear: row.end_year,
      seriesStatus: row.series_status,
      details: row.details,
    };
  }
}
