# My Tasks
An installable, offline-first PWA task manager; each device syncs through the user's own GitHub Gist, encrypted with a passphrase. No server.
Rules and process: the Claude Project "My Tasks" (Working rules first, then the Development Workflow). Technical notes: DEVELOPMENT.md.

# Commands
- Install: `npm ci` (Node 20 or later)
- Unit tests: `npm test`; one file: `npx vitest run tests/<feature>.test.ts`
- Type check: `npm run check`
- Build: `npm run build` (the website in `dist/`, the app in `dist/app/`)
- Interface tests: `npm run test:ui` (Chromium only); desktop only: `npx playwright test --project=chromium`
- Python helper tests: `python3 -m unittest discover helper`
- Guide pages after editing `guide/`: `npm run guide` (the output in `site/guide/` is committed)
- Website from a build: `node scripts/serve.mjs <port>` (the dev server serves only the app)

# Conventions
- Say "tasks", not "to-dos"; "list" only for an actual list. Code names (`todo`, `todoId`) stay.
- On the website, in the Guide, README and book, say first that tasks are kept in the user's own GitHub account, encrypted with their passphrase; "gist" only where the app's labels use it.
- No other products named, except where the Working rules allow (rule 12).
- Limits and periods are named constants; messages are built from them, never typed numbers.
- Every input from outside (gist files, imports, backups) is checked field by field; refuse with a reason, change nothing.
- A change a user can see updates the Guide in the same PR, and the PR description has a Guide line.
- App-changing PRs: version in `package.json` and `package-lock.json`, a CHANGELOG section.
- The Limitations page's date and `LIMITATIONS_UPDATED` (`src/lib/website.ts`) change together.
- A new test must fail on the old code; extend an existing test before adding one; no interface test repeats a unit test or times an action.

# Gotchas
- A schema or data-format change is never tried with `npm run dev` against a real gist: faked-GitHub and upgrade tests only.
- In the cloud workspace Playwright can't download browsers: use a git-excluded `pw.local.config.ts` pointing at `/usr/bin/google-chrome`.
- Port 4190 is refused by browsers; use another for one-off servers.
- The interface tests' TypeScript has no Node types: share fixtures as TS modules in `tests/fixtures/`.
- Website pages allow no connections and nothing from other sites (`SITE_CSP`).
- Restart `npm run dev` after switching branches (the version stamp's commit is read at start).
- Pushes from the owner's Mac are refused: commit and push from the cloud workspace with `git -c push.negotiate=true push`.

# Compact instructions
Keep: the approved plan, the branch and PR number, the test commands and their last results, open questions and the owner's decisions.
