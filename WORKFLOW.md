# SamadhanSetu: Team Workflow Guide

This is the **single guide for all 3 members**. It tells you what to do, in what order, who depends on whom, and how to know a stage is finished.

**Read this first:** [README.md](README.md) explains *what* we are building. This file explains *how we build it together*.

---

## 0. Quick Summary

| Member | Owns | Short name |
|---|---|---|
| **Member 1** | Citizen and Challenge Management | **M1** |
| **Member 2** | University and Project Management | **M2** |
| **Member 3** | Industry, Admin and Integration | **M3** |

**The 7 stages:**

```
Stage 0  Agree the contract            (all together)
Stage 1  Foundation / skeleton         (M3 leads, M1 and M2 prepare)
Stage 2  Build core modules in parallel (M1, M2, M3 each on own module)
Stage 3  Connect challenge → assignment (M1 + M2 sync)
Stage 4  Teams, proposals, projects, industry collaboration
Stage 5  Analytics, notifications, full integration
Stage 6  Testing, polish, deploy, demo
```

**Golden rules**

1. Work only on your own branch and your own files.
2. Never change the shared contract (Stage 0) without telling everyone.
3. Test your module (Postman, then UI) before you open a Pull Request.
4. No feature is "done" until it is built **and** tested.
5. Never push `.env`, passwords or secrets.

---

## 1. Dependency Map: Who Needs What From Whom

Understand this and you will avoid being blocked.

| Needed by | Needs | From | Needed at |
|---|---|---|---|
| M1, M2 | Login, JWT middleware, role check, `AuthContext`, `ProtectedRoute`, layouts | **M3** | End of Stage 1 |
| M2 | `challenges` model (fields and status values) | **M1** | Start of Stage 2 (agreed in Stage 0) |
| M2 | Approved challenges with `requiredExpertise` | **M1** | Stage 3 |
| M1 | Assigned university and project progress data (for citizen tracking) | **M2** | Stage 4 |
| M3 | Approved projects list (for industries to browse) | **M2** | Stage 4 |
| M1, M2 | `createNotification()` helper | **M3** | Stage 2 (simple version) |
| M3 | All APIs working (for analytics) | **M1, M2** | Stage 5 |

**If you are blocked:** use mock data (a hard-coded JSON file or a fake API response) and keep going. Do not wait idle.

---

## 2. Stage 0: Agree the Contract (All Members, about 1 day)

**Goal:** everyone uses the same names, so the pieces fit together later.

### Everyone does

- [ ] Create the GitHub repo `samadhan-setu` and invite all members.
- [ ] Create branches: `main`, `member-1-citizen`, `member-2-university`, `member-3-industry-admin`.
- [ ] Clone the repo on every laptop.
- [ ] Create the empty folder structure from the README (`frontend/`, `backend/`).
- [ ] Add `.gitignore` (`node_modules`, `.env`).
- [ ] Use one shared MongoDB Atlas database for development, or each member uses a local database. Decide now.

### Decide together and write down (put this in the repo as `CONTRACT.md`)

- [ ] **Status values**
  - Challenge: `submitted`, `needs_info`, `approved`, `rejected`, `assigned`, `accepted`, `in_progress`, `completed`
  - Proposal: `submitted`, `approved`, `rejected`
  - Collaboration: `pending`, `accepted`, `rejected`
  - Account: `pending`, `verified`, `suspended`
- [ ] **Roles:** `citizen`, `university`, `industry`, `admin`
- [ ] **Priority values:** `low`, `medium`, `high`
- [ ] **Challenge categories list** (for example Water, Waste Management, Agriculture, Education, Healthcare, Environment, Electricity, Roads and Transport, Rural Development)
- [ ] **Expertise list** (for example Civil Engineering, Environmental Science, Computer Science, Information Technology, Agriculture, Biotechnology, Electrical Engineering). Matching only works if everyone spells these the same way.
- [ ] **Who fills `requiredExpertise`?** Recommended: admin selects it during challenge review (with a default from the category).
- [ ] **When is the `projects` record created?** Recommended: when the university accepts the challenge, or when its proposal is approved. Pick one.
- [ ] **API response format** (for example `{ success: true, data: ... }` and `{ success: false, message: "..." }`).
- [ ] **Who builds the admin screens?** Recommended: challenge review = M1, proposal review = M2, user verification and dashboard = M3.
- [ ] **Who approves collaboration requests?** (university, admin, or both)

