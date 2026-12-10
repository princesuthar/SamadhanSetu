const assert = require('assert');
const Module = require('module');

const PROJECT_ID = '111111111111111111111111';
const OTHER_PROJECT_ID = '222222222222222222222222';
const MILESTONE_ID = '333333333333333333333333';
const OTHER_MILESTONE_ID = '444444444444444444444444';
const CHALLENGE_ID = '555555555555555555555555';
const OWNER_USER_ID = '666666666666666666666666';
const OTHER_USER_ID = '777777777777777777777777';
const UNIVERSITY_ID = '888888888888888888888888';
const OTHER_UNIVERSITY_ID = '999999999999999999999999';
const CITIZEN_ID = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const ADMIN_ID = 'admin-user';

let projects;
let milestones;
let notifications;
let createCount;
let projectSaveError;
let milestoneSaveError;

function makeProject(data) {
  const project = {
    progress: 0,
    status: 'in_progress',
    ...data,
    async save() {
      if (projectSaveError) throw projectSaveError;
      projects.set(String(this._id), this);
      return this;
    }
  };
  projects.set(String(project._id), project);
  return project;
}

function makeMilestone(data) {
  return {
    dueDate: null,
    description: '',
    status: 'pending',
    evidence: [],
    ...data,
    async save() {
      if (milestoneSaveError) throw milestoneSaveError;
      const index = milestones.findIndex((item) => String(item._id) === String(this._id));
      const { project, ...stored } = this;
      stored.project = project?._id || project;
      milestones[index] = stored;
      return this;
    },
    async deleteOne() {
      milestones = milestones.filter((item) => String(item._id) !== String(this._id));
    }
  };
}

function projectQuery(filter) {
  let universityId;
  const query = {
    populate() {
      return this;
    },
    sort() {
      return this;
    },
    where() {
      return {
        equals(value) {
          universityId = value;
          return query;
        }
      };
    },
    then(resolve, reject) {
      let result;
      if (filter?._id) {
        result = projects.get(String(filter._id)) || null;
      } else if (filter?.challenge) {
        result = [...projects.values()].find((item) =>
          String(item.challenge?._id || item.challenge) === String(filter.challenge) &&
          (!universityId || String(item.university?._id || item.university) === String(universityId))
        ) || null;
      } else {
        result = [...projects.values()].filter((item) =>
          String(item.university?._id || item.university) === String(filter.university)
        );
      }
      return Promise.resolve(result).then(resolve, reject);
    }
  };
  return query;
}

const Project = {
  findById: async (id) => projects.get(String(id)) || null,
  find: (filter) => projectQuery(filter),
  findOne: (filter) => projectQuery(filter)
};

const Milestone = {
  find: (filter) => {
    const query = {
      sort() {
        return this;
      },
      select: async () => milestones
        .filter((item) => String(item.project?._id || item.project) === String(filter.project))
        .map((item) => ({ status: item.status })),
      then(resolve, reject) {
        return Promise.resolve(milestones.filter((item) =>
          String(item.project?._id || item.project) === String(filter.project)
        )).then(resolve, reject);
      }
    };
    return query;
  },
  findById: (id) => {
    const query = {
      populate() {
        return this;
      },
      then(resolve, reject) {
        const record = milestones.find((item) => String(item._id) === String(id));
        if (!record) return Promise.resolve(null).then(resolve, reject);
        const project = projects.get(String(record.project?._id || record.project));
        return Promise.resolve(makeMilestone({ ...record, project })).then(resolve, reject);
      }
    };
    return query;
  },
  create: async (data) => {
    const milestone = {
      _id: createCount++ === 0 ? MILESTONE_ID : OTHER_MILESTONE_ID,
      ...data
    };
    milestones.push(milestone);
    return makeMilestone(milestone);
  }
};

const University = {
  findOne: async ({ user }) => {
    if (String(user) === OWNER_USER_ID) return { _id: UNIVERSITY_ID };
    if (String(user) === OTHER_USER_ID) return { _id: OTHER_UNIVERSITY_ID };
    return null;
  }
};

const Challenge = {
  findById: async () => ({
    _id: CHALLENGE_ID,
    submittedBy: CITIZEN_ID,
    title: 'Water access challenge'
  })
};

