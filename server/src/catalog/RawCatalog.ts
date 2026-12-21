export interface RawVideo {
  codec: string | null;
  width: number | null;
  height: number | null;
  range: string | null;
  dv: number | null;
  label: string | null;
}

export interface RawTrack {
  lang: string | null;
  codec: string;
  channels?: number | null;
  layout?: string | null;
  title?: string | null;
  external?: boolean;
  forced?: boolean;
  sdh?: boolean;
}

export interface RawChecks {
  status: 'ok' | 'subs' | 'unreadable';
  playback?: string[];
  subtitles?: string[];
  counts?: Record<string, number>;
}

export interface RawMedia {
  file: string | null;
  size: number | null;
  bitrate: number | null;
  runtime: number | null;
  videoCount: number;
  video: RawVideo | null;
  audio: RawTrack[];
  subtitles: RawTrack[];
  vo: string | null;
  checks: RawChecks;
}

export interface RawTitle {
  id: string;
  title: string;
  originalTitle: string | null;
  year: number | null;
  overview: string | null;
  genres: string[];
  directors: string[];
  cast: string[];
  rating: number | null;
  officialRating: string | null;
  originalLanguage: string | null;
  tmdb: string | null;
  added: string | null;
  poster: string | null;
  backdrop: string | null;
}

export interface RawEpisode extends RawMedia {
  id: string;
  season: number | null;
  episode: number | null;
  title: string | null;
}

export interface RawMovie extends RawTitle, RawMedia {}

export interface RawSeries extends RawTitle {
  status: string | null;
  endYear: number | null;
  episodeCount: number;
  checks: RawChecks;
  seasons: { number: number; episodes: RawEpisode[] }[];
}

export interface RawCatalog {
  generatedAt: string;
  movies: RawMovie[];
  series: RawSeries[];
}
