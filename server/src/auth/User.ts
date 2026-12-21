export type Role = 'user' | 'admin' | 'superadmin';

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface JellyfinIdentity {
  id: string;
  name: string;
  jellyfinAdmin: boolean;
}

export interface UserRow {
  jellyfin_id: string;
  name: string;
  jellyfin_admin: boolean;
  site_admin: boolean;
}

export function IsAdmin(user: User | null): boolean {
  return user?.role === 'admin' || user?.role === 'superadmin';
}
