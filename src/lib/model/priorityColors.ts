/**
 * Priority colours (FR-14.16): the swatches a priority's chip can take, and
 * each priority's colour from the synced setting `priorityColors`.
 *
 * Each swatch is one bright colour, the same in light and dark appearance,
 * with the chip text (its ink) white or near-black, whichever reads at 4.5:1
 * or better on it (tests/priorityColors.test.ts). tokens.css holds the
 * defaults as `--p1`…`--p5` and `--p1-ink`…`--p5-ink`; `applyPriorityColors`
 * sets the chosen ones on the page.
 */
import type { Priority } from './types';

/** One swatch: its name (stored), its colour and the chip text's colour on it. */
export interface Swatch {
  name: SwatchName;
  bg: string;
  ink: string;
}

const WHITE = '#ffffff';
const DARK = '#1c1c1e';

/** The swatches, in the picker's order (five to a row). */
export const SWATCHES = [
  { name: 'Red', bg: '#dc2626', ink: WHITE },
  { name: 'Orange', bg: '#f57c00', ink: DARK },
  { name: 'Yellow', bg: '#f5c400', ink: DARK },
  { name: 'Green', bg: '#2eb85c', ink: DARK },
  { name: 'Teal', bg: '#14b8a6', ink: DARK },
  { name: 'Blue', bg: '#2563eb', ink: WHITE },
  { name: 'Purple', bg: '#7c3aed', ink: WHITE },
  { name: 'Pink', bg: '#ec4899', ink: DARK },
  { name: 'Brown', bg: '#a0693f', ink: WHITE },
  { name: 'Grey', bg: '#8e8e93', ink: DARK },
] as const satisfies readonly { name: string; bg: string; ink: string }[];

export type SwatchName = (typeof SWATCHES)[number]['name'];

/** The swatches' names, as the setting's check accepts them. */
export const SWATCH_NAMES: readonly SwatchName[] = SWATCHES.map((s) => s.name);

/** P1 to P5's colours until changed. */
export const DEFAULT_PRIORITY_COLORS: readonly SwatchName[] = ['Red', 'Orange', 'Yellow', 'Blue', 'Grey'];

/** A swatch by name. */
export function swatch(name: SwatchName): Swatch {
  return SWATCHES.find((s) => s.name === name)!;
}

/** A stored value as five swatch names, or the defaults when it isn't well formed. */
export function cleanPriorityColors(value: unknown): SwatchName[] {
  const ok = Array.isArray(value) && value.length === 5 && value.every((v) => SWATCH_NAMES.includes(v as SwatchName));
  return ok ? [...(value as SwatchName[])] : [...DEFAULT_PRIORITY_COLORS];
}

/** Whether two sets of colours are the same, P1 to P5. */
export function samePriorityColors(a: readonly SwatchName[], b: readonly SwatchName[]): boolean {
  return a.every((name, i) => name === b[i]);
}

/** The colours with priority `p`'s set to `name`. */
export function withPriorityColor(colors: readonly SwatchName[], p: Priority, name: SwatchName): SwatchName[] {
  const next = [...colors];
  next[p - 1] = name;
  return next;
}

/**
 * Put the chosen colours on the page as `--p<n>` and `--p<n>-ink`, which the
 * priority chips and the phone rows' dot read (app.css, TodoRow.svelte).
 */
export function applyPriorityColors(colors: readonly SwatchName[], root: HTMLElement = document.documentElement): void {
  colors.forEach((name, i) => {
    const s = swatch(name);
    root.style.setProperty(`--p${i + 1}`, s.bg);
    root.style.setProperty(`--p${i + 1}-ink`, s.ink);
  });
}
