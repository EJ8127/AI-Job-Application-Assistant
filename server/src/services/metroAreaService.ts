// services/metroAreaService.ts

export interface MetroArea {
  code: string;
  name: string;
  stateCode: string;
}

/**
 * Top 50 US Metro Areas by population
 * Metro area codes from BLS OEWS program (5-digit MSA codes padded to 7 digits)
 * Format: 7-digit code with leading zeros
 */
const METRO_AREAS: Record<string, MetroArea> = {
  // Major Tech Hubs
  'San Francisco': { code: '0041860', name: 'San Francisco-Oakland-Hayward, CA', stateCode: 'CA' },
  'San Jose': { code: '0041940', name: 'San Jose-Sunnyvale-Santa Clara, CA', stateCode: 'CA' },
  'Seattle': { code: '0042660', name: 'Seattle-Tacoma-Bellevue, WA', stateCode: 'WA' },
  'Austin': { code: '0012420', name: 'Austin-Round Rock, TX', stateCode: 'TX' },
  'Boston': { code: '0014460', name: 'Boston-Cambridge-Nashua, MA-NH', stateCode: 'MA' },

  // Top 10 by Population
  'New York': { code: '0035620', name: 'New York-Newark-Jersey City, NY-NJ-PA', stateCode: 'NY' },
  'Los Angeles': { code: '0031080', name: 'Los Angeles-Long Beach-Anaheim, CA', stateCode: 'CA' },
  'Chicago': { code: '0016980', name: 'Chicago-Naperville-Elgin, IL-IN-WI', stateCode: 'IL' },
  'Dallas': { code: '0019100', name: 'Dallas-Fort Worth-Arlington, TX', stateCode: 'TX' },
  'Houston': { code: '0026420', name: 'Houston-The Woodlands-Sugar Land, TX', stateCode: 'TX' },
  'Washington': { code: '0047900', name: 'Washington-Arlington-Alexandria, DC-VA-MD-WV', stateCode: 'DC' },
  'Miami': { code: '0033100', name: 'Miami-Fort Lauderdale-West Palm Beach, FL', stateCode: 'FL' },
  'Philadelphia': { code: '0037980', name: 'Philadelphia-Camden-Wilmington, PA-NJ-DE-MD', stateCode: 'PA' },
  'Atlanta': { code: '0012060', name: 'Atlanta-Sandy Springs-Roswell, GA', stateCode: 'GA' },

  // Other Major Metros
  'Phoenix': { code: '0038060', name: 'Phoenix-Mesa-Scottsdale, AZ', stateCode: 'AZ' },
  'San Diego': { code: '0041740', name: 'San Diego-Carlsbad, CA', stateCode: 'CA' },
  'Minneapolis': { code: '0033460', name: 'Minneapolis-St. Paul-Bloomington, MN-WI', stateCode: 'MN' },
  'Tampa': { code: '0045300', name: 'Tampa-St. Petersburg-Clearwater, FL', stateCode: 'FL' },
  'Denver': { code: '0019740', name: 'Denver-Aurora-Lakewood, CO', stateCode: 'CO' },
  'St. Louis': { code: '0041180', name: 'St. Louis, MO-IL', stateCode: 'MO' },
  'Baltimore': { code: '0012580', name: 'Baltimore-Columbia-Towson, MD', stateCode: 'MD' },
  'Charlotte': { code: '0016740', name: 'Charlotte-Concord-Gastonia, NC-SC', stateCode: 'NC' },
  'Orlando': { code: '0036740', name: 'Orlando-Kissimmee-Sanford, FL', stateCode: 'FL' },
  'San Antonio': { code: '0041700', name: 'San Antonio-New Braunfels, TX', stateCode: 'TX' },
  'Portland': { code: '0038900', name: 'Portland-Vancouver-Hillsboro, OR-WA', stateCode: 'OR' },
  'Sacramento': { code: '0040900', name: 'Sacramento--Roseville--Arden-Arcade, CA', stateCode: 'CA' },
  'Pittsburgh': { code: '0038300', name: 'Pittsburgh, PA', stateCode: 'PA' },
  'Las Vegas': { code: '0029820', name: 'Las Vegas-Henderson-Paradise, NV', stateCode: 'NV' },
  'Cincinnati': { code: '0017140', name: 'Cincinnati, OH-KY-IN', stateCode: 'OH' },
  'Kansas City': { code: '0028140', name: 'Kansas City, MO-KS', stateCode: 'MO' },
  'Columbus': { code: '0018140', name: 'Columbus, OH', stateCode: 'OH' },
  'Indianapolis': { code: '0026900', name: 'Indianapolis-Carmel-Anderson, IN', stateCode: 'IN' },
  'Cleveland': { code: '0017460', name: 'Cleveland-Elyria, OH', stateCode: 'OH' },
  'Nashville': { code: '0034980', name: 'Nashville-Davidson--Murfreesboro--Franklin, TN', stateCode: 'TN' },
  'Virginia Beach': { code: '0047260', name: 'Virginia Beach-Norfolk-Newport News, VA-NC', stateCode: 'VA' },
  'Providence': { code: '0039300', name: 'Providence-Warwick, RI-MA', stateCode: 'RI' },
  'Milwaukee': { code: '0033340', name: 'Milwaukee-Waukesha-West Allis, WI', stateCode: 'WI' },
  'Jacksonville': { code: '0027260', name: 'Jacksonville, FL', stateCode: 'FL' },
  'Oklahoma City': { code: '0036420', name: 'Oklahoma City, OK', stateCode: 'OK' },
  'Raleigh': { code: '0039580', name: 'Raleigh, NC', stateCode: 'NC' },
  'Memphis': { code: '0032820', name: 'Memphis, TN-MS-AR', stateCode: 'TN' },
  'Richmond': { code: '0040060', name: 'Richmond, VA', stateCode: 'VA' },
  'Louisville': { code: '0031140', name: 'Louisville/Jefferson County, KY-IN', stateCode: 'KY' },
  'New Orleans': { code: '0035380', name: 'New Orleans-Metairie, LA', stateCode: 'LA' },
  'Salt Lake City': { code: '0041620', name: 'Salt Lake City, UT', stateCode: 'UT' },
  'Hartford': { code: '0025540', name: 'Hartford-West Hartford-East Hartford, CT', stateCode: 'CT' },
  'Buffalo': { code: '0015380', name: 'Buffalo-Cheektowaga-Niagara Falls, NY', stateCode: 'NY' },
  'Birmingham': { code: '0013820', name: 'Birmingham-Hoover, AL', stateCode: 'AL' },
  'Rochester': { code: '0040380', name: 'Rochester, NY', stateCode: 'NY' },
  'Detroit': { code: '0019820', name: 'Detroit-Warren-Dearborn, MI', stateCode: 'MI' },
};

