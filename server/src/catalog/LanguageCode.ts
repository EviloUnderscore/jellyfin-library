const ALIASES: Record<string, string> = {
  ben: 'bn', deu: 'de', ger: 'de', eng: 'en', spa: 'es', fas: 'fa', per: 'fa', fin: 'fi', fra: 'fr', fre: 'fr',
  heb: 'he', hin: 'hi', hye: 'hy', arm: 'hy', ita: 'it', jpn: 'ja', kor: 'ko', nld: 'nl', dut: 'nl', nor: 'no',
  por: 'pt', rus: 'ru', swe: 'sv', ukr: 'uk', zho: 'zh', chi: 'zh', cn: 'zh', dan: 'da', pol: 'pl', ara: 'ar', tur: 'tr',
};

export function NormalizeLanguage(code: string | null | undefined): string | null {
  if (!code || code === 'zxx' || code === 'und') {
    return null;
  }
  const lower = code.toLowerCase();
  return ALIASES[lower] ?? lower;
}
