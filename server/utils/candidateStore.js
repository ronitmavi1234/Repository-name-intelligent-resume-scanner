// ============================================================
// utils/candidateStore.js — In-memory candidate ranking store
// ============================================================
import crypto from 'crypto';

/**
 * In-memory store for analyzed candidates.
 * Persists for the lifetime of the server process.
 * In production, this would be backed by a database.
 */
const candidates = [];

/**
 * Adds a candidate's analysis result to the store.
 * @param {Object} analysis - The resume analysis object
 * @param {Object} classification - The NLP classification result
 * @returns {Object} The stored candidate record
 */
export function addCandidate(analysis, classification) {
  const candidate = {
    id: crypto.randomUUID(),
    name: analysis.name || 'Unknown',
    atsScore: analysis.atsScore || 0,
    skills: analysis.skills || [],
    skillCount: (analysis.skills || []).length,
    category: classification?.primaryCategory || 'Unclassified',
    categoryIcon: classification?.icon || '❓',
    resumeSummary: analysis.resumeSummary || '',
    analyzedAt: new Date().toISOString(),
  };

  candidates.push(candidate);
  console.log(`📊 Candidate stored: ${candidate.name} (ATS: ${candidate.atsScore}) — Total: ${candidates.length}`);

  return candidate;
}

/**
 * Returns all candidates sorted by ATS score (highest first) with rank numbers.
 * @returns {Object} Rankings data
 */
export function getRankings() {
  const sorted = [...candidates]
    .sort((a, b) => b.atsScore - a.atsScore)
    .map((candidate, index) => ({
      ...candidate,
      rank: index + 1,
    }));

  // Compute some aggregate stats
  const totalCandidates = sorted.length;
  const averageScore = totalCandidates > 0
    ? Math.round(sorted.reduce((sum, c) => sum + c.atsScore, 0) / totalCandidates)
    : 0;
  const topCategory = totalCandidates > 0
    ? getMostCommonCategory(sorted)
    : 'N/A';
  const highestScore = totalCandidates > 0 ? sorted[0].atsScore : 0;

  return {
    candidates: sorted,
    stats: {
      totalCandidates,
      averageScore,
      highestScore,
      topCategory,
    },
  };
}

/**
 * Clears all stored candidates.
 */
export function clearAll() {
  candidates.length = 0;
  console.log('🗑️  Candidate store cleared');
}

// Helper: find the most common category
function getMostCommonCategory(candidates) {
  const counts = {};
  for (const c of candidates) {
    counts[c.category] = (counts[c.category] || 0) + 1;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';
}
