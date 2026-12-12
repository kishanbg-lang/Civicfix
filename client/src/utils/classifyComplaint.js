/**
 * Rule-based keyword classification and priority suggestion helpers.
 * Note: This is strictly deterministic keyword matching (not AI/ML) used to
 * provide instant client-side suggestions alongside server-side Gemini AI analysis.
 */

const CATEGORY_RULES = [
  {
    category: 'Road/Pothole',
    department: 'Public Works',
    keywords: ['pothole', 'road', 'asphalt', 'pavement', 'crater', 'street surface', 'highway', 'crack'],
  },
  {
    category: 'Garbage/Sanitation',
    department: 'Sanitation',
    keywords: ['garbage', 'trash', 'waste', 'bin', 'dump', 'litter', 'rubbish', 'sanitation', 'sweeping'],
  },
  {
    category: 'Water Supply',
    department: 'Water Supply',
    keywords: ['water', 'pipe', 'leak', 'burst', 'valve', 'hydrant', 'tap', 'drinking water'],
  },
  {
    category: 'Streetlight/Electricity',
    department: 'Electrical',
    keywords: ['streetlight', 'lamp', 'light', 'dark', 'bulb', 'electric', 'wire', 'pole', 'outage'],
  },
  {
    category: 'Drainage/Sewerage',
    department: 'Stormwater & Drainage',
    keywords: ['drain', 'sewer', 'waterlogging', 'flood', 'gutter', 'manhole', 'clog', 'overflow'],
  },
  {
    category: 'Traffic & Signals',
    department: 'Traffic Engineering',
    keywords: ['traffic', 'signal', 'crosswalk', 'sign', 'intersection', 'stoplight'],
  },
  {
    category: 'Parks & Public Spaces',
    department: 'Parks & Recreation',
    keywords: ['park', 'playground', 'bench', 'tree', 'garden'],
  },
  {
    category: 'Public Safety',
    department: 'Public Safety',
    keywords: ['hazard', 'accident', 'dangerous', 'collapse', 'fallen', 'exposed wire', 'emergency'],
  },
];

const CRITICAL_KEYWORDS = [
  'school',
  'hospital',
  'collapse',
  'exposed wire',
  'live wire',
  'electrocution',
  'severe',
  'accident',
  'emergency',
  'flooding',
  'main road',
  'burst main',
];

const HIGH_KEYWORDS = [
  'blocking',
  'overflowing',
  'deep',
  'dangerous',
  'dark',
  'no water',
  'intersection',
  'highway',
  'days',
  'pedestrian',
];

export function classifyComplaintByRules({ title = '', description = '', locationText = '' }) {
  const haystack = `${title} ${description} ${locationText}`.toLowerCase();

  let matchedCategory = 'Other';
  let matchedDepartment = 'General Administration';
  let bestMatches = [];

  for (const rule of CATEGORY_RULES) {
    const hits = rule.keywords.filter((kw) => haystack.includes(kw));
    if (hits.length > bestMatches.length) {
      bestMatches = hits;
      matchedCategory = rule.category;
      matchedDepartment = rule.department;
    }
  }

  const criticalHits = CRITICAL_KEYWORDS.filter((kw) => haystack.includes(kw));
  const highHits = HIGH_KEYWORDS.filter((kw) => haystack.includes(kw));

  let suggestedPriority = 'Medium';
  let priorityReason = 'Standard civic issue priority based on rule-based keyword check.';

  if (criticalHits.length > 0) {
    suggestedPriority = 'Critical';
    priorityReason = `Rule-based escalation triggered by high-risk keywords: ${criticalHits.slice(0, 3).join(', ')}.`;
  } else if (highHits.length > 0) {
    suggestedPriority = 'High';
    priorityReason = `Rule-based elevation triggered by urgency keywords: ${highHits.slice(0, 3).join(', ')}.`;
  } else if (haystack.trim().length > 0 && bestMatches.length === 0) {
    suggestedPriority = 'Low';
    priorityReason = 'No urgency or safety-critical keywords matched by rules.';
  }

  return {
    suggestedCategory: matchedCategory,
    suggestedDepartment: matchedDepartment,
    suggestedPriority,
    priorityReason,
    matchedKeywords: bestMatches,
    method: 'Rule-based keyword matching',
  };
}
