const assert = require('assert');
const Module = require('module');

const challenge = {
  _id: 'challenge-1',
  title: 'Water filtration challenge',
  submittedBy: 'citizen-1',
  assignedUniversity: 'university-1',
  status: 'accepted'
};
const universityProfile = {
  _id: 'university-1',
  user: 'university-user-1',
  universityName: 'Example University'
};
const team = { _id: 'team-1', university: universityProfile._id, challenge: challenge._id };
let teamAvailable;
let proposalRecord;
let projectRecords;
let projectQuery;
let notifications;

function populatedProposal(record) {
  if (!record) return null;
  return {
    ...record,
    university: { ...universityProfile },
    challenge: { ...challenge },
    team: { _id: team._id, teamName: 'Water Team' },
    toObject() {
      const { toObject, ...plain } = this;
      return plain;
    }
  };
}

function makeQuery(resolveResult) {
  let universityFilter;
  const query = {
    populate() {
      return this;
    },
    where() {
      return {
        equals(value) {
          universityFilter = value;
          return query;
        }
      };
    },
    then(resolve, reject) {
      return Promise.resolve(resolveResult(universityFilter)).then(resolve, reject);
    }
  };
  return query;
}

const Proposal = {
  findOne: (filter) => makeQuery((universityFilter) => {
    if (!proposalRecord) return null;
    const challengeId = proposalRecord.challenge?._id || proposalRecord.challenge;
    const universityId = proposalRecord.university?._id || proposalRecord.university;
    if (String(challengeId) !== String(filter.challenge)) return null;
    if (universityFilter && String(universityId) !== String(universityFilter)) return null;
    if (filter.university && String(universityId) !== String(filter.university)) return null;
    return populatedProposal(proposalRecord);
  }),
  findById: () => makeQuery(() => populatedProposal(proposalRecord)),
  findOneAndUpdate: async (filter, update) => {
    if (!proposalRecord || String(proposalRecord._id) !== String(filter._id) ||
        proposalRecord.status !== filter.status) {
      return null;
    }
    proposalRecord = { ...proposalRecord, ...update.$set };
    return populatedProposal(proposalRecord);
  },
  updateOne: async (filter, update) => {
    if (proposalRecord && String(proposalRecord._id) === String(filter._id) &&
        proposalRecord.status === filter.status) {
      proposalRecord = { ...proposalRecord, ...update.$set };
    }
  },
  create: async (data) => {
    proposalRecord = {
      _id: 'proposal-1',
      ...data,
      createdAt: new Date('2026-01-01T00:00:00.000Z')
    };
    return populatedProposal(proposalRecord);
  },
  find: () => ({
    select: async () => [{ _id: 'approved-proposal' }]
  })
};

const Project = {
  schema: {
    path: (path) => (['proposal', 'challenge', 'university', 'status'].includes(path) ? {} : undefined)
  },
  findOne: async (filter) =>
    projectRecords.find((project) => String(project.proposal) === String(filter.proposal)) || null,
  create: async (data) => {
    const saved = { _id: `project-${projectRecords.length + 1}`, ...data };
    projectRecords.push(saved);
    return saved;
  },
  find: (query) => {
    projectQuery = query;
    return {
      sort() {
        return this;
      },
      populate() {
        return this;
      },
      then(resolve, reject) {
        const result = projectRecords.filter((project) => {
          if (!query.$or) return true;
          return query.$or.some((condition) => {
            if (condition.proposal?.$in) {
              return condition.proposal.$in.includes(project.proposal);
            }
            if (condition.proposal?.$exists === false) return project.proposal === undefined;
            return condition.proposal === null && project.proposal === null;
          });
        });
        return Promise.resolve(result).then(resolve, reject);
      }
    };
  }
};

const University = {
  findOne: async ({ user }) =>
    String(user) === String(universityProfile.user)
      ? universityProfile
      : { ...universityProfile, _id: 'university-2', user }
};

const Team = {
  findOne: async () => (teamAvailable ? team : null)
};

const Challenge = {
  findById: async () => challenge
};

const User = {
  find: () => ({
    select: async () => [{ _id: 'admin-1' }]
  })
};

