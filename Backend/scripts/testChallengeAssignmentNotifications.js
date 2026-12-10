const assert = require('assert');
const Module = require('module');

const CHALLENGE_ID = '111111111111111111111111';
const CITIZEN_ID = '222222222222222222222222';
const UNIVERSITY_ID = '333333333333333333333333';
const UNIVERSITY_USER_ID = '444444444444444444444444';
const ADMIN_ID = '555555555555555555555555';
const OTHER_UNIVERSITY_ID = '666666666666666666666666';
const OTHER_UNIVERSITY_USER_ID = '777777777777777777777777';

let challenge;
let notifications;
let saveError;

const universityProfile = {
  _id: UNIVERSITY_ID,
  user: UNIVERSITY_USER_ID,
  universityName: 'Example University',
  expertise: ['Water Engineering'],
  userDetails: {
    _id: UNIVERSITY_USER_ID,
    role: 'university',
    accountStatus: 'verified'
  }
};

const selectedUniversity = {
  _id: UNIVERSITY_ID,
  universityName: 'Example University',
  user: universityProfile.userDetails
};

const otherUniversityProfile = {
  _id: OTHER_UNIVERSITY_ID,
  user: OTHER_UNIVERSITY_USER_ID,
  universityName: 'Other University',
  expertise: ['Water Engineering']
};

const Challenge = {
  findById: async (id) => (String(id) === CHALLENGE_ID ? challenge : null)
};

const User = {
  find(filter) {
    let users = [];
    if (filter.role === 'university' && filter.accountStatus === 'verified') {
      users = [{ _id: UNIVERSITY_USER_ID }, { _id: OTHER_UNIVERSITY_USER_ID }];
    } else if (filter.role === 'admin') {
      users = [{ _id: ADMIN_ID }];
    }
    return { select: async () => users };
  },
  findById: () => ({ select: async () => null })
};

const University = {
  find(filter) {
    const userIds = filter.user?.$in || [];
    const profileByUserId = new Map([
      [UNIVERSITY_USER_ID, universityProfile],
      [OTHER_UNIVERSITY_USER_ID, otherUniversityProfile]
    ]);
    const profiles = userIds
      .map((id) => profileByUserId.get(String(id)))
      .filter(Boolean);
    return {
      select: async () => profiles,
      then: (resolve, reject) => Promise.resolve(profiles).then(resolve, reject)
    };
  },
  findById: () => ({
    populate: async () => selectedUniversity
  }),
  findOne: async ({ user }) =>
    String(user) === UNIVERSITY_USER_ID ? universityProfile : null
};

const mockModules = new Map([
  [require.resolve('../models/Challenge'), Challenge],
  [require.resolve('../models/University'), University],
  [require.resolve('../models/User'), User],
  [
    require.resolve('../services/matchingService'),
    {
      rankUniversities: (_expertise, universities) =>
        universities.map((university) => ({ university, score: 90 }))
    }
  ],
  [
    require.resolve('../utils/createNotification'),
    async (...args) => notifications.push(args)
  ]
]);

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  const resolved = Module._resolveFilename(request, parent, isMain);
  if (mockModules.has(resolved)) return mockModules.get(resolved);
  return originalLoad.call(this, request, parent, isMain);
};

let assignChallenge;
let acceptChallenge;
try {
  ({ assignChallenge } = require('../controllers/adminChallengeController'));
  ({ acceptChallenge } = require('../controllers/universityController'));
} finally {
  Module._load = originalLoad;
}

function reset(status = 'approved') {
  notifications = [];
  saveError = null;
  challenge = {
    _id: CHALLENGE_ID,
    title: 'Water access challenge',
    category: 'Water',
    submittedBy: CITIZEN_ID,
    status,
    requiredExpertise: ['Water Engineering'],
    statusHistory: [],
    assignedUniversity: status === 'approved' ? null : UNIVERSITY_ID,
    async save() {
      if (saveError) throw saveError;
      return this;
    },
    async populate() {
      return this;
    }
  };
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

async function call(handler, req) {
  const res = makeResponse();
  let handlerError;
  await handler(req, res, (error) => { handlerError = error; });
  if (handlerError) throw handlerError;
  return res;
}

async function assign() {
  return call(assignChallenge, {
    params: { id: CHALLENGE_ID },
    body: { universityId: UNIVERSITY_ID },
    user: { _id: ADMIN_ID, id: ADMIN_ID, role: 'admin' }
  });
}

async function decide(action) {
  return call(acceptChallenge, {
    params: { id: CHALLENGE_ID },
    body: { action },
    user: {
      _id: UNIVERSITY_USER_ID,
      id: UNIVERSITY_USER_ID,
      role: 'university'
    }
  });
}

function assertRecipientIds(expected) {
  assert.deepStrictEqual(
    notifications.map(([userId]) => String(userId)).sort(),
    expected.map(String).sort()
  );
}

async function run() {
  reset();
  assert.notStrictEqual(UNIVERSITY_USER_ID, OTHER_UNIVERSITY_USER_ID);
  let response = await assign();
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(challenge.status, 'assigned');
  assertRecipientIds([CITIZEN_ID, UNIVERSITY_USER_ID]);
  assert(!notifications.some(([userId]) => String(userId) === OTHER_UNIVERSITY_USER_ID));
  assert(notifications.every(([, , , type]) => type === 'assignment'));
  assert(notifications.some(([, title]) => title === 'Challenge Assigned'));
  assert(notifications.some(([, title]) => title === 'New Challenge Assigned'));
  response = await assign();
  assert.strictEqual(response.statusCode, 400);
  assert.strictEqual(notifications.length, 2);
  console.log('PASS challenge assignment notifies only the citizen and assigned university once');

  reset('assigned');
  response = await decide('accept');
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(challenge.status, 'accepted');
  assertRecipientIds([ADMIN_ID, CITIZEN_ID]);
  response = await decide('accept');
  assert.strictEqual(response.statusCode, 400);
  assert.strictEqual(notifications.length, 2);
  console.log('PASS university acceptance notifies admin and citizen once');

  reset('assigned');
  response = await decide('reject');
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(challenge.status, 'rejected');
  assertRecipientIds([ADMIN_ID, CITIZEN_ID]);
  response = await decide('reject');
  assert.notStrictEqual(response.statusCode, 200);
  assert.strictEqual(notifications.length, 2);
  console.log('PASS university rejection notifies admin and citizen once');

  reset();
  saveError = new Error('Challenge save database failure');
  await assert.rejects(() => assign(), /Challenge save database failure/);
  assert.strictEqual(notifications.length, 0);
  reset('assigned');
  saveError = new Error('Challenge save database failure');
  await assert.rejects(() => decide('accept'), /Challenge save database failure/);
  assert.strictEqual(notifications.length, 0);
  console.log('PASS failed assignment and university decisions do not create notifications');

  console.log('\nAll challenge assignment notification tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
