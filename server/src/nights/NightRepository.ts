import type { Database } from '../db/Database.js';

export interface NightSummary {
  id: number;
  name: string;
  scheduledAt: string | null;
  createdBy: string;
  createdById: string;
  closedAt: string | null;
  candidateCount: number;
  winner: { id: string; name: string; poster: string | null } | null;
}

export interface NightCandidate {
  titleId: string;
  name: string;
  year: number | null;
  poster: string | null;
  kind: 'movie' | 'series';
  runtime: number | null;
  addedBy: string;
  addedById: string;
  votes: number;
  voters: string[];
  votedByMe: boolean;
}

export interface NightDetail extends NightSummary {
  candidates: NightCandidate[];
}

interface NightRow {
  id: number;
  name: string;
  scheduled_at: Date | null;
  creator: string;
  created_by: string;
  closed_at: Date | null;
  candidate_count: number;
  winner_id: string | null;
  winner_name: string | null;
  winner_poster: string | null;
}

interface CandidateRow {
  title_id: string;
  name: string;
  year: number | null;
  poster: string | null;
  kind: 'movie' | 'series';
  runtime: number | null;
  adder: string;
  added_by: string;
  voters: string[];
  voted_by_me: boolean;
}

const NIGHT_SELECT = `SELECT n.id, n.name, n.scheduled_at, u.name AS creator, n.created_by, n.closed_at, n.winner_id,
       (SELECT count(*)::int FROM movie_night_candidate c WHERE c.night_id = n.id) AS candidate_count,
       w.name AS winner_name, w.poster AS winner_poster
  FROM movie_night n JOIN app_user u ON u.jellyfin_id = n.created_by LEFT JOIN title w ON w.id = n.winner_id`;

export class NightRepository {
  constructor(private readonly database: Database) {}

  async List(): Promise<NightSummary[]> {
    const rows = await this.database.Query<NightRow>(
      `${NIGHT_SELECT} ORDER BY n.closed_at IS NOT NULL, n.scheduled_at NULLS LAST, n.created_at DESC`,
    );
    return rows.map((row) => this.ToSummary(row));
  }

  async Get(id: number, userId: string): Promise<NightDetail | null> {
    const row = (await this.database.Query<NightRow>(`${NIGHT_SELECT} WHERE n.id = $1`, [id]))[0];
    if (!row) {
      return null;
    }
    const candidates = await this.database.Query<CandidateRow>(
      `SELECT c.title_id, t.name, t.year, t.poster, t.kind, t.runtime, a.name AS adder, c.added_by,
              COALESCE(array_agg(v.name ORDER BY v.name) FILTER (WHERE v.name IS NOT NULL), '{}') AS voters,
              COALESCE(bool_or(mv.user_id = $2), false) AS voted_by_me
       FROM movie_night_candidate c
       JOIN title t ON t.id = c.title_id
       JOIN app_user a ON a.jellyfin_id = c.added_by
       LEFT JOIN movie_night_vote mv ON mv.night_id = c.night_id AND mv.title_id = c.title_id
       LEFT JOIN app_user v ON v.jellyfin_id = mv.user_id
       WHERE c.night_id = $1
       GROUP BY c.title_id, t.name, t.year, t.poster, t.kind, t.runtime, a.name, c.added_by, c.added_at
       ORDER BY count(mv.user_id) DESC, c.added_at`,
      [id, userId],
    );
    return {
      ...this.ToSummary(row),
      candidates: candidates.map((candidate) => ({
        titleId: candidate.title_id,
        name: candidate.name,
        year: candidate.year,
        poster: candidate.poster,
        kind: candidate.kind,
        runtime: candidate.runtime,
        addedBy: candidate.adder,
        addedById: candidate.added_by,
        votes: candidate.voters.length,
        voters: candidate.voters,
        votedByMe: candidate.voted_by_me,
      })),
    };
  }

  async Create(name: string, scheduledAt: string | null, userId: string): Promise<number> {
    const rows = await this.database.Query<{ id: number }>(
      'INSERT INTO movie_night (name, scheduled_at, created_by) VALUES ($1, $2, $3) RETURNING id',
      [name, scheduledAt, userId],
    );
    return rows[0]?.id ?? 0;
  }

  async Owner(id: number): Promise<{ createdBy: string; closed: boolean } | null> {
    const row = (
      await this.database.Query<{ created_by: string; closed_at: Date | null }>(
        'SELECT created_by, closed_at FROM movie_night WHERE id = $1',
        [id],
      )
    )[0];
    return row ? { createdBy: row.created_by, closed: row.closed_at !== null } : null;
  }

  async CandidateAdder(id: number, titleId: string): Promise<string | null> {
    const row = (
      await this.database.Query<{ added_by: string }>(
        'SELECT added_by FROM movie_night_candidate WHERE night_id = $1 AND title_id = $2',
        [id, titleId],
      )
    )[0];
    return row?.added_by ?? null;
  }

  async AddCandidate(id: number, titleId: string, userId: string): Promise<boolean> {
    const rows = await this.database.Query(
      `INSERT INTO movie_night_candidate (night_id, title_id, added_by)
       SELECT $1, $2, $3 WHERE EXISTS (SELECT 1 FROM title WHERE id = $2)
       ON CONFLICT DO NOTHING RETURNING title_id`,
      [id, titleId, userId],
    );
    return rows.length > 0;
  }

  async RemoveCandidate(id: number, titleId: string): Promise<void> {
    await this.database.Query('DELETE FROM movie_night_candidate WHERE night_id = $1 AND title_id = $2', [id, titleId]);
  }

  async Vote(id: number, titleId: string, userId: string, on: boolean): Promise<void> {
    await this.database.Query(
      on
        ? 'INSERT INTO movie_night_vote (night_id, title_id, user_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING'
        : 'DELETE FROM movie_night_vote WHERE night_id = $1 AND title_id = $2 AND user_id = $3',
      [id, titleId, userId],
    );
  }

  async Close(id: number): Promise<void> {
    await this.database.Query(
      `UPDATE movie_night SET closed_at = now(), winner_id = (
         SELECT c.title_id FROM movie_night_candidate c
         LEFT JOIN movie_night_vote v ON v.night_id = c.night_id AND v.title_id = c.title_id
         WHERE c.night_id = $1 GROUP BY c.title_id, c.added_at ORDER BY count(v.user_id) DESC, c.added_at LIMIT 1)
       WHERE id = $1`,
      [id],
    );
  }

  async Reopen(id: number): Promise<void> {
    await this.database.Query('UPDATE movie_night SET closed_at = NULL, winner_id = NULL WHERE id = $1', [id]);
  }

  async Delete(id: number): Promise<void> {
    await this.database.Query('DELETE FROM movie_night WHERE id = $1', [id]);
  }

  private ToSummary(row: NightRow): NightSummary {
    return {
      id: row.id,
      name: row.name,
      scheduledAt: row.scheduled_at ? row.scheduled_at.toISOString() : null,
      createdBy: row.creator,
      createdById: row.created_by,
      closedAt: row.closed_at ? row.closed_at.toISOString() : null,
      candidateCount: row.candidate_count,
      winner: row.winner_id ? { id: row.winner_id, name: row.winner_name ?? '', poster: row.winner_poster } : null,
    };
  }
}