const User = {
  find: () => ({ select: async () => [{ _id: ADMIN_ID }] })
};

const mockModules = new Map([
  [require.resolve('express-async-handler'), (handler) => handler],
  [require.resolve('../models/Project'), Project],
  [require.resolve('../models/Milestone'), Milestone],
  [require.resolve('../models/University'), University],
  [require.resolve('../models/Challenge'), Challenge],
  [require.resolve('../models/User'), User],
  [require.resolve('../utils/createNotification'), async (...args) => notifications.push(args)]
]);

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  const resolved = Module._resolveFilename(request, parent, isMain);
  if (mockModules.has(resolved)) return mockModules.get(resolved);
  return originalLoad.call(this, request, parent, isMain);
};

let projectController;
let milestoneController;
try {
  projectController = require('../controllers/projectController');
  milestoneController = require('../controllers/milestoneController');
} finally {
  Module._load = originalLoad;
}

function reset() {
  projects = new Map();
  milestones = [];
  notifications = [];
  createCount = 0;
  projectSaveError = null;
  milestoneSaveError = null;
  makeProject({
    _id: PROJECT_ID,
    challenge: CHALLENGE_ID,
    university: UNIVERSITY_ID,
    title: 'Water filtration project',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    finalReport: {}
  });
  makeProject({
    _id: OTHER_PROJECT_ID,
    challenge: 'aaaaaaaaaaaaaaaaaaaaaaaa',
    university: OTHER_UNIVERSITY_ID,
    title: 'Other university project',
    finalReport: {}
  });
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
  await handler(req, res, (error) => {
    handlerError = error;
  });
  if (handlerError) throw handlerError;
  return res;
}

const owner = { _id: OWNER_USER_ID, id: OWNER_USER_ID, role: 'university' };
const otherUniversity = { _id: OTHER_USER_ID, id: OTHER_USER_ID, role: 'university' };

function assertStakeholderNotifications(start, relatedId, expectedTitles) {
  const created = notifications.slice(start);
  assert.strictEqual(created.length, 2);
  assert.deepStrictEqual(
    created.map(([userId]) => String(userId)).sort(),
    [ADMIN_ID, CITIZEN_ID].sort()
  );
  assert.deepStrictEqual(
    created.map(([, title]) => title).sort(),
    [...expectedTitles].sort()
  );
  created.forEach(([, , , type, notificationRelatedId]) => {
    assert.strictEqual(type, 'challenge');
    assert.strictEqual(String(notificationRelatedId), String(relatedId));
  });
}

