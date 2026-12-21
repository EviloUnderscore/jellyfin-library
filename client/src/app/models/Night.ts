export interface NightSummary {
  id: number;
  name: string;
  scheduledAt: string | null;
  createdBy: string;
  createdById: string;
  closedAt: string | null;
  candidateCount: number;
  winner: { id: string; name: string; poster: string | null } | null;
}

export interface NightCandidate {
  titleId: string;
  name: string;
  year: number | null;
  poster: string | null;
  kind: 'movie' | 'series';
  runtime: number | null;
  addedBy: string;
  addedById: string;
  votes: number;
  voters: string[];
  votedByMe: boolean;
}

export interface NightDetail extends NightSummary {
  candidates: NightCandidate[];
}
