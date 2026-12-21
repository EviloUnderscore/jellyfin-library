export type Role = 'user' | 'admin' | 'superadmin';

export interface User {
  id: string;
  name: string;
  role: Role;
}
