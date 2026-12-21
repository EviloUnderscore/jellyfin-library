import type { Role, User, UserRow } from './User.js';

export class RoleResolver {
  private readonly superadmins: Set<string>;

  constructor(superadmins: string[]) {
    this.superadmins = new Set(superadmins.map((name) => name.trim().toLowerCase()).filter((name) => name !== ''));
  }

  ToUser(row: UserRow): User {
    return { id: row.jellyfin_id, name: row.name, role: this.Role(row) };
  }

  private Role(row: UserRow): Role {
    if (this.superadmins.has(row.name.toLowerCase())) {
      return 'superadmin';
    }
    return row.jellyfin_admin || row.site_admin ? 'admin' : 'user';
  }
}
