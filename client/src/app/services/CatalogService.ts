import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Catalog, TitleDetail } from '../models/Title';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly cache = signal<Catalog | null>(null);

  readonly catalog = this.cache.asReadonly();

  async Load(force = false): Promise<Catalog> {
    const cached = this.cache();
    if (cached && !force) {
      return cached;
    }
    const catalog = await firstValueFrom(this.http.get<Catalog>('/api/catalog'));
    this.cache.set(catalog);
    return catalog;
  }

  Get(id: string): Promise<TitleDetail> {
    return firstValueFrom(this.http.get<TitleDetail>(`/api/catalog/${id}`));
  }
}
