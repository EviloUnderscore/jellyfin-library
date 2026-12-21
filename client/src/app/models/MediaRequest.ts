export type RequestStatus = 'open' | 'available' | 'rejected';

export interface MediaRequest {
  id: number;
  mediaType: 'movie' | 'tv';
  tmdbId: string;
  name: string;
  year: number | null;
  overview: string | null;
  posterPath: string | null;
  status: RequestStatus;
  requestedBy: string;
  createdAt: string;
  resolvedAt: string | null;
  votes: number;
  voters: string[];
  votedByMe: boolean;
  titleId: string | null;
}

export interface SearchResult {
  mediaType: 'movie' | 'tv';
  tmdbId: string;
  name: string;
  originalName: string | null;
  year: number | null;
  overview: string | null;
  posterPath: string | null;
  inLibrary: boolean;
  requested: boolean;
}