**Stage 0 is done when:** `CONTRACT.md` is committed to `main` and every member has read it.

---

## 3. Stage 1: Foundation (about 3 days)

**Goal:** a running app where users can register, log in, and land on a role-based dashboard.

### Member 3 (leads this stage)

**Backend**
- [ ] `npm init`, install: `express mongoose dotenv cors bcryptjs jsonwebtoken` and dev tool `nodemon`
- [ ] `server.js` with Express, CORS, JSON parsing, and the route index
- [ ] `config/db.js` to connect MongoDB
- [ ] `models/User.js` (name, email, password, role, contact, accountStatus)
- [ ] `controllers/authController.js` and `routes/authRoutes.js`: `POST /api/auth/register`, `POST /api/auth/login`
- [ ] `middleware/authMiddleware.js`: `protect` (verify JWT)
- [ ] `middleware/roleMiddleware.js`: `authorize('admin', ...)`
- [ ] Global error handler middleware
- [ ] Script to **seed one admin account** (admins never self-register)
- [ ] Route index file so each member only adds **one line** to register their routes (avoids merge conflicts)

**Frontend**
- [ ] Create the Vite React app, install `react-router-dom axios`
- [ ] `context/AuthContext.jsx` (user, token, login, logout, saved in localStorage)
- [ ] `services/api.js` (Axios instance that attaches the JWT)
- [ ] `components/ProtectedRoute.jsx` (checks login and role)
- [ ] Layouts: public layout, and a dashboard layout with sidebar and navbar
- [ ] Login and Register pages that work for all roles
- [ ] Empty placeholder dashboard for each of the 4 roles

### Member 1 and Member 2 (in parallel, while M3 builds the base)

- [ ] Install the same tools and run the project locally
- [ ] Read the README and CONTRACT carefully
- [ ] Design your own screens on paper or in Figma
- [ ] Write your Mongoose models (M1: `Challenge`; M2: `University`, `Team`, `Proposal`, `Project`, `Milestone`)
- [ ] Build static UI pages with mock data
- [ ] Prepare Postman requests for your planned APIs

**Stage 1 is done when:**
- [ ] M3 merges the foundation into `main`
- [ ] M1 and M2 pull `main` into their branches (see section 10)
- [ ] A user can register, log in, and see the correct empty dashboard for their role
- [ ] A citizen cannot open `/admin` pages

---

## 4. Stage 2: Core Modules in Parallel (about 5 to 6 days)

**Goal:** each member finishes the **first half** of their own module independently.

### Member 1: Citizen and Challenges

**Backend**
- [ ] Finalize `models/Challenge.js` per the contract
- [ ] Set up Multer (memory storage) and Cloudinary upload, with file type (images and PDF) and size (for example 5 MB) validation
- [ ] `POST /api/challenges` (citizen only, with uploads)
- [ ] `GET /api/challenges` (citizen sees only their own; admin sees all; supports status filter)
- [ ] `GET /api/challenges/:id` (owner or admin only)
- [ ] Update endpoint so a citizen can edit and resubmit a `needs_info` challenge
- [ ] `PUT /api/admin/challenges/:id/review` (admin only: approve, reject with reason, request info, set priority and `requiredExpertise`)

**Frontend**
- [ ] Home page
- [ ] Citizen dashboard (counts by status)
- [ ] Submit Challenge page with validation
- [ ] My Challenges page (list with status badges)
- [ ] Challenge Tracking page (timeline of status)
- [ ] Admin Challenge Review page

**Test**
- [ ] Postman: submit, list, view, review
- [ ] A citizen cannot see another citizen's challenge
- [ ] Wrong file type or oversized file is rejected

