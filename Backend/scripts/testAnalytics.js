const assert = require('assert');
const http = require('http');
const Module = require('module');

const state = {
  counts: {
    users: 5,
    industries: 2,
    collaborations: 3,
    notifications: 7,
    challenges: 4,
    projects: 6,
    universities: 1,
    proposals: 4
  },
  groups: {
    role: [{ _id: 'admin', count: 1 }, { _id: 'citizen', count: 4 }],
    accountStatus: [{ _id: 'verified', count: 3 }, { _id: 'pending', count: 2 }],
    collaborationStatus: [{ _id: 'pending', count: 2 }, { _id: 'accepted', count: 1 }],
    supportType: [{ _id: 'funding', count: 2 }, { _id: 'mentorship', count: 1 }],
    challengeStatus: [{ _id: 'submitted', count: 2 }, { _id: 'assigned', count: 2 }],
    category: [{ _id: 'Water', count: 3 }, { _id: 'Waste Management', count: 1 }],
    district: [{ _id: 'Central', count: 4 }],
    projectStatus: [
      { _id: 'in_progress', count: 2 },
      { _id: 'completed', count: 1 },
      { _id: 'started', count: 1 },
      { _id: 'active', count: 1 },
      { _id: 'approved', count: 1 }
    ],
    proposalStatus: [
      { _id: 'submitted', count: 2 },
      { _id: 'approved', count: 1 },
      { _id: 'rejected', count: 1 }
    ]
  },
  impact: [{ totalRecorded: 2, totalBeneficiaries: 20 }],
  optionalModels: {},
  failedAggregation: null
};

function aggregate(field) {
  if (state.failedAggregation === field) {
    throw new Error(`Aggregation failed for ${field}`);
  }
  return Promise.resolve(state.groups[field] || []);
}

const User = {
  countDocuments: async () => state.counts.users,
  aggregate: ([stage]) => aggregate(stage.$group._id === '$role' ? 'role' : 'accountStatus')
};
const Industry = { countDocuments: async () => state.counts.industries };
const Collaboration = {
  countDocuments: async () => state.counts.collaborations,
  aggregate: ([stage]) => aggregate(
    stage.$group._id === '$status' ? 'collaborationStatus' : 'supportType'
  )
};
const Notification = { countDocuments: async () => state.counts.notifications };
const SocialImpact = { aggregate: async () => state.impact };
const Challenge = {
  countDocuments: async () => state.counts.challenges,
  aggregate: ([stage]) => {
    const field = stage.$group._id.slice(1);
    return aggregate(field === 'status' ? 'challengeStatus' : field);
  }
};
const Project = {
  countDocuments: async () => state.counts.projects,
  aggregate: () => aggregate('projectStatus')
};
const University = { countDocuments: async () => state.counts.universities };
const Proposal = {
  countDocuments: async () => state.counts.proposals,
  aggregate: () => aggregate('proposalStatus')
};

const testProtect = (req, res, next) => {
  const role = req.get('x-test-role');
  if (!role) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  req.user = { _id: `${role}-user`, id: `${role}-user`, role };
  next();
};

const mockModules = new Map([
  [require.resolve('../models/User'), User],
  [require.resolve('../models/Industry'), Industry],
  [require.resolve('../models/Collaboration'), Collaboration],
  [require.resolve('../models/Notification'), Notification],
  [require.resolve('../models/SocialImpact'), SocialImpact],
  [require.resolve('../models/Challenge'), Challenge],
  [require.resolve('../models/Project'), Project],
  [require.resolve('../models/University'), University],
  [require.resolve('../models/Proposal'), Proposal],
  [
    require.resolve('../utils/optionalModel'),
    { getOptionalModel: (name) => state.optionalModels[name] || null }
  ],
  [require.resolve('../middleware/authMiddleware'), { protect: testProtect }],
  [require.resolve('../controllers/adminController'), {
    getUsers() {}, getUser() {}, verifyUser() {}, suspendUser() {}, reactivateUser() {}
  }],
  [require.resolve('../controllers/impactController'), {
    getImpacts() {}, createImpact() {}, deleteImpact() {}
  }]
]);

const originalLoad = Module._load;
let analyticsController;
let adminRoutes;
try {
  Module._load = function (request, parent, isMain) {
    const resolved = Module._resolveFilename(request, parent, isMain);
    if (mockModules.has(resolved)) return mockModules.get(resolved);
    return originalLoad.call(this, request, parent, isMain);
  };
  analyticsController = require('../controllers/analyticsController');
  adminRoutes = require('../routes/adminRoutes');
} finally {
  Module._load = originalLoad;
}

function setPopulatedData() {
  state.counts = {
    users: 5,
    industries: 2,
    collaborations: 3,
    notifications: 7,
    challenges: 4,
    projects: 6,
    universities: 1,
    proposals: 4
  };
  state.groups = {
    role: [{ _id: 'admin', count: 1 }, { _id: 'citizen', count: 4 }],
    accountStatus: [{ _id: 'verified', count: 3 }, { _id: 'pending', count: 2 }],
    collaborationStatus: [{ _id: 'pending', count: 2 }, { _id: 'accepted', count: 1 }],
    supportType: [{ _id: 'funding', count: 2 }, { _id: 'mentorship', count: 1 }],
    challengeStatus: [{ _id: 'submitted', count: 2 }, { _id: 'assigned', count: 2 }],
    category: [{ _id: 'Water', count: 3 }, { _id: 'Waste Management', count: 1 }],
    district: [{ _id: 'Central', count: 4 }],
    projectStatus: [
      { _id: 'in_progress', count: 2 },
      { _id: 'completed', count: 1 },
      { _id: 'started', count: 1 },
      { _id: 'active', count: 1 },
      { _id: 'approved', count: 1 }
    ],
    proposalStatus: [
      { _id: 'submitted', count: 2 },
      { _id: 'approved', count: 1 },
      { _id: 'rejected', count: 1 }
    ]
  };
  state.impact = [{ totalRecorded: 2, totalBeneficiaries: 20 }];
  state.optionalModels = { Challenge, Project, University, Proposal };
  state.failedAggregation = null;
}

