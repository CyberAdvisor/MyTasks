/** The deploy script's checks (scripts/deploy.mjs): what it refuses, and how it reads the footer and Wrangler. */
import { describe, expect, it } from 'vitest';
import { BRANCH, footerLabel, refusal, versionId } from '../scripts/deploy.mjs';
import { stampVersion, VERSION_MARK } from '../src/lib/versionLabel';
import home from '../site/index.html?raw';
import workflow from '../.github/workflows/checks.yml?raw';

describe('deploy', () => {
  it('deploys only committed code on main', () => {
    expect(refusal(BRANCH, '')).toBeNull();
    expect(refusal('feature', '')).toContain('deploy from main');
    expect(refusal(BRANCH, ' M site/index.html\n')).toContain('uncommitted changes');
  });

  it('reads the label the build puts in a website page\'s footer', () => {
    expect(home).toContain(VERSION_MARK);
    expect(footerLabel(stampVersion(home, 'v1.2.3 (abc1234)', 'index.html'))).toBe('v1.2.3 (abc1234)');
    expect(footerLabel('<footer></footer>')).toBeNull();
  });

  it('reads Cloudflare\'s version id from Wrangler\'s output', () => {
    expect(versionId('Deployed mytasks triggers\n  mytasks.fyi (custom domain)\nCurrent Version ID: a71e-34ff\n')).toBe('a71e-34ff');
    expect(versionId('✘ [ERROR] Authentication error')).toBeNull();
  });

  it('leaves deploying to this script: GitHub\'s workflow publishes only a fork, to GitHub Pages', () => {
    expect(workflow).not.toMatch(/wrangler|cloudflare/i);
    const publishing = [...workflow.matchAll(/^\s+(?:- )?if: (.*)$/gm)].map((m) => m[1]);
    expect(publishing).toHaveLength(2); // the Pages upload and the Pages job
    for (const condition of publishing) expect(condition).toContain("github.repository != 'CyberAdvisor/MyTasks'");
  });
});
