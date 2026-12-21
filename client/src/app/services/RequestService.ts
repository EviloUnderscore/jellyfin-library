import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { MediaRequest, RequestStatus, SearchResult } from '../models/MediaRequest';

@Injectable({ providedIn: 'root' })
export class RequestService {
  private readonly http = inject(HttpClient);

  List(): Promise<MediaRequest[]> {
    return firstValueFrom(this.http.get<MediaRequest[]>('/api/requests'));
  }

  Search(query: string): Promise<SearchResult[]> {
    return firstValueFrom(this.http.get<SearchResult[]>('/api/requests/search', { params: new HttpParams().set('q', query) }));
  }

  Create(result: SearchResult): Promise<unknown> {
    return firstValueFrom(this.http.post('/api/requests', { mediaType: result.mediaType, tmdbId: result.tmdbId }));
  }

  Vote(id: number, on: boolean): Promise<unknown> {
    const url = `/api/requests/${id}/vote`;
    return firstValueFrom(on ? this.http.put(url, {}) : this.http.delete(url));
  }

  SetStatus(id: number, status: RequestStatus): Promise<unknown> {
    return firstValueFrom(this.http.patch(`/api/requests/${id}`, { status }));
  }

  Delete(id: number): Promise<unknown> {
    return firstValueFrom(this.http.delete(`/api/requests/${id}`));
  }
}