function setEmptyData() {
  state.counts = {
    users: 0,
    industries: 0,
    collaborations: 0,
    notifications: 0,
    challenges: 0,
    projects: 0,
    universities: 0,
    proposals: 0
  };
  state.groups = {};
  state.impact = [];
  state.optionalModels = { Challenge, Project, University, Proposal };
  state.failedAggregation = null;
}

function invokeAnalytics() {
  return new Promise((resolve, reject) => {
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        resolve({ statusCode: this.statusCode, body });
        return this;
      }
    };
    try {
      Promise.resolve(analyticsController.getAnalytics({ user: { role: 'admin' } }, res, reject))
        .catch(reject);
    } catch (error) {
      reject(error);
    }
  });
}

function requestAnalytics(port, role) {
  return new Promise((resolve, reject) => {
    const headers = role ? { 'x-test-role': role } : {};
    const request = http.request({
      hostname: '127.0.0.1',
      port,
      path: '/admin/analytics',
      method: 'GET',
      headers
    }, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => {
        try {
          resolve({ statusCode: response.statusCode, body: JSON.parse(body) });
        } catch (error) {
          reject(error);
        }
      });
    });
    request.on('error', reject);
    request.end();
  });
}

async function run() {
  const express = require('express');
  const app = express();
  app.use('/admin', adminRoutes);
  const server = http.createServer(app);

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    setPopulatedData();
    const port = server.address().port;

    let response = await requestAnalytics(port, 'admin');
    assert.strictEqual(response.statusCode, 200);
    assert.strictEqual(response.body.success, true);
    console.log('PASS admin can access the analytics route');

    for (const role of ['citizen', 'university', 'industry']) {
      response = await requestAnalytics(port, role);
      assert.strictEqual(response.statusCode, 403);
      console.log(`PASS ${role} cannot access the analytics route`);
    }
    response = await requestAnalytics(port, null);
    assert.strictEqual(response.statusCode, 401);
    console.log('PASS unauthenticated request is rejected');

    response = await invokeAnalytics();
    assert.strictEqual(response.body.data.proposals.total, 4);
    assert.deepStrictEqual(response.body.data.proposals.byStatus, {
      submitted: 2,
      approved: 1,
      rejected: 1
    });
    assert.strictEqual(response.body.data.projects.active, 2);
    assert.strictEqual(response.body.data.projects.completed, 1);
    console.log('PASS proposal statuses and supported project statuses aggregate correctly');

    assert.deepStrictEqual(response.body.data.challenges.byStatus, { submitted: 2, assigned: 2 });
    assert.deepStrictEqual(response.body.data.challenges.byCategory, {
      Water: 3,
      'Waste Management': 1
    });
    assert.deepStrictEqual(response.body.data.challenges.byDistrict, { Central: 4 });
    assert.deepStrictEqual(response.body.data.collaborations.byStatus, { pending: 2, accepted: 1 });
    assert.deepStrictEqual(response.body.data.collaborations.bySupportType, {
      funding: 2,
      mentorship: 1
    });
    console.log('PASS challenge and collaboration analytics remain intact');

    setEmptyData();
    response = await invokeAnalytics();
    assert.strictEqual(response.body.data.users.total, 0);
    assert.deepStrictEqual(response.body.data.users.byRole, {});
    assert.strictEqual(response.body.data.challenges.total, 0);
    assert.deepStrictEqual(response.body.data.challenges.byStatus, {});
    assert.strictEqual(response.body.data.projects.active, 0);
    assert.strictEqual(response.body.data.projects.completed, 0);
    assert.strictEqual(response.body.data.proposals.total, 0);
    assert.deepStrictEqual(response.body.data.proposals.byStatus, {});
    assert.strictEqual(response.body.data.collaborations.total, 0);
    assert.strictEqual(response.body.data.impacts.totalRecorded, 0);
    assert.strictEqual(response.body.data.impacts.totalBeneficiaries, 0);
    console.log('PASS empty collections return safe zero and empty values');

    setPopulatedData();
    state.groups.proposalStatus = [{ _id: null, count: 1 }, { _id: 'submitted', count: 3 }];
    response = await invokeAnalytics();
    assert.deepStrictEqual(response.body.data.proposals.byStatus, { unknown: 1, submitted: 3 });
    console.log('PASS null proposal statuses use the existing unknown bucket');

    state.optionalModels.Proposal = null;
    response = await invokeAnalytics();
    assert.strictEqual(response.body.data.proposals.available, false);
    assert.strictEqual(response.body.data.proposals.total, 0);
    assert.deepStrictEqual(response.body.data.proposals.byStatus, {});
    assert.strictEqual(response.body.data.modulesIntegrated.proposals, false);
    console.log('PASS unavailable optional proposal model returns safe defaults');

    setPopulatedData();
    state.failedAggregation = 'proposalStatus';
    await assert.rejects(invokeAnalytics, /Aggregation failed for proposalStatus/);
    console.log('PASS database aggregation errors propagate instead of returning success-shaped data');
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }

  console.log('\nAll analytics tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
