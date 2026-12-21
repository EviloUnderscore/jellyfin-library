import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/AuthService';
import { ImageUrl, LanguageName, Quality } from '../../core/Format';
import { Kind, TitleSummary } from '../../models/Title';
import { CatalogService } from '../../services/CatalogService';

type Sort = 'name' | 'added' | 'year' | 'rating';

@Component({
  selector: 'app-catalog-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './CatalogPage.html',
  styleUrl: './CatalogPage.scss',
})
export class CatalogPage {
  private readonly catalogService = inject(CatalogService);
  protected readonly auth = inject(AuthService);

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly kind = signal<Kind>('movie');
  protected readonly query = signal('');
  protected readonly genre = signal('');
  protected readonly french = signal(false);
  protected readonly frenchSubs = signal(false);
  protected readonly uhd = signal(false);
  protected readonly status = signal('');
  protected readonly sort = signal<Sort>('added');

  protected readonly titles = computed(() => this.catalogService.catalog()?.titles ?? []);
  protected readonly counts = computed(() => ({
    movie: this.titles().filter((title) => title.kind === 'movie').length,
    series: this.titles().filter((title) => title.kind === 'series').length,
  }));
  protected readonly genres = computed(() =>
    [...new Set(this.titles().filter((title) => title.kind === this.kind()).flatMap((title) => title.genres))].sort(),
  );
  protected readonly visible = computed(() => this.Filter(this.titles()));
  protected readonly imageUrl = ImageUrl;
  protected readonly quality = Quality;
  protected readonly languageName = LanguageName;

  constructor() {
    this.catalogService
      .Load()
      .catch(() => this.error.set('Impossible de charger le catalogue.'))
      .finally(() => this.loading.set(false));
  }

  protected Reset(): void {
    this.query.set('');
    this.genre.set('');
    this.french.set(false);
    this.frenchSubs.set(false);
    this.uhd.set(false);
    this.status.set('');
  }

  private Filter(titles: TitleSummary[]): TitleSummary[] {
    const query = this.Normalize(this.query());
    const result = titles.filter(
      (title) =>
        title.kind === this.kind() &&
        (!query || this.Normalize(`${title.name} ${title.originalName ?? ''}`).includes(query)) &&
        (!this.genre() || title.genres.includes(this.genre())) &&
        (!this.french() || title.audioLangs.includes('fr')) &&
        (!this.frenchSubs() || title.subtitleLangs.includes('fr')) &&
        (!this.uhd() || (title.height ?? 0) >= 1500) &&
        (!this.status() || title.checkStatus === this.status()),
    );
    return result.sort((a, b) => this.Compare(a, b));
  }

  private Compare(a: TitleSummary, b: TitleSummary): number {
    switch (this.sort()) {
      case 'added':
        return (b.addedOn ?? '').localeCompare(a.addedOn ?? '') || a.name.localeCompare(b.name);
      case 'year':
        return (b.year ?? 0) - (a.year ?? 0);
      case 'rating':
        return (b.rating ?? 0) - (a.rating ?? 0);
      default:
        return a.name.localeCompare(b.name, 'fr');
    }
  }

  private Normalize(value: string): string {
    return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }
}