async function run() {
  reset();
  let response = await call(projectController.getMyProjects, { user: owner });
  assert.strictEqual(response.statusCode, 200);
  assert.deepStrictEqual(response.body.data.map((project) => project._id), [PROJECT_ID]);
  console.log('PASS university project listing contains only owned projects');

  response = await call(projectController.getProjectByChallenge, {
    user: owner,
    params: { challengeId: 'aaaaaaaaaaaaaaaaaaaaaaaa' }
  });
  assert.strictEqual(response.statusCode, 404);
  console.log('PASS university cannot open another university project');

  response = await call(milestoneController.addMilestone, {
    user: owner,
    params: { id: PROJECT_ID },
    body: {
      title: 'Site inspection',
      description: 'Test water quality at the site.',
      dueDate: '2026-12-20',
      evidence: [{ name: 'Inspection plan', url: 'https://example.test/inspection' }]
    }
  });
  assert.strictEqual(response.statusCode, 201);
  assert.strictEqual(milestones.length, 1);
  assert.strictEqual(projects.get(PROJECT_ID).progress, 0);
  assertStakeholderNotifications(0, MILESTONE_ID, ['Milestone Created', 'Milestone Created']);
  console.log('PASS owning university can create a milestone with supported fields');

  let notificationCount = notifications.length;
  response = await call(milestoneController.updateMilestone, {
    user: owner,
    params: { id: MILESTONE_ID },
    body: { title: 'Site inspection and water quality testing' }
  });
  assert.strictEqual(response.statusCode, 200);
  assertStakeholderNotifications(notificationCount, MILESTONE_ID, ['Milestone Updated', 'Milestone Updated']);
  console.log('PASS milestone edits notify the citizen and admins');

  notificationCount = notifications.length;
  response = await call(milestoneController.updateMilestone, {
    user: owner,
    params: { id: MILESTONE_ID },
    body: { status: 'in_progress' }
  });
  assert.strictEqual(response.statusCode, 200);
  assertStakeholderNotifications(notificationCount, MILESTONE_ID, ['Milestone Status Updated', 'Milestone Status Updated']);
  console.log('PASS milestone status changes notify the citizen and admins');

  notificationCount = notifications.length;
  response = await call(milestoneController.updateMilestone, {
    user: owner,
    params: { id: MILESTONE_ID },
    body: { status: 'completed' }
  });
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(projects.get(PROJECT_ID).progress, 100);
  assert.strictEqual(projects.get(PROJECT_ID).status, 'completed');
  assertStakeholderNotifications(notificationCount, MILESTONE_ID, ['Milestone Completed', 'Milestone Completed']);
  console.log('PASS completing a milestone notifies the citizen and admins once');
  console.log('PASS completing all milestones sets project progress to 100 and completes it');

  notificationCount = notifications.length;
  response = await call(milestoneController.updateMilestone, {
    user: owner,
    params: { id: MILESTONE_ID },
    body: { status: 'completed' }
  });
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(notifications.length, notificationCount);
  console.log('PASS repeating an unchanged milestone status does not duplicate notifications');

  notificationCount = notifications.length;
  response = await call(milestoneController.addMilestone, {
    user: owner,
    params: { id: PROJECT_ID },
    body: { title: 'Installation', dueDate: '2026-12-30' }
  });
  assert.strictEqual(response.statusCode, 201);
  assert.strictEqual(projects.get(PROJECT_ID).progress, 50);
  assert.strictEqual(projects.get(PROJECT_ID).status, 'in_progress');
  assertStakeholderNotifications(notificationCount, OTHER_MILESTONE_ID, ['Milestone Created', 'Milestone Created']);
  assert(projects.get(PROJECT_ID).progress <= 100);
  console.log('PASS adding incomplete milestone recalculates and caps progress');

  notificationCount = notifications.length;
  response = await call(milestoneController.updateMilestone, {
    user: owner,
    params: { id: MILESTONE_ID },
    body: { status: 'pending' }
  });
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(projects.get(PROJECT_ID).progress, 0);
  assertStakeholderNotifications(notificationCount, MILESTONE_ID, ['Milestone Status Updated', 'Milestone Status Updated']);
  console.log('PASS editing milestone status recalculates progress');

  notificationCount = notifications.length;
  response = await call(milestoneController.deleteMilestone, {
    user: owner,
    params: { id: OTHER_MILESTONE_ID }
  });
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(projects.get(PROJECT_ID).progress, 0);
  assertStakeholderNotifications(notificationCount, OTHER_MILESTONE_ID, ['Milestone Removed', 'Milestone Removed']);
  console.log('PASS deleting a milestone recalculates project progress');

  notificationCount = notifications.length;
  response = await call(milestoneController.addMilestone, {
    user: otherUniversity,
    params: { id: PROJECT_ID },
    body: { title: 'Unauthorized milestone' }
  });
  assert.strictEqual(response.statusCode, 403);
  assert.strictEqual(notifications.length, notificationCount);
  console.log('PASS another university cannot create project milestones');

  response = await call(milestoneController.updateMilestone, {
    user: otherUniversity,
    params: { id: MILESTONE_ID },
    body: { status: 'completed' }
  });
  assert.strictEqual(response.statusCode, 403);
  assert.strictEqual(notifications.length, notificationCount);
  console.log('PASS another university cannot update project milestones');

  response = await call(milestoneController.deleteMilestone, {
    user: otherUniversity,
    params: { id: MILESTONE_ID }
  });
  assert.strictEqual(response.statusCode, 403);
  assert.strictEqual(notifications.length, notificationCount);
  console.log('PASS another university cannot delete project milestones');

  milestoneSaveError = new Error('Milestone save failed');
  await assert.rejects(() => call(milestoneController.updateMilestone, {
    user: owner,
    params: { id: MILESTONE_ID },
    body: { description: 'This update must fail.' }
  }), /Milestone save failed/);
  assert.strictEqual(notifications.length, notificationCount);
  milestoneSaveError = null;
  console.log('PASS failed milestone updates do not send notifications');

  response = await call(projectController.submitFinalReport, {
    user: owner,
    params: { id: PROJECT_ID },
    body: { summary: 'Completed work and measured outcomes.', fileUrl: 'https://example.test/report' }
  });
  assert.strictEqual(response.statusCode, 400);
  assert.strictEqual(notifications.length, notificationCount);
  console.log('PASS final report is blocked until every milestone is complete');

  response = await call(projectController.submitFinalReport, {
    user: otherUniversity,
    params: { id: PROJECT_ID },
    body: { summary: 'Unauthorized report' }
  });
  assert.strictEqual(response.statusCode, 403);
  assert.strictEqual(notifications.length, notificationCount);
  console.log('PASS another university cannot submit a final report');

  notificationCount = notifications.length;
  response = await call(milestoneController.updateMilestone, {
    user: owner,
    params: { id: MILESTONE_ID },
    body: { status: 'completed' }
  });
  assert.strictEqual(response.statusCode, 200);
  assertStakeholderNotifications(notificationCount, MILESTONE_ID, ['Milestone Completed', 'Milestone Completed']);
  notificationCount = notifications.length;

  projectSaveError = new Error('Project save failed');
  await assert.rejects(() => call(projectController.submitFinalReport, {
    user: owner,
    params: { id: PROJECT_ID },
    body: { summary: 'This report update must fail.' }
  }), /Project save failed/);
  assert.strictEqual(notifications.length, notificationCount);
  projectSaveError = null;
  projects.get(PROJECT_ID).finalReport = {};
  console.log('PASS failed project completion updates do not send notifications');

  response = await call(projectController.submitFinalReport, {
    user: owner,
    params: { id: PROJECT_ID },
    body: {
      summary: 'Work was completed and outcomes were measured.',
      fileUrl: 'https://example.test/final-report'
    }
  });
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(projects.get(PROJECT_ID).progress, 100);
  assert.strictEqual(projects.get(PROJECT_ID).status, 'completed');
  assert.strictEqual(
    projects.get(PROJECT_ID).finalReport.summary,
    'Work was completed and outcomes were measured.'
  );
  assertStakeholderNotifications(notifications.length - 2, PROJECT_ID, ['Final Report Submitted', 'Project Completed']);
  notificationCount = notifications.length;
  response = await call(projectController.submitFinalReport, {
    user: owner,
    params: { id: PROJECT_ID },
    body: { summary: 'Updated final report.' }
  });
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(notifications.length, notificationCount);
  console.log('PASS owning university can submit a final report after milestone completion');
  console.log('PASS resubmitting a final report does not duplicate completion notifications');

  notificationCount = notifications.length;
  response = await call(projectController.updateProgress, {
    user: owner,
    params: { id: PROJECT_ID },
    body: { progress: 100, status: 'completed' }
  });
  assert.strictEqual(response.statusCode, 200);
  assert.strictEqual(notifications.length, notificationCount);
  console.log('PASS unchanged project progress updates do not duplicate notifications');

  response = await call(projectController.updateProgress, {
    user: owner,
    params: { id: PROJECT_ID },
    body: { progress: 101 }
  });
  assert.strictEqual(response.statusCode, 400);
  console.log('PASS manual progress cannot exceed 100');

  response = await call(milestoneController.addMilestone, {
    user: owner,
    params: { id: 'invalid-project-id' },
    body: { title: 'Invalid project ID' }
  });
  assert.strictEqual(response.statusCode, 400);
  console.log('PASS invalid project IDs are rejected');

  response = await call(milestoneController.updateMilestone, {
    user: owner,
    params: { id: 'invalid-milestone-id' },
    body: { status: 'completed' }
  });
  assert.strictEqual(response.statusCode, 400);
  console.log('PASS invalid milestone IDs are rejected');

  console.log('\nAll project and milestone tests passed');
}

reset();
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
