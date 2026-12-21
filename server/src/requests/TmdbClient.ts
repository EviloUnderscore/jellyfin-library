export interface TmdbResult {
  mediaType: 'movie' | 'tv';
  tmdbId: string;
  name: string;
  originalName: string | null;
  year: number | null;
  overview: string | null;
  posterPath: string | null;
}

interface TmdbItem {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  release_date?: string;
  first_air_date?: string;
  overview?: string;
  poster_path?: string | null;
  popularity?: number;
}

export class TmdbClient {
  constructor(
    private readonly apiKey: string,
    private readonly fetcher: typeof fetch = fetch,
  ) {}

  async Search(query: string): Promise<TmdbResult[]> {
    const params = new URLSearchParams({ api_key: this.apiKey, query, language: 'fr-FR', include_adult: 'false' });
    const body = (await this.Get(`/search/multi?${params}`)) as { results?: TmdbItem[] };
    return (body.results ?? [])
      .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
      .slice(0, 20)
      .map((item) => this.ToResult(item, item.media_type as 'movie' | 'tv'));
  }

  async Find(mediaType: 'movie' | 'tv', tmdbId: string): Promise<TmdbResult | null> {
    const params = new URLSearchParams({ api_key: this.apiKey, language: 'fr-FR' });
    try {
      return this.ToResult((await this.Get(`/${mediaType}/${encodeURIComponent(tmdbId)}?${params}`)) as TmdbItem, mediaType);
    } catch {
      return null;
    }
  }

  private async Get(pathAndQuery: string): Promise<unknown> {
    const response = await this.fetcher(`https://api.themoviedb.org/3${pathAndQuery}`);
    if (!response.ok) {
      throw new Error(`TMDB a répondu ${response.status}`);
    }
    return response.json();
  }

  private ToResult(item: TmdbItem, mediaType: 'movie' | 'tv'): TmdbResult {
    const date = item.release_date || item.first_air_date || '';
    return {
      mediaType,
      tmdbId: String(item.id),
      name: item.title || item.name || '?',
      originalName: item.original_title || item.original_name || null,
      year: date.length >= 4 ? Number(date.slice(0, 4)) : null,
      overview: item.overview || null,
      posterPath: item.poster_path ?? null,
    };
  }
}
