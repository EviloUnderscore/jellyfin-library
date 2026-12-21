import { describe, expect, it } from 'vitest';
import { RoleResolver } from '../src/auth/RoleResolver.js';

const row = (name: string, jellyfinAdmin = false, siteAdmin = false) => ({
  jellyfin_id: name,
  name,
  jellyfin_admin: jellyfinAdmin,
  site_admin: siteAdmin,
});

describe('RoleResolver', () => {
  const roles = new RoleResolver(['evilo']);

  it('makes the configured account superadmin whatever its case', () => {
    expect(roles.ToUser(row('Evilo', true)).role).toBe('superadmin');
  });

  it('makes Jellyfin admins and promoted users admin', () => {
    expect(roles.ToUser(row('anna', true)).role).toBe('admin');
    expect(roles.ToUser(row('bob', false, true)).role).toBe('admin');
  });

  it('keeps everyone else a plain user', () => {
    expect(roles.ToUser(row('carl')).role).toBe('user');
  });
});
