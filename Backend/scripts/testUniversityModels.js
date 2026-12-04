require('dotenv').config({ path: './config/.env' });
const mongoose = require('mongoose');
const University = require('../models/University');
const Proposal = require('../models/Proposal');
const Project = require('../models/Project');

(async () => {
  const id = () => new mongoose.Types.ObjectId();

  // Test 1: University without a name is rejected
  try {
    await new University({ user: id() }).validate();
    console.log('Test 1 FAILED');
  } catch (e) {
    console.log('Test 1 OK:', e.errors.universityName.message);
  }

  // Test 2: Expertise not in the shared list is rejected
  try {
    await new University({
      user: id(), universityName: 'U', expertise: ['Civil Engg'],
    }).validate();
    console.log('Test 2 FAILED: bad spelling was accepted');
  } catch (e) {
    console.log('Test 2 OK: bad expertise spelling rejected');
  }

  // Test 3: Valid university is accepted
  await new University({
    user: id(), universityName: 'U', expertise: ['Civil Engineering'],
  }).validate();
  console.log('Test 3 OK: valid university accepted');

  // Test 4: Proposal defaults to "submitted"
  const p = new Proposal({
    challenge: id(), university: id(), team: id(), solutionDescription: 'x',
  });
  console.log('Test 4 OK: proposal status =', p.status);

  // Test 5: Progress above 100 is rejected
  try {
    await new Project({ challenge: id(), university: id(), progress: 150 }).validate();
    console.log('Test 5 FAILED');
  } catch (e) {
    console.log('Test 5 OK: progress > 100 rejected');
  }
})();