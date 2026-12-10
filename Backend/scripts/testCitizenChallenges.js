const assert = require('assert');
const Module = require('module');

const USER_A = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const USER_B = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const challenges = [
  { _id: 'challenge-a1', title: 'Water access', submittedBy: USER_A, status: 'submitted' },
  { _id: 'challenge-b1', title: 'Road repair', submittedBy: USER_B, status: 'approved' },
  { _id: 'challenge-a2', title: 'Waste collection', submittedBy: USER_A, status: 'needs_info' }
];
let lastFilter;

const Challenge = {
  STATUSES: [
    'submitted',
    'needs_info',
    'approved',
    'rejected',
    'assigned',
    'accepted',
    'in_progress',
    'completed'
  ],
  find(filter) {
    lastFilter = filter;
    const query = {
      select() {
        return this;
      },
      sort() {
        return this;
      },
      populate() {
        return this;
      },
      then(resolve, reject) {
        const result = challenges.filter((challenge) =>
          (!filter.submittedBy || challenge.submittedBy === filter.submittedBy) &&
          (!filter.status || challenge.status === filter.status)
        );
        return Promise.resolve(result).then(resolve, reject);
      }
    };
    return query;
  }
};

const mockModules = new Map([
  [require.resolve('../models/Challenge'), Challenge],
  [
    require.resolve('../config/cloudinary'),
    {
      uploadToCloudinary: async () => ({}),
      deleteFromCloudinary: async () => {}
    }
  ]
]);
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  const resolved = Module._resolveFilename(request, parent, isMain);
  if (mockModules.has(resolved)) return mockModules.get(resolved);
  return originalLoad.call(this, request, parent, isMain);
};

let getChallenges;
try {
  ({ getChallenges } = require('../controllers/challengeController'));
} finally {
  Module._load = originalLoad;
}

function makeResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    }
  };
}

async function listFor(userId, role = 'citizen', query = {}) {
  const res = makeResponse();
  let handlerError;
  await getChallenges(
    { user: { _id: userId, id: userId, role }, query },
    res,
    (error) => { handlerError = error; }
  );
  if (handlerError) throw handlerError;
  return res;
}

async function run() {
  let response = await listFor(USER_A);
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(String(lastFilter.submittedBy), USER_A);
  assert.deepStrictEqual(
    response.body.data.map((challenge) => challenge._id),
    ['challenge-a1', 'challenge-a2']
  );

  response = await listFor(USER_B);
  assert.strictEqual(String(lastFilter.submittedBy), USER_B);
  assert.deepStrictEqual(
    response.body.data.map((challenge) => challenge._id),
    ['challenge-b1']
  );
  assert.notStrictEqual(USER_A, USER_B);
  console.log('PASS the challenge list is scoped to the authenticated citizen');

  response = await listFor(USER_A, 'citizen', { status: 'needs_info' });
  assert.deepStrictEqual(lastFilter, { submittedBy: USER_A, status: 'needs_info' });
  assert.deepStrictEqual(
    response.body.data.map((challenge) => challenge._id),
    ['challenge-a2']
  );
  console.log('PASS citizen status filtering remains scoped to the submitting account');

  response = await listFor('admin-user', 'admin');
  assert.deepStrictEqual(lastFilter, {});
  assert.strictEqual(response.body.count, challenges.length);
  console.log('PASS admin challenge listing behavior remains unchanged');

  console.log('\nAll citizen challenge tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
