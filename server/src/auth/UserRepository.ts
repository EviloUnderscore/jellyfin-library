import type { Database } from '../db/Database.js';
import type { RoleResolver } from './RoleResolver.js';
import type { JellyfinIdentity, User, UserRow } from './User.js';

const COLUMNS = 'jellyfin_id, name, jellyfin_admin, site_admin';

export class UserRepository {
  constructor(
    private readonly database: Database,
    private readonly roles: RoleResolver,
  ) {}

  async Save(identity: JellyfinIdentity): Promise<User> {
    const rows = await this.database.Query<UserRow>(
      `INSERT INTO app_user (jellyfin_id, name, jellyfin_admin) VALUES ($1, $2, $3)
       ON CONFLICT (jellyfin_id) DO UPDATE SET name = EXCLUDED.name, jellyfin_admin = EXCLUDED.jellyfin_admin, last_login_at = now()
       RETURNING ${COLUMNS}`,
      [identity.id, identity.name, identity.jellyfinAdmin],
    );
    return this.roles.ToUser(rows[0] as UserRow);
  }

  async List(): Promise<(User & { jellyfinAdmin: boolean; siteAdmin: boolean; lastLoginAt: string })[]> {
    const rows = await this.database.Query<UserRow & { last_login_at: Date }>(
      `SELECT ${COLUMNS}, last_login_at FROM app_user ORDER BY lower(name)`,
    );
    return rows.map((row) => ({
      ...this.roles.ToUser(row),
      jellyfinAdmin: row.jellyfin_admin,
      siteAdmin: row.site_admin,
      lastLoginAt: row.last_login_at.toISOString(),
    }));
  }

  async SetSiteAdmin(id: string, siteAdmin: boolean): Promise<boolean> {
    const rows = await this.database.Query('UPDATE app_user SET site_admin = $2 WHERE jellyfin_id = $1 RETURNING jellyfin_id', [
      id,
      siteAdmin,
    ]);
    return rows.length > 0;
  }
}
