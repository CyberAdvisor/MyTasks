/**
 * Save Backup (FR-12.8): a backup file of the open gist, downloaded or handed
 * to the share sheet. Used by Settings › Your data and by Sync and gists'
 * Save Backup for a device away too long (FR-19.9).
 */
import { get } from 'svelte/store';
import { backupFileName, buildBackup } from './backup';
import { saveFile } from './saveFile';
import { settings } from './state/live';

/**
 * Save a backup file of this device's tasks. Returns the message to show:
 * the browser started a download, or the share sheet took the file. It says
 * "downloaded", never "backed up": whether the file was kept is up to the
 * browser and the user. Empty when the share sheet was dismissed.
 */
export async function saveBackup(): Promise<string> {
  const now = new Date();
  const name = backupFileName(now, get(settings).gistLabel);
  const file = new File([await buildBackup(now.toISOString())], name, { type: 'application/json' });
  const result = await saveFile(file);
  if (result === 'dismissed') return '';
  return result === 'shared' ? `Backup file shared: ${name}. Choose Save to Files to keep it.` : `Backup file downloaded: ${name}`;
}
