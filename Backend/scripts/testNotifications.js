const assert = require('assert');
const http = require('http');
const Module = require('module');

const USER_A = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const USER_B = 'bbbbbbbbbbbbbbbbbbbbbbbb';
const NOTIFICATION_A1 = '111111111111111111111111';
const NOTIFICATION_A2 = '222222222222222222222222';
const NOTIFICATION_B1 = '333333333333333333333333';

const state = {
  records: [],
  failures: {}
};

function reset() {
  state.records = [
    { _id: NOTIFICATION_A1, userId: USER_A, title: 'First', message: 'First message', read: false },
    { _id: NOTIFICATION_A2, userId: USER_A, title: 'Second', message: 'Second message', read: true },
    { _id: NOTIFICATION_B1, userId: USER_B, title: 'Other user', message: 'Private message', read: false }
  ];
  state.failures = {};
}

function matches(record, filter) {
  return String(record.userId) === String(filter.userId) &&
    (filter._id === undefined || String(record._id) === String(filter._id)) &&
    (filter.read === undefined || record.read === filter.read);
}

const Notification = {
  find(filter) {
    return {
      sort() {
        if (state.failures.list) return Promise.reject(new Error('Notification list database failure'));
        const records = state.records
          .filter((record) => matches(record, filter))
          .sort((a, b) => String(b._id).localeCompare(String(a._id)));
        return Promise.resolve(records.map((record) => ({ ...record })));
      }
    };
  },
  findOne(filter) {
    if (state.failures.readOne) return Promise.reject(new Error('Notification lookup database failure'));
    const record = state.records.find((item) => matches(item, filter));
    if (!record) return Promise.resolve(null);
    return Promise.resolve({
      ...record,
      async save() {
        if (state.failures.save) throw new Error('Notification save database failure');
        record.read = this.read;
        return this;
      }
    });
  },
  async updateMany(filter, update) {
    if (state.failures.updateMany) throw new Error('Notification update database failure');
    let modifiedCount = 0;
    state.records.filter((record) => matches(record, filter)).forEach((record) => {
      record.read = update.$set.read;
      modifiedCount += 1;
    });
    return { modifiedCount };
  },
  async findOneAndDelete(filter) {
    if (state.failures.deleteOne) throw new Error('Notification delete database failure');
    const index = state.records.findIndex((record) => matches(record, filter));
    if (index < 0) return null;
    return state.records.splice(index, 1)[0];
  }
};

const protect = (req, res, next) => {
  const userId = req.get('x-user-id');
  if (!userId) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  req.user = { id: userId, _id: userId };
  next();
};

const mockModules = new Map([
  [require.resolve('../models/Notification'), Notification],
  [require.resolve('../middleware/authMiddleware'), { protect }]
]);
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  const resolved = Module._resolveFilename(request, parent, isMain);
  if (mockModules.has(resolved)) return mockModules.get(resolved);
  return originalLoad.call(this, request, parent, isMain);
};

let notificationRoutes;
try {
  notificationRoutes = require('../routes/notificationRoutes');
} finally {
  Module._load = originalLoad;
}

function request(port, method, path, userId) {
  return new Promise((resolve, reject) => {
    const headers = userId ? { 'x-user-id': userId } : {};
    const req = http.request({ hostname: '127.0.0.1', port, path, method, headers }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, body: JSON.parse(body) });
        } catch (error) {
          reject(error);
        }
      });
    });
    req.on('error', reject);
    req.end();
  });
}

async function run() {
  const express = require('express');
  const { errorHandler } = require('../middleware/errorHandler');
  const app = express();
  app.use('/api/notifications', notificationRoutes);
  app.use(errorHandler);
  const server = http.createServer(app);

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    reset();
    const port = server.address().port;

    for (const [method, path] of [
      ['GET', '/api/notifications'],
      ['PUT', `/api/notifications/${NOTIFICATION_A1}/read`],
      ['PUT', '/api/notifications/read-all'],
      ['DELETE', `/api/notifications/${NOTIFICATION_A1}`]
    ]) {
      const response = await request(port, method, path);
      assert.strictEqual(response.statusCode, 401);
    }
    console.log('PASS all notification endpoints reject unauthenticated requests');

    let response = await request(port, 'GET', '/api/notifications', USER_A);
    assert.strictEqual(response.statusCode, 200);
    assert.strictEqual(response.body.count, 2);
    assert.strictEqual(response.body.unreadCount, 1);
    assert.deepStrictEqual(
      response.body.data.map((item) => item._id).sort(),
      [NOTIFICATION_A1, NOTIFICATION_A2].sort()
    );
    console.log('PASS users see only their own notifications with an accurate unread count');

    response = await request(port, 'GET', '/api/notifications', USER_B);
    assert.strictEqual(response.statusCode, 200);
    assert.strictEqual(response.body.count, 1);
    assert.deepStrictEqual(response.body.data.map((item) => item._id), [NOTIFICATION_B1]);
    assert(!response.body.data.some((item) => item.userId === USER_A));
    console.log('PASS switching authenticated accounts loads the second account notification list');

    response = await request(port, 'PUT', `/api/notifications/${NOTIFICATION_A1}/read`, USER_A);
    assert.strictEqual(response.statusCode, 200);
    assert.strictEqual(response.body.data.read, true);
    response = await request(port, 'GET', '/api/notifications', USER_A);
    assert.strictEqual(response.body.unreadCount, 0);
    console.log('PASS a user can mark one owned notification as read');

    response = await request(port, 'PUT', `/api/notifications/${NOTIFICATION_B1}/read`, USER_A);
    assert.strictEqual(response.statusCode, 404);
    assert.strictEqual(state.records.find((item) => item._id === NOTIFICATION_B1).read, false);
    response = await request(port, 'DELETE', `/api/notifications/${NOTIFICATION_B1}`, USER_A);
    assert.strictEqual(response.statusCode, 404);
    assert(state.records.some((item) => item._id === NOTIFICATION_B1));
    console.log('PASS another user cannot read or delete notifications by changing an ID');

    response = await request(port, 'PUT', '/api/notifications/read-all', USER_A);
    assert.strictEqual(response.statusCode, 200);
    assert(state.records.filter((item) => item.userId === USER_A).every((item) => item.read));
    assert.strictEqual(state.records.find((item) => item._id === NOTIFICATION_B1).read, false);
    console.log("PASS mark-all-read only updates the authenticated user's notifications");

    response = await request(port, 'DELETE', `/api/notifications/${NOTIFICATION_A2}`, USER_A);
    assert.strictEqual(response.statusCode, 200);
    assert(!state.records.some((item) => item._id === NOTIFICATION_A2));
    assert(state.records.some((item) => item._id === NOTIFICATION_B1));
    console.log('PASS a user can delete an owned notification without affecting other users');

    const failureCases = [
      ['list', 'GET', '/api/notifications'],
      ['readOne', 'PUT', `/api/notifications/${NOTIFICATION_A1}/read`],
      ['save', 'PUT', `/api/notifications/${NOTIFICATION_A1}/read`],
      ['updateMany', 'PUT', '/api/notifications/read-all'],
      ['deleteOne', 'DELETE', `/api/notifications/${NOTIFICATION_A1}`]
    ];
    for (const [failure, method, path] of failureCases) {
      reset();
      state.failures[failure] = true;
      response = await request(port, method, path, USER_A);
      assert.strictEqual(response.statusCode, 500);
      assert.match(response.body.message, /database failure/);
    }
    console.log('PASS notification database failures are returned as API errors');
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }

  console.log('\nAll notification API tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