const mockModules = new Map([
  [require.resolve('express-async-handler'), (handler) => handler],
  [require.resolve('../models/Proposal'), Proposal],
  [require.resolve('../models/Project'), Project],
  [
    require.resolve('../services/projectProgressService'),
    { syncProjectProgress: async (project) => project }
  ],
  [require.resolve('../models/Team'), Team],
  [require.resolve('../models/University'), University],
  [require.resolve('../models/Challenge'), Challenge],
  [require.resolve('../models/User'), User],
  [require.resolve('../models/Collaboration'), {}],
  [require.resolve('../models/Industry'), {}],
  [require.resolve('../utils/createNotification'), async (...args) => notifications.push(args)],
  [require.resolve('../utils/sendEmail'), async () => ({ sent: false, skipped: true })],
  [
    require.resolve('../utils/optionalModel'),
    {
      getOptionalModel: (name) => {
        if (name === 'Project') return Project;
        if (name === 'Proposal') return Proposal;
        if (name === 'Challenge') return Challenge;
        if (name === 'University') return University;
        return null;
      }
    }
  ]
]);

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  const resolved = Module._resolveFilename(request, parent, isMain);
  if (mockModules.has(resolved)) return mockModules.get(resolved);
  return originalLoad.call(this, request, parent, isMain);
};

let proposalController;
let collaborationController;
try {
  proposalController = require('../controllers/proposalController');
  collaborationController = require('../controllers/collaborationController');
} finally {
  Module._load = originalLoad;
}

function reset() {
  teamAvailable = true;
  proposalRecord = null;
  projectRecords = [];
  projectQuery = null;
  notifications = [];
}

function createResponse() {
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
  const res = createResponse();
  let handlerError;
  await handler(req, res, (error) => {
    handlerError = error;
  });
  if (handlerError) throw handlerError;
  return res;
}

const universityUser = {
  _id: universityProfile.user,
  id: universityProfile.user,
  role: 'university',
  accountStatus: 'verified'
};
const adminUser = { _id: 'admin-1', id: 'admin-1', role: 'admin' };

function submittedProposal() {
  proposalRecord = {
    _id: 'proposal-1',
    challenge: challenge._id,
    university: universityProfile._id,
    team: team._id,
    solutionDescription: 'Install and monitor a filtration system.',
    technologies: ['Filtration', 'IoT'],
    budget: 12000,
    timeline: '12 weeks',
    status: 'submitted',
    adminRemarks: ''
  };
}

