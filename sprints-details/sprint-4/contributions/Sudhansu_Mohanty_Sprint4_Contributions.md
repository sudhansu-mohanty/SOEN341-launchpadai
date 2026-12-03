# Sprint 4 Contributions — Sudhansu Mohanty

**Role:** Developer (Job Match Recommendations, Backend Security & Refactor, Sprint Planning, CI/CD Maintenance)

---

## Summary

Contributed to Sprint 4 by building the AI-powered Job Match Recommendations feature (Feature 5), leading the backend security hardening and fetch failure fixes for the resume scoring pipeline, co-leading sprint planning and GitHub issue creation with Cheyma, and updating the project README for the final demo.

---

## Key Contributions

### Sprint Planning & GitHub Issues Creation (with Cheyma): 2 hr 00

- Co-created the Sprint 4 milestone on GitHub with the demo-day deadline.
- Created 14 GitHub issues for all Sprint 4 refactor, security, documentation, and AI-log tasks (REF-4.04, REF-4.06, REF-4.07, SA-4.04, SA-4.06, DOC-4.01, LOG-AI) with full user story, acceptance criteria, and task checklists.
- Created sub-task issues #177–#181 for REF-4.06 and linked them to the parent issue #176.
- Created acceptance test issue #182 and linked it to the parent.
- Assigned all issues to team members and tagged them with the `Sprint 4` milestone.

---

### Job Match Recommendations — Feature 5 (US-22): 3 hr 30

- Designed and implemented the `computeMatchScore` function that extracts the candidate's parsed skills from `ScoreContext` and calculates a percentage match against each live job posting by counting keyword overlaps in the posting's title, description, and required-skills fields.
- Built the full `JobMatchesTab.tsx` component with job cards, match percentage badges, match quality labels (Strong / Moderate / Weak), loading and error states, and a "Recommended for you" explanation card describing the scoring strategy.
- Added a minimum threshold filter to hide zero-match results and sorted results by match score descending.
- Refactored the tab into its own standalone component file for cleaner code separation and easier PR review.

---

### Login Page with Supabase Auth: 1 hr 00

- Added the `/login` page with email/password authentication using Supabase Auth.
- Wired the post-login redirect to send users directly to the Find Jobs page rather than the dashboard.
- Connected the login page to the existing Supabase client in `lib/supabase.ts`.

---

### Backend Security Hardening & Fetch Failure Fix (SA-4.04 / TASK-4.12): 2 hr 30

- Diagnosed and resolved the "Failed to fetch" error chain: missing `NEXT_PUBLIC_API_BASE_URL` env var causing the frontend to target `localhost:8000` in production, and 429 Groq rate-limit errors being silently absorbed and re-emitted as 502 responses.
- Added `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` to `frontend/.env.local` and documented the production Vercel equivalent in the README.
- Improved backend error surfacing so rate-limit failures are logged per attempt rather than silently swallowed.
- Verified and updated the Groq API key and model identifier (`openai/gpt-oss-20b`) after the previous key expired.
- Confirmed CORS configuration (`allow_origins=["*"]`) was correct for the current deployment context and noted the production scope restriction in the security issue.

---

### README & Documentation Update (DOC-4.01): 1 hr 00

- Rewrote the project README from scratch with a project tagline, team table, problem/solution sections, full feature descriptions for all 6 features, an ASCII architecture diagram, tech stack table, complete local setup steps (frontend + backend), test commands, project directory tree, and CI/CD pipeline description.
- Saved a copy to `docs/LaunchPadAI.md` for the docs folder.

---

## Hours Summary

| Task | Hours |
|------|-------|
| Sprint planning & GitHub issues creation | 2 hr 00 |
| Job Match Recommendations (Feature 5) | 3 hr 30 |
| Login page with Supabase auth | 1 hr 00 |
| Backend security hardening & fetch failure fix | 2 hr 30 |
| README & documentation update | 1 hr 00 |
| **Total** | **10 hr 00** |

---

## Commits

| Commit | Date | Description |
|--------|------|-------------|
| `c853dec0` | 2026-11-26 | Add login page with Supabase auth and update score page with job matches tab |
| `b96fbda2` | 2026-11-30 | Refactor: extract job matches tab into its own component |
| `1cd26dca` | 2026-12-02 | Fixed the resume failed feature |
| `f429c845` | 2026-12-03 | fix: resolve backend fetch failures for resume scoring |
| `dfcb0d46` | 2026-12-03 | fix: resolve backend fetch failures for resume scoring (follow-up) |
| `5a3a16c7` | 2026-12-03 | Updated README.md |

---

## Pull Requests Merged

| PR | Title | Date Merged | Link |
|----|-------|-------------|------|
| #157 | Add login page, job matches tab, and score page improvements | 2026-11-30 | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/pull/157 |
| #183 | Fixed the resume failed feature | 2026-12-03 | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/pull/183 |
| #185 | Updated README.md | 2026-12-03 | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/pull/185 |
| #188 | Revise README for Sprint 4 details and assignments | 2026-12-03 | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/pull/188 |
| #189 | Revise README for Sprint 4 project overview | 2026-12-03 | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/pull/189 |

---

## Issues Created / Owned

| Issue | Title | Link |
|-------|-------|------|
| #162 | REF-4.04 — Refactor job search & listing filter queries | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/162 |
| #163 | REF-4.06 — Refactor AI resume feedback & PDF extraction service | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/163 |
| #164 | REF-4.07 — Clean up application tracking API routes and error handling | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/164 |
| #165 | SA-4.04 — Fix security & maintainability issues in backend AI APIs | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/165 |
| #166 | SA-4.06 — Validate AI edge cases, privacy & failure-handling behavior | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/166 |
| #167 | DOC-4.01 — Document AI feature validation, prompts & limitations | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/167 |
| #168 | LOG-AI — Sprint 4 AI Usage Log (Sudhansu Mohanty) | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/168 |
| #176 | [US#4.06] Refactor AI resume feedback & PDF extraction service | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/176 |
| #177 | REF-4.06 SUB-1: Extract PDF parsing utilities into services/pdf_extractor.py | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/177 |
| #178 | REF-4.06 SUB-2: Externalize AI prompt template into prompts/resume_analysis.py | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/178 |
| #179 | REF-4.06 SUB-3: Isolate Groq API client and retry logic into services/groq_client.py | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/179 |
| #180 | REF-4.06 SUB-4: Delete dead resume_scoring.py and document removal | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/180 |
| #181 | REF-4.06 SUB-5: Standardize error handling and remove raw_text from API response | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/181 |
| #182 | Acceptance Tests: REF-4.06 Refactor AI resume feedback & PDF extraction service | https://github.com/sudhansu-mohanty/SOEN341-launchpadai/issues/182 |
