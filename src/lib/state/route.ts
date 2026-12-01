/**
 * Hash-based routing.
 *
 * Routes: `#/inbox`, `#/today`, `#/scheduled`, `#/unscheduled`, `#/deferred`,
 * `#/logbook`, `#/trash`, `#/area/<id>`, `#/project/<id>`, `#/settings` (or
 * `#/settings/<category>`, FR-25.1), and `#/` (the
 * phone Home screen of lists). Search pages: `#/search?q=<text>&tag=<id>&p=<0–5>`,
 * `#/saved/<id>` and `#/filter/<name>`. A day of the sidebar calendar (FR-24.3):
 * `#/day/<YYYY-MM-DD>`. Hash routes work on any static host.
 */
import { readable, type Readable } from 'svelte/store';
import type { BuiltInList, ViewRef } from '../model/lists';
import { FILTER_TITLES, type BuiltInFilter } from '../model/search';
import type { ID, LocalDate, PriorityChoice } from '../model/types';
import { isLocalDate } from '../sync/validate';
import { isSettingsCategory, type SettingsCategory } from '../model/settingsCategories';

export type Route =
  | { kind: 'home' }
  | { kind: 'list'; list: BuiltInList }
  | { kind: 'area'; id: ID }
  | { kind: 'project'; id: ID }
  /** A Settings category (FR-25.1); `section: 'notes'` is Your data at the daily notes' size and Archive Notes…. */
  | { kind: 'settings'; category?: SettingsCategory; section?: 'notes' }
  /** `priorities`: P1 to P5, 0 for none (FR-15.1); left out for any. */
  | { kind: 'search'; query: string; tagIds: ID[]; priorities?: PriorityChoice[] }
  | { kind: 'saved'; id: ID }
  | { kind: 'filter'; filter: BuiltInFilter }
  | { kind: 'day'; date: LocalDate };

const LISTS: BuiltInList[] = ['inbox', 'today', 'scheduled', 'unscheduled', 'deferred', 'logbook', 'trash'];

/** Parse a location hash into a Route. Unknown hashes go Home. */
export function parseHash(hash: string): Route {
  const [path, search = ''] = hash.replace(/^#\/?/, '').split('?');
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) return { kind: 'home' };
  if (parts[0] === 'search') {
    const params = new URLSearchParams(search);
    const priorities = [...new Set(params.getAll('p'))]
      .filter((p) => /^[0-5]$/.test(p))
      .map((p) => Number(p) as PriorityChoice);
    return {
      kind: 'search',
      query: params.get('q') ?? '',
      tagIds: params.getAll('tag'),
      ...(priorities.length ? { priorities } : {}),
    };
  }
  if (parts[0] === 'saved' && parts[1]) return { kind: 'saved', id: parts[1] };
  if (parts[0] === 'filter' && Object.keys(FILTER_TITLES).includes(parts[1])) {
    return { kind: 'filter', filter: parts[1] as BuiltInFilter };
  }
  if (parts[0] === 'area' && parts[1]) return { kind: 'area', id: parts[1] };
  if (parts[0] === 'project' && parts[1]) return { kind: 'project', id: parts[1] };
  if (parts[0] === 'settings') {
    if (parts[1] === 'notes') return { kind: 'settings', category: 'data', section: 'notes' };
    return isSettingsCategory(parts[1]) ? { kind: 'settings', category: parts[1] } : { kind: 'settings' };
  }
  if (parts[0] === 'day' && isLocalDate(parts[1])) return { kind: 'day', date: parts[1] };
  if ((LISTS as string[]).includes(parts[0])) return { kind: 'list', list: parts[0] as BuiltInList };
  return { kind: 'home' };
}

/** Build the hash for a route. */
export function hrefFor(r: Route): string {
  switch (r.kind) {
    case 'home':
      return '#/';
    case 'list':
      return `#/${r.list}`;
    case 'area':
      return `#/area/${r.id}`;
    case 'project':
      return `#/project/${r.id}`;
    case 'settings':
      if (r.section) return `#/settings/${r.section}`;
      return r.category ? `#/settings/${r.category}` : '#/settings';
    case 'search': {
      const params = new URLSearchParams({ q: r.query });
      r.tagIds.forEach((id) => params.append('tag', id));
      r.priorities?.forEach((p) => params.append('p', String(p)));
      return `#/search?${params}`;
    }
    case 'saved':
      return `#/saved/${r.id}`;
    case 'filter':
      return `#/filter/${r.filter}`;
    case 'day':
      return `#/day/${r.date}`;
  }
}

/** Navigate to a route. */
export function go(r: Route): void {
  location.hash = hrefFor(r);
}

/** The current route, following hash changes. */
export const route: Readable<Route> = readable<Route>(parseHash(location.hash), (set) => {
  const onChange = () => set(parseHash(location.hash));
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
});

/** The view a route shows, for Move Completed Items (FR-12.2); null for pages without one. */
export function viewRefOf(r: Route): ViewRef | null {
  return r.kind === 'list' || r.kind === 'project' || r.kind === 'area' ? r : null;
}
