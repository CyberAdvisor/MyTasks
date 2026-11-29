/**
 * Priority colours (FR-14.16): the synced setting `priorityColors`, its
 * checks, and putting the chosen swatches on the page. The swatches' contrast
 * and the defaults in tokens.css are checked in theme.test.ts.
 */
import { describe, expect, it } from 'vitest';
import { db, SCHEMA_VERSION } from '../src/lib/db/database';
import { upgradeList } from '../src/lib/db/migrations';
import * as repo from '../src/lib/db/repo';
import { DEFAULT_SETTINGS, readSettings } from '../src/lib/model/settings';
import { applyPriorityColors, cleanPriorityColors, samePriorityColors, withPriorityColor } from '../src/lib/model/priorityColors';
import { isValidSetting } from '../src/lib/sync/validate';
import { SYNCED_SETTINGS } from '../src/lib/sync/payload';

describe('priority colours', () => {
  it('default to Red, Orange, Yellow, Blue and Grey, and sync with the gist', () => {
    expect(DEFAULT_SETTINGS.priorityColors).toEqual(['Red', 'Orange', 'Yellow', 'Blue', 'Grey']);
    expect(SYNCED_SETTINGS).toContain('priorityColors');
  });

  it('accept only five swatch names, and read a damaged value as the defaults', () => {
    expect(isValidSetting({ key: 'priorityColors', value: ['Purple', 'Teal', 'Yellow', 'Blue', 'Grey'] })).toBe(true);
    expect(isValidSetting({ key: 'priorityColors', value: ['Purple', 'Teal', 'Yellow', 'Blue'] })).toBe(false);
    expect(isValidSetting({ key: 'priorityColors', value: ['#ff0000', 'Teal', 'Yellow', 'Blue', 'Grey'] })).toBe(false);
    expect(isValidSetting({ key: 'priorityColors', value: 'Red' })).toBe(false);
    expect(cleanPriorityColors(['purple', 'Teal', 'Yellow', 'Blue', 'Grey'])).toEqual(DEFAULT_SETTINGS.priorityColors);
    expect(cleanPriorityColors(undefined)).toEqual(DEFAULT_SETTINGS.priorityColors);
  });

  it('change one priority at a time, and may share a colour', async () => {
    const colors = withPriorityColor(DEFAULT_SETTINGS.priorityColors, 2, 'Red');
    expect(colors).toEqual(['Red', 'Red', 'Yellow', 'Blue', 'Grey']);
    expect(samePriorityColors(colors, DEFAULT_SETTINGS.priorityColors)).toBe(false);
    await repo.setSetting('priorityColors', colors);
    expect(readSettings(await db.settings.toArray()).priorityColors).toEqual(colors);
  });

  it('put the chosen swatches and their chip text on the page', () => {
    const root = document.createElement('div');
    applyPriorityColors(['Purple', 'Teal', 'Yellow', 'Blue', 'Grey'], root);
    expect(root.style.getPropertyValue('--p1')).toBe('#7c3aed');
    expect(root.style.getPropertyValue('--p1-ink')).toBe('#ffffff');
    expect(root.style.getPropertyValue('--p2')).toBe('#14b8a6');
    expect(root.style.getPropertyValue('--p2-ink')).toBe('#1c1c1e');
  });

  it('come with schema 16: a schema-15 list is upgraded and keeps its settings', () => {
    expect(SCHEMA_VERSION).toBe(16);
    const tables = { areas: [], projects: [], headings: [], todos: [], checklistItems: [], tags: [], contexts: [], savedSearches: [] };
    const settings = [{ key: 'priorityLabels', value: ['Now', 'Soon', 'Later', 'Maybe', 'Someday'] }];
    const list = upgradeList({ app: 'mytasks', schema: 15, tables, settings }, SCHEMA_VERSION) as { schema: number; settings: unknown[] };
    expect(list.schema).toBe(16);
    expect(list.settings).toEqual(settings);
    expect(readSettings(list.settings as never).priorityColors).toEqual(DEFAULT_SETTINGS.priorityColors);
  });
});
