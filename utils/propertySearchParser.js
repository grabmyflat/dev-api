/**
 * Computes Levenshtein edit distance between two strings
 */
const editDistance = (a, b) => {
  const s1 = a.toLowerCase();
  const s2 = b.toLowerCase();
  const dp = Array.from({ length: s1.length + 1 }, () =>
    Array(s2.length + 1).fill(0)
  );

  for (let i = 0; i <= s1.length; i++) dp[i][0] = i;
  for (let j = 0; j <= s2.length; j++) dp[0][j] = j;

  for (let i = 1; i <= s1.length; i++) {
    for (let j = 1; j <= s2.length; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,       // deletion
        dp[i][j - 1] + 1,       // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
    }
  }
  return dp[s1.length][s2.length];
};

/**
 * Checks if a word fuzzy-matches a target keyword
 * Allows 1 typo for 4-6 chars, 2 typos for 7+ chars
 */
const isFuzzyMatch = (word, target) => {
  const w = word.toLowerCase();
  const t = target.toLowerCase();
  if (w === t) return true;
  if (Math.abs(w.length - t.length) > 2) return false;

  const maxAllowedTypos = t.length <= 3 ? 0 : t.length <= 6 ? 1 : 2;
  return editDistance(w, t) <= maxAllowedTypos;
};

/**
 * Matches single words or adjacent 2-word phrases in tokens against a dictionary
 */
const matchDictionary = (tokens, dictionary) => {
  const matchedValues = new Set();
  const consumedIndices = new Set();

  for (const entry of dictionary) {
    for (const alias of entry.aliases) {
      const aliasWords = alias.toLowerCase().split(/\s+/);

      if (aliasWords.length === 1) {
        tokens.forEach((token, idx) => {
          if (isFuzzyMatch(token, aliasWords[0])) {
            matchedValues.add(entry.value);
            consumedIndices.add(idx);
          }
        });
      } else if (aliasWords.length === 2) {
        for (let i = 0; i < tokens.length - 1; i++) {
          if (
            isFuzzyMatch(tokens[i], aliasWords[0]) &&
            isFuzzyMatch(tokens[i + 1], aliasWords[1])
          ) {
            matchedValues.add(entry.value);
            consumedIndices.add(i);
            consumedIndices.add(i + 1);
          }
        }
      }
    }
  }

  return { values: [...matchedValues], consumedIndices };
};

/**
 * Builds a typo-tolerant regex for unknown locality/description keywords
 * Example: "velacheri" -> matches "Velachery", "madipakam" -> matches "Madipakkam"
 */
exports.buildFuzzyKeywordRegex = (word) => {
  const clean = String(word).toLowerCase().replace(/[^a-z0-9]/g, '');
  if (clean.length <= 3) return new RegExp(clean, 'i');

  const prefix = clean.slice(0, 3);
  const rest = clean
    .slice(3)
    .split('')
    .map((ch) => (/[aeiouy]/.test(ch) ? '[aeiouy]?' : `${ch}?`))
    .join('.?');

  return new RegExp(`${prefix}${rest}`, 'i');
};

const CITY_DICTIONARY = [
  { value: 'Chennai', aliases: ['chennai', 'chenai', 'madras'] },
  { value: 'Bangalore', aliases: ['bangalore', 'bengaluru', 'banglore'] },
  { value: 'Hyderabad', aliases: ['hyderabad', 'hydrabad'] },
  { value: 'Pune', aliases: ['pune', 'poona'] },
  { value: 'Mumbai', aliases: ['mumbai', 'bombay'] },
  { value: 'Delhi', aliases: ['delhi', 'new delhi'] },
  { value: 'Coimbatore', aliases: ['coimbatore', 'kovai'] }
];

