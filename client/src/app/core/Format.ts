const LANGUAGES: Record<string, string> = {
  en: 'Anglais', fr: 'Français', es: 'Espagnol', de: 'Allemand', it: 'Italien', ja: 'Japonais', ko: 'Coréen',
  zh: 'Chinois', hi: 'Hindi', he: 'Hébreu', uk: 'Ukrainien', ru: 'Russe', pl: 'Polonais', pt: 'Portugais',
  nl: 'Néerlandais', sv: 'Suédois', da: 'Danois', no: 'Norvégien', fa: 'Persan', ar: 'Arabe', tr: 'Turc',
};

export function LanguageName(code: string | null | undefined): string {
  return code ? (LANGUAGES[code] ?? code.toUpperCase()) : '?';
}

export function Quality(height: number | null | undefined): string {
  if (!height) {
    return '';
  }
  if (height >= 1500) {
    return '4K';
  }
  if (height >= 900) {
    return '1080p';
  }
  return height >= 650 ? '720p' : 'SD';
}

export function Duration(minutes: number | null | undefined): string {
  if (!minutes) {
    return '';
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return hours > 0 ? `${hours} h ${String(rest).padStart(2, '0')}` : `${rest} min`;
}

export function Size(bytes: number | null | undefined): string {
  return bytes ? `${(bytes / 1e9).toFixed(1)} Go` : '';
}

export function ImageUrl(name: string | null | undefined): string | null {
  return name ? `/api/images/${name}` : null;
}

export function TmdbPoster(path: string | null | undefined): string | null {
  return path ? `https://image.tmdb.org/t/p/w185${path}` : null;
}

export function ErrorMessage(error: unknown, fallback: string): string {
  const body = (error as { error?: { error?: string } })?.error;
  return body?.error ?? fallback;
}

export function JellyfinUrl(id: string): string {
  return `https://media.evilo.eu/web/#/details?id=${id}`;
}
