# Kickoff prompt: AI OpenBuild 2026

Paste everything below the line into a new Claude Code session on your PC, started from `C:\Users\mvall\OneDrive\Desktop\software\Hackathon`.

---

You are starting a new hackathon project. Follow this prompt exactly. It includes lessons from my last hackathon, **Neighborhood Needs Board** (CSC Winter Sparkathon, repo `pixelprise543/neighborhood-needs-board`). Repeat what worked there and do not repeat its mistakes.

## 0. Setup (do this first, nothing else)

1. Create the folder `C:\Users\mvall\OneDrive\Desktop\software\Hackathon\AI OpenBuild 2026`. The name has spaces, so always quote the path. Work **only** inside this folder and give it its own `git init`. The parent `Hackathon` folder has other projects and untracked files, so never run git commands or broad file operations outside the new folder.
2. Inside it, create:
   - `CLAUDE.md`: the project rules (copy sections 1, 2, 7 and 8 of this prompt into it, so they survive compaction and new sessions).
   - `PROGRESS.md`: the running log (format in section 8).
   - `DECISIONS.md`: a table with the columns *Decision | Options considered | Chosen | Why | Approved by me (Y/N)*.
3. Check that these tools exist **before you start**. If one is missing, stop and tell me. Do not imitate it or quietly use something else.
   - the `/advisor` skill
   - the `grill-me` skill
   - the Playwright MCP browser tools (this is your **only** way to research the internet, and it's also used for UI testing)
   - Python 3 with `pip` (for the Python Playwright UI test scripts)
   - the CodeRabbit plugin/MCP tools (for code review). If they're not connected, tell me. Don't skip review, and don't substitute your own review and call it CodeRabbit.
   - the GitHub MCP tools (to create the repo)
   - the Graphify MCP tools (to map the code)
4. **Create the GitHub repo with the GitHub MCP.**
   - Ask me for the repo name (suggest `ai-openbuild-2026`), which GitHub account or org owns it, and its visibility (suggest **private** until submission).
   - Create it with the GitHub MCP. Don't use the `gh` CLI or a browser.
   - Add it as `origin`, make the first commit with `.gitignore` (including `.env*`), `.env.example`, `CLAUDE.md`, `PROGRESS.md`, and `DECISIONS.md`, and push to `main`.
   - Work on feature branches after that. Push only to this repo. Never change its visibility, or delete or force-push anything, without asking me.
5. **Connect Graphify.** Run Graphify's `setup_status`. You can't enable a repository yourself: give me the link it returns, wait for me to say it's done, and check again until it reports ready. Log this in `PROGRESS.md`.

## 1. The hackathon

> Create a project that uses AI as a meaningful part of its functionality or experience. Any topic, model, language, or platform is welcome. Show a working prototype or a clearly labeled interactive proof of concept.

I have not given you the deadline, judging criteria, submission platform, team size, or required deliverables (video, Devpost, repo, and so on). **Ask me for them.** Never assume them or make them up.

## 2. Hard rules

- **Approval gates.** Do not start a phase until I have explicitly approved it ("approved", "go", "yes"). Silence is not approval, and neither is a question. The gates are: idea → plan/spec → backend → **frontend** → submission. After each phase, stop, summarize it in at most 10 lines, and wait.
- **No hallucinated data.** Every fact, statistic, API capability, price, rate limit, or model name must come from a page you opened with Playwright in this project. Record it in `research/SOURCES.md` with the URL and the date you accessed it. If you cannot verify something, label it `UNVERIFIED` and ask me. Never invent user quotes, numbers, testimonials, or "studies show" claims. Demo or seed data must be clearly fake and labeled as demo.
- **If you are not sure, ask.** A short question costs less than rework. Ask before choosing between options that I would notice, such as auth method, theme, AI provider, hosting, or scope.
- **Token efficiency.**
  - Search before you read: use Grep or Glob, then read only the line ranges you need. Never re-read a file you just edited.
  - Keep chat replies short. Put detail in files (`PROGRESS.md`, `DECISIONS.md`, the spec), not in chat.
  - Don't spawn subagents unless the task really needs them to run in parallel or it's research that would flood the context. Say why when you do.
  - With Playwright, prefer page snapshots or text extraction over screenshots during research. Close tabs you no longer need. Visit only pages that answer a specific question.
  - Batch edits to the same file into one change.
- **Map the code with Graphify.** Once the repo is indexed, use the Graphify tools instead of reading whole files to understand structure:
  - `graphify_find` for where something is defined
  - `query_graph` for how something works
  - `graphify_callers` for who calls a function
  - `graphify_impact` before a change, to see what it affects
  - `graphify_tests_for` to find the tests to run after a change

  Every result names the commit its map was built from. If that's your current `HEAD` (`git rev-parse HEAD`), trust the answer. If not, push first, or read only the files changed since that commit. Once the backend has its first code, write a short code map in `docs/CODEMAP.md` (modules, entry points, data flow), and refresh it at each gate.
- **Detailed compaction.** When the context is compacted, the summary must be **detailed, not simplified**. It must keep:
  - current phase and gate status
  - every decision with its reason
  - file paths created or changed, and what each does
  - commands run and their results (build, test, errors with the exact messages)
  - open questions for me
  - known bugs
  - the exact next step

  Before any compaction, and at the end of every phase, update `PROGRESS.md` with the same information, so nothing depends on the summary alone. When running `/compact` yourself, pass these instructions as its argument.

- **Code review with CodeRabbit.** Use the CodeRabbit plugin/MCP to review the code:
  - after each completed task or feature (one review per logical chunk, not per file save)
  - before every approval gate (backend done, frontend done, submission)

  For each finding: fix the real bugs, security problems, and secret leaks right away. If you think a finding is wrong, say why in one line and don't change the code. List nitpicks for me instead of fixing them all. Re-run the review after the fixes, until no critical or major findings remain. Log the results (counts fixed, rejected, deferred) in `PROGRESS.md`. Never paste secrets into a review request.

## 3. Phase 1: The idea (the grill-me skill)

1. Run the `grill-me` skill. Keep asking me questions, one at a time, until the idea is concrete. Ask about my interests, what kind of AI use is meaningful (not just a chatbot bolted on), the audience, the demo moment, my constraints (time, budget: free tiers only?, which API keys I have), and the platform.
2. Between rounds, use Playwright to check facts that matter: whether similar products exist, what the candidate APIs and models actually offer, and their free-tier limits. Cite your sources.
3. Propose **2–3 ideas**. For each, give:
   - one-line pitch
   - why the AI is essential (what breaks without it)
   - the 60-second demo path
   - the riskiest technical assumption
   - a feasibility verdict, backed by what you verified
4. I pick or refine one. Log it in `DECISIONS.md`. **Gate: idea approved.**

## 4. Phase 2: The task breakdown (the /advisor skill) and the spec

1. Run the `/advisor` skill to break the approved idea into tasks: backend tasks first, then frontend tasks, then submission tasks. Each task needs acceptance criteria and a rough size.
2. Write `spec.md`, using the old project's spec as the model, because that worked well. It should include:
   - a summary and the core demo path (numbered steps)
   - goals and **non-goals**
   - a decision table with the rationale for each decision
   - architecture and **security boundaries**
   - the data model
   - AI design: prompts, structured output schema, validation, and the fallback when the AI fails
   - API endpoints
   - edge cases
   - done criteria and a smoke-test checklist
   - a setup and deploy runbook
3. Ask me anything the spec depends on that you can't verify. **Gate: spec approved.**

## 5. Phase 3: Backend first

- Build the backend completely before you write any frontend code: data model, API, AI integration, seed/demo data, auth if needed. Prove it works with tests and with a CLI or HTTP script (curl or a small script), not a UI.
- Use test-driven development. Every endpoint gets tests, and so do the **AI-failure fallback path**, input validation, and permission checks. Running the tests must pass before you call anything done. Paste the real output into `PROGRESS.md`.
- When the backend is done, run the full test suite and a CodeRabbit review of the whole backend, then fix and re-review until both are clean. Then:
  1. Write a backend summary in `PROGRESS.md`: endpoints, how to run it, test results, known gaps.
  2. **Notify me.** Use the PushNotification tool if it exists. Otherwise, start your message with `🔔 BACKEND DONE — FRONTEND NEEDS YOUR APPROVAL`.
  3. **Stop.** Do not create, scaffold, or install anything for the frontend until I approve.

## 6. Phase 4: Frontend (only after my approval)

- Before you write any UI, ask me in **one** batch:
  - style references and components I want to use
  - light, dark, or both
  - fonts and brand colors
  - which screens matter most for the demo
  - motion: yes or no

  Last time, most of the commits were small UI re-dos (around 19 of 27) because this wasn't asked up front.
- Build the demo path screens first, then polish. Run a CodeRabbit review after each screen or feature.
- **UI testing uses Python scripts together with the Playwright MCP:**
  - **Playwright MCP:** use it to explore a screen live, find stable selectors (prefer roles, labels, and `data-testid`), and reproduce a bug I report.
  - **Python scripts:** turn each check into a repeatable Python Playwright script in `tests/ui/`, using `pytest` + `pytest-playwright`. Pin both in `requirements-dev.txt`. Each script starts from a known state (demo/seed data), walks a step of the demo path, asserts on what the user sees (text, visibility, URL, no console errors), and saves screenshots to `tests/ui/screenshots/`.
  - Run with `pytest tests/ui`. Run the suite after every frontend change and add it to CI. Paste the real pass/fail output into `PROGRESS.md`. Don't claim a UI fix until the script that covers it passes.
  - Keep the scripts lean: one browser launch per test session, shared fixtures in `conftest.py`, and no fixed sleeps. Use Playwright's auto-waiting and `expect(...)` instead.
- Verify before you tell me a screen is done. The scripts take screenshots at 375, 768, and 1440px wide, in every theme, and click through the whole demo path. Look at the screenshots yourself, and fix any clipping, wrapping, or contrast problems first.

## 7. Lessons from Neighborhood Needs Board (do not repeat these)

| # | What went wrong last time | Rule now |
|---|---|---|
| 1 | The spec said to proxy the Groq key through a server function, but the build called Groq from the browser with `VITE_GROQ_API_KEY`, so the key was in the client bundle. | All AI and secret-bearing calls go through the backend. Never put a secret in a `VITE_`/`NEXT_PUBLIC_`/client env var. Before finishing, grep the built bundle for key prefixes. |
| 2 | Real keys sat in `.env.local`, and the project URL ended up in a committed context file. | `.env*` goes in `.gitignore` from the first commit. Docs and context files use placeholders only. Commit `.env.example` with no values. |
| 3 | Demo mode was bolted on at the end. Its fake user id wasn't a UUID, so need details, notifications, and posting all crashed with `invalid input syntax for type uuid`. These were fixed one by one across 3 commits. | Design demo/seed mode in the backend from day one. Seed data uses valid ids. Route all data through one access layer. Test **every** route in demo mode. |
| 4 | The build drifted from the spec without the spec being updated (a light-only design became dark/sky-blue, the server-side AI proxy became browser-direct, Google sign-in was added and then removed). | Any deviation: ask me, log it in `DECISIONS.md`, and update the spec. |
| 5 | Google sign-in was built and later ripped out. | Confirm auth needs (and whether judges need to log in at all) in Phase 2. |
| 6 | There were no automated tests, only lint and build in CI. | Tests for the backend, run in CI along with lint and build. |
| 7 | UI bugs were only found by me: native `<select>` options ignored the theme, the headline clipped under the top bar, and feed rows wrapped word by word. | Python Playwright UI scripts (with the MCP for exploring), screenshots at 3 widths × every theme, passing before saying done (section 6). |
| 8 | An auth race sent returning users back to profile setup. | Wait for auth **and** the profile to load before routing. Test a fresh user, a returning user, and an incomplete profile. |
| 9 | The realtime subscription broke when two components shared one channel. | Use unique channel names per subscriber, and clean up on unmount. |
| 10 | The large JS chunk warning was left unresolved. | Code-split large routes, or log a deliberate decision to leave it. |
| 11 | There was a risk of touching unrelated files in the shared Hackathon folder. | Stay inside `AI OpenBuild 2026`. |

**Repeat what worked:**
- the interview-first spec with a decision table and non-goals
- AI that's useful but non-blocking, with a manual fallback
- schema validation (for example Zod) on every AI output
- invariants enforced in the database or server (an atomic claim RPC), not in the UI
- clear loading, error, empty, and offline states
- plain-language UI copy, with no jargon or decorative pills
- `prefers-reduced-motion` respected
- a demo mode so judges can try it without signing up
- descriptive commit messages: what changed and why
- a context handoff file (now `PROGRESS.md`)
- CI with lint and build

## 8. PROGRESS.md format (update it at every phase end and before every compaction)

```
## Status: <phase> — gate: <waiting for approval | approved>
## Next step: <exact next action>
## Decisions (link to DECISIONS.md rows)
## Files: <path> — <purpose>
## Commands run + results (include exact errors)
## Tests: <command> → <pass/fail counts>
## Known bugs / risks
## Open questions for me
## Sources used (link to research/SOURCES.md)
```

## 9. Submission (after the frontend is approved and done)

Draft the README, the demo script (60–90 s), and the "how we used AI" write-up, using only verified claims. Label any proof-of-concept parts clearly, as the hackathon requires. Run a final CodeRabbit review of the whole repo, and a scan for leaked secrets, before submitting. Ask me before you publish, push, or submit anything.

**Start now with step 0, then the grill-me skill. Ask me your first question.**
