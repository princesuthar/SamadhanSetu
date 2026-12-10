const assert = require('assert');
const Module = require('module');

const collaborationState = {
  _id: 'collaboration-1',
  projectId: 'project-1',
  industryUserId: 'industry-user-1',
  supportType: 'mentorship',
  status: 'pending'
};
let state;
let projectUniversity;
let notifications;
let createdRequest;

const Collaboration = {
  findById: async (id) => (state && id === state._id ? { ...state } : null),
  findOne: async () => createdRequest,
  create: async (data) => {
    createdRequest = {
      _id: 'collaboration-request-1',
      status: 'pending',
      ...data
    };
    return createdRequest;
  },
  findOneAndUpdate: async (filter, update) => {
    if (!state || state._id !== filter._id || state.status !== filter.status) {
      return null;
    }
    state = { ...state, ...update.$set };
    return { ...state };
  }
};

const University = {
  findOne: async (filter) => {
    const userId = filter.$or[0].user;
    if (userId === 'owner-user') return { _id: 'owner-university' };
    if (userId === 'other-user') return { _id: 'other-university' };
    return null;
  },
  findById: () => ({
    select: async () => ({ user: 'university-user' })
  })
};

const Project = {
  schema: {
    path: (name) => (name === 'university' ? {} : undefined)
  },
  findById: async () => ({
    university: projectUniversity,
    title: 'Water filtration project'
  })
};
const industryProfile = {
  _id: 'industry-profile',
  companyName: 'Example Industry',
  collaborations: [],
  save: async () => industryProfile
};
const Industry = {
  findOne: async () => industryProfile
};
const User = {
  findById: () => ({
    select: async () => ({ name: 'Industry User', email: 'industry@example.test' })
  }),
  find: () => ({
    select: async () => [{ _id: 'admin-user-1' }, { _id: 'admin-user-2' }]
  })
};

const mockModules = new Map([
  [require.resolve('../models/Collaboration'), Collaboration],
  [require.resolve('../models/Industry'), Industry],
  [require.resolve('../models/University'), University],
  [
    require.resolve('../models/User'),
    User
  ],
  [
    require.resolve('../utils/optionalModel'),
    {
      getOptionalModel: (name) => {
        if (name === 'Project') return Project;
        if (name === 'University') return University;
        return null;
      }
    }
  ],
  [
    require.resolve('../utils/createNotification'),
    async (...args) => {
      notifications.push(args);
    }
  ],
  [require.resolve('../utils/sendEmail'), async () => ({ sent: false, skipped: true })]
]);

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  const resolved = Module._resolveFilename(request, parent, isMain);
  if (mockModules.has(resolved)) return mockModules.get(resolved);
  return originalLoad.call(this, request, parent, isMain);
};

let respondToCollaboration;
let createCollaboration;
try {
  ({ respondToCollaboration, createCollaboration } = require('../controllers/collaborationController'));
} finally {
  Module._load = originalLoad;
}

function reset(status = 'pending') {
  state = { ...collaborationState, status };
  projectUniversity = 'owner-university';
  notifications = [];
  createdRequest = null;
  industryProfile.collaborations = [];
}

async function respond(user, requestedStatus, remarks) {
  const response = {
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
  let handlerError;
  await respondToCollaboration(
    {
      params: { id: collaborationState._id },
      body: { status: requestedStatus, remarks },
      user
    },
    response,
    (error) => {
      handlerError = error;
    }
  );
  if (handlerError) throw handlerError;
  return response;
}

async function createRequest() {
  const response = {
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
  let handlerError;
  await createCollaboration(
    {
      user: { id: 'industry-user-1', accountStatus: 'verified' },
      body: {
        projectId: 'project-1',
        supportType: 'mentorship',
        description: 'Provide technical mentoring.'
      }
    },
    response,
    (error) => { handlerError = error; }
  );
  if (handlerError) throw handlerError;
  return response;
}

const admin = { id: 'admin-user', _id: 'admin-user', role: 'admin' };
const owner = {
  id: 'owner-user',
  _id: 'owner-user',
  role: 'university',
  accountStatus: 'verified'
};
const otherUniversity = {
  id: 'other-user',
  _id: 'other-user',
  role: 'university',
  accountStatus: 'verified'
};

async function run() {
  reset();
  let response = await createRequest();
  assert.strictEqual(response.statusCode, 201);
  assert.deepStrictEqual(
    notifications.map(([userId]) => String(userId)).sort(),
    ['admin-user-1', 'admin-user-2', 'university-user'].sort()
  );
  assert(notifications.every(([, , , type, relatedId]) =>
    type === 'collaboration' && String(relatedId) === createdRequest._id
  ));
  const notificationCount = notifications.length;
  response = await createRequest();
  assert.strictEqual(response.statusCode, 400);
  assert.strictEqual(notifications.length, notificationCount);
  console.log('PASS collaboration request notifies admins and the project university only once');

  reset();
  response = await respond(admin, 'accepted', 'Admin remarks');
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(response.body.data.status, 'accepted');
  assert.strictEqual(response.body.data.reviewRemarks, 'Admin remarks');
  assert.strictEqual(notifications.length, 1);
  assert.strictEqual(String(notifications[0][0]), collaborationState.industryUserId);
  assert.strictEqual(notifications[0][1], 'Collaboration Accepted');
  assert.strictEqual(notifications[0][3], 'collaboration');
  assert.strictEqual(String(notifications[0][4]), collaborationState._id);
  console.log('PASS admin can respond to a pending request');

  reset();
  response = await respond(owner, 'accepted');
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(response.body.data.status, 'accepted');
  assert.strictEqual(notifications.length, 1);
  assert.strictEqual(String(notifications[0][0]), collaborationState.industryUserId);
  console.log('PASS owning university can accept a pending request');

  reset();
  response = await respond(owner, 'rejected', 'Unable to participate');
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(response.body.data.status, 'rejected');
  assert.strictEqual(response.body.data.reviewRemarks, 'Unable to participate');
  assert.strictEqual(notifications.length, 1);
  assert.strictEqual(String(notifications[0][0]), collaborationState.industryUserId);
  assert.strictEqual(notifications[0][1], 'Collaboration Rejected');
  console.log('PASS owning university can reject a pending request');

  reset();
  response = await respond(otherUniversity, 'accepted');
  assert.strictEqual(response.statusCode, 403);
  assert.strictEqual(state.status, 'pending');
  assert.strictEqual(notifications.length, 0);
  console.log('PASS another university cannot respond to the request');

  reset();
  response = await respond(owner, 'pending');
  assert.strictEqual(response.statusCode, 400);
  assert.strictEqual(state.status, 'pending');
  assert.strictEqual(notifications.length, 0);
  console.log('PASS invalid response status is rejected');

  reset('accepted');
  response = await respond(owner, 'rejected');
  assert.strictEqual(response.statusCode, 409);
  assert.strictEqual(state.status, 'accepted');
  assert.strictEqual(notifications.length, 0);
  console.log('PASS an already reviewed request cannot be changed');

  reset();
  const results = await Promise.all([
    respond(owner, 'accepted'),
    respond(owner, 'rejected')
  ]);
  assert.deepStrictEqual(results.map((result) => result.statusCode).sort(), [200, 409]);
  assert.strictEqual(notifications.length, 1);
  assert.strictEqual(String(notifications[0][0]), collaborationState.industryUserId);
  console.log('PASS concurrent responses allow only one review');

  console.log('\nAll collaboration review tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
