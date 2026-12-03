export type Site = 'zillow' | 'realtor' | 'homes' | 'redfin';

export interface ParsedAddress {
  site: Site;
  line: string;
  state: string | null;
  zip: string | null;
}

const ZIP = /^\d{5}$/;
const STATE = /^[A-Za-z]{2}$/;
const STREET_NUMBER = /^\d+[A-Za-z]?$/;

interface SiteParser {
  site: Site;
  host: string;
  parse: (segments: string[]) => ParsedAddress | null;
}

const PARSERS: SiteParser[] = [
  // /homedetails/2127-Woodale-Ave-Ypsilanti-MI-48198/54812406_zpid/
  {
    site: 'zillow',
    host: 'zillow.com',
    parse: (segments) =>
      segments[0] === 'homedetails' ? fromDashedTail('zillow', segments[1]) : null,
  },

  // /realestateandhomes-detail/7412-Willow-Creek-Dr_Ypsilanti_MI_48197_M40176-32867
  {
    site: 'realtor',
    host: 'realtor.com',
    parse: (segments) => {
      if (segments[0] !== 'realestateandhomes-detail' || !segments[1]) {
        return null;
      }
      // Underscores delimit the fields here; dashes only ever join street words,
      // so splitting the whole segment on dashes would swallow the trailing MLS id.
      const [street, city, state, zip] = segments[1].split('_');
      if (!street || !city || !isStreet(street)) {
        return null;
      }
      return {
        site: 'realtor',
        line: titleCase([...words(street), ...words(city)]),
        state: state && STATE.test(state) ? state.toUpperCase() : null,
        zip: zip && ZIP.test(zip) ? zip : null,
      };
    },
  },

  // /property/10340-swan-lake-cir-ypsilanti-mi/bct062zqccmw8/
  {
    site: 'homes',
    host: 'homes.com',
    parse: (segments) => (segments[0] === 'property' ? fromDashedTail('homes', segments[1]) : null),
  },

  // /MI/Ypsilanti/1553-Wismer-St-48198/home/60546638
  {
    site: 'redfin',
    host: 'redfin.com',
    parse: (segments) => {
      const [state, city, street] = segments;
      if (!state || !city || !street || !STATE.test(state) || !isStreet(street)) {
        return null;
      }
      const tokens = words(street);
      const zip = ZIP.test(tokens[tokens.length - 1]) ? tokens.pop()! : null;
      return {
        site: 'redfin',
        line: titleCase([...tokens, ...words(city)]),
        state: state.toUpperCase(),
        zip,
      };
    },
  },
];

export function parseSite(url: string | null): Site | null {
  const parsed = toUrl(url);
  return (parsed && findParser(parsed)?.site) ?? null;
}

export function parseAddress(url: string | null): ParsedAddress | null {
  const parsed = toUrl(url);
  const parser = parsed && findParser(parsed);
  if (!parsed || !parser) {
    return null;
  }

  const segments = parsed.pathname.split('/').filter(Boolean).map(decodeSegment);
  return parser.parse(segments);
}

function toUrl(url: string | null): URL | null {
  if (!url) {
    return null;
  }
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

function findParser({ hostname }: URL): SiteParser | undefined {
  return PARSERS.find(({ host }) => hostname === host || hostname.endsWith(`.${host}`));
}

// Zillow and homes.com both pack street, city, state and an optional ZIP into a
// single dash-joined segment, with the state and ZIP always at the end.
function fromDashedTail(site: Site, segment: string | undefined): ParsedAddress | null {
  if (!segment || !isStreet(segment)) {
    return null;
  }

  const tokens = words(segment);
  const zip = ZIP.test(tokens[tokens.length - 1]) ? tokens.pop()! : null;
  const state =
    tokens.length > 2 && STATE.test(tokens[tokens.length - 1]) ? tokens.pop()!.toUpperCase() : null;

  if (!zip && !state) {
    return null;
  }

  return { site, line: titleCase(tokens), state, zip };
}

function isStreet(segment: string): boolean {
  const tokens = words(segment);
  return tokens.length >= 2 && STREET_NUMBER.test(tokens[0]);
}

function words(dashed: string): string[] {
  return dashed.split('-').filter(Boolean);
}

// homes.com lowercases the whole path, so its words need capitalizing. Tokens that
// already carry capitals are left alone so "NW" and "MI" survive intact.
function titleCase(tokens: string[]): string {
  return tokens
    .map((token) =>
      token === token.toLowerCase() ? token.charAt(0).toUpperCase() + token.slice(1) : token,
    )
    .join(' ');
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}