### Member 2: University and Matching

**Backend**
- [ ] `models/University.js`, `Team.js`, `Proposal.js`, `Project.js`, `Milestone.js`
- [ ] University profile APIs (create and update profile, departments, expertise)
- [ ] Expertise management APIs
- [ ] `services/matchingService.js`: score = (matched / required) x 100, return universities sorted high to low
- [ ] `GET /api/universities/matches/:id` (admin only)

**Frontend**
- [ ] University dashboard
- [ ] University profile page
- [ ] Expertise management page
- [ ] University registration form (collects profile details)

**Test**
- [ ] Unit-test the matching function with sample data (100%, 50%, 0% cases)
- [ ] Profile create and update
- [ ] Only verified universities appear in matches

### Member 3: Industry and Admin Basics

**Backend**
- [ ] `models/Industry.js`, `Notification.js`
- [ ] Industry profile APIs
- [ ] Admin APIs to list users and **verify or suspend** university and industry accounts
- [ ] Notification model plus a simple helper `createNotification(userId, title, message)` that M1 and M2 can import
- [ ] `GET /api/notifications` and mark-as-read

**Frontend**
- [ ] Industry dashboard and profile page
- [ ] Admin dashboard shell (cards, empty charts)
- [ ] Admin: Manage Users page (verify university and industry)
- [ ] Notification bell and list in the navbar

**Test**
- [ ] A pending university or industry cannot perform actions until verified
- [ ] Notifications are created and shown to the right user only

**Stage 2 is done when:** each member's module works on its own with Postman and the UI, and each has opened a Pull Request that has been reviewed and merged into `main`.

---

## 5. Stage 3: Connect Challenge → Assignment (M1 + M2 together, about 3 days)

**Goal:** the first real cross-module flow works.

```
Citizen submits → Admin approves → System recommends → Admin assigns → University accepts or rejects
```

### Member 1

