// Transcript normalisation helpers for informal spoken commands.

export const normalizeTranscript = (rawText) => {
  const originalText = typeof rawText === 'string' ? rawText.trim() : '';
  if (!originalText) {
    return { originalText: '', normalized: '', body: '' };
  }

  let normalized = originalText
    .replace(/\s+/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .trim();

  // Fix common informal spoken grammar without changing meaning.
  normalized = normalized
    .replace(/\btomorrow\s+in\s+(?:the\s+)?(early\s+morning|morning|late\s+morning|afternoon|evening|late\s+evening|night)\b/gi, 'tomorrow $1')
    .replace(/\btoday\s+in\s+(?:the\s+)?(early\s+morning|morning|late\s+morning|afternoon|evening|late\s+evening|night)\b/gi, 'today $1')
    .replace(/\bin\s+the\s+(early\s+morning|morning|late\s+morning|afternoon|evening|late\s+evening|night)\b/gi, '$1')
    .replace(/\b(a|p)\.?\s*m\.?\b/gi, (_, meridiem) => `${meridiem.toLowerCase()}m`)
    .replace(/\bdont\b/gi, "don't")
    .replace(/\bim\b/gi, "I'm");

  // Strip trailing sentence punctuation only for pattern matching.
  const body = normalized.replace(/[.!?]+$/, '').trim();

  return { originalText, normalized, body };
};

export const cleanExtractedTitle = (value) => {
  let result = (value || '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '')
    .trim();

  // Iteratively peel dangling prepositions/connectors from either end.
  let prev;
  do {
    prev = result;
    result = result
      .replace(/^(?:and|then|so|that|to|for|about|on|at|by|before|in|of|with|please|just)\s+/i, '')
      .replace(/\s+(?:and|or|to|for|about|on|at|by|before|in|of|with|from|the|a|an|my|during|please|just)$/i, '')
      .replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '')
      .trim();
  } while (result !== prev);

  return result;
};

const KNOWN_TERMS = new Map([
  ['python', 'Python'],
  ['dsa', 'DSA'],
  ['ai', 'AI'],
  ['ml', 'ML'],
  ['sql', 'SQL'],
  ['api', 'API'],
  ['os', 'OS'],
  ['ui', 'UI'],
  ['ux', 'UX'],
  ['js', 'JS'],
  ['javascript', 'JavaScript'],
  ['typescript', 'TypeScript'],
  ['mongodb', 'MongoDB'],
  ['react', 'React'],
  ['nodejs', 'Node.js'],
  ['leetcode', 'LeetCode'],
  ['github', 'GitHub'],
  ['asap', 'ASAP'],
]);

export const formatTitleCase = (raw) => {
  const cleaned = cleanExtractedTitle(raw);
  if (!cleaned) return '';

  const words = cleaned.split(' ').map((word, index) => {
    const lower = word.toLowerCase();
    if (KNOWN_TERMS.has(lower)) return KNOWN_TERMS.get(lower);
    // Keep already-capitalized proper nouns or acronyms untouched (e.g. Rahul, Python).
    if (word !== lower) return word;
    if (index === 0) {
      return word.charAt(0).toUpperCase() + word.slice(1);
    }
    return word;
  });

  return words.join(' ');
};

export const formatSentenceStart = (value) => {
  const trimmed = (value || '').trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
};