const PROPERTY_TYPE_DICTIONARY = [
  { value: 'APARTMENT', aliases: ['apartment', 'aprament', 'aprtment', 'appartment'] },
  { value: 'FLAT', aliases: ['flat', 'flats'] },
  { value: 'INDEPENDENT_HOUSE', aliases: ['house', 'independent house', 'indipendent house'] },
  { value: 'VILLA', aliases: ['villa', 'vila'] },
  { value: 'PG', aliases: ['pg', 'hostel', 'paying guest'] }
];

const GENDER_DICTIONARY = [
  { value: 'FEMALE', aliases: ['female', 'women', 'woman', 'womne', 'girls', 'girl', 'ladies'] },
  { value: 'MALE', aliases: ['male', 'men', 'man', 'boys', 'boy', 'gents'] },
  { value: 'FAMILY', aliases: ['family', 'families'] },
  { value: 'BACHELOR', aliases: ['bachelor', 'bachelors', 'bachlor'] }
];

const OCCUPANCY_DICTIONARY = [
  { value: 'SHARED', aliases: ['sharing', 'shared', 'shairng', 'twin'] },
  { value: 'SINGLE', aliases: ['single', 'private', 'singel'] }
];

const FURNISHING_DICTIONARY = [
  { value: 'FULLY_FURNISHED', aliases: ['fully furnished', 'full furnished'] },
  { value: 'SEMI_FURNISHED', aliases: ['semi furnished', 'semifurnished'] },
  { value: 'UNFURNISHED', aliases: ['unfurnished', 'un furnished'] }
];

const AMENITY_DICTIONARY = [
  { value: 'AC', aliases: ['ac', 'air conditioner', 'air conditioned'] },
  { value: 'Car Parking', aliases: ['car parking', 'car parkng', 'parking', 'parkng'] },
  { value: 'WiFi', aliases: ['wifi', 'internet', 'broadband', 'wify'] },
  { value: 'Washing Machine', aliases: ['washing machine', 'washng machine'] },
  { value: 'Fridge', aliases: ['fridge', 'refrigerator', 'frig'] },
  { value: 'Power Backup', aliases: ['power backup', 'inverter', 'generator'] },
  { value: 'Lift', aliases: ['lift', 'elevator'] },
  { value: 'Gym', aliases: ['gym', 'fitness'] },
  { value: 'Security', aliases: ['security', 'cctv', 'gated'] },
  { value: 'Balcony', aliases: ['balcony', 'balcny'] },
  { value: 'Geyser', aliases: ['geyser', 'heater', 'geysr'] }
];

const PREFERENCE_DICTIONARY = [
  { value: 'Early Bird', aliases: ['early bird'] },
  { value: 'Night Owl', aliases: ['night owl'] },
  { value: 'Fitness Freak', aliases: ['fitness freak'] },
  { value: 'Non-Smoker', aliases: ['non smoker', 'nonsmoker', 'no smoking'] },
  { value: 'Vegetarian', aliases: ['vegetarian', 'vegeterian', 'veg'] },
  { value: 'Pet Friendly', aliases: ['pet friendly'] },
  { value: 'Studious', aliases: ['studious'] },
  { value: 'Sporty', aliases: ['sporty'] },
  { value: 'Music Lover', aliases: ['music lover'] }
];

const STOP_WORDS = new Set([
  'i', 'im', 'need', 'needs', 'want', 'looking', 'for', 'a', 'an', 'the',
  'in', 'at', 'near', 'with', 'and', 'or', 'under', 'below', 'less', 'than',
  'above', 'more', 'between', 'to', 'rent', 'budget', 'rs', 'inr', 'also',
  'ready', 'gender', 'room', 'roommate', 'flatmate', 'furnished', 'semi', 'fully'
]);

const parseAmount = (numStr, suffix) => {
  const num = parseFloat(numStr);
  if (isNaN(num)) return null;
  return suffix && suffix.toLowerCase() === 'k' ? num * 1000 : num;
};

