export type Kind = 'movie' | 'series';
export type CheckStatus = 'ok' | 'subs' | 'unreadable';

export interface TitleSummary {
  id: string;
  kind: Kind;
  name: string;
  originalName: string | null;
  year: number | null;
  genres: string[];
  rating: number | null;
  originalLanguage: string | null;
  addedOn: string | null;
  runtime: number | null;
  poster: string | null;
  height: number | null;
  hdr: string | null;
  audioLangs: string[];
  subtitleLangs: string[];
  episodeCount: number | null;
  checkStatus?: CheckStatus;
}

export interface Track {
  lang: string | null;
  codec: string;
  channels?: number | null;
  layout?: string | null;
  title?: string | null;
  external?: boolean;
  forced?: boolean;
  sdh?: boolean;
}

export interface Checks {
  status: CheckStatus;
  playback?: string[];
  subtitles?: string[];
  counts?: Record<string, number>;
}

export interface MediaInfo {
  file: string | null;
  size: number | null;
  bitrate: number | null;
  runtime: number | null;
  vo: string | null;
  video: { codec: string | null; width: number | null; height: number | null; range: string | null; dv: number | null; label: string | null } | null;
  audio: Track[];
  subtitles: Track[];
  checks: Checks;
}

export interface Episode extends Partial<MediaInfo> {
  id: string;
  episode: number | null;
  title: string | null;
  runtime: number | null;
}

export interface TitleDetail extends TitleSummary {
  overview: string | null;
  directors: string[];
  actors: string[];
  officialRating: string | null;
  tmdbId: string | null;
  backdrop: string | null;
  endYear: number | null;
  seriesStatus: string | null;
  details: (Partial<MediaInfo> & { checks?: Checks; seasons?: { number: number; episodes: Episode[] }[] }) | null;
}

export interface Catalog {
  updatedAt: string | null;
  titles: TitleSummary[];
}
