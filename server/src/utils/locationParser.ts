// utils/locationParser.ts

export interface ParsedLocation {
  city: string | null;
  state: string | null;
  stateCode: string | null;
}

// Map of US state names to abbreviations
export const STATE_CODES: Record<string, string> = {
  'Alabama': 'AL',
  'Alaska': 'AK',
  'Arizona': 'AZ',
  'Arkansas': 'AR',
  'California': 'CA',
  'Colorado': 'CO',
  'Connecticut': 'CT',
  'Delaware': 'DE',
  'Florida': 'FL',
  'Georgia': 'GA',
  'Hawaii': 'HI',
  'Idaho': 'ID',
  'Illinois': 'IL',
  'Indiana': 'IN',
  'Iowa': 'IA',
  'Kansas': 'KS',
  'Kentucky': 'KY',
  'Louisiana': 'LA',
  'Maine': 'ME',
  'Maryland': 'MD',
  'Massachusetts': 'MA',
  'Michigan': 'MI',
  'Minnesota': 'MN',
  'Mississippi': 'MS',
  'Missouri': 'MO',
  'Montana': 'MT',
  'Nebraska': 'NE',
  'Nevada': 'NV',
  'New Hampshire': 'NH',
  'New Jersey': 'NJ',
  'New Mexico': 'NM',
  'New York': 'NY',
  'North Carolina': 'NC',
  'North Dakota': 'ND',
  'Ohio': 'OH',
  'Oklahoma': 'OK',
  'Oregon': 'OR',
  'Pennsylvania': 'PA',
  'Rhode Island': 'RI',
  'South Carolina': 'SC',
  'South Dakota': 'SD',
  'Tennessee': 'TN',
  'Texas': 'TX',
  'Utah': 'UT',
  'Vermont': 'VT',
  'Virginia': 'VA',
  'Washington': 'WA',
  'West Virginia': 'WV',
  'Wisconsin': 'WI',
  'Wyoming': 'WY',
  'District of Columbia': 'DC',
};

// Reverse mapping for code to full name
export const STATE_NAMES: Record<string, string> = Object.entries(STATE_CODES).reduce(
  (acc, [name, code]) => {
    acc[code] = name;
    return acc;
  },
  {} as Record<string, string>
);

/**
 * Parse a location string into city, state, and state code
 * Handles formats like:
 * - "San Francisco, CA"
 * - "New York, NY"
 * - "San Francisco, California"
 * - "Remote"
 * - "USA"
 */
export function parseLocation(location: string | null | undefined): ParsedLocation {
  if (!location || !location.trim()) {
    return { city: null, state: null, stateCode: null };
  }

  const trimmed = location.trim();

  // Check if it's a generic location
  if (
    trimmed.toLowerCase() === 'remote' ||
    trimmed.toLowerCase() === 'usa' ||
    trimmed.toLowerCase() === 'united states'
  ) {
    return { city: null, state: null, stateCode: null };
  }

  // Split by comma
  const parts = trimmed.split(',').map((p) => p.trim());

  if (parts.length === 1) {
    // Only one part - could be city or state
    const part = parts[0];

    // Check if it's a state code
    if (part.length === 2 && STATE_NAMES[part.toUpperCase()]) {
      const stateCode = part.toUpperCase();
      return {
        city: null,
        state: STATE_NAMES[stateCode],
        stateCode,
      };
    }

    // Check if it's a state name
    if (STATE_CODES[part]) {
      return {
        city: null,
        state: part,
        stateCode: STATE_CODES[part],
      };
    }

    // Otherwise assume it's a city
    return {
      city: part,
      state: null,
      stateCode: null,
    };
  }

  // Two or more parts - typically "City, State" or "City, State, Country"
  const city = parts[0] || null;
  const statePart = parts[1] || null;

  if (!statePart) {
    return { city, state: null, stateCode: null };
  }

  // Check if state part is a 2-letter code
  if (statePart.length === 2 && STATE_NAMES[statePart.toUpperCase()]) {
    const stateCode = statePart.toUpperCase();
    return {
      city,
      state: STATE_NAMES[stateCode],
      stateCode,
    };
  }

  // Check if state part is a full state name
  if (STATE_CODES[statePart]) {
    return {
      city,
      state: statePart,
      stateCode: STATE_CODES[statePart],
    };
  }

  // Fuzzy match state name (case insensitive)
  const stateNameMatch = Object.keys(STATE_CODES).find(
    (stateName) => stateName.toLowerCase() === statePart.toLowerCase()
  );

  if (stateNameMatch) {
    return {
      city,
      state: stateNameMatch,
      stateCode: STATE_CODES[stateNameMatch],
    };
  }

  // Couldn't parse state
  return {
    city,
    state: statePart,
    stateCode: null,
  };
}

/**
 * Normalize a location string for comparison
 * Useful for caching and deduplication
 */
export function normalizeLocation(location: string | null | undefined): string {
  const parsed = parseLocation(location);

  if (!parsed.city && !parsed.stateCode) {
    return 'NATIONAL';
  }

  if (!parsed.city && parsed.stateCode) {
    return parsed.stateCode;
  }

  if (parsed.city && parsed.stateCode) {
    return `${parsed.city.toLowerCase()}, ${parsed.stateCode}`;
  }

  return location?.trim().toLowerCase() || 'NATIONAL';
}
