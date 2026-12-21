import { NormalizeLanguage } from './LanguageCode.js';
import type { RawMedia, RawMovie, RawSeries, RawTitle } from './RawCatalog.js';

export interface TitleRecord {
  id: string;
  kind: 'movie' | 'series';
  name: string;
  originalName: string | null;
  year: number | null;
  overview: string | null;
  genres: string[];
  directors: string[];
  actors: string[];
  rating: number | null;
  officialRating: string | null;
  originalLanguage: string | null;
  tmdbId: string | null;
  addedOn: string | null;
  runtime: number | null;
  poster: string | null;
  backdrop: string | null;
  height: number | null;
  hdr: string | null;
  audioLangs: string[];
  subtitleLangs: string[];
  checkStatus: string;
  endYear: number | null;
  seriesStatus: string | null;
  episodeCount: number | null;
  details: unknown;
}

export class TitleMapper {
  FromMovie(movie: RawMovie): TitleRecord {
    return {
      ...this.Common(movie, 'movie'),
      runtime: movie.runtime,
      height: movie.video?.height ?? null,
      hdr: this.Hdr([movie]),
      audioLangs: this.AudioLangs([movie]),
      subtitleLangs: this.SubtitleLangs([movie]),
      checkStatus: movie.checks.status,
      endYear: null,
      seriesStatus: null,
      episodeCount: null,
      details: this.Media(movie),
    };
  }

  FromSeries(series: RawSeries): TitleRecord {
    const episodes = series.seasons.flatMap((season) => season.episodes);
    const heights = episodes.map((episode) => episode.video?.height ?? 0);
    return {
      ...this.Common(series, 'series'),
      runtime: null,
      height: heights.length > 0 ? Math.max(...heights) : null,
      hdr: this.Hdr(episodes),
      audioLangs: this.AudioLangs(episodes),
      subtitleLangs: this.SubtitleLangs(episodes),
      checkStatus: series.checks.status,
      endYear: series.endYear,
      seriesStatus: series.status,
      episodeCount: series.episodeCount,
      details: {
        checks: series.checks,
        seasons: series.seasons.map((season) => ({
          number: season.number,
          episodes: season.episodes.map((episode) => ({
            id: episode.id,
            episode: episode.episode,
            title: episode.title,
            ...this.Media(episode),
          })),
        })),
      },
    };
  }

  private Common(title: RawTitle, kind: 'movie' | 'series') {
    return {
      id: title.id,
      kind,
      name: title.title,
      originalName: title.originalTitle,
      year: title.year,
      overview: title.overview,
      genres: title.genres ?? [],
      directors: title.directors ?? [],
      actors: title.cast ?? [],
      rating: title.rating,
      officialRating: title.officialRating,
      originalLanguage: NormalizeLanguage(title.originalLanguage),
      tmdbId: title.tmdb,
      addedOn: title.added || null,
      poster: this.ImageName(title.poster),
      backdrop: this.ImageName(title.backdrop),
    };
  }

  private Media(media: RawMedia) {
    return {
      file: media.file,
      size: media.size,
      bitrate: media.bitrate,
      runtime: media.runtime,
      vo: media.vo,
      video: media.video,
      audio: media.audio,
      subtitles: media.subtitles,
      checks: media.checks,
    };
  }

  private ImageName(path: string | null): string | null {
    return path ? (path.split('/').pop() ?? null) : null;
  }

  private Hdr(items: RawMedia[]): string | null {
    let hdr: string | null = null;
    for (const item of items) {
      if (item.video?.dv) {
        return 'DV';
      }
      const range = item.video?.range;
      if (range && range !== 'SDR' && range !== 'Unknown') {
        hdr = 'HDR';
      }
    }
    return hdr;
  }

  private AudioLangs(items: RawMedia[]): string[] {
    return this.Unique(items.flatMap((item) => item.audio.map((track) => NormalizeLanguage(track.lang))));
  }

  private SubtitleLangs(items: RawMedia[]): string[] {
    return this.Unique(items.flatMap((item) => item.subtitles.map((track) => NormalizeLanguage(track.lang))));
  }

  private Unique(values: (string | null)[]): string[] {
    return [...new Set(values.filter((value): value is string => !!value))].sort();
  }
}