- [ ] Show matched universities on the Admin Challenge Review page (calls M2's matches API)
- [ ] `PUT /api/admin/assign/:id` (admin assigns a university, status becomes `assigned`)
- [ ] Notify the citizen when the challenge is approved, rejected, or assigned

### Member 2

- [ ] University "Assigned Challenges" page (list and details)
- [ ] `PUT /api/university/accept/:id` (accept or reject)
- [ ] If rejected: challenge goes back to admin for reassignment, and the university is excluded from the next recommendation for that challenge
- [ ] Notify admin when the university responds

### Member 3

- [ ] Review the route and middleware usage in both modules (every route must have `protect` and `authorize`)
- [ ] Add these events to notifications
- [ ] Update the admin dashboard counts (submitted, approved, assigned)

**Integration test (all three, together):**
1. Register a citizen, a university (verified by admin), and log in as admin.
2. Citizen submits "Drinking water shortage".
3. Admin approves and selects required expertise.
4. Admin sees University A recommended at 100%.
5. Admin assigns University A.
6. University A accepts.
7. Citizen sees the status and the assigned university.

**Stage 3 is done when:** this 7-step test passes on `main` without anyone editing the database by hand.

---

## 6. Stage 4: Teams, Proposals, Projects, Industry Collaboration (about 5 to 6 days)

**Goal:** the project execution and industry support flow.

```
University forms team → submits proposal → Admin approves → Project starts
Industry sends collaboration request → University and Admin respond
University adds milestones → updates progress → uploads evidence
```

### Member 2 (heaviest stage)

**Backend**
- [ ] `POST /api/teams` (student members, faculty mentor)
- [ ] `POST /api/proposals` (solution description, technologies, budget, timeline)
- [ ] Admin proposal review endpoint (approve or reject with remarks)
- [ ] Create the `projects` record per the contract
- [ ] `POST /api/projects/:id/milestones`
- [ ] `PUT /api/projects/:id/progress` (progress percentage and status)
- [ ] Evidence upload for milestones
- [ ] Final report submission

**Frontend**
- [ ] Team Management page
- [ ] Proposal Submission page
- [ ] Project dashboard and Milestone page
- [ ] Final report page
- [ ] Admin Proposal Review page (if agreed in Stage 0)

### Member 3

**Backend**
- [ ] `models/Collaboration.js`
- [ ] `POST /api/industry/collaborations` (industry only, for an approved project)
- [ ] Endpoint for university and admin to accept or reject collaboration requests
- [ ] List approved projects for industries to browse (read-only, no private citizen data)
- [ ] Notifications for collaboration events

**Frontend**
- [ ] Browse Projects page with search and filter
- [ ] Project details view
- [ ] Collaboration request form and status tracking page
- [ ] Collaboration review UI for the university and admin

### Member 1

- [ ] Citizen tracking page shows: assigned university, proposal status, project progress, milestones
- [ ] Citizen can view the final solution when the project is completed
- [ ] Notify the citizen on each major project update
- [ ] Add search and pagination on lists (admin challenge list)
- [ ] Help test M2's and M3's flows

**Integration test:**
1. Continue from the Stage 3 test.
2. University creates a team with a mentor and submits a proposal.
3. Admin approves the proposal, and the project is created.
4. An industry browses the project and sends a collaboration request.
5. University or admin accepts the request.
6. University adds 3 milestones and updates progress to 100%.
7. Citizen sees the progress on the tracking page.

**Stage 4 is done when:** this test passes on `main`.

---

## 7. Stage 5: Analytics, Notifications, Full Integration (about 4 days)

**Goal:** admin visibility and a connected app.

### Member 3 (leads)

- [ ] `GET /api/admin/analytics`: totals by status, by category, by district, active and completed projects, industry collaborations
- [ ] Admin analytics UI with Chart.js (bar and pie or doughnut charts)
- [ ] Complete the notification list for all events (see the event list below)
- [ ] Optional email via Nodemailer for important events
- [ ] Social impact recording (admin enters beneficiaries and outcome when completing a project)
- [ ] Unified navigation for all four roles
- [ ] Review all routes for authorization and ownership checks

**Notification events (agree and implement consistently):**

| Event | Who is notified |
|---|---|
| Challenge approved, rejected, or needs info | Citizen |
| University assigned | Citizen and University |
| University accepts or rejects | Admin |
| Proposal submitted | Admin |
| Proposal approved or rejected | University |
| Collaboration requested | University and Admin |
| Collaboration accepted or rejected | Industry |
| Milestone updated or project completed | Citizen and Admin |
| Account verified | University or Industry |

### Member 1 and Member 2

- [ ] Add the notification calls for your own modules
- [ ] Fix integration bugs in your area
- [ ] Add loading states, success and error messages, and empty states to all your pages
- [ ] Check responsive layout (desktop, tablet, mobile)
- [ ] Remove duplicate code and unused files

**Stage 5 is done when:** the admin dashboard shows real numbers, every event creates the right notification, and all branches are merged into `main`.

---

## 8. Stage 6: Testing, Polish, Deploy, Demo (5 to 7 days)

### All members

- [ ] Run the **full end-to-end flow** from the README checklist (section 18) on `main`
- [ ] Test each role's access: nobody can open another role's pages or APIs
- [ ] Test bad input: empty fields, wrong file types, invalid IDs, expired token
- [ ] Fix all bugs found (keep a shared bug list)
- [ ] UI polish: consistent colors, spacing, fonts, and wording
- [ ] Create **seed data**: sample universities, industries, and challenges, so the demo does not depend on live typing
- [ ] Prepare **demo accounts** for all four roles
- [ ] Write the demo script (who clicks what, in what order)
- [ ] Prepare the PPT and a backup demo video
- [ ] Update the README with the final setup steps and screenshots

### Member 3 (deployment)

- [ ] Deploy the backend (for example Render or Railway) with environment variables
- [ ] Use MongoDB Atlas for the production database
- [ ] Deploy the frontend (for example Vercel or Netlify) and point it to the backend URL
- [ ] Configure CORS for the deployed frontend
- [ ] Test uploads (Cloudinary) and login on the **deployed** app, not just localhost

**Stage 6 is done when:** the live app completes the full flow using the demo accounts, and everyone can present it.

---

## 9. Who Does What at a Glance

| Stage | Member 1 | Member 2 | Member 3 |
|---|---|---|---|
| **0** | Agree contract | Agree contract | Agree contract, create repo |
| **1** | Prepare models and mock UI | Prepare models and mock UI | **Build auth, roles, layouts** |
| **2** | Challenges, uploads, citizen UI, admin review | University profile, expertise, matching | Industry profile, verify users, notifications |
| **3** | Assign API, show matches | Accept and reject, assigned page | Review security, dashboard counts |
| **4** | Citizen tracking, search | Teams, proposals, projects, milestones | Collaborations, browse projects |
| **5** | Notification hooks, polish | Notification hooks, polish | **Analytics, notifications, integration** |
| **6** | Test, fix, demo | Test, fix, demo | **Deploy**, test, demo |

---

## 10. Git Workflow (Every Member, Every Day)

### First time

```powershell
git clone https://github.com/YOUR-USERNAME/samadhan-setu.git
cd samadhan-setu
git checkout member-1-citizen        # use your own branch name
```

### Daily routine

```powershell
# 1. Start of the day: get the latest main into your branch
git checkout main
git pull origin main
git checkout member-1-citizen
git merge main

# 2. Work, then save often
git add .
git commit -m "Add challenge submission API"
git push origin member-1-citizen
```

### When a stage is ready

1. Run your tests (Postman and UI).
2. Merge `main` into your branch first and fix any conflicts.
3. Open a **Pull Request** from your branch to `main` on GitHub.
4. Ask one teammate to review and test.
5. Merge after approval.
6. **Everyone** then pulls the new `main` into their branches.

### Rules to avoid conflicts

- Keep to your own folders and files.
- Shared files (`server.js`, `App.jsx`, route index) get **one-line changes only**, and tell the team when you edit them.
- Use clear commit messages: `Add ...`, `Fix ...`, `Update ...`.
- Never use `git push --force` on `main`.
- Never commit `.env`.

---

## 11. Daily Team Routine

- **Start of day (5 minutes, chat or call):** What did I finish? What will I do today? Am I blocked by someone?
- **During the day:** commit often, ask early when stuck.
- **End of day:** push your branch and note what is done.
- **After each stage:** a 15-minute sync to run the integration test together.

---

## 12. Definition of Done (For Any Task)

A task is done only when **all** of these are true:

- [ ] The code works locally with no console errors
- [ ] The API was tested in Postman (success and failure cases)
- [ ] The UI shows loading, success, error, and empty states
- [ ] Role-based access is enforced (backend and frontend)
- [ ] Input and file validation are in place
- [ ] No secrets in the code
- [ ] The Pull Request is reviewed and merged
- [ ] The README API table is updated

---

## 13. Common Problems and Fixes

| Problem | What to do |
|---|---|
| Blocked by another member's work | Use mock data and continue, then switch to the real API |
| Merge conflict | Merge `main` into your branch daily, and keep to your own files |
| "Unauthorized" or 403 errors | Check the token header, `protect`, and `authorize` on that route |
| CORS error | Check the allowed origin in `server.js` |
| Upload fails | Check Cloudinary keys and the file type and size rules |
| Matching returns nothing | Check that expertise spellings match the shared list, and that the university is verified |
| Works locally, fails when deployed | Check environment variables, CORS, and the API base URL |

---

## 14. Final Demo Checklist

- [ ] Deployed frontend and backend are running
- [ ] Demo accounts ready: citizen, university, industry, admin
- [ ] Seed data loaded
- [ ] One challenge ready to take through the complete flow live
- [ ] Backup demo video recorded
- [ ] PPT ready: problem, solution, workflow, architecture, demo, impact, future scope
- [ ] Everyone knows which part they present
- [ ] Be ready to explain: "matching is rule-based with admin approval, not AI"

---

**Team SamadhanSetu: Connecting People. Empowering Universities. Creating Impact.**
