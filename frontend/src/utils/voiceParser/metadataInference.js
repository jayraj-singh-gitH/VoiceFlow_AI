// Priority and category inference helpers with explicit provenance labels.

const PRIORITY_PATTERNS = [
  {
    regex: /\b(?:with\s+)?urgent\s+priority\b|\bpriority\s*(?::|is|to)?\s*urgent\b/i,
    priority: 'high',
    source: 'inferred',
    reason: 'inferred from "urgent"',
  },
  {
    regex: /\b(?:with\s+)?high\s+priority\b|\bpriority\s*(?::|is|to)?\s*high\b/i,
    priority: 'high',
    source: 'explicit',
    reason: 'explicitly requested',
  },
  {
    regex: /\b(?:with\s+)?medium\s+priority\b|\bpriority\s*(?::|is|to)?\s*medium\b/i,
    priority: 'medium',
    source: 'explicit',
    reason: 'explicitly requested',
  },
  {
    regex: /\b(?:with\s+)?low\s+priority\b|\bpriority\s*(?::|is|to)?\s*low\b/i,
    priority: 'low',
    source: 'explicit',
    reason: 'explicitly requested',
  },
  {
    regex: /\b(?:urgent|asap|immediately|critical|right\s+away)\b/i,
    priority: 'high',
    source: 'inferred',
    reason: 'inferred from urgency keyword',
    stripFromTitle: false,
  },
  {
    regex: /\b(?:important|major|must\s+finish)\b/i,
    priority: 'high',
    source: 'inferred',
    reason: 'inferred from importance keyword',
    stripFromTitle: false,
  },
  {
    regex: /\b(?:optional|whenever\s+possible|low\s+importance|if\s+possible|no\s+rush)\b/i,
    priority: 'low',
    source: 'inferred',
    reason: 'inferred from low-urgency phrasing',
    stripFromTitle: true,
  },
];

// Keep descriptive adjectives like "important project meeting" inside the title
// unless the phrase is purely a priority specifier like "with high priority".
export const inferPriority = (text) => {
  for (const rule of PRIORITY_PATTERNS) {
    const match = text.match(rule.regex);
    if (match) {
      const shouldStrip = rule.stripFromTitle !== false;
      return {
        priority: rule.priority,
        matched: shouldStrip ? match[0] : null,
        source: rule.source,
        reason: rule.reason,
      };
    }
  }

  return {
    priority: 'medium',
    matched: null,
    source: 'default',
    reason: 'default priority',
  };
};

const CATEGORY_RULES = [
  {
    category: 'Education',
    keywords: [
      /\bstudy(?:ing)?\b/i,
      /\brevise|revision\b/i,
      /\bassignment(?:s)?\b/i,
      /\bexam(?:ination)?(?:s)?\b/i,
      /\btest(?:s)?\b/i,
      /\bquiz(?:zes)?\b/i,
      /\bpython\b/i,
      /\bdsa\b/i,
      /\bdata\s+structures?\b/i,
      /\balgorithms?\b/i,
      /\boperating\s+systems?\b/i,
      /\bhomework\b/i,
      /\blecture(?:s)?\b/i,
      /\bcourse(?:work)?\b/i,
      /\bprofessor\b/i,
      /\bcollege|university\b/i,
      /\blab\s+report\b/i,
      /\bthesis\b/i,
      /\bcoding|programming|leetcode\b/i,
    ],
  },
  {
    category: 'Fitness',
    keywords: [
      /\bgym\b/i,
      /\bworkout|work\s+out\b/i,
      /\bexercise\b/i,
      /\b(?:go\s+for\s+a\s+)?run(?:ning)?\b/i,
      /\bjog(?:ging)?\b/i,
      /\byoga\b/i,
      /\bswim(?:ming)?\b/i,
      /\bcycling|bike\s+ride\b/i,
      /\bcardio\b/i,
      /\bfitness\b/i,
      /\bbadminton|cricket|football|basketball|tennis\b/i,
    ],
  },
  {
    category: 'Work / Project',
    keywords: [
      /\bmeeting(?:s)?\b/i,
      /\bproject(?:\s+team|\s+report|\s+manager|\s+work)?\b/i,
      /\bmanager|boss|client|team\b/i,
      /\bpresentation|slides\b/i,
      /\bstandup|sprint|sync\b/i,
      /\bdeploy(?:ment)?\b/i,
      /\breport\b/i,
      /\bdeadline\b/i,
      /\boffice\b/i,
      /\binterview\b/i,
      /\bproposal|milestone|demo\b/i,
    ],
  },
  {
    category: 'Personal',
    keywords: [
      /\bgrocer(?:y|ies)\b/i,
      /\bbuy\b/i,
      /\bshop(?:ping)?\b/i,
      /\bbank|bill(?:s)?|rent\b/i,
      /\blaundry|clean(?:ing)?|cook(?:ing)?\b/i,
      /\bdoctor|dentist|clinic|pharmacy\b/i,
      /\bhaircut\b/i,
      /\bfamily\b/i,
    ],
  },
];

export const inferCategory = (text) => {
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((regex) => regex.test(text))) {
      return {
        category: rule.category,
        source: 'inferred',
        reason: `inferred as ${rule.category}`,
      };
    }
  }

  return {
    category: '',
    source: 'default',
    reason: 'not specified',
  };
};
