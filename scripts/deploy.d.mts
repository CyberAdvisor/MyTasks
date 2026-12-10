/** Types for scripts/deploy.mjs. */
export const WRANGLER: string;
export const BRANCH: string;
export function refusal(branch: string, status: string): string | null;
export function footerLabel(html: string): string | null;
export function versionId(output: string): string | null;
export function address(): Promise<string>;
export function livePage(ip: string, path: string): string;
