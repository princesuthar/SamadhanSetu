import { describe, expect, it } from 'vitest';
import {
  getChallengeStatusCounts,
  getRecentChallenges
} from './CitizenDashboard';

describe('citizen dashboard challenge summary', () => {
  it('groups the existing challenge lifecycle without inventing statuses', () => {
    const statuses = [
      'submitted',
      'submitted',
      'approved',
      'needs_info',
      'assigned',
      'accepted',
      'rejected',
      'in_progress',
      'completed'
    ];
    const counts = getChallengeStatusCounts(statuses.map((status) => ({ status })));

    expect(counts).toEqual([
      { key: 'submitted', label: 'Pending', count: 2 },
      { key: 'approved', label: 'Approved', count: 1 },
      { key: 'needs_info', label: 'Needs Information', count: 1 },
      { key: 'assigned', label: 'Assigned', count: 1 },
      { key: 'accepted', label: 'Accepted', count: 1 },
      { key: 'rejected', label: 'Rejected', count: 1 },
      { key: 'in_progress', label: 'In Progress', count: 1 },
      { key: 'completed', label: 'Completed', count: 1 }
    ]);
  });

  it('returns the five most recently submitted challenges without mutating the input', () => {
    const challenges = Array.from({ length: 6 }, (_, index) => ({
      _id: `challenge-${index}`,
      createdAt: `2026-01-0${index + 1}T00:00:00.000Z`
    }));
    const originalOrder = challenges.map((challenge) => challenge._id);

    expect(getRecentChallenges(challenges).map((challenge) => challenge._id)).toEqual([
      'challenge-5',
      'challenge-4',
      'challenge-3',
      'challenge-2',
      'challenge-1'
    ]);
    expect(challenges.map((challenge) => challenge._id)).toEqual(originalOrder);
  });

  it('returns zero counts and no recent challenges for an empty account', () => {
    expect(getChallengeStatusCounts([]).every(({ count }) => count === 0)).toBe(true);
    expect(getRecentChallenges([])).toEqual([]);
  });
});
