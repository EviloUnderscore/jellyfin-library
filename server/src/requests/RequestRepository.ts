import type { Database } from '../db/Database.js';
import type { ImportListener } from '../catalog/CatalogImporter.js';
import type { TmdbResult } from './TmdbClient.js';

export type RequestStatus = 'open' | 'available' | 'rejected';

export interface MediaRequest {
  id: number;
  mediaType: 'movie' | 'tv';
  tmdbId: string;
  name: string;
  year: number | null;
  overview: string | null;
  posterPath: string | null;
  status: RequestStatus;
  requestedBy: string;
  createdAt: string;
  resolvedAt: string | null;
  votes: number;
  voters: string[];
  votedByMe: boolean;
  titleId: string | null;
}

interface RequestRow {
  id: number;
  media_type: 'movie' | 'tv';
  tmdb_id: string;
  name: string;
  year: number | null;
  overview: string | null;
  poster_path: string | null;
  status: RequestStatus;
  requester: string;
  created_at: Date;
  resolved_at: Date | null;
  voters: string[];
  voted_by_me: boolean;
  title_id: string | null;
}

const KIND_MATCH = "t.tmdb_id = r.tmdb_id AND t.kind = CASE r.media_type WHEN 'movie' THEN 'movie' ELSE 'series' END";

export class RequestRepository implements ImportListener {
  constructor(private readonly database: Database) {}

  async List(userId: string): Promise<MediaRequest[]> {
    const rows = await this.database.Query<RequestRow>(
      `SELECT r.*, u.name AS requester,
              COALESCE(array_agg(v.name ORDER BY v.name) FILTER (WHERE v.name IS NOT NULL), '{}') AS voters,
              bool_or(mv.user_id = $1) AS voted_by_me,
              (SELECT t.id FROM title t WHERE ${KIND_MATCH} LIMIT 1) AS title_id
       FROM media_request r
       JOIN app_user u ON u.jellyfin_id = r.requested_by
       LEFT JOIN media_request_vote mv ON mv.request_id = r.id
       LEFT JOIN app_user v ON v.jellyfin_id = mv.user_id
       GROUP BY r.id, u.name
       ORDER BY r.status = 'open' DESC, count(mv.user_id) DESC, r.created_at`,
      [userId],
    );
    return rows.map((row) => this.ToRequest(row));
  }

  async Create(result: TmdbResult, userId: string): Promise<number> {
    let id = 0;
    await this.database.Transaction(async (client) => {
      const inserted = await client.query<{ id: number }>(
        `INSERT INTO media_request (media_type, tmdb_id, name, year, overview, poster_path, requested_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (media_type, tmdb_id) DO UPDATE SET name = media_request.name
         RETURNING id`,
        [result.mediaType, result.tmdbId, result.name, result.year, result.overview, result.posterPath, userId],
      );
      id = inserted.rows[0]?.id ?? 0;
      await client.query('INSERT INTO media_request_vote (request_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
        id,
        userId,
      ]);
    });
    await this.OnCatalogImported();
    return id;
  }

  async Exists(id: number): Promise<{ status: RequestStatus; requestedBy: string } | null> {
    const row = (
      await this.database.Query<{ status: RequestStatus; requested_by: string }>(
        'SELECT status, requested_by FROM media_request WHERE id = $1',
        [id],
      )
    )[0];
    return row ? { status: row.status, requestedBy: row.requested_by } : null;
  }

  async Vote(id: number, userId: string, on: boolean): Promise<void> {
    await this.database.Query(
      on
        ? 'INSERT INTO media_request_vote (request_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING'
        : 'DELETE FROM media_request_vote WHERE request_id = $1 AND user_id = $2',
      [id, userId],
    );
  }

  async SetStatus(id: number, status: RequestStatus): Promise<void> {
    await this.database.Query(
      `UPDATE media_request SET status = $2, resolved_at = CASE WHEN $2 = 'open' THEN NULL ELSE now() END WHERE id = $1`,
      [id, status],
    );
  }

  async Delete(id: number): Promise<void> {
    await this.database.Query('DELETE FROM media_request WHERE id = $1', [id]);
  }

  async Known(results: TmdbResult[]): Promise<{ inLibrary: Set<string>; requested: Set<string> }> {
    const keys = results.map((result) => `${result.mediaType}:${result.tmdbId}`);
    const library = await this.database.Query<{ key: string }>(
      `SELECT CASE kind WHEN 'movie' THEN 'movie' ELSE 'tv' END || ':' || tmdb_id AS key FROM title
       WHERE tmdb_id IS NOT NULL AND (CASE kind WHEN 'movie' THEN 'movie' ELSE 'tv' END || ':' || tmdb_id) = ANY($1)`,
      [keys],
    );
    const requested = await this.database.Query<{ key: string }>(
      `SELECT media_type || ':' || tmdb_id AS key FROM media_request WHERE (media_type || ':' || tmdb_id) = ANY($1)`,
      [keys],
    );
    return { inLibrary: new Set(library.map((row) => row.key)), requested: new Set(requested.map((row) => row.key)) };
  }

  async OnCatalogImported(): Promise<void> {
    await this.database.Query(
      `UPDATE media_request r SET status = 'available', resolved_at = now()
       WHERE r.status = 'open' AND EXISTS (SELECT 1 FROM title t WHERE ${KIND_MATCH})`,
    );
  }

  private ToRequest(row: RequestRow): MediaRequest {
    return {
      id: row.id,
      mediaType: row.media_type,
      tmdbId: row.tmdb_id,
      name: row.name,
      year: row.year,
      overview: row.overview,
      posterPath: row.poster_path,
      status: row.status,
      requestedBy: row.requester,
      createdAt: row.created_at.toISOString(),
      resolvedAt: row.resolved_at ? row.resolved_at.toISOString() : null,
      votes: row.voters.length,
      voters: row.voters,
      votedByMe: row.voted_by_me === true,
      titleId: row.title_id,
    };
  }
}
