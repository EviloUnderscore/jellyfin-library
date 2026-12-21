import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { NightDetail, NightSummary } from '../models/Night';

@Injectable({ providedIn: 'root' })
export class NightService {
  private readonly http = inject(HttpClient);

  List(): Promise<NightSummary[]> {
    return firstValueFrom(this.http.get<NightSummary[]>('/api/nights'));
  }

  Get(id: number): Promise<NightDetail> {
    return firstValueFrom(this.http.get<NightDetail>(`/api/nights/${id}`));
  }

  async Create(name: string, scheduledAt: string | null): Promise<number> {
    const created = await firstValueFrom(this.http.post<{ id: number }>('/api/nights', { name, scheduledAt }));
    return created.id;
  }

  AddCandidate(id: number, titleId: string): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/nights/${id}/candidates`, { titleId }));
  }

  RemoveCandidate(id: number, titleId: string): Promise<unknown> {
    return firstValueFrom(this.http.delete(`/api/nights/${id}/candidates/${titleId}`));
  }

  Vote(id: number, titleId: string, on: boolean): Promise<unknown> {
    const url = `/api/nights/${id}/votes/${titleId}`;
    return firstValueFrom(on ? this.http.put(url, {}) : this.http.delete(url));
  }

  Close(id: number): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/nights/${id}/close`, {}));
  }

  Reopen(id: number): Promise<unknown> {
    return firstValueFrom(this.http.post(`/api/nights/${id}/reopen`, {}));
  }

  Delete(id: number): Promise<unknown> {
    return firstValueFrom(this.http.delete(`/api/nights/${id}`));
  }
}