async function run() {
  reset();
  teamAvailable = false;
  let response = await call(proposalController.createProposal, {
    user: universityUser,
    body: { challengeId: challenge._id, solutionDescription: 'A valid proposal description.' }
  });
  assert.strictEqual(response.statusCode, 400);
  assert.strictEqual(proposalRecord, null);
  console.log('PASS proposal submission is blocked when no team exists');

  reset();
  response = await call(proposalController.createProposal, {
    user: universityUser,
    body: {
      challengeId: challenge._id,
      solutionDescription: 'Install and monitor a filtration system.',
      technologies: ['Filtration', 'IoT'],
      budget: '12000',
      timeline: '12 weeks'
    }
  });
  assert.strictEqual(response.statusCode, 201);
  assert.strictEqual(proposalRecord.team, team._id);
  assert.strictEqual(proposalRecord.status, 'submitted');
  assert.strictEqual(notifications.length, 1);
  assert.strictEqual(String(notifications[0][0]), 'admin-1');
  assert.strictEqual(notifications[0][1], 'New Proposal Submitted');
  assert.strictEqual(notifications[0][3], 'challenge');
  assert.strictEqual(String(notifications[0][4]), proposalRecord._id);
  console.log('PASS valid university proposal submission links the team');

  response = await call(proposalController.createProposal, {
    user: universityUser,
    body: { challengeId: challenge._id, solutionDescription: 'Another proposal.' }
  });
  assert.strictEqual(response.statusCode, 400);
  assert.strictEqual(notifications.length, 1);
  console.log('PASS duplicate proposal submission is blocked');

  submittedProposal();
  response = await call(proposalController.getProposalByChallenge, {
    user: { ...universityUser, _id: 'other-user' },
    params: { challengeId: challenge._id }
  });
  assert.strictEqual(response.statusCode, 404);
  console.log('PASS another university cannot retrieve the proposal');

  const route = require('../routes/proposalRoutes');
  const reviewRoute = route.stack.find(
    (layer) => layer.route?.path === '/admin/:id/review'
  ).route;
  let adminAuthorized = false;
  let universityDenied;
  reviewRoute.stack[0].handle({ user: adminUser }, createResponse(), () => {
    adminAuthorized = true;
  });
  const deniedResponse = createResponse();
  reviewRoute.stack[0].handle({ user: universityUser }, deniedResponse, () => {
    universityDenied = true;
  });
  assert.strictEqual(adminAuthorized, true);
  assert.strictEqual(universityDenied, undefined);
  assert.strictEqual(deniedResponse.statusCode, 403);
  console.log('PASS only admins can access proposal review');

  reset();
  submittedProposal();
  response = await call(proposalController.reviewProposal, {
    user: adminUser,
    params: { id: proposalRecord._id },
    body: { action: 'approve', adminRemarks: 'Proceed with implementation.' }
  });
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(proposalRecord.status, 'approved');
  assert.strictEqual(projectRecords.length, 1);
  assert.strictEqual(projectRecords[0].challenge, challenge._id);
  assert.strictEqual(projectRecords[0].university, universityProfile._id);
  assert.strictEqual(projectRecords[0].proposal, proposalRecord._id);
  assert.strictEqual(projectRecords[0].team._id || projectRecords[0].team, team._id);
  assert.strictEqual(notifications.length, 2);
  assert.deepStrictEqual(
    notifications.map(([userId]) => String(userId)).sort(),
    [universityProfile.user, challenge.submittedBy].sort()
  );
  assert(notifications.every(([, , , type, relatedId]) =>
    type === 'challenge' && String(relatedId) === proposalRecord._id
  ));
  console.log('PASS approval creates one linked project');

  response = await call(proposalController.reviewProposal, {
    user: adminUser,
    params: { id: proposalRecord._id },
    body: { action: 'approve' }
  });
  assert.strictEqual(response.statusCode, 409);
  assert.strictEqual(projectRecords.length, 1);
  assert.strictEqual(notifications.length, 2);
  console.log('PASS repeated review does not create another project');

  reset();
  submittedProposal();
  const concurrentReviews = await Promise.all([
    call(proposalController.reviewProposal, {
      user: adminUser,
      params: { id: proposalRecord._id },
      body: { action: 'approve' }
    }),
    call(proposalController.reviewProposal, {
      user: adminUser,
      params: { id: proposalRecord._id },
      body: { action: 'approve' }
    })
  ]);
  assert.deepStrictEqual(
    concurrentReviews.map((result) => result.statusCode).sort(),
    [200, 409]
  );
  assert.strictEqual(projectRecords.length, 1);
  assert.strictEqual(notifications.length, 2);
  console.log('PASS concurrent approval creates only one project');

  reset();
  submittedProposal();
  response = await call(proposalController.reviewProposal, {
    user: adminUser,
    params: { id: proposalRecord._id },
    body: { action: 'reject', adminRemarks: 'Revise the proposed approach.' }
  });
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(proposalRecord.status, 'rejected');
  assert.strictEqual(projectRecords.length, 0);
  assert.strictEqual(notifications.length, 1);
  assert.strictEqual(String(notifications[0][0]), universityProfile.user);
  assert.strictEqual(notifications[0][1], 'Proposal Rejected');
  console.log('PASS rejection does not create a project');

  reset();
  projectRecords = [
    { _id: 'project-approved', proposal: 'approved-proposal', status: 'in_progress' },
    { _id: 'project-pending', proposal: 'pending-proposal', status: 'in_progress' },
    { _id: 'project-rejected', proposal: 'rejected-proposal', status: 'in_progress' },
    { _id: 'legacy-project', status: 'in_progress' }
  ];
  response = await call(collaborationController.getApprovedProjects, {
    user: { role: 'industry', accountStatus: 'verified' },
    query: {}
  });
  assert.strictEqual(response.statusCode, 200);
  assert.deepStrictEqual(response.body.data.map((project) => project._id), [
    'project-approved',
    'legacy-project'
  ]);
  assert.deepStrictEqual(projectQuery.$or[0].proposal.$in, ['approved-proposal']);
  console.log('PASS industry feed excludes pending and rejected proposal projects');

  console.log('\nAll proposal workflow tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
