import { Role } from '../core/User';

export interface AppUser {
  id: string;
  name: string;
  role: Role;
  jellyfinAdmin: boolean;
  siteAdmin: boolean;
  lastLoginAt: string;
}
