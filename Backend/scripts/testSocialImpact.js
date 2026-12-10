const assert = require('assert');
const http = require('http');
const Module = require('module');
const RealSocialImpact = require('../models/SocialImpact');

const ADMIN_ID = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const COMPLETED_PROJECT_ID = '111111111111111111111111';
const INCOMPLETE_PROJECT_ID = '222222222222222222222222';
const MISSING_PROJECT_ID = '333333333333333333333333';

const state = {
  records: [],
  projects: new Map(),
  optionalModels: {},
  nextImpactId: 1,
  failList: false,
  failCreate: false,
  failProjectLookup: false,
  projectLookupCalls: 0,
  failAnalytics: false
};

function reset() {
  state.records = [];
  state.projects = new Map([
    [COMPLETED_PROJECT_ID, {
      _id: COMPLETED_PROJECT_ID,
      title: 'Water filtration project',
      status: 'completed',
      progress: 100
    }],
    [INCOMPLETE_PROJECT_ID, {
      _id: INCOMPLETE_PROJECT_ID,
      title: 'Ongoing sanitation project',
      status: 'in_progress',
      progress: 50
    }]
  ]);
  state.optionalModels = { Project };
  state.nextImpactId = 1;
  state.failList = false;
  state.failCreate = false;
  state.failProjectLookup = false;
  state.projectLookupCalls = 0;
  state.failAnalytics = false;
}

const SocialImpact = {
  find() {
    const query = {
      populate() {
        return this;
      },
      sort() {
        return this;
      },
      lean() {
        if (state.failList) return Promise.reject(new Error('Impact list database failure'));
        return Promise.resolve([...state.records].reverse());
      }
    };
    return query;
  },
  async create(data) {
    if (state.failCreate) throw new Error('Impact create database failure');
    const record = {
      _id: `${String(state.nextImpactId++).padStart(24, '0')}`,
      ...data,
      createdAt: new Date()
    };
    state.records.push(record);
    return record;
  },
  async findByIdAndDelete(id) {
    const index = state.records.findIndex((record) => record._id === id);
    if (index < 0) return null;
    return state.records.splice(index, 1)[0];
  },
  async aggregate() {
    if (state.failAnalytics) throw new Error('Impact analytics database failure');
    if (state.records.length === 0) return [];
    return [{
      _id: null,
      totalRecorded: state.records.length,
      totalBeneficiaries: state.records.reduce(
        (total, record) => total + record.beneficiariesCount,
        0
      )
    }];
  }
};

const Project = {
  async findById(id) {
    state.projectLookupCalls += 1;
    if (state.failProjectLookup) throw new Error('Project lookup database failure');
    return state.projects.get(id) || null;
  },
  async countDocuments() {
    return state.projects.size;
  },
  async aggregate() {
    const counts = new Map();
    for (const project of state.projects.values()) {
      counts.set(project.status, (counts.get(project.status) || 0) + 1);
    }
    return [...counts].map(([_id, count]) => ({ _id, count }));
  }
};
const emptyModel = {
  countDocuments: async () => 0,
  aggregate: async () => []
};
const User = { ...emptyModel };
const Industry = { ...emptyModel };
const Collaboration = { ...emptyModel };
const Notification = { countDocuments: async () => 0 };
const Challenge = { ...emptyModel };
const University = { countDocuments: async () => 0 };
const Proposal = { ...emptyModel };

const testProtect = (req, res, next) => {
  const role = req.get('x-test-role');
  if (!role) {
    return res.status(401).json({ success: false, message: 'Not authorized' });
  }
  req.user = {
    _id: ADMIN_ID,
    id: ADMIN_ID,
    role
  };
  next();
};

const mockModules = new Map([
  [require.resolve('../models/SocialImpact'), SocialImpact],
  [require.resolve('../models/Project'), Project],
  [require.resolve('../models/User'), User],
  [require.resolve('../models/Industry'), Industry],
  [require.resolve('../models/Collaboration'), Collaboration],
  [require.resolve('../models/Notification'), Notification],
  [require.resolve('../models/Challenge'), Challenge],
  [require.resolve('../models/University'), University],
  [require.resolve('../models/Proposal'), Proposal],
  [
    require.resolve('../utils/optionalModel'),
    { getOptionalModel: (name) => state.optionalModels[name] || null }
  ],
  [
    require.resolve('../services/projectProgressService'),
    { syncProjectProgress: async (project) => project }
  ],
  [require.resolve('../middleware/authMiddleware'), { protect: testProtect }],
  [require.resolve('../controllers/adminController'), {
    getUsers() {}, getUser() {}, verifyUser() {}, suspendUser() {}, reactivateUser() {}
  }]
]);

