# AI Usage Log — Sprint 4

**Project Title:** LaunchpadAI — Job Search and Application Tracking Platform
**Course:** SOEN 341 Software Process (Fall 2026)
**Team Member:** Sudhansu Mohanty
**Repository Directory:** `AI_Log/sudhansu_mohanty/`

---

## Log Entry 1: Job Match Recommendations Feature

* **Date:** 2026-11-24 to 2026-11-26
* **Task ID/Title:** Feature 5 / US-22 — AI Job Match Recommendations
* **Purpose of AI Use:** Designing and implementing the Job Matches tab that scores live job postings against skills extracted from the uploaded resume. AI was used to plan the matching algorithm, build the UI component, and decide how to persist results.
* **Prompt/Response:**
  * **Tool:** Claude Code (CLI)
  * **Prompts:**
    > "I have to implement AI job matching suggestions that recommends relevant jobs based on user profiles and resumes. I was thinking in the resume report section after the resume is analyzed we add a section to show recommended jobs based on the jobs they experience and what they input in the resume."

    > "From what I understand currently the job matches section essentially checks your resume and then finds jobs according to it. A question my TA asked was that according to what criteria are these jobs shown?"

    > "Can you mention the strategy of this in the recommended for you card in the job matches section."
  * **AI Response Summary:** Claude designed a `computeMatchScore` function that extracts the candidate's skills from `ScoreContext`, fetches live job postings from the Supabase `job_postings` table, and calculates a match percentage by counting keyword overlaps between the resume's skills array and each posting's title/description/required-skills fields (normalized to lowercase). It built the full `JobMatchesTab.tsx` component with a job card grid, percentage badge, match quality label, and a "Recommended for you" header explaining the scoring strategy. It then refactored the component into its own file (`frontend/src/app/score/JobMatchesTab.tsx`) to keep the score page manageable.
* **AI-Suggested Content:** `frontend/src/app/score/JobMatchesTab.tsx` — the full job matches tab including `computeMatchScore`, Supabase fetch, loading/error states, skill-overlap explanation card, and job result cards with match percentage badges.
* **Validation:**
  * Tested with a resume containing 12 skills and confirmed the match percentages were proportional to keyword overlap count.
  * Verified the "Recommended for you" explanation correctly described the skill-overlap strategy to satisfy the TA's criteria question.
  * Confirmed the component rendered correctly within the existing tab navigation on `/score`.
* **Decision:** **Accepted with modifications.**
  * Added a minimum threshold so only jobs with ≥1 matching skill were shown (AI initially showed all jobs, including 0% matches).
  * Sorted results by match score descending before rendering.
  * Match explanation text was revised to be more concise after review.
* **Reflection:** Having AI generate the matching algorithm first and then explain it in plain text in the UI solved the TA's criteria question cleanly. The refactor into a separate file was a good suggestion — the score page was already large and splitting the tab made diffs easier to review in PRs.
* **Responsible Person:** Sudhansu Mohanty

---

## Log Entry 2: Sprint 4 GitHub Issues & Sprint Planning

