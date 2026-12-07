import { ka } from '~/i18n/ka';

/**
 * Industry-specific wording for the Georgian UI. The base strings (ka.ts and some page
 * literals) use the aesthetics vocabulary: კლიენტი / სპეციალისტი / სერვისი. Dental tenants
 * say პაციენტი / ექიმი / პროცედურა. Georgian declension differs between სერვისი and
 * პროცედურა, so the irregular forms are listed explicitly.
 */
const DENTAL_WORDS: Record<string, string> = {
  სერვისი: 'პროცედურა',
  სერვისს: 'პროცედურას',
  სერვისმა: 'პროცედურამ',
  სერვისზე: 'პროცედურაზე',
  სერვისთან: 'პროცედურასთან',
  სერვისად: 'პროცედურად',
  სერვისისთვის: 'პროცედურისთვის',
};

const DENTAL_STEMS: [RegExp, string][] = [
  [/კლიენტ/g, 'პაციენტ'],
  [/სპეციალისტ/g, 'ექიმ'],
  [/სერვის/g, 'პროცედურ'],
];

const WORD = /[ა-ჰ]+/g;

function localizeDental(text: string): string {
  return text.replace(WORD, (word) => {
    const exact = DENTAL_WORDS[word];
    if (exact) return exact;
    let out = word;
    for (const [stem, replacement] of DENTAL_STEMS) out = out.replace(stem, replacement);
    return out;
  });
}

let activeIndustry = '';

/** Rewrites a Georgian UI string for the active tenant's industry. */
export function localize(text: string): string {
  return activeIndustry === 'dental' ? localizeDental(text) : text;
}

function rewriteDeep(node: Record<string, unknown>): void {
  for (const [key, value] of Object.entries(node)) {
    if (typeof value === 'string') node[key] = localize(value);
    else if (value && typeof value === 'object') rewriteDeep(value as Record<string, unknown>);
  }
}

let applied = false;

/**
 * Sets the industry and rewrites the shared `ka` dictionary once, before the app renders.
 * Called by TenantProvider as soon as the tenant is known.
 */
export function applyIndustryTerms(industry: string): void {
  if (applied) return;
  applied = true;
  activeIndustry = industry.toLowerCase();
  if (activeIndustry !== 'dental') return;
  rewriteDeep(ka as unknown as Record<string, unknown>);
}
