const assert = require('assert');
const Module = require('module');

const USER_ID = 'aaaaaaaaaaaaaaaaaaaaaaaa';
let user;
let saveError;
let notifications;
let emails;
let industryUpdates;

const User = {
  findById: async (id) => (String(id) === String(USER_ID) ? user : null)
};
const Industry = {
  updateMany: async (...args) => {
    industryUpdates.push(args);
    return { modifiedCount: 1 };
  }
};

const mockModules = new Map([
  [require.resolve('../models/User'), User],
  [require.resolve('../models/Industry'), Industry],
  [
    require.resolve('../utils/createNotification'),
    async (...args) => notifications.push(args)
  ],
  [
    require.resolve('../utils/sendEmail'),
    async (...args) => {
      emails.push(args);
      return { sent: true };
    }
  ]
]);
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  const resolved = Module._resolveFilename(request, parent, isMain);
  if (mockModules.has(resolved)) return mockModules.get(resolved);
  return originalLoad.call(this, request, parent, isMain);
};

let verifyUser;
try {
  ({ verifyUser } = require('../controllers/adminController'));
} finally {
  Module._load = originalLoad;
}

function reset(role, accountStatus) {
  notifications = [];
  emails = [];
  industryUpdates = [];
  saveError = null;
  user = {
    _id: USER_ID,
    name: 'Test User',
    email: 'test@example.test',
    role,
    accountStatus,
    async save() {
      if (saveError) throw saveError;
      return this;
    }
  };
}

function response() {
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

async function callVerify() {
  const res = response();
  let handlerError;
  await verifyUser(
    { params: { id: USER_ID } },
    res,
    (error) => { handlerError = error; }
  );
  if (handlerError) throw handlerError;
  return res;
}

async function run() {
  for (const role of ['university', 'industry']) {
    reset(role, 'pending');
    let result = await callVerify();
    assert.strictEqual(result.statusCode, 200);
    assert.strictEqual(result.body.data.accountStatus, 'verified');
    assert.strictEqual(notifications.length, 1);
    assert.strictEqual(String(notifications[0][0]), USER_ID);
    assert.strictEqual(notifications[0][1], 'Account Verified');
    assert.strictEqual(notifications[0][3], 'verification');
    assert.strictEqual(emails.length, 1);
    if (role === 'industry') {
      assert.deepStrictEqual(industryUpdates[0], [
        { user: USER_ID },
        { verified: true }
      ]);
    }

    result = await callVerify();
    assert.strictEqual(result.statusCode, 200);
    assert.strictEqual(notifications.length, 1);
    assert.strictEqual(emails.length, 1);
  }
  console.log('PASS university and industry owners are notified once when verified');
  console.log('PASS repeating verification does not create duplicate notifications or emails');

  reset('university', 'pending');
  saveError = new Error('User save database failure');
  await assert.rejects(() => callVerify(), /User save database failure/);
  assert.strictEqual(notifications.length, 0);
  assert.strictEqual(emails.length, 0);
  console.log('PASS failed account status updates do not send notifications');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