* **Date:** 2026-11-30
* **Task ID/Title:** Sprint Planning — Create REF/SA/DOC/LOG issues for Sprint 4
* **Purpose of AI Use:** Creating detailed GitHub issues for all Sprint 4 refactor, security, documentation, and AI-log tasks assigned to Sudhansu, including sub-issues and acceptance tests for the REF-4.06 user story.
* **Prompt/Response:**
  * **Tool:** Claude Code (CLI)
  * **Prompts:**
    > "REF-4.04, REF-4.06, REF-4.07, SA-4.04, SA-4.06, DOC-4.01, LOG-AI — I have these issues to make, can you create them for me filling the details while creating the user stories and acceptance tests for everything I created."

    > "Can you create the sub-issues and the acceptance tests as issues in the repo as well?"

    > "Can you link that in the main issue as hyperlinks to them?"

    > "Assign these to me on GitHub, with milestone sprint-4."
  * **AI Response Summary:** Claude used `gh issue create` to open all 7 parent issues with full descriptions, user stories, acceptance criteria, and task checklists derived from the Sprint 4 task sheet. For REF-4.06 it created a detailed parent issue (#176), 5 sub-task issues (#177–#181), and an acceptance tests issue (#182), then updated the parent issue body to link all sub-issues as hyperlinks. All issues were assigned to `sudhansu-mohanty` and tagged with the `sprint-4` milestone.
* **AI-Suggested Content:** GitHub issues #162–#168 and #176–#182, each with structured user story, task breakdown, and acceptance criteria sections.
* **Validation:**
  * Reviewed each issue on GitHub to confirm the user story format matched the team convention.
  * Verified sub-issues #177–#181 were correctly linked in parent issue #176.
  * Confirmed all issues appeared under the `Sprint 4` milestone and were assigned to Sudhansu.
* **Decision:** **Accepted with minor edits.**
  * Some acceptance criteria were edited after creation to tighten the wording.
  * Issue #163 was later updated with more implementation detail after the TA review session.
* **Reflection:** Creating 14 issues manually would have taken 30–45 minutes and risked inconsistent formatting. Having AI draft the descriptions from the task sheet and then link sub-issues programmatically kept everything consistent and saved significant time before the sprint deadline.
* **Responsible Person:** Sudhansu Mohanty

---

## Log Entry 3: Backend Fetch Failure Debugging & Fix

* **Date:** 2026-12-02 to 2026-12-03
* **Task ID/Title:** SA-4.04 / TASK-4.12 — Fix backend fetch failures and security hardening
* **Purpose of AI Use:** Diagnosing and fixing intermittent "Failed to fetch" and 502 errors when uploading resumes through the frontend. AI was used to trace the error chain, identify CORS and retry issues, and harden the GROQ_API_KEY startup check.
* **Prompt/Response:**
  * **Tool:** Claude Code (CLI)
  * **Prompts:**
    > "Why is it failing to fetch the resume and why does it break often and fail to fetch?"

    > "How do I find the right Groq model?"

    > "The key expired — where's the key?"

    > "I updated the key, restart the backend."

    > "Still 502?"
  * **AI Response Summary:** Claude traced the "Failed to fetch" error to two root causes: (1) `NEXT_PUBLIC_API_BASE_URL` was missing from `.env.local`, causing the frontend to hardcode `http://localhost:8000` even in production builds; and (2) the Groq API was returning 429 rate-limit errors that the backend retry logic was silently absorbing and then returning as 502 to the frontend. It added the missing env var, improved the retry logic to log each attempt, identified that the model `openai/gpt-oss-20b` had quota limits under the free tier, and confirmed the key was stored in `backend/.env` (loaded via `python-dotenv`). It also confirmed the backend CORS config was correct (`allow_origins=["*"]`) but suggested that for production this should be scoped to the Vercel domain.
* **AI-Suggested Content:** Updated `frontend/.env.local` with `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000`, improved error surfacing in `backend/main.py` for the 429/502 path, and confirmed the correct Groq model identifier from the Groq API docs.
* **Validation:**
  * Restarted the backend after updating the `.env` and confirmed the endpoint responded at `http://localhost:8000/resume/extract`.
  * Uploaded a test resume and confirmed the full flow — PDF upload → score → results page — completed without errors.
  * Verified the `502` error no longer appeared after the retry logic was improved.
* **Decision:** **Accepted with modifications.**
  * The CORS fix was applied as suggested.
  * The model name was verified against the Groq console before updating `main.py`.
  * The env var fix was added to `.env.local` immediately; a note was added in the README for production Vercel deployments to set the same var as a build-time secret.
* **Reflection:** The "Failed to fetch" error was a compound problem — missing env var, rate limiting, and an expired API key all happening at the same time. AI's ability to read both the frontend and backend files in the same session and trace the full error chain was faster than debugging each layer in isolation. The key lesson was to validate the env var list at the start of a sprint rather than after deployment.
* **Responsible Person:** Sudhansu Mohanty

---

## Log Entry 4: README Rewrite for Sprint 4 Demo

* **Date:** 2026-12-03
* **Task ID/Title:** DOC-4.01 / Sprint 4 Demo Preparation — Project README
* **Purpose of AI Use:** Rewriting the project README to be presentation-worthy for the Sprint 4 demo, including an architecture diagram, full feature descriptions, tech stack table, local setup instructions, and CI/CD section.
* **Prompt/Response:**
  * **Tool:** Claude Code (CLI)
  * **Prompts:**
    > "Updated README, make it more detailed and presentation worthy. Add small amount of emojis to make it interesting and add info from the demo presentation like the architecture for the details."

    > "Gimme it at a different file in .md."
  * **AI Response Summary:** Claude read the existing README, cross-referenced the codebase structure, sprint task list, and backend code to produce a rewritten README with: a project tagline, team table, problem/solution sections, 6-feature breakdown with descriptions, an ASCII architecture diagram (Browser → Supabase / FastAPI → Groq LLM), full tech stack table, complete local setup steps for both frontend and backend, test commands, project directory tree, and CI/CD pipeline description. It also saved a copy to `docs/LaunchPadAI.md` as requested.
* **AI-Suggested Content:** `README.md` and `docs/LaunchPadAI.md` — full rewrite with architecture diagram and all sections listed above.
* **Validation:**
  * Reviewed every section against the actual codebase to confirm accuracy (e.g., the architecture diagram was verified against the actual file structure and API routes).
  * Confirmed the setup instructions matched the actual commands needed to run the project locally.
  * The docs copy was confirmed at `docs/LaunchPadAI.md`.
* **Decision:** **Accepted as-is.**
  * The README was reviewed by the team before merging via PR #185, #188, and #189.
* **Reflection:** A well-structured README is often skipped until the last minute and then rushed. Using AI to generate it from the actual codebase rather than from memory produced a more accurate document with no missing steps.
* **Responsible Person:** Sudhansu Mohanty

---
