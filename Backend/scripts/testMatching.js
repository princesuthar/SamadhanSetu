const assert = require('assert');
const { calculateMatchScore, rankUniversities } = require('../services/matchingService');

const required = ['Civil Engineering', 'Environmental Science'];

// Fake universities (plain objects, no database needed)
const uniA = { _id: 'a', universityName: 'University A', expertise: ['Civil Engineering', 'Environmental Science', 'Computer Science'] };
const uniB = { _id: 'b', universityName: 'University B', expertise: ['Civil Engineering'] };
const uniC = { _id: 'c', universityName: 'University C', expertise: ['Computer Science'] };

// 1. 100% match
assert.strictEqual(calculateMatchScore(required, uniA.expertise).score, 100);
console.log('Test 1 OK: 100% match');

// 2. 50% match, and the missing skill is reported
const half = calculateMatchScore(required, uniB.expertise);
assert.strictEqual(half.score, 50);
assert.deepStrictEqual(half.missing, ['Environmental Science']);
console.log('Test 2 OK: 50% match, missing =', half.missing);

// 3. 0% match
assert.strictEqual(calculateMatchScore(required, uniC.expertise).score, 0);
console.log('Test 3 OK: 0% match');

// 4. Nothing required: must return 0 and must NOT crash (division by zero guard)
assert.strictEqual(calculateMatchScore([], uniA.expertise).score, 0);
console.log('Test 4 OK: empty requirement gives 0');

// 5. Rounding: 1 of 3 = 33
assert.strictEqual(
  calculateMatchScore(['Agriculture', 'Biotechnology', 'Civil Engineering'], ['Agriculture']).score,
  33
);
console.log('Test 5 OK: 1 of 3 rounds to 33');

// 6. Duplicates in the required list count once
assert.strictEqual(calculateMatchScore(['Agriculture', 'Agriculture'], ['Agriculture']).score, 100);
console.log('Test 6 OK: duplicates ignored');

// 7. Case and spaces don't matter
assert.strictEqual(calculateMatchScore(['Civil Engineering'], [' civil engineering ']).score, 100);
console.log('Test 7 OK: case-insensitive');

// 8. Ranking order: best first, even though we pass them in scrambled order
const ranked = rankUniversities(required, [uniC, uniA, uniB]);
assert.deepStrictEqual(ranked.map((r) => r.university._id), ['a', 'b', 'c']);
console.log('Test 8 OK: sorted high to low ->', ranked.map((r) => r.score).join(', '));

// 9. Excluding a university (e.g. one that rejected the challenge)
const withoutA = rankUniversities(required, [uniA, uniB, uniC], ['a']);
assert.strictEqual(withoutA[0].university._id, 'b');
console.log('Test 9 OK: excluded university is skipped');

console.log('\nAll matching tests passed');