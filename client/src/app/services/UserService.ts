import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AppUser } from '../models/AppUser';

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  List(): Promise<AppUser[]> {
    return firstValueFrom(this.http.get<AppUser[]>('/api/users'));
  }

  SetSiteAdmin(id: string, siteAdmin: boolean): Promise<unknown> {
    return firstValueFrom(this.http.patch(`/api/users/${id}`, { siteAdmin }));
  }
}
