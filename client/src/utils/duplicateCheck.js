import { UNRESOLVED_STATUSES } from './constants.js';

function tokenize(text) {
  return new Set(
    String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((token) => token.length > 2)
  );
}

function jaccardSimilarity(setA, setB) {
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Rule-based duplicate detector comparing a target complaint against existing
 * unresolved complaints using category, location, and text token overlap.
 */
export function findPossibleDuplicates(targetComplaint, allComplaints = []) {
  if (!targetComplaint) return [];

  const targetTokens = tokenize(
    `${targetComplaint.title || ''} ${targetComplaint.description || ''}`
  );
  const targetLocation = tokenize(targetComplaint.location?.address || '');
  const targetCategory = String(targetComplaint.category || '').toLowerCase();

  const matches = [];

  for (const candidate of allComplaints) {
    if (!candidate || candidate.complaintId === targetComplaint.complaintId) {
      continue;
    }
    if (!UNRESOLVED_STATUSES.includes(candidate.status)) {
      continue;
    }

    const candidateTokens = tokenize(
      `${candidate.title || ''} ${candidate.description || ''}`
    );
    const candidateLocation = tokenize(candidate.location?.address || '');
    const candidateCategory = String(candidate.category || '').toLowerCase();

    const textScore = jaccardSimilarity(targetTokens, candidateTokens);
    const locationScore = jaccardSimilarity(targetLocation, candidateLocation);
    const sameCategory = targetCategory && targetCategory === candidateCategory;

    const combinedScore =
      textScore * 0.65 + locationScore * 0.25 + (sameCategory ? 0.15 : 0);

    if (combinedScore >= 0.28 || (sameCategory && textScore >= 0.2)) {
      const reasons = [];
      if (sameCategory) reasons.push('Same category');
      if (locationScore >= 0.25) reasons.push('Similar location');
      if (textScore >= 0.2) reasons.push('Similar description/keywords');

      matches.push({
        complaint: candidate,
        score: Number(combinedScore.toFixed(2)),
        reason: reasons.join(', ') || 'Keyword overlap',
      });
    }
  }

  return matches.sort((a, b) => b.score - a.score).slice(0, 5);
}
