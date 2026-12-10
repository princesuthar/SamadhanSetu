const assert = require('assert');
const Module = require('module');

const CHALLENGE_ID = '111111111111111111111111';
const CITIZEN_ID = '222222222222222222222222';
const OTHER_CITIZEN_ID = '333333333333333333333333';
const ADMIN_ID = '444444444444444444444444';
const challengeTitle = 'Drinking water shortage';

let challenge;
let notifications;
let saveCount;
let saveError;

const Challenge = {
  PRIORITIES: ['Low', 'Medium', 'High'],
  EXPERTISE: ['Civil Engineering', 'Environmental Science'],
  findById: async (id) => (id === CHALLENGE_ID ? challenge : null)
};

const mockModules = new Map([
  [require.resolve('express-async-handler'), (handler) => handler],
  [require.resolve('../models/Challenge'), Challenge],
  [require.resolve('../models/University'), {}],
  [require.resolve('../models/User'), {}],
  [
    require.resolve('../utils/createNotification'),
    async (userId, title, message, type, relatedId) => {
      notifications.push({ userId, title, message, type, relatedId });
    }
  ]
]);

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  const resolved = Module._resolveFilename(request, parent, isMain);
  if (mockModules.has(resolved)) return mockModules.get(resolved);
  return originalLoad.call(this, request, parent, isMain);
};

let reviewChallenge;
try {
  ({ reviewChallenge } = require('../controllers/adminChallengeController'));
} finally {
  Module._load = originalLoad;
}

function reset() {
  notifications = [];
  saveCount = 0;
  saveError = null;
  challenge = {
    _id: CHALLENGE_ID,
    title: challengeTitle,
    category: 'Water',
    submittedBy: CITIZEN_ID,
    status: 'submitted',
    adminRemarks: '',
    statusHistory: [],
    async save() {
      saveCount += 1;
      if (saveError) throw saveError;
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

async function review(action, remarks) {
  const res = makeResponse();
  await reviewChallenge(
    {
      params: { id: CHALLENGE_ID },
      body: { action, remarks },
      user: { _id: ADMIN_ID, id: ADMIN_ID, role: 'admin' }
    },
    res,
    (error) => {
      if (error) throw error;
    }
  );
  return res;
}

async function assertReviewNotification(action, remarks, expectedStatus, decisionText) {
  reset();
  const response = await review(action, remarks);

  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(response.body.success, true);
  assert.strictEqual(response.body.data.status, expectedStatus);
  assert.strictEqual(saveCount, 1);
  assert.strictEqual(notifications.length, 1);
  assert.strictEqual(notifications[0].userId, CITIZEN_ID);
  assert.strictEqual(notifications[0].type, 'challenge');
  assert.strictEqual(notifications[0].relatedId, CHALLENGE_ID);
  assert.ok(notifications[0].message.includes(challengeTitle));
  assert.ok(notifications[0].message.toLowerCase().includes(decisionText));
}

async function run() {
  await assertReviewNotification('approve', '', 'approved', 'approved');
  console.log('PASS approved challenge sends one notification to its submitting citizen');

  await assertReviewNotification('reject', 'Insufficient details', 'rejected', 'rejected');
  console.log('PASS rejected challenge sends one notification to its submitting citizen');

  await assertReviewNotification('needs_info', 'Please add water test results', 'needs_info', 'more information');
  console.log('PASS needs-info review sends one notification to its submitting citizen');

  reset();
  await review('approve', '');
  assert.deepStrictEqual(
    notifications.map((notification) => notification.userId),
    [CITIZEN_ID]
  );
  assert.ok(!notifications.some((notification) => notification.userId === OTHER_CITIZEN_ID));
  console.log('PASS another citizen does not receive the review notification');

  reset();
  const invalidResponse = await review('pending', '');
  assert.strictEqual(invalidResponse.statusCode, 400);
  assert.strictEqual(saveCount, 0);
  assert.strictEqual(notifications.length, 0);
  console.log('PASS invalid review does not save or send a notification');

  reset();
  saveError = new Error('Challenge save failed');
  await assert.rejects(() => review('approve', ''), /Challenge save failed/);
  assert.strictEqual(saveCount, 1);
  assert.strictEqual(notifications.length, 0);
  console.log('PASS failed challenge save does not send a notification');

  console.log('\nAll challenge review notification tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
