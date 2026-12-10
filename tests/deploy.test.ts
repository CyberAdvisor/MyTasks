/** The deploy script's checks (scripts/deploy.mjs): what it refuses, and how it reads the footer and Wrangler. */
import { describe, expect, it } from 'vitest';
import { BRANCH, footerLabel, refusal, versionId, WRANGLER } from '../scripts/deploy.mjs';
import { stampVersion, VERSION_MARK } from '../src/lib/versionLabel';
import home from '../site/index.html?raw';
import workflow from '../.github/workflows/deploy.yml?raw';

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

  it('uses the same Wrangler release as the GitHub workflow', () => {
    expect(workflow).toContain(`wranglerVersion: ${WRANGLER.split('@')[1]}`);
  });
});
