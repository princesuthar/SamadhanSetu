// Matching logic: rule-based scoring, no database access here.
// The controller loads universities from MongoDB and passes them in.

// Make comparisons forgiving: " Civil Engineering " and "civil engineering" count as equal.
// Our enum already enforces spelling, so this is a safety net.
const normalize = (text) => String(text).trim().toLowerCase();

/**
 * Score ONE university against the required expertise.
 * Returns: { score (0-100), matched: [...], missing: [...] }
 */
function calculateMatchScore(requiredExpertise = [], universityExpertise = []) {
  // Remove duplicates in the required list, but keep the original spelling for display.
  // Without this, ["Agriculture", "Agriculture"] would count as 2 required skills.
  const uniqueRequired = new Map();
  requiredExpertise.forEach((item) => {
    const key = normalize(item);
    if (!uniqueRequired.has(key)) uniqueRequired.set(key, item);
  });

  // Guard against dividing by zero: nothing required means nothing to match.
  if (uniqueRequired.size === 0) {
    return { score: 0, matched: [], missing: [] };
  }

  // A Set gives fast "does the university have this?" lookups.
  const universityHas = new Set(universityExpertise.map(normalize));

  const matched = [];
  const missing = [];
  uniqueRequired.forEach((original, key) => {
    if (universityHas.has(key)) matched.push(original);
    else missing.push(original);
  });

  const score = Math.round((matched.length / uniqueRequired.size) * 100);
  return { score, matched, missing };
}

/**
 * Score MANY universities and return them sorted from best to worst match.
 *
 * excludeIds: universities to skip, e.g. ones that already rejected this challenge.
 * We add this now because Stage 3 requires it.
 */
function rankUniversities(requiredExpertise, universities = [], excludeIds = []) {
  const excluded = new Set(excludeIds.map(String)); // ObjectIds become strings so they compare properly

  return universities
    .filter((uni) => !excluded.has(String(uni._id)))
    .map((uni) => ({
      university: uni,
      ...calculateMatchScore(requiredExpertise, uni.expertise),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score; // higher score first
      // Tie-break by name so the order is predictable instead of random.
      return String(a.university.universityName).localeCompare(String(b.university.universityName));
    });
}

module.exports = { calculateMatchScore, rankUniversities };