const originalLoad = Module._load;
let impactController;
let analyticsController;
let adminRoutes;
try {
  Module._load = function (request, parent, isMain) {
    const resolved = Module._resolveFilename(request, parent, isMain);
    if (mockModules.has(resolved)) return mockModules.get(resolved);
    return originalLoad.call(this, request, parent, isMain);
  };
  impactController = require('../controllers/impactController');
  analyticsController = require('../controllers/analyticsController');
  adminRoutes = require('../routes/adminRoutes');
} finally {
  Module._load = originalLoad;
}

function validImpact(overrides = {}) {
  return {
    projectTitle: 'Community Water Filtration',
    category: 'Water',
    district: 'Central',
    beneficiariesCount: 12,
    targetGroup: 'Rural households',
    outcomeSummary: 'Residents now have consistent access to treated water.',
    impactMetrics: 'Waterborne illness reports decreased.',
    ...overrides
  };
}

function request(port, method, path, role, body) {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? '' : JSON.stringify(body);
    const headers = role ? { 'x-test-role': role } : {};
    if (payload) {
      headers['content-type'] = 'application/json';
      headers['content-length'] = Buffer.byteLength(payload);
    }

    const req = http.request({
      hostname: '127.0.0.1',
      port,
      path,
      method,
      headers
    }, (res) => {
      let responseBody = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { responseBody += chunk; });
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, body: JSON.parse(responseBody) });
        } catch (error) {
          reject(error);
        }
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function run() {
  const fractionalCount = new RealSocialImpact({
    projectTitle: 'Fractional impact',
    beneficiariesCount: 1.5,
    outcomeSummary: 'Invalid fractional beneficiary count.',
    recordedBy: ADMIN_ID
  }).validateSync();
  assert(fractionalCount?.errors?.beneficiariesCount);
  const validCount = new RealSocialImpact({
    projectTitle: 'Valid impact',
    beneficiariesCount: 12,
    outcomeSummary: 'Valid impact entry.',
    recordedBy: ADMIN_ID
  }).validateSync();
  assert.strictEqual(validCount, undefined);
  console.log('PASS model accepts positive whole counts and rejects fractional counts');

  const express = require('express');
  const { errorHandler } = require('../middleware/errorHandler');
  const app = express();
  app.use(express.json());
  app.use('/api/admin', adminRoutes);
  app.use(errorHandler);
  const server = http.createServer(app);

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  try {
    reset();
    const port = server.address().port;
    let response = await request(port, 'GET', '/api/admin/impacts', 'admin');
    assert.strictEqual(response.statusCode, 200);
    assert.strictEqual(response.body.count, 0);
    assert.strictEqual(response.body.totalBeneficiaries, 0);
    assert.deepStrictEqual(response.body.data, []);
    console.log('PASS empty impact listing returns safe zero values');

    for (const role of ['citizen', 'university', 'industry']) {
      response = await request(port, 'GET', '/api/admin/impacts', role);
      assert.strictEqual(response.statusCode, 403);
      response = await request(port, 'POST', '/api/admin/impacts', role, validImpact());
      assert.strictEqual(response.statusCode, 403);
    }
    assert.strictEqual(state.records.length, 0);
    response = await request(port, 'POST', '/api/admin/impacts', null, validImpact());
    assert.strictEqual(response.statusCode, 401);
    console.log('PASS only authenticated Admin role can access impact management');

    response = await request(
      port,
      'POST',
      '/api/admin/impacts',
      'admin',
      validImpact({ projectId: COMPLETED_PROJECT_ID })
    );
    assert.strictEqual(response.statusCode, 201);
    assert.strictEqual(response.body.data.projectId, COMPLETED_PROJECT_ID);
    assert.strictEqual(response.body.data.beneficiariesCount, 12);
    assert.strictEqual(response.body.data.recordedBy, ADMIN_ID);
    console.log('PASS Admin can record impact linked to a completed project');

    response = await request(port, 'POST', '/api/admin/impacts', 'admin', validImpact({
      projectTitle: 'Unlinked water access solution',
      beneficiariesCount: 5
    }));
    assert.strictEqual(response.statusCode, 201);
    assert.strictEqual(response.body.data.projectId, undefined);
    console.log('PASS unlinked impact records remain supported');

    const countBeforeInvalid = state.records.length;
    const projectLookupsBeforeInvalid = state.projectLookupCalls;
    for (const beneficiariesCount of [
      -1,
      '-1',
      0,
      '0',
      1.5,
      '1.5',
      '',
      undefined,
      null,
      'not-a-number',
      '2.5'
    ]) {
      response = await request(
        port,
        'POST',
        '/api/admin/impacts',
        'admin',
        validImpact({
          projectId: COMPLETED_PROJECT_ID,
          beneficiariesCount
        })
      );
      assert.strictEqual(response.statusCode, 400);
      assert.match(response.body.message, /Beneficiaries count/);
    }
    assert.strictEqual(state.records.length, countBeforeInvalid);
    assert.strictEqual(state.projectLookupCalls, projectLookupsBeforeInvalid);
    console.log('PASS negative, zero, fractional, and invalid beneficiary counts are rejected');

    response = await request(port, 'POST', '/api/admin/impacts', 'admin', validImpact({
      projectTitle: '   '
    }));
    assert.strictEqual(response.statusCode, 400);
    response = await request(port, 'POST', '/api/admin/impacts', 'admin', validImpact({
      outcomeSummary: '   '
    }));
    assert.strictEqual(response.statusCode, 400);
    response = await request(port, 'POST', '/api/admin/impacts', 'admin', validImpact({
      completedAt: 'not-a-date'
    }));
    assert.strictEqual(response.statusCode, 400);
    console.log('PASS required impact text and completion date are validated');

    response = await request(
      port,
      'POST',
      '/api/admin/impacts',
      'admin',
      validImpact({ projectId: 'not-a-project-id' })
    );
    assert.strictEqual(response.statusCode, 400);
    response = await request(
      port,
      'POST',
      '/api/admin/impacts',
      'admin',
      validImpact({ projectId: INCOMPLETE_PROJECT_ID })
    );
    assert.strictEqual(response.statusCode, 400);
    response = await request(
      port,
      'POST',
      '/api/admin/impacts',
      'admin',
      validImpact({ projectId: MISSING_PROJECT_ID })
    );
    assert.strictEqual(response.statusCode, 404);
    state.optionalModels.Project = null;
    response = await request(
      port,
      'POST',
      '/api/admin/impacts',
      'admin',
      validImpact({ projectId: COMPLETED_PROJECT_ID })
    );
    assert.strictEqual(response.statusCode, 503);
    state.optionalModels.Project = Project;
    assert.strictEqual(state.records.length, countBeforeInvalid);
    console.log('PASS invalid, incomplete, nonexistent, and unverifiable linked projects are rejected');

    response = await request(port, 'GET', '/api/admin/impacts', 'admin');
    assert.strictEqual(response.statusCode, 200);
    assert.strictEqual(response.body.count, 2);
    assert.strictEqual(response.body.totalBeneficiaries, 17);
    assert.strictEqual(response.body.data[0].projectTitle, 'Unlinked water access solution');
    console.log('PASS saved impact records can be listed with beneficiary totals');

    response = await request(port, 'GET', '/api/admin/analytics', 'admin');
    assert.strictEqual(response.statusCode, 200, JSON.stringify(response.body));
    assert.strictEqual(response.body.data.impacts.totalRecorded, 2);
    assert.strictEqual(response.body.data.impacts.totalBeneficiaries, 17);
    console.log('PASS analytics totals match saved impact records');

    response = await request(port, 'DELETE', '/api/admin/impacts/invalid-id', 'admin');
    assert.strictEqual(response.statusCode, 400);
    response = await request(port, 'DELETE', `/api/admin/impacts/${state.records[0]._id}`, 'admin');
    assert.strictEqual(response.statusCode, 200);
    assert.strictEqual(state.records.length, 1);
    console.log('PASS impact record deletion validates IDs and removes the selected record');

    state.failList = true;
    response = await request(port, 'GET', '/api/admin/impacts', 'admin');
    assert.strictEqual(response.statusCode, 500);
    assert.strictEqual(response.body.success, false);
    assert.match(response.body.message, /Impact list database failure/);
    state.failList = false;

    state.failCreate = true;
    response = await request(port, 'POST', '/api/admin/impacts', 'admin', validImpact());
    assert.strictEqual(response.statusCode, 500);
    assert.strictEqual(response.body.success, false);
    assert.match(response.body.message, /Impact create database failure/);
    state.failCreate = false;

    state.failProjectLookup = true;
    response = await request(
      port,
      'POST',
      '/api/admin/impacts',
      'admin',
      validImpact({ projectId: COMPLETED_PROJECT_ID })
    );
    assert.strictEqual(response.statusCode, 500);
    assert.match(response.body.message, /Project lookup database failure/);
    state.failProjectLookup = false;

    state.failAnalytics = true;
    response = await request(port, 'GET', '/api/admin/analytics', 'admin');
    assert.strictEqual(response.statusCode, 500);
    assert.strictEqual(response.body.success, false);
    assert.match(response.body.message, /Impact analytics database failure/);
    console.log('PASS impact listing, creation, project lookup, and analytics database failures return errors');
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }

  console.log('\nAll social impact tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
