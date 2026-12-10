# SamadhanSetu...

**Connecting People. Empowering Universities. Creating Impact.**

SamadhanSetu ("Bridge to Solutions") is a web platform where citizens report real-world problems, universities build solutions, industries support the work, and the government monitors the results.

| | |
|---|---|
| **Hackathon** | Smart India Hackathon (SIH) 2026 |
| **Problem Statement ID** | SIH26043 |
| **Problem Statement** | A Digital Platform to Crowdsource Societal Challenges and Facilitate Collaborative Problem Solving Through Universities and Industry Partnerships |
| **Organization** | Government of Jharkhand, Department of Higher & Technical Education |
| **Theme** | Smart Education |
| **Category** | Software |
| **Stack** | MERN (MongoDB, Express.js, React.js, Node.js) |
| **Team Size** | 3 members |

> **Status:** Under development. Features listed here are the planned scope of the prototype. Mark each feature as done only after it has been implemented and tested.

---

## Table of Contents

1. [What is SamadhanSetu?](#1-what-is-samadhansetu)
2. [The Problem](#2-the-problem)
3. [Our Solution](#3-our-solution)
4. [User Roles and Features](#4-user-roles-and-features)
5. [Complete Workflow](#5-complete-workflow)
6. [Rule-Based University Matching](#6-rule-based-university-matching)
7. [Technology Stack](#7-technology-stack)
8. [System Architecture](#8-system-architecture)
9. [Database Collections](#9-database-collections)
10. [API Endpoints](#10-api-endpoints)
11. [Folder Structure](#11-folder-structure)
12. [Installation and Setup](#12-installation-and-setup)
13. [Environment Variables](#13-environment-variables)
14. [Security](#14-security)
15. [Team Responsibilities](#15-team-responsibilities)
16. [GitHub Workflow](#16-github-workflow)
17. [Development Phases](#17-development-phases)
18. [Testing Checklist](#18-testing-checklist)
19. [Future Scope](#19-future-scope)
20. [Expected Outcomes](#20-expected-outcomes)

---

## 1. What is SamadhanSetu?

SamadhanSetu is one platform that connects four groups:

1. **Citizens** who face problems in their community
2. **Universities and colleges** that can develop solutions
3. **Industries and startups** that can provide mentorship, funding and equipment
4. **Government administrators** who verify, assign and monitor everything

**In one line:**

```
Citizen reports  →  Admin verifies  →  University solves  →  Industry supports  →  Admin monitors impact
```

---

## 2. The Problem

Communities face many problems, for example:

- Water shortage in villages
- Poor waste management
- Agricultural problems
- Lack of digital education
- Healthcare accessibility
- Environmental pollution
- Electricity problems
- Road and transport problems

But today:

- Citizens have no proper platform to report local problems.
- Universities do not get direct access to real-world problems.
- Students need practical problems to build innovative solutions.
- Industries have no central place to support university projects.
- Government departments cannot easily track progress and impact.

---

## 3. Our Solution

SamadhanSetu gives every stakeholder one place to work together:

1. Citizens submit real-world challenges.
2. The admin reviews and approves them.
3. The system recommends suitable universities based on expertise.
4. The admin assigns a university.
5. The university forms a student team and submits a solution proposal.
6. Industries offer mentorship, funding or resources.
7. The university implements the solution and updates progress.
8. The admin monitors completion and records social impact.

**Note:** The current prototype does **not** use AI or Machine Learning. It uses manual admin verification and rule-based matching.

---

## 4. User Roles and Features

### 4.1 Citizen

Reports problems and tracks them.

- Register and log in
- Citizen dashboard
- Submit a challenge (title, description, category, state, district, village or city, location)
- Upload images and supporting documents
- View all submitted challenges
- Track challenge status
- Receive approval or rejection notifications
- View the assigned university
- View project progress and the final solution

### 4.2 University

Develops the solutions.

- Register and log in
- University dashboard and profile (name, location, departments)
- Manage areas of expertise
- View assigned challenges and their details
- Accept or reject assigned challenges
- Form student teams and add members
- Assign faculty mentors
- Submit solution proposals (description, technologies, budget, timeline)
- Create and manage project milestones
- Update progress and upload implementation evidence
- Submit the final project report

### 4.3 Industry

Supports university projects.

- Register and log in
- Industry dashboard and profile (name, description, expertise, available resources)
- Browse approved projects and view details
- Send collaboration requests
- Offer mentorship, funding, equipment or technical resources
- Track the status of collaboration requests

### 4.4 Government Admin

Controls and monitors the whole process.

- Secure admin login and dashboard
- Manage users
- Verify university and industry accounts
- Review challenges: approve, reject (with a reason) or request more information
- Set priority: Low, Medium or High
- Manage challenge categories
- View university matches and assign a university
- Review proposals: approve or reject
- Monitor ongoing projects, milestones and industry collaborations
- View analytics and reports
- Track completed projects and record social impact

### 4.5 Common Features

- Secure authentication with role-based access
- Image and document uploads
- Notifications and status updates
- Search and filtering
- Project progress tracking
- Dashboard analytics

---

## 5. Complete Workflow

| Step | What happens | Who |
|---|---|---|
| 1 | Citizen registers and logs in | Citizen |
| 2 | Citizen submits a challenge with category, location and photos | Citizen |
| 3 | Admin reviews: approves, rejects or requests changes, and sets priority | Admin |
| 4 | System recommends universities by expertise. Admin makes the final assignment | System and Admin |
| 5 | University reviews the challenge and accepts or rejects | University |
| 6 | University creates a student team and assigns a faculty mentor | University |
| 7 | University submits a proposal (solution, technology, budget, timeline). Admin reviews it | University and Admin |
| 8 | Industries browse approved projects and send collaboration requests. University and admin review them | Industry |
| 9 | University implements the solution, updates milestones and uploads evidence | University |
| 10 | University submits the final report. Admin marks the project completed and records social impact | University and Admin |

```
        CITIZEN
           |  submit challenge
           v
     GOVERNMENT ADMIN
           |  review, approve, set priority
           v
   UNIVERSITY MATCHING (rule-based)
           |  admin assigns university
           v
       UNIVERSITY
           |  accept, form team, submit proposal
           v
     ADMIN APPROVES PROPOSAL
           |
           v
        INDUSTRY  <--- mentorship / funding / resources
           |
           v
   PROJECT IMPLEMENTATION
           |  milestones, progress, evidence
           v
     FINAL REPORT  →  SOCIAL IMPACT RECORDED
```

---

## 6. Rule-Based University Matching

No AI is used. The matching is simple JavaScript logic.

**Formula:**

```
Matching Score = (Matched Skills / Total Required Skills) x 100
```

**Example:** Challenge "Drinking Water Shortage" requires *Civil Engineering* and *Environmental Science*.

| University | Expertise | Score |
|---|---|---|
| University A | Civil Engineering, Environmental Science | 100% |
| University B | Computer Science, Information Technology | 0% |
| University C | Agriculture, Biotechnology | 0% |

University A is recommended.

**Typical expertise by challenge type:**

| Challenge | Required expertise |
|---|---|
| Water shortage | Civil Engineering, Environmental Science |
| Online education | Computer Science, Information Technology |
| Crop diseases | Agriculture, Biotechnology |
| Electricity problems | Electrical Engineering |
| Waste management | Environmental Science, Civil Engineering |

**Important:** The score is only a recommendation. The admin makes the final assignment.

---

## 7. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, HTML5, CSS3, JavaScript, React Router, Axios |
| Backend | Node.js, Express.js, REST APIs |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt, role-based authorization, protected routes |
| File uploads | Cloudinary |
| Email | Nodemailer |
| Charts | Chart.js |
| Version control | Git and GitHub |

We keep the stack simple and avoid unnecessary libraries.

---

## 8. System Architecture

```
React App  ──(Axios, JWT)──►  Express REST API  ──(Mongoose)──►  MongoDB
   |                              |
   |- React Router                |- Auth middleware (JWT)
   |- AuthContext                 |- Role middleware
   |- Protected routes            |- Controllers and services
   |- Chart.js                    |- Cloudinary (uploads)
                                  |- Nodemailer (email)
```

**How a request flows:**

1. The user acts in the React page.
2. Axios sends a request to `/api/...` with the JWT token.
3. Middleware checks the token and the user's role.
4. The controller runs the logic and uses the Mongoose model.
5. MongoDB stores or returns the data.
6. The response comes back and the UI updates.

---

## 9. Database Collections

| # | Collection | Main fields |
|---|---|---|
| 1 | **users** | name, email, password, role, contact, accountStatus |
| 2 | **challenges** | title, description, category, state, district, location, requiredExpertise, images, submittedBy, status, priority, assignedUniversity, adminRemarks, createdAt |
| 3 | **universities** | universityName, location, departments, expertise, capacity, userId |
| 4 | **teams** | projectId, universityId, teamName, students, facultyMentor |
| 5 | **proposals** | challengeId, universityId, solutionDescription, technologies, estimatedBudget, timeline, status |
| 6 | **industries** | industryName, description, expertise, availableResources, userId |
| 7 | **collaborations** | industryId, projectId, supportType, description, status |
| 8 | **projects** | challengeId, universityId, proposalId, projectStatus, progress |
| 9 | **milestones** | projectId, title, description, deadline, status, completionEvidence |
| 10 | **notifications** | userId, title, message, readStatus, createdAt |

**Relationships:**

```
users ──1:1── universities          users ──1:1── industries
users (citizen) ──1:N── challenges
challenges ──N:1── universities (assignedUniversity)
challenges ──1:N── proposals ──N:1── universities
proposals (approved) ──1:1── projects
projects ──1:1── teams              projects ──1:N── milestones
projects ──1:N── collaborations ──N:1── industries
users ──1:N── notifications
```

**Roles:** `citizen`, `university`, `industry`, `admin`

**Suggested status values** (to be confirmed by the whole team before coding, so everyone uses the same strings):

- Challenge: `submitted`, `needs_info`, `approved`, `rejected`, `assigned`, `accepted`, `in_progress`, `completed`
- Proposal: `submitted`, `approved`, `rejected`
- Collaboration: `pending`, `accepted`, `rejected`
- Account: `pending`, `verified`, `suspended`

---

## 10. API Endpoints

These are the planned routes. Keep names consistent between frontend and backend, and update this table as endpoints are actually built.

**Authentication**

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Get current logged-in user |

**Citizen and Challenges**

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/challenges` | Submit a challenge (with optional images/PDFs) |
| GET | `/api/challenges` | Get challenges (`citizen`: own, `admin`: all) |
| GET | `/api/challenges/:id` | Get challenge details |
| PUT | `/api/challenges/:id` | Edit and resubmit a `needs_info` challenge |

**Admin**

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/users` | List all users (supports `role`, `accountStatus`, `search`) |
| GET | `/api/admin/users/:id` | Get single user details |
| PUT | `/api/admin/users/:id/verify` | Verify a pending user account |
| PUT | `/api/admin/users/:id/suspend` | Suspend a user account |
| PUT | `/api/admin/users/:id/reactivate` | Reactivate a suspended user account |
| PUT | `/api/admin/challenges/:id/review` | Approve, reject or request changes |
| PUT | `/api/admin/assign/:id` | Assign a university |
| GET | `/api/admin/analytics` | Dashboard analytics |
| GET | `/api/admin/impacts` | List recorded social impact entries |
| POST | `/api/admin/impacts` | Record social impact for a completed project |
| DELETE | `/api/admin/impacts/:id` | Delete a social impact record |

**University**

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/universities/matches/:id` | Get recommended universities for a challenge |
| PUT | `/api/university/accept/:id` | Accept an assigned challenge |
| POST | `/api/teams` | Create a team |
| POST | `/api/proposals` | Submit a proposal |

**Industry and Collaborations**

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/industry/profile` | Get logged-in industry profile |
| POST | `/api/industry/profile` | Create or update industry profile |
| GET | `/api/industry` | List all industry profiles (admin only) |
| GET | `/api/industry/projects` | Browse approved/active projects |
| GET | `/api/industry/collaborations` | Get logged-in industry collaboration requests |
| POST | `/api/industry/collaborations` | Send a collaboration request |
| GET | `/api/collaborations` | List collaborations for admin / university review |
| PUT | `/api/collaborations/:id/respond` | Accept or reject a collaboration request |

**Projects and Notifications**

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/projects/:id/milestones` | Add a milestone |
| PUT | `/api/projects/:id/progress` | Update progress |
| GET | `/api/notifications` | Get notifications |
| PUT | `/api/notifications/read-all` | Mark all notifications as read |
| PUT | `/api/notifications/:id/read` | Mark one notification as read |
| DELETE | `/api/notifications/:id` | Delete a notification |

---

## 11. Folder Structure

```
samadhan-setu/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       │   ├── citizen/
│       │   ├── university/
│       │   ├── industry/
│       │   └── admin/
│       ├── layouts/
│       ├── context/
│       ├── services/
│       ├── App.jsx
│       └── main.jsx
│
├── backend/
│   ├── config/
│   ├── models/
│   ├── controllers/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── utils/
│   ├── uploads/
│   ├── server.js
│   └── .env          (never push to GitHub)
│
├── .gitignore
└── README.md
```

| Folder | Purpose |
|---|---|
| `frontend/src/pages` | Screens for each role |
| `frontend/src/components` | Reusable UI parts (navbar, cards, tables) |
| `frontend/src/context` | Login and user state (AuthContext) |
| `frontend/src/services` | Axios API calls |
| `backend/models` | Mongoose schemas |
| `backend/controllers` | Business logic for each route |
| `backend/routes` | API route definitions |
| `backend/middleware` | JWT check, role check, validation, error handling |
| `backend/services` | Matching logic and notification helpers |

---

## 12. Installation and Setup

### Prerequisites

- Node.js (LTS) and npm
- Git
- MongoDB (local) or a MongoDB Atlas account
- Visual Studio Code

### Steps (Windows PowerShell)

```powershell
# 1. Clone the repository
git clone https://github.com/YOUR-USERNAME/samadhan-setu.git
cd samadhan-setu

# 2. Backend setup
cd backend
npm install
# create the .env file (see section 13), then:
npm run dev

# 3. Frontend setup (open a new terminal)
cd frontend
npm install
npm run dev
```

**Open the app:**

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

> The npm scripts (`dev`, `start`) must exist in each `package.json`.

---

## 13. Environment Variables

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret

# Cloudinary (file uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Nodemailer (email)
EMAIL_USER=your_email
EMAIL_PASS=your_app_password
```

Never commit `.env`. Make sure `.gitignore` contains:

```
node_modules
.env
```

---

## 14. Security

- Passwords hashed with **bcrypt** (never stored in plain text)
- **JWT** authentication
- **Role-based authorization** on every protected route
- Protected frontend routes
- Input validation
- File type and file size validation for uploads
- Secrets kept in environment variables, never in frontend code or GitHub
- Admin-only operations restricted
- Users can only access data they are allowed to see (for example, a citizen sees only their own challenges)
- Proper error handling

---

## 15. Team Responsibilities

### Member 1: Citizen and Challenge Management

- **Frontend:** Home page, citizen register and login, citizen dashboard, submit challenge, my challenges, challenge tracking, admin challenge review UI
- **Backend:** Challenge submit, retrieve, update and review APIs, image and document upload
- **Database:** challenges model (and users model coordination)
- **Testing:** Citizen register and login, challenge submission, retrieval, status tracking, admin review

### Member 2: University and Project Management

- **Frontend:** University dashboard, profile, expertise, assigned challenges, teams, proposal submission, project and milestone dashboard
- **Backend:** University profile and expertise APIs, rule-based matching, assignment and acceptance, team, proposal, project and milestone APIs
- **Database:** universities, teams, proposals, projects, milestones
- **Testing:** University profile, matching, acceptance, team formation, proposals, project progress

### Member 3: Industry, Admin and Integration

- **Frontend:** Industry dashboard, profile, browse projects, collaboration requests, admin main dashboard, analytics UI, notification UI, common navigation
- **Backend:** Industry and collaboration APIs, admin analytics, notification APIs, JWT middleware, role-based authorization, final integration, deployment
- **Database:** industries, collaborations, notifications, overall consistency
- **Testing:** Industry workflow, collaboration, analytics, notifications, full application integration

**Shared rules:**

- Member 3 coordinates final integration, but everyone tests their own module.
- Authentication, shared components and database structures must be agreed by all three members.
- Everyone contributes to UI consistency and the final presentation.

---

## 16. GitHub Workflow

Repository name: `samadhan-setu`

| Branch | Owner |
|---|---|
| `main` | Stable, tested code only |
| `member-1-citizen` | Member 1 |
| `member-2-university` | Member 2 |
| `member-3-industry-admin` | Member 3 |

**Rules:**

1. Everyone clones the same repository.
2. Work only on your own branch.
3. Do not change another member's code without talking to them.
4. Push your work regularly.
5. Merge into `main` only through a Pull Request.
6. Test before merging.
7. Never push `.env` files, passwords or secrets.
8. Keep the API contract consistent.

**Daily commands:**

```powershell
git checkout member-1-citizen        # use your own branch
git add .
git commit -m "Add challenge submission API"
git push origin member-1-citizen
```

---

## 17. Development Phases

| Phase | Work |
|---|---|
| **1** | Create React app and Express server, connect MongoDB, set up GitHub, authentication and roles |
| **2** | Citizen dashboard, challenge submission, admin challenge review |
| **3** | University dashboard and expertise, rule-based matching, university assignment |
| **4** | Teams, proposals, project milestones |
| **5** | Industry dashboard, collaboration requests, mentorship and resource support |
| **6** | Admin analytics, notifications, integration of all modules |
| **7** | Full testing, bug fixing, UI polish, deployment, SIH demo preparation |

---

## 18. Testing Checklist

The prototype is complete when this full flow works end to end:

- [ ] Citizen registers and logs in
- [ ] Citizen submits a challenge with images
- [ ] Admin approves the challenge and sets priority
- [ ] System shows recommended universities
- [ ] Admin assigns a university
- [ ] University accepts the challenge
- [ ] University forms a team and assigns a mentor
- [ ] University submits a proposal and admin approves it
- [ ] Industry sends a collaboration request
- [ ] University adds milestones and updates progress
- [ ] Admin monitors the project and views analytics
- [ ] Project is marked completed and social impact is recorded
- [ ] Each role can only see its own pages and data
- [ ] Notifications appear at each key step

---

## 19. Future Scope

These are ideas for later and are **not** part of the current prototype:

- AI-based challenge categorization and duplicate detection
- Advanced university recommendation system
- Mobile app for citizens
- Live collaboration and chat between teams and industries
- Integration with government portals
- Multilingual support (for example Hindi and regional languages)
- Advanced social impact analytics
- Map view of challenges by location
- Public feedback and solution rating

---

## 20. Expected Outcomes

- Citizens get a simple way to report problems and see progress.
- Universities and students work on real-world challenges.
- Industries find verified projects to support.
- Government gets transparent tracking of projects and social impact.
- Good ideas turn into practical, measurable solutions.

---

## Acknowledgement

We thank the Smart India Hackathon initiative and the Government of Jharkhand, Department of Higher & Technical Education, for presenting this problem statement.

## License

Developed as part of Smart India Hackathon 2026. A suitable open-source license can be added once the team decides the distribution terms.

---

**Developed by Team SamadhanSetu**

