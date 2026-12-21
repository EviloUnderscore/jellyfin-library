import { createHash, randomBytes } from 'node:crypto';
import type { Database } from '../db/Database.js';
import type { RoleResolver } from './RoleResolver.js';
import type { User, UserRow } from './User.js';

export class SessionStore {
  constructor(
    private readonly database: Database,
    private readonly roles: RoleResolver,
    private readonly lifetimeDays: number,
  ) {}

  async Open(userId: string): Promise<{ token: string; expiresAt: Date }> {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + this.lifetimeDays * 86_400_000);
    await this.database.Query('INSERT INTO session (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
      this.Hash(token),
      userId,
      expiresAt,
    ]);
    return { token, expiresAt };
  }

  async Find(token: string): Promise<User | null> {
    const rows = await this.database.Query<UserRow>(
      `SELECT u.jellyfin_id, u.name, u.jellyfin_admin, u.site_admin FROM session s JOIN app_user u ON u.jellyfin_id = s.user_id
       WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [this.Hash(token)],
    );
    const row = rows[0];
    return row ? this.roles.ToUser(row) : null;
  }

  async Close(token: string): Promise<void> {
    await this.database.Query('DELETE FROM session WHERE token_hash = $1', [this.Hash(token)]);
  }

  async Purge(): Promise<void> {
    await this.database.Query('DELETE FROM session WHERE expires_at <= now()');
  }

  private Hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
