/**
 * Deploy mytasks.fyi from this computer (`npm run deploy`): build, upload
 * dist/ to Cloudflare with Wrangler (wrangler.jsonc), then check the live
 * site shows this build. Wrangler must be signed in (`npx wrangler login`).
 *
 * 1. Refuse unless on main with nothing uncommitted: the footer's label names
 *    the commit being built, so it must be the code that is committed.
 * 2. `npm run build`, and check the built home page carries this label.
 * 3. `wrangler deploy`, with the version pinned in WRANGLER.
 * 4. Fetch LIVE_PAGES, finding mytasks.fyi's address through DNS over HTTPS
 *    (a local DNS cache can be stale), until each footer shows the label.
 * 5. Report Cloudflare's version id.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { formatVersion } from '../src/lib/versionLabel.ts';

/** The Wrangler release used to deploy (the same as .github/workflows/deploy.yml). */
export const WRANGLER = 'wrangler@4.163.0';
/** The live site. */
const HOST = 'mytasks.fyi';
/** The branch deploys come from. */
export const BRANCH = 'main';
/** Website pages checked after the upload. */
const LIVE_PAGES = ['/', '/privacy/', '/guide/'];
/** How many times to look at the live site, and how long to wait between looks. */
const CHECK_TRIES = 6;
const CHECK_WAIT_MS = 5000;

/** Why this checkout can't be deployed, or null when it can. `status` is `git status --porcelain`. */
export function refusal(branch, status) {
  if (branch !== BRANCH) return `On branch "${branch}": deploy from ${BRANCH}.`;
  if (status.trim()) return 'There are uncommitted changes: commit them first, so the footer names the code deployed.';
  return null;
}

/** The version label in a website page's footer, or null when it has none. */
export function footerLabel(html) {
  return html.match(/<a class="version"[^>]*>([^<]*)<\/a>/)?.[1] ?? null;
}

/** Cloudflare's version id from Wrangler's output, or null. */
export function versionId(output) {
  return output.match(/Current Version ID: ([0-9a-f-]+)/)?.[1] ?? null;
}

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', ...opts });

/** An IPv4 address for HOST, from Cloudflare's DNS over HTTPS. */
export async function address() {
  const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${HOST}&type=A`, { headers: { accept: 'application/dns-json' } });
  const ip = (await res.json()).Answer?.find((a) => a.type === 1)?.data;
  if (!ip) throw new Error(`No address for ${HOST} from DNS over HTTPS.`);
  return ip;
}

/** The live page, fetched from that address, past any cache. */
export function livePage(ip, path) {
  return run('curl', ['-sS', '--max-time', '20', '--resolve', `${HOST}:443:${ip}`, `https://${HOST}${path}?deploy=${Date.now()}`]);
}

async function main() {
  const fail = (message) => {
    console.error(`deploy: ${message}`);
    process.exit(1);
  };

  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']).trim();
  const why = refusal(branch, run('git', ['status', '--porcelain']));
  if (why) fail(why);

  const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
  const label = formatVersion(version, run('git', ['rev-parse', '--short=7', 'HEAD']).trim());
  console.log(`deploy: building ${label}`);
  run('npm', ['run', 'build', '--silent'], { stdio: 'inherit' });
  const built = footerLabel(readFileSync('dist/index.html', 'utf8'));
  if (built !== label) fail(`The build's footer shows "${built}", not "${label}".`);

  console.log(`deploy: uploading with ${WRANGLER}`);
  const output = run('npx', ['--yes', WRANGLER, 'deploy'], { stdio: ['inherit', 'pipe', 'inherit'] });
  process.stdout.write(output);
  const id = versionId(output);
  if (!id) fail("Wrangler didn't report a version id; see its output above.");

  const ip = await address();
  let wrong = LIVE_PAGES;
  for (let i = 0; i < CHECK_TRIES && wrong.length; i++) {
    if (i) await new Promise((r) => setTimeout(r, CHECK_WAIT_MS));
    wrong = wrong.filter((path) => footerLabel(livePage(ip, path)) !== label);
  }
  if (wrong.length) fail(`Uploaded as Cloudflare version ${id}, but ${wrong.join(', ')} don't show ${label} yet.`);
  console.log(`deploy: live at https://${HOST}/ as ${label}, Cloudflare version ${id}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