exports.parseSearchQuery = (rawText = '') => {
  const text = String(rawText).trim();
  if (!text) return {};

  const parsed = {
    amenities: [],
    preference: [],
    keywords: []
  };

  // 1. Extract BHK / RK configuration (e.g. "2bhk", "2 bhk", "1rk")
  const bhkMatch = text.match(/\b([1-4])\s*(bhk|rk)\b/i);
  if (bhkMatch) {
    parsed.configuration = `${bhkMatch[1]}${bhkMatch[2].toUpperCase()}`;
  }

  // 2. Extract Rent Range ("under 12k", "below 15000", "8k to 15k")
  const rangeMatch = text.match(
    /\b(\d+(?:\.\d+)?)\s*(k)?\s*(?:-|to|and)\s*(\d+(?:\.\d+)?)\s*(k)?\b/i
  );
  if (rangeMatch) {
    parsed.minRent = parseAmount(rangeMatch[1], rangeMatch[2]);
    parsed.maxRent = parseAmount(rangeMatch[3], rangeMatch[4]);
  } else {
    const maxMatch = text.match(
      /\b(?:under|below|less\s*than|max|upto|up\s*to)\s*(?:rs\.?|₹)?\s*(\d+(?:\.\d+)?)\s*(k)?\b/i
    );
    if (maxMatch) {
      parsed.maxRent = parseAmount(maxMatch[1], maxMatch[2]);
    }

    const minMatch = text.match(
      /\b(?:above|over|more\s*than|min|from)\s*(?:rs\.?|₹)?\s*(\d+(?:\.\d+)?)\s*(k)?\b/i
    );
    if (minMatch) {
      parsed.minRent = parseAmount(minMatch[1], minMatch[2]);
    }
  }

  // 3. Tokenize words for fuzzy dictionary matching
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const cityMatch = matchDictionary(tokens, CITY_DICTIONARY);
  if (cityMatch.values.length > 0) parsed.city = cityMatch.values[0];

  const typeMatch = matchDictionary(tokens, PROPERTY_TYPE_DICTIONARY);
  if (typeMatch.values.length > 0) parsed.propertyType = typeMatch.values[0];

  const genderMatch = matchDictionary(tokens, GENDER_DICTIONARY);
  if (genderMatch.values.length > 0) parsed.preferredTenant = genderMatch.values[0];

  const furnishingMatch = matchDictionary(tokens, FURNISHING_DICTIONARY);
  if (furnishingMatch.values.length > 0) parsed.furnishing = furnishingMatch.values[0];

  const occupancyMatch = matchDictionary(tokens, OCCUPANCY_DICTIONARY);
  if (occupancyMatch.values.length > 0) {
    parsed.occupancy = occupancyMatch.values[0];
    if (parsed.occupancy === 'SHARED') parsed.lookingFor = 'Roommate';
  }

  if (tokens.some((t) => isFuzzyMatch(t, 'roommate') || isFuzzyMatch(t, 'flatmate'))) {
    parsed.lookingFor = 'Roommate';
  }

  const amenityMatch = matchDictionary(tokens, AMENITY_DICTIONARY);
  parsed.amenities = amenityMatch.values;

  const prefMatch = matchDictionary(tokens, PREFERENCE_DICTIONARY);
  parsed.preference = prefMatch.values;

  // 4. Collect unconsumed meaningful words (such as localities: "velachery", "madipakkam")
  const allConsumed = new Set([
    ...cityMatch.consumedIndices,
    ...typeMatch.consumedIndices,
    ...genderMatch.consumedIndices,
    ...furnishingMatch.consumedIndices,
    ...occupancyMatch.consumedIndices,
    ...amenityMatch.consumedIndices,
    ...prefMatch.consumedIndices
  ]);

  const remainingKeywords = tokens.filter((word, idx) => {
    if (allConsumed.has(idx)) return false;
    if (word.length < 3) return false;
    if (STOP_WORDS.has(word)) return false;
    if (/^\d+k?$/.test(word)) return false;
    if (/^[1-4](bhk|rk)$/.test(word)) return false;
    return true;
  });

  parsed.keywords = [...new Set(remainingKeywords)];

  return parsed;
};
