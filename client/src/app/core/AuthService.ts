import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { User } from './User';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly current = signal<User | null>(null);

  readonly user = this.current.asReadonly();
  readonly isAdmin = computed(() => this.current()?.role === 'admin' || this.current()?.role === 'superadmin');
  readonly isSuperadmin = computed(() => this.current()?.role === 'superadmin');

  async LoadCurrentUser(): Promise<void> {
    try {
      this.current.set(await firstValueFrom(this.http.get<User>('/api/auth/me')));
    } catch {
      this.current.set(null);
    }
  }

  async Login(username: string, password: string): Promise<void> {
    this.current.set(await firstValueFrom(this.http.post<User>('/api/auth/login', { username, password })));
  }

  async Logout(): Promise<void> {
    await firstValueFrom(this.http.post('/api/auth/logout', {}));
    this.current.set(null);
  }

  Clear(): void {
    this.current.set(null);
  }
}