/**
 * Lookup metro area by city name
 * Returns null if not found in our mapping
 */
export function lookupMetroAreaByCity(
  city: string | null,
  stateCode: string | null
): MetroArea | null {
  if (!city) {
    return null;
  }

  const cityNormalized = city.trim().toLowerCase();

  // Direct lookup (case insensitive)
  const directMatch = Object.entries(METRO_AREAS).find(
    ([key]) => key.toLowerCase() === cityNormalized
  );

  if (directMatch) {
    return directMatch[1];
  }

  // Fuzzy matching for common variations
  // e.g., "SF" -> "San Francisco", "NYC" -> "New York"
  const abbreviations: Record<string, string> = {
    'sf': 'San Francisco',
    'sfbay': 'San Francisco',
    'bay area': 'San Francisco',
    'nyc': 'New York',
    'la': 'Los Angeles',
    'dc': 'Washington',
    'dmv': 'Washington',
    'philly': 'Philadelphia',
    'chi': 'Chicago',
    'pitt': 'Pittsburgh',
    'vegas': 'Las Vegas',
  };

  const abbrevMatch = abbreviations[cityNormalized];
  if (abbrevMatch) {
    return METRO_AREAS[abbrevMatch];
  }

  // Partial match (e.g., "San Fran" matches "San Francisco")
  const partialMatch = Object.entries(METRO_AREAS).find(
    ([key]) => key.toLowerCase().includes(cityNormalized) || cityNormalized.includes(key.toLowerCase())
  );

  if (partialMatch) {
    return partialMatch[1];
  }

  // If state code provided, try to match within that state
  if (stateCode) {
    const stateMatch = Object.entries(METRO_AREAS).find(
      ([_, metro]) =>
        metro.stateCode === stateCode &&
        metro.name.toLowerCase().includes(cityNormalized)
    );

    if (stateMatch) {
      return stateMatch[1];
    }
  }

  return null;
}

/**
 * Get all metro areas for a given state
 */
export function getMetroAreasByState(stateCode: string): MetroArea[] {
  return Object.values(METRO_AREAS).filter(
    (metro) => metro.stateCode === stateCode
  );
}

/**
 * Check if a metro area code is valid
 */
export function isValidMetroCode(code: string): boolean {
  return Object.values(METRO_AREAS).some((metro) => metro.code === code);
}
