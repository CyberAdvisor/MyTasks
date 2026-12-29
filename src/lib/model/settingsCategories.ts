/**
 * Settings' categories (FR-25.1), in the order the category list shows them.
 * Each opens its own page at `#/settings/<id>`; `#/settings` opens General
 * beside the list on a Mac or iPad, and the list alone on a phone.
 */
export const SETTINGS_CATEGORIES = [
  { id: 'general', name: 'General', summary: 'Appearance, Task Titles, Daily Notes' },
  { id: 'sync', name: 'Sync and gists', summary: 'Your gists, token, passphrase' },
  { id: 'data', name: 'Your data', summary: 'Backup, Archive, Import' },
  { id: 'lists', name: 'Lists and priorities', summary: 'Completed, Unscheduled, priorities' },
  { id: 'tags', name: 'Tags and contexts', summary: 'Tags, Contexts' },
  { id: 'calendar', name: 'Calendar and reminders', summary: 'Events from the Mac helper' },
  { id: 'contact', name: 'Questions, Problems, Suggestions?', summary: 'Email the developer' },
  { id: 'about', name: 'About My Tasks', summary: 'Website, Guide, problems on this device' },
] as const;

export type SettingsCategory = (typeof SETTINGS_CATEGORIES)[number]['id'];

/** Whether `id` names a category. */
export function isSettingsCategory(id: string | undefined): id is SettingsCategory {
  return SETTINGS_CATEGORIES.some((c) => c.id === id);
}

/** A category's name, as its page title and list entry show it. */
export function categoryName(id: SettingsCategory): string {
  return SETTINGS_CATEGORIES.find((c) => c.id === id)!.name;
}
