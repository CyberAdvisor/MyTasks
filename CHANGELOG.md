# Changelog

What changed in each version of My Tasks. The app shows its version at the bottom of the sidebar and on the Setup screen; clicking it opens this list on the website, at [mytasks.fyi/changelog](https://mytasks.fyi/changelog/). What's planned is on the [Roadmap](https://mytasks.fyi/roadmap/).

Versions follow [Semantic Versioning](https://semver.org). The first change to the app in a milestone raises the middle number and later ones the last number; the first number changes only for a major release. Each pull request that changes the app adds its section here and sets the version in `package.json`. The format follows [Keep a Changelog](https://keepachangelog.com).

<a id="v1.32.0"></a>

## 1.32.0 — 2026-12-29

Only the app changes.

### Added

- **Settings › Questions, Problems, Suggestions?** is now the best way to reach me. Fill in your name, contact email, the type and the details, and My Tasks writes an email that opens in your own mail app, for you to add any attachments and send. The version you're using is included; none of your tasks are. If no mail app opens, you can copy the message instead.

### Changed

- **Report it**, on a problem's details, fills in that page instead of opening a public issue on GitHub, so you no longer need to be signed in to GitHub. If My Tasks can't open at all, it opens the email directly.
- The Guide and the website name the new page first for help. The Guide's [Contact me](https://mytasks.fyi/guide/troubleshooting/#help) has the steps.

<a id="v1.31.1"></a>

## 1.31.1 — 2026-12-24

Only the app changes. If you've updated the calendar helper for 1.31.0, there's nothing to do.

### Added

- A **Mac helper update available** line at the bottom of the sidebar, with Fix, when the calendar helper on your Mac is older than 1.31.0. Settings › Calendar and reminders says what the update gives you. Before, only this list said there was one.

### Changed

- The Guide's [Update the helper](https://mytasks.fyi/guide/calendar-events/#update) has the lines to paste in its own steps, instead of sending you back to the setup steps for them.

<a id="v1.31.0"></a>

## 1.31.0 — 2026-12-24

The app and the calendar helper change: [update the helper on your Mac](https://mytasks.fyi/guide/calendar-events/#update) to be told within the hour. With an older helper, it takes a day.

### Added

- **Today and Scheduled tell you when the helper on your Mac isn't running**, if you show calendar events or use reminders: since when, and that new and changed reminders won't alert you or that events may be out of date. The Reminder field says so too while you set a reminder.
- Stopping the helper with its `stop` command shows as **Mac helper stopped** at the app's next sync, with how to start it again.

### Changed

- The **Mac helper quiet** line shows after about an hour without word from the helper, not two days. The helper now checks in every half hour, whatever interval you chose for its readings, so the line also shows while your Mac is asleep. A device that's offline no longer takes its own old copy for a quiet helper.
- After your Mac wakes, the helper catches up within about a minute. Before, it first waited out the rest of its interval.

<a id="v1.30.0"></a>

## 1.30.0 — 2026-12-23

Only the app changes.

### Added

- **The screen stays on while a task is open**, so it doesn't dim or lock while you work through a checklist. It dims as usual once you close the task or switch to another app, and after 15 minutes without a touch, click or key press, to save the battery. The installed app on iPhone and iPad needs iOS or iPadOS 18.4 or later. The Guide's [Troubleshooting](https://mytasks.fyi/guide/troubleshooting/#other) says what to do if the screen still dims.

<a id="v1.29.5"></a>

## 1.29.5 — 2026-12-23

The app and the website change.

### Changed

- The version number, at the bottom of the sidebar, on the Setup screen and at the bottom of every website page, now opens the [Changelog](https://mytasks.fyi/changelog/), so you can see what changed in it. It opened the [Roadmap](https://mytasks.fyi/roadmap/), which shows what's planned. The website's footer links to both.

<a id="v1.29.4"></a>

## 1.29.4 — 2026-12-23

The app and the website change.

### Added

- The **Update available** alert has a link, **Click here to see what has changed**. It opens the new [Changelog](https://mytasks.fyi/changelog/) page, which lists what changed in each version. The alert comes from the version you already have, so the link first shows when the version after this one is ready.

<a id="v1.29.3"></a>

## 1.29.3 — 2026-12-23

Only the app changes.

### Fixed

- Safari sometimes fails to read the sync settings My Tasks keeps on a device, with the error "Cannot inject key into script value" (a known fault in Safari). My Tasks gave up at once: a sync failed, or the app didn't open and wrongly said the browser refused to store data. It now tries again several times. If Safari still can't read them, it says so, with what to do, and the details name which read failed. No tasks are changed by a failed read. The Guide's [Troubleshooting](https://mytasks.fyi/guide/troubleshooting/#settings-unread) covers it.

<a id="v1.29.2"></a>

## 1.29.2 — 2026-12-23

Only the app changes.

### Fixed

- An error in a script that isn't part of My Tasks, such as a browser extension's, no longer shows **Something went wrong** in the sidebar. The browser gives only "Script error." for these, so there was nothing to act on or report. My Tasks' own errors still show. The Guide's [When something fails](https://mytasks.fyi/guide/troubleshooting/#fails) says so.

<a id="v1.29.1"></a>

## 1.29.1 — 2026-12-16

Only the app changes.

### Fixed

- Task titles now read "may 4", "4th may" and "march 3" as dates, as the Guide says. Before, no date in May, or in March written in full, was read. "May" and "March" without a day still stay as text. The Guide's [Typing details in a title](https://mytasks.fyi/guide/title-words/) says so.

<a id="v1.29.0"></a>

## 1.29.0 — 2026-12-16 · Short days in titles

Only the app changes. Titles are read only with **Settings › Task Titles** on.

### Added

- Task titles read more short forms: "tod", "tom", "wed", "sat" and "sun" in lower case, and "weekend", "this weekend", "next wk", "in 3d" and "in 2w". The short days and "weekend" are read only where a date would go: at the end of the title, before a time or another detail, or after "by", "on", "this" or "next". "Buy sun cream" and "Call Tom" stay as they are.
- The Start Date and Deadline pickers read "next wk", "in 3d" and "in 2w" too.

### Changed

- In a title, a day has one short form. "tmr", "tmrw", "tues", "thur" and "thurs" now stay as text, except in a repeat ("every thurs"): use "tom", "tue" and "thu". The pickers still read them.

### Fixed

- "Dentist Sat 9am" set a reminder for 9:00 AM today and left "Sat" in the title. The time now stays as text too, and the line under the title says what to type to set the day.

The Guide's [Typing details in a title](https://mytasks.fyi/guide/title-words/) says so.

<a id="v1.28.4"></a>

## 1.28.4 — 2026-12-13

Only the app changes.

### Changed

- **Unscheduled** no longer lists a task that repeats after completion while it waits for its copy to be done; the copy is listed instead, and links to it. A paused repeating task is still listed there. The Guide's [See more in Unscheduled](https://mytasks.fyi/guide/lists/#unscheduled) says so.

<a id="v1.28.3"></a>

## 1.28.3 — 2026-12-13

Only the app changes.

### Changed

- **Unscheduled** lists open tasks only, each project's in the order its page lists them: tasks with no heading first, then each heading's, by date where the project or heading sorts by date. Completed tasks waiting to move to Completed aren't shown, and neither is a project with no open tasks there. Tasks are no longer reordered by dragging in Unscheduled; drag them on the project's page. The Guide's [See more in Unscheduled](https://mytasks.fyi/guide/lists/#unscheduled) says so.

<a id="v1.28.2"></a>

## 1.28.2 — 2026-12-11

Only the app changes.

### Changed

- **Mac helper needs updating** now also says that running the helper's setup again doesn't update it: setup uses the files already on the Mac, and only copying the two files again brings the new ones. The Guide's [Update the helper](https://mytasks.fyi/guide/calendar-events/#update) and Troubleshooting say the same.

<a id="v1.28.1"></a>

## 1.28.1 — 2026-12-11

Only the app changes. If you use the calendar helper and haven't updated it for 1.28.0, see [Update the helper](https://mytasks.fyi/guide/calendar-events/#update).

### Added

- A **Mac helper needs updating** line at the bottom of the sidebar, with Fix, when the calendar helper on your Mac is older than 1.28.0: your gist has calendar events from the last 30 days but no word from the helper on how it's doing. Settings › Calendar and reminders says what to do, and the Guide has a new section, [Update the helper](https://mytasks.fyi/guide/calendar-events/#update), with the steps in order. Before, an older helper was mentioned only in Settings, and only with reminders on.

<a id="v1.28.0"></a>

## 1.28.0 — 2026-12-11 · Reliability and usability

Fixes and enhancements to improve reliability and usability. After the problems with adding tasks with Siri, which had to be removed again in 1.27.0, I reviewed the whole app: it now checks for many more of the ways things can fail, and when one does, it tells you clearly what's wrong and what to do about it. The app and the calendar helper change: copy the helper's two files again (as in the Guide's setup steps) and restart it with the shortcut.

### Added

- The calendar helper tells My Tasks how it's doing. Each reading, it writes a small file, helper.json, to each of your gists: when it last checked in, and a code for anything wrong (no calendar or Reminders access, the Reminders list missing, a changed passphrase, an unexpected error). It's rewritten when something changes, or every six hours, and isn't encrypted, so My Tasks can read it after a passphrase change; it holds no events, tasks or names (see the Privacy page). Before, a helper that failed or stopped left only a log on the Mac, and My Tasks showed old events and silent reminders with no sign of why.
- A **Mac helper** line at the bottom of the sidebar, under the sync line, when the helper reports a problem or hasn't checked in for two days, with Fix opening Settings › Calendar and reminders. There, each problem is explained with what to do, and **Your Mac last checked in** shows the time. The Guide's Troubleshooting has a new section, [Mac helper problems](https://mytasks.fyi/guide/troubleshooting/#helper).
- When the passphrase was changed on another device, the message now says when and on what kind of device (a Mac, an iPhone…), for example "The passphrase was changed on an iPhone, today at 3:42 PM." This comes from a short note, passphrase.json, that Change Passphrase leaves in the gist, encrypted with the old passphrase so only your devices that haven't had the new one can read it (see the Privacy page). A device that changed it on an older version gives no note, and the message reads as before.

- **Resync Reminders**, in Settings › Calendar and reminders, puts Apple Reminders back in step with My Tasks: the calendar helper makes again the reminders deleted or ticked in Reminders while their tasks are still open, and sets every reminder's title, date, time and repeat to what My Tasks says. Urgent and anything else My Tasks doesn't set stays. It works from any device: the request goes to your gist as resync.json, encrypted like your tasks (see the Privacy page), the helper does it at its next reading, and Settings says when. Before, nothing put them back short of running the helper's setup again with another list. See [Resync Reminders](https://mytasks.fyi/guide/reminders/#resync).

### Changed

- **Change Passphrase** no longer asks for the current passphrase: a connected device already holds its key. So a forgotten passphrase can be replaced from any device still connected, as the Guide said; before, it answered "Wrong passphrase." The Security page says what this means for an unlocked device.

### Fixed

- A task that repeats after completion only got its next reminder in Apple Reminders once My Tasks was opened on the next copy's day: opened late, the reminder was made overdue and didn't ring; not opened, there was none. The calendar helper now makes the next copy's reminder as soon as a copy is completed, for the day and time it's due, and it becomes that copy's reminder once My Tasks makes the copy. Ticking it in Reminders completes that copy, made first if needed.
- Import blamed the file for any failure ("This file couldn't be read"), even when this device was out of space or its database failed; those now say so, with what to do. And a file from another app, or an export whose layout changed, read like a typo ("isn't a column My Tasks knows. Check its spelling"); now it says the file isn't in a format My Tasks can import, which formats it reads, and where to see how to make them.
- "Reload the app to update it" (tasks or a backup from a newer version) didn't work: a reload doesn't switch to a new version, the installed iPhone and iPad app has no reload, and the Setup screen didn't show the Update available banner. The messages now say to click Restart on the banner or close My Tasks completely, and Setup shows the banner too.
- **Change Token** gave the new token to the device's other gists only when it could check them; one it couldn't reach just then (offline, or GitHub busy) quietly kept the old, often revoked, token, though the Guide said every gist gets the new one. Settings › Sync and gists now names those gists and says to use Change Token on each.
- Three sync problems showed a bare **Sync error** with no step, and two of them stopped syncing with no way out in the app. Each now has its own line and says what to do: **GitHub error — will retry** tries again in a minute by itself; **Sync error — gist file unreadable** offers Save Backup and the new **Replace Gist With This Device**; **Sync error — check failed** offers Save Backup and Replace With Gist, and is logged for Report it.
- When the daily notes stopped syncing (the gist's notes unreadable here, or over the size limit), the sidebar still said "Synced" and the only sign was a line in Settings › Your data with no step. The sidebar now shows **Daily notes not syncing** or **Daily notes too large to sync**, with Fix, and Settings says what to do.
- After a passphrase change, nothing said that reminders already in Apple Reminders stay as they were until the helper's setup is run again, so some ring for tasks already completed, or why the Reminder field had gone. The "Mac helper needs the new passphrase" message and Settings › Calendar and reminders now say so.
- A tick from Apple Reminders that My Tasks couldn't read (after a passphrase change, from a helper of another version, or a failure on this device) was dropped without a word, and its task never completed. Settings › Calendar and reminders now says why and what to do, and a failure is also logged in Something went wrong.
- When the calendar helper couldn't read Calendar (its access turned off, say), it skipped the reminders too, so new reminders didn't reach Apple Reminders and ticks didn't reach My Tasks, and its log named only Calendar. Now the reminders are brought up to date all the same, and each part reports its own problem.
- **Recreate Gist** on a second device made a second gist, so the devices quietly stopped syncing with each other. Now it first looks for the gist another device already made again, and joins it, merging this device's tasks.
- A failed **Restore from Backup** always said it "needs a working sync connection", whatever the cause: a backup too large for your gist got that message plus "your changes are still on this device", and the Guide sent you to Settings › Sync and gists, which showed nothing. Each cause now has its own message saying what to do. And if this device can't save the backup's daily notes (when storage is full, say), My Tasks now says the tasks were restored, instead of "nothing was changed", and sends them to your gist at the next sync.
- A short limit GitHub sets after many requests in a short time could show as **Sync error — token rejected**, stopping sync and sending you to make a new token for one that worked. GitHub sends this limit with the same code as a bad token; My Tasks now reads GitHub's reason too, shows **GitHub busy — will retry**, and syncs again by itself once the limit lifts.
- Archive… and Archive Notes… removed the items for good even when their file never arrived: a download can't tell My Tasks whether it was kept, so a blocked download, or "Allow downloads?" declined, looked the same as a saved file. After a download, My Tasks now asks **Did the file save?** and removes nothing until you click Remove Them; Keep Them leaves everything as it was and says what to do. The share sheet in the installed iPhone and iPad app works as before.
- A Change Passphrase cut short after the tasks were written (offline, or a GitHub error) left the daily notes under the old passphrase, unreadable on every device for good, and the device that made the change then said the passphrase "was changed on another device". Now the change stands on that device, and the next sync, there or on a device that enters the new passphrase, rewrites the notes with it.
- A sync that failed on this device (storage full, a database error, a bug) was reported as "GitHub returned an error. Try again.", which never helped. Storage full now says so, with what to do; anything else says the sync failed on this device, and goes in the problems log at the bottom of the sidebar, where Copy details and Report it show what happened. The Guide's [Troubleshooting](https://mytasks.fyi/guide/troubleshooting/#sync) has both messages. The log also no longer lists the same problem twice within a minute when another comes between them.
- If the browser wouldn't let My Tasks store data (website data blocked, some private windows, a full device), My Tasks stayed on a blank page. It now shows a page saying so, with what to do, Reload, a link to the Guide and Report it. The Guide's Troubleshooting has a new section, [My Tasks can't store data in this browser](https://mytasks.fyi/guide/troubleshooting/#storage), with where to allow website data in each browser.
- An unexpected error in the helper (such as an answer from Calendar, Reminders or GitHub it couldn't read) stopped it until the shortcut next ran. It's now logged, reported to the app, and the next reading tries again.

<a id="v1.27.0"></a>

## 1.27.0 — 2026-12-11

The app and the calendar helper change: copy the helper's two files again (as in the Guide's setup steps) and restart it with the shortcut.

### Removed

- Adding tasks with Siri. It depended on the helper running on a Mac, and when it stopped working it couldn't say why or what to do: the red line blamed a stopped helper even when the helper was running with Siri switched off. Tasks it already added stay. The app no longer reads the file the helper kept for it, setup no longer asks about it, and the updated helper removes that file from your gists at its next reading. The Guide's [Adding tasks with Siri](https://mytasks.fyi/guide/siri/) now says how to tidy up, including deleting the Reminders list My Tasks.

### Changed

- Settings › Calendar and reminders says your tasks' reminders go to Apple Reminders, through the helper on your Mac, and that you stop them or change the list by running the helper's setup again, with a link to the Guide. It used to say "Reminders: on", which suggested a switch in the app.

<a id="v1.26.3"></a>

## 1.26.3 — 2026-12-06

Only the calendar helper changes: copy its two files again (or download them, as in the Guide's setup steps) and restart it.

### Fixed

- Running the helper's setup again and pressing Return at the Reminders list question switched an existing helper to a new list, "My Tasks Reminders". Return now keeps the list the helper already uses; only a first setup makes "My Tasks Reminders".

### Changed

- Setup only sets the lists. It no longer asks about reminders already in My Tasks (whatever is in that list comes in), and it leaves reminders in other lists for you to sort out.

<a id="v1.26.2"></a>

## 1.26.2 — 2026-12-06

Only the calendar helper's setup text and the Guide change.

### Changed

- Adding tasks with Siri now assumes you make My Tasks your default Reminders list, so "Remind me to buy milk" is all you say, and "Remind me every Monday…" brings a repeat across. The Guide's [Adding tasks with Siri](https://mytasks.fyi/guide/siri/) says where the setting is, and how to keep a reminder out of My Tasks by naming another list; the helper's setup says the same. The book is updated to match.

<a id="v1.26.1"></a>

## 1.26.1 — 2026-12-06

Only the calendar helper changes: copy its two files again (or download them, as in the Guide's setup steps) and run the shortcut.

### Fixed

- Tasks' reminders could be missing after setup changed the helper's Reminders list while the helper was still running: the running helper saved its pairing for the old list over the new one, and the new list's reminders were taken as deleted. The pairing now names its list, and one kept for another list is set aside, so the reminders are made at the next reading. Setup also stops a running helper before saving. After this update, a task's reminder you deleted in Reminders may be made once more.

### Changed

- Setup no longer lists reminders left in another list: it touches and mentions only the helper's own list and My Tasks.
- `status` shows how many minutes setup chose between readings.
- Setup's question on reminders already in the list My Tasks now reads "… already in the Reminders list "My Tasks": add it to your My Tasks Inbox?"

<a id="v1.26.0"></a>

## 1.26.0 — 2026-12-06

### Added

- Adding tasks with Siri. Say "Add buy milk to my My Tasks list" to Siri on your iPhone, iPad, Apple Watch, Mac or HomePod, and it comes into your Inbox: Siri adds a reminder to the Reminders list My Tasks, and the calendar helper on your Mac brings it in, then deletes the reminder. A date becomes the start date, a time the task's reminder, and a repeat a repeating task (Siri sets one with "Remind me every…", in your default list); with none of these, "on", "every" and "at" in the title are read. My Tasks says "Added from Reminders", with Undo. Mac only, and minutes, not seconds. See [Adding tasks with Siri](https://mytasks.fyi/guide/siri/).
- Settings › Calendar and reminders says when tasks added with Siri come into the open gist, and the sidebar's red line says "Tasks from Siri aren't coming in" when the helper hasn't run for a day, or there's no room for more tasks.

### Changed

- The calendar helper's setup asks how many minutes between readings (1 to 60; 15 by default; fewer means tasks from Siri and reminder times come across sooner) and whether to keep your Mac awake while it runs; the start line it prints no longer carries the minutes, so running setup again and the shortcut changes them.
- The calendar helper: download it again and run its setup to add tasks with Siri. A new setup now suggests "My Tasks Reminders" for your tasks' reminders, keeping "My Tasks" for what you add with Siri. Setup changes nothing already in Reminders.

<a id="v1.25.3"></a>

## 1.25.3 — 2026-12-05

### Fixed

- A repeat typed in a task's title with "starting", "ending" or "until" and a month and day but no year now uses the next such date, as other typed dates do. Before, a date more than about six months ahead was read as the one already past, so "every week starting jun 10" started today, and "every week ending jun 10" ended in the past. Importing from Todoist reads its dates as before.

<a id="v1.25.2"></a>

## 1.25.2 — 2026-12-05

**Update every device.** This version saves your tasks in a new format. A device still on an older version shows "Update needed — reload the app" until it's updated.

### Fixed

- Something deleted for good (Empty Trash, Delete Immediately) could come back, with its content, when another device that hadn't synced the deletion yet changed it afterwards, by hand or through the daily check. A deletion now wins over any change to the same task, project or other item, whenever the change was made. The device whose change was lost lists it as "deleted on another device".
- Restore from Backup still brings back everything in the backup, including what was deleted for good on another device since the backup was made. A deletion made after the restore wins as usual.
- The daily check tidies up anything left in something deleted on another device: a task in a deleted heading stays in its project without the heading, a task or project in a deleted area moves out of the area, and a heading in a deleted project or a checklist item of a deleted task is deleted. A task in a deleted project still goes to the Trash.

<a id="v1.25.1"></a>

## 1.25.1 — 2026-12-05

### Fixed

- A repeating task's reminder time didn't reach a copy already made. Setting the time after the repeat, in the task's card or by typing a title such as "Stretch every day at 9am", left today's copy without it, and changing the time later left open copies on the old one. Every open copy now takes the time on its own day, as soon as it's set or changed. A completed copy keeps its own.

<a id="v1.25.0"></a>

## 1.25.0 — 2026-12-05

### Added

- **Hearing about problems.** When the daily check (at launch, on coming back to the app and at midnight) fails, or something else goes wrong unexpectedly, a red line appears above the sync line in the sidebar, such as "The daily check failed". Clicking it shows what failed, when, the version and the error, with **Copy details**, **Report it** (a new GitHub issue prefilled with those details and the browser's name, which you read and submit yourself) and **Dismiss**. The line clears by itself when the check next succeeds. Being offline isn't counted; the sync line shows that.
- **Settings › About My Tasks › Problems on this device**: the last 20 problems, newest first, with **Copy All** and **Clear**. Kept on this device only; not synced.

<a id="v1.24.2"></a>

## 1.24.2 — 2026-12-05

### Fixed

- The daily check (at launch, on coming back to the app and at midnight) stopped with an error when a repeating task's project had been deleted and the task had come back because another device changed it before syncing the deletion. Nothing in the check ran: no P2 for tasks new in Today, no automatic P1, no move of completed items. It now runs, and an open task whose project was deleted goes to the Trash, out of the project, so Put Back sends it to the Inbox.

<a id="v1.24.1"></a>

## 1.24.1 — 2026-12-05

### Changed

- While **Set P2 by default for tasks added to Today** is on (Settings › Lists and priorities), a task in Today always has a priority: choosing None for it gives it P2 straight away, and a task already in Today with None gets P2 at the next check. A priority you choose, P1 to P5, is never changed. With the switch off, None keeps a task in Today without a priority, as before.

<a id="v1.24.0"></a>

## 1.24.0 — 2026-12-05

### Changed

- **A new logo:** a white tick box, the same shape as a task's checkbox, with a check in it, on a blue tile. It's the app icon, the logo at the top of the sidebar and on Setup, the browser tab's icon and the website's logo. An installed app may keep its old icon until it's removed and installed again.

<a id="v1.23.2"></a>

## 1.23.2 — 2026-12-04

### Fixed

- "every!" in a task's title repeats after completion, as the Guide says: "Change the water filter every! 2 weeks" repeats 2 weeks after you complete it. Before, it made a regular repeat every 2 weeks. Todoist imports weren't affected.

### Added

- The Guide's Typing details in a title has an Examples section: a whole title for every kind of date, deadline, reminder, repeat, priority, tag, context and project the app reads, what each one sets, and titles that stay as text.

<a id="v1.23.1"></a>

## 1.23.1 — 2026-12-04

### Changed

- Task titles read three words consistently: **on** a day, **every** so often, **at** a time. "every 3 weeks on monday", "every 2 weeks on mon and thu", "every month on the 15th" and "every year on mar 1" are read in full; before, only "every 3 weeks" was read and the rest stayed in the title. "on friday" and "on jan 12" set the start date, and "on" no longer stays in the title.

### Fixed

- A regular repeat with no day, typed in a title ("every 3 weeks", "every month") or read from a Todoist export ("every other week"), falls on the day it starts, today or its "starting" date. Before, it had no day and made no copies.

<a id="v1.23.0"></a>

## 1.23.0 — 2026-12-04

### Changed

- A regular repeat's **Next** copy is picked from a calendar, on any day that fits the rule from today on, and later copies count on from it. Before, Next offered only the dates counted from today, so "every 4 weeks on Tuesday" couldn't start on a Tuesday off that count. Days that don't fit are greyed out, in the Repeat dialog and on the iPhone's Next screen.
- Edit Rule… keeps a repeat's next date whenever it still fits the rule, rather than moving it to the first date counted from today.

<a id="v1.22.1"></a>

## 1.22.1 — 2026-12-03

### Changed

- Coming back to the app now syncs once, not twice: a change that writes nothing, such as the checks run on every return, no longer starts a second sync.

<a id="v1.22.0"></a>

## 1.22.0 — 2026-12-03

### Changed

- **Setup in plain words.** Setup's welcome now says that your tasks are kept in the cloud, in your own GitHub account, encrypted with a passphrase you choose before they leave the device; "gist" is explained as GitHub's word for this storage. The note under Connect says what a token with the gist permission can reach.
- **A regular repeat's rule names its end:** "Repeat every week on Monday, until Mar 31, 2027", "…, 6 times" or "…, once", as a repeat after completion already did.
- The passphrase tip, in Setup, Change Passphrase and Add Gist…, suggests four or more random words.
- The Guide's Add another device has **If a device is lost or your passphrase leaks**: revoking the token, and moving to a new set of tasks with Save Backup and Restore when the passphrase leaked.
- Home's "Before you rely on it" box says that only changes to the same part of a task on two devices replace one another.

### Fixed

- Setup's naming step and a token error pointed to Settings › Sync, now Settings › Sync and gists.

<a id="v1.21.1"></a>

## 1.21.1 — 2026-12-03

### Added

- **A repeat after completion can end on a date.** The Repeat dialog, and the Repeat screen on iPhone, have Ends for After Completion too: Never or On Date. Once the next copy would come after the end date, the repeat ends and its template goes to Completed; a copy that falls on the end date is still made. The rule reads "Repeat 1 week after completion, until Mar 31, 2027".
- Import… accepts `repeat_ends_on` on an `after_completion` row instead of refusing it. `repeat_ends_after` stays for regular repeats only.
- The Guide's Repeating tasks and projects and the Import page's column table say so.

### Note

- A device still on an older version ignores the end date of a repeat after completion, so it could make one copy past it until it updates.

<a id="v1.21.0"></a>

## 1.21.0 — 2026-12-03

### Added

- **Show completed tasks in Today**, a new switch in Settings › Lists and priorities › Completed Items, on by default. Switched off, Today starts with its completed tasks hidden, on all your devices. Hide and Show beside Today's title still change it for now on one device, until the app next opens or the setting changes.
- The Guide's The lists explained and Appearance and Settings say so.

### Note

- Your devices need this version to sync once one of them has it: an older version asks to be updated.

<a id="v1.20.0"></a>

## 1.20.0 — 2026-12-02

### Changed

- **A new logo:** a white fist, outlined in blue, gripping a yellow check, on a navy tile. It's the app icon, the logo at the top of the sidebar and on Setup, the browser tab's icon and the website's logo, and it looks the same in Light and Dark.
- An installed app may keep its old icon until it's removed and installed again.

<a id="v1.19.1"></a>

## 1.19.1 — 2026-12-02

### Changed

- **Deleted items are cleared after 30 days** (was 180). Once the Trash is emptied, or an item is archived or a daily note cleared, a small record of the deletion is kept so your other devices delete it too; it's now dropped after 30 days, on every device and in your gist, so it takes less room.
- **A device now waits after 25 days without syncing** (was 170). A device that hasn't synced for over 25 days shows "Not synced since" and offers Replace With Gist, so tasks deleted elsewhere can't come back. Open My Tasks on each of your devices at least every few weeks.
- The Guide (Syncing your devices, Several gists, How many tasks, Troubleshooting) and the Limitations page say so.

<a id="v1.19.0"></a>

## 1.19.0 — 2026-12-02

### Added

- Import from OmniFocus. **Import…** in Settings › Your data reads the plain-text file OmniFocus on the Mac exports (File › Export…, File Format: Plain Text) as it is: each project with its tasks, notes, start and due dates, nested tags and repeats, with no area. An action group becomes a heading, a flagged task gets the tag Flagged, and a sequential project the tag Sequential. Completed and dropped items are left out, and the preview says how many.
- The Guide's Importing your tasks has new sections on moving from OmniFocus: the steps, what comes across, the limits, and what to tidy up afterwards. The Import page lists OmniFocus under what converts now.
- The Guide's Back up and restore opens with Your data isn't locked in: Save Backup saves everything in your gist to one readable file at any time. The comparison table on the Compare page and in the README has a new row, Export all your data.

### Note

- OmniFocus's plain-text export leaves out folders and the tasks of on-hold projects, so projects arrive with no area and an on-hold project arrives empty. Make on-hold projects active before exporting.

<a id="v1.18.0"></a>

## 1.18.0 — 2026-12-01

### Added

- Saved searches by priority. A saved search can keep only tasks with one or more priorities, P1 to P5 or No priority, chosen under **Only tasks with priority** in Save Search and Edit Saved Search, alone or with words, tags and a context. A task counts by the priority it shows, whether you set it or My Tasks did.
- Quick Find offers a priority when you type p1 to p5, its name or "no priority": **Priority: P1** shows how many open tasks have it, opens them, and Save Search keeps them in the sidebar.
- The Guide's Finding things and saved searches has a new section, Find tasks by priority.

### Note

- Saved searches now store their priorities, so the data in your gist moves to a new version. Your other devices show "Update needed" until they reload the app.

<a id="v1.17.4"></a>

## 1.17.4 — 2026-12-01

### Changed

- The last code left over from the separate New Task dialog removed. Nothing you see or do changes.

<a id="v1.17.3"></a>

## 1.17.3 — 2026-12-01

### Fixed

- On iPhone, a new task added at the end of a long list opens with its whole card in view, above the round + button, instead of partly hidden behind it.
- On iPhone, a task's card keeps its details on one row: Move and ⋯ sit at the top right, beside the title, instead of wrapping onto a line of their own.

<a id="v1.17.2"></a>

## 1.17.2 — 2026-12-01

### Changed

- Code left over from the separate New Task dialog removed. Nothing you see or do changes.

<a id="v1.17.1"></a>

## 1.17.1 — 2026-12-01

### Changed

- Tab opens each of a task's details as it reaches it again: from the title, Tab goes to the notes, then opens Start Date, Deadline, Priority, Tags, Reminder (once reminders are on), Checklist and Context in turn, and Tab inside one moves on to the next. Space or Down still opens a detail, and after a choice focus is straight back on it, so Return saves and closes.

<a id="v1.17.0"></a>

## 1.17.0 — 2026-12-01

### Changed

- Adding a task works one way everywhere. New Task in the toolbar, the round + button on phones, Ctrl+Space, N, Space and Cmd+N all add the task where you are and open its card, ready to type. From search results the task goes to the Inbox, which opens with its card. The separate New Task dialog (Quick Entry) is gone.
- What you type is always kept: Esc, Cmd+Return, Return in the title or on a field, and a click or tap outside all save and close the card. A new task closed with nothing typed (no title, notes or checklist) is taken back, with nothing left to undo.
- A task's details always sit in the same place and order: Start Date, Deadline, Priority, Tags, Reminder (once reminders are on), Checklist, Context. An empty one shows its icon; once set, the same place shows its value, so the row never rearranges.
- Tab moves between a task's fields in that order without opening their pickers. Space or Down opens a picker; after a choice, focus goes straight back to the field, so Return then saves and closes.
- Keyboard Help lists the keys for editing a task.

<a id="v1.16.9"></a>

## 1.16.9 — 2026-11-30

### Fixed

- A new tag typed in the Tags picker is added to its task, project or area even when you switch to another list straight after pressing Return. Before, the tag could be made but not added.

<a id="v1.16.8"></a>

## 1.16.8 — 2026-11-30

### Changed

- The sidebar's Make room opens the Guide's new How many tasks article.

<a id="v1.16.7"></a>

## 1.16.7 — 2026-11-30

### Changed

- Settings' links into the Guide open its new articles: How it reads titles (Settings › General › Task Titles) opens Typing details in a title, and the calendar helper's links (Settings › Calendar and reminders) open the setup steps in Calendar events.

<a id="v1.16.6"></a>

## 1.16.6 — 2026-11-30

### Changed

- Opening a task with a double-click or Return puts the cursor at the end of its title, ready to edit, with a mouse or trackpad. On iPhone and iPad nothing is focused, so the keyboard doesn't appear every time a task opens.
- Setup says what to keep: your passphrase, in a password manager or written down, since it can't be recovered and every new device needs it. You don't need to keep a copy of the token, which can read, change and delete all your gists: you can make a new one at any time. Its suggested expiry is now a year.

<a id="v1.16.5"></a>

## 1.16.5 — 2026-11-29

### Changed

- Going to Inbox, Today, Scheduled, Unscheduled, Deferred, Completed and Trash in the installed app is Option-Command-1 to Option-Command-7 only. Command-1 to Command-7 are removed, since Safari never passes them to My Tasks; one set of keys now works in every browser, and Keyboard Help lists only that.

<a id="v1.16.4"></a>

## 1.16.4 — 2026-11-29

### Changed

- In the installed app, Option-Command-1 to Option-Command-7 also go to Inbox, Today, Scheduled, Unscheduled, Deferred, Completed and Trash. Safari on a Mac keeps Command-1 to Command-7 for itself, so they never reached My Tasks there; they still work in the installed Chrome and Edge app. Keyboard Help lists both.

### Removed

- The tag shortcut that filtered the list by a tag (Control-Option and the tag's key on Apple devices, Alt+Shift and the key elsewhere): Safari never passes it to the page. Filter by a tag from the bar under the list's title; Control and the tag's key (Alt elsewhere) still adds or removes the tag.

<a id="v1.16.3"></a>

## 1.16.3 — 2026-11-29

### Changed

- The calendar helper passes its changes for Apple Reminders, with the task titles and notes they carry, on standard input instead of on a command line, where other programs on the Mac could read them. A very long list of changes can no longer pass the system's limit on a command line's length. To take it, run the helper's setup lines from the Guide again, which also update a helper already installed.

<a id="v1.16.2"></a>

## 1.16.2 — 2026-11-29

### Changed

- Import… refuses a file over 5 MB, or several picked together over 5 MB, before reading it: "This file is too large to import." Such a file would hold more tasks than a gist can, and reading it could hold up the app for a long time.
- A long gist file is read no further than just past 5 MB, whatever size GitHub gives for it, and is then refused as too large, as before.
- The website and the app are served with two more headers: one turning off the camera, microphone, location and payment features, which My Tasks doesn't use, and one keeping a page opened from another site from reaching My Tasks' window.

<a id="v1.16.1"></a>

## 1.16.1 — 2026-11-29

### Changed

- Settings is grouped into seven categories: General, Sync and gists, Your data, Lists and priorities, Tags and contexts, Calendar and reminders, and About My Tasks. On a Mac or iPad the categories are listed on the left, beside the one that's open; on iPhone, Settings is the list, and each category opens as its own page with ‹ Settings to go back. Each category has its own address, such as `#/settings/lists`.
- The links into Settings open the right category: a sync problem's Fix opens Sync and gists, Make room for the daily notes opens Your data, and Manage Tags… and Manage Contexts… open Tags and contexts.

<a id="v1.16.0"></a>

## 1.16.0 — 2026-11-29

### Added

- Each priority can have its own colour: in Settings › Priority Settings, click the swatch beside a priority and choose one of ten. The colours sync with the gist, like the priority labels, and Reset puts back the default.

### Changed

- The priority colours are brighter: Red, Orange, Yellow, Blue and Grey by default. A chip's text is white or near-black, whichever reads clearly on its colour.
- The gist's tasks file moves to schema 16. A device still on an older version shows "Update needed — reload the app" once another device has synced, until it restarts.

<a id="v1.15.7"></a>

## 1.15.7 — 2026-11-29

### Changed

- A past day's view now shows Completed's green icon beside its title, as the sidebar does, in place of a grey calendar. A later day keeps Scheduled's red calendar.

<a id="v1.15.6"></a>

## 1.15.6 — 2026-11-28

### Added

- A project named in a task's title, after a +, moves the task there while Settings › Task Titles is on: "Buy soil +Garden", or a name with spaces in quotes, +"Kitchen Remodel". Only open projects are read, and while an area is focused only its projects. The first + is read; a name that matches several projects, or none, stays as text, and the line under the title says why.
- In Quick Entry the Where chip follows the +Project as you type. A place chosen in the chip afterwards wins, and the +Project stays in the title as text.
- In an open task's card the task moves when the card closes, with the title's other details, as one Undo.
- Into a repeating project's template, a title's dates stay as text, with the reason, and a time is the reminder's time on each copy.

<a id="v1.15.5"></a>

## 1.15.5 — 2026-11-28

### Changed

- A past day's "Completed that day" is grouped by project, in the order the projects have in the sidebar under their areas, with "No project" last, as in Today's Group By Project. Within each group, tasks are ordered by priority, P1 first, then by when they were completed, latest first.
- Completed keeps its day groups, and each day's tasks follow the same order: by project in sidebar order, then priority. There are no project groups there.

<a id="v1.15.4"></a>

## 1.15.4 — 2026-11-28

### Added

- Setup asks for a name and colour for a new gist, after its passphrase, before it's made. Both are required, and the name goes into the gist's description from the start.
- Setup also asks once for a name for an existing gist that has none yet, shown as Default. The name reaches the gist at the device's first sync.

### Changed

- Setup and Add Gist… list the account's gists by name, read from each gist's description, with "Default" in grey for one that has none, and when it was updated under it. Setup's button reads "Use This Gist".
- Setup reads the gist again just before joining it, so a change another device synced while the name was being typed is kept.

<a id="v1.15.3"></a>

## 1.15.3 — 2026-11-28

### Added

- Settings › Daily Notes › Archive Notes… saves the notes for days more than a number of days ago (365 to start with) to a new Markdown file, "My Tasks Default notes archive 2026-11-28.md", a heading for each day with its bullets, then removes them from every device after a confirmation. A note written ahead is archived only once its day is past. The file isn't encrypted, and My Tasks can't read it back in.
- Once the notes file reaches 4.5 MB of its 5 MB, Settings › Daily Notes says so, and the sidebar's Make room opens Settings at Daily Notes when only the notes are near their limit.

### Changed

- A backup file holds the daily notes too (format version 2), and Restore from Backup… replaces the notes with the backup's on every device, as it does the tasks. The confirmation counts the notes. A backup saved before this version still restores, leaving the notes as they are.

<a id="v1.15.2"></a>

## 1.15.2 — 2026-11-28

### Added

- A later day's view has its Daily Note too, so a note can be written ahead, between the day's calendar events and its scheduled tasks. The calendar marks the day with a note's blue dot.

### Changed

- A day's view shows its note only while Settings › Daily Notes is on, on that device.

<a id="v1.15.1"></a>

## 1.15.1 — 2026-11-28

### Added

- With Settings › Daily Notes on, a month calendar sits at the top of the sidebar, and at the top of the Home screen on phones. Today is filled, past days are dimmed, a blue dot marks a day with a note and a grey dot a later day with scheduled tasks. The arrows change month, a click on the month's name comes back to this month, and the arrow before it folds the calendar away on that device.
- A click on a day opens it. A past day shows its note, which can still be edited, and the tasks completed or canceled that day. A later day shows its calendar events and its scheduled tasks. Today opens Today.
- A completed task opens with a double-click, Return or a tap, in Completed, a project's completed tasks, search results and a past day, without reopening it. Everything in it can be changed, and it stays completed.
- Quick Find finds daily notes too, and opens the day.
- A task with a reminder shows its time beside the bell: "8:00 AM" today, "Mon 8:00 AM" this week, "Dec 7, 8:00 AM" further off.

### Changed

- Settings › Daily Notes' switch reads "Show the calendar and daily notes".
- In the notice about changes replaced by another device, another day's note opens that day.

<a id="v1.15.0"></a>

## 1.15.0 — 2026-11-27

### Added

- Daily notes, first part: switch on Settings › Daily Notes on a device, and Today has a Daily Note between its calendar events and its tasks. Each line is a bullet (Return starts the next), shown with bold, italic and links as in a task's notes once you leave it. It saves as you type.
- Each gist keeps its daily notes in a file of their own, `notes.json`, beside the tasks, encrypted with the gist's passphrase. They sync with the tasks, day by day: when the same day's note was changed on two devices, the later change is kept, and the other device is told. Clearing a note clears it on every device.
- Settings › Daily Notes shows the notes file's size, and the sidebar warns from 4.5 MB of its 5 MB.

### Notes

- The tasks' file and schema don't change: devices on older versions keep syncing the tasks and leave the notes file alone. Daily notes are off on each device until switched on there.

<a id="v1.14.3"></a>

## 1.14.3 — 2026-11-27

### Added

- Cmd+Return (Ctrl+Return off the Mac) saves what you typed in an open task and closes it, from any field: the title, the notes, a checklist item or a field's button. Quick Entry already saved on it.

### Changed

- Quick Entry opens with Ctrl+Space only; Cmd+Shift+Space is no longer a shortcut.

### Fixed

- Cmd+Return in a checklist item no longer adds an empty item before saving.

<a id="v1.14.2"></a>

## 1.14.2 — 2026-11-27

### Changed

- The typing field in the Start Date and Deadline pickers has a small heading, "Type a date", and the Reminder picker's has "Type a date and time". The heading stays above the field while you type, where the hint inside it used to disappear; the hint now holds only examples ("tom, next fri, jan 12", "tom 9am").

<a id="v1.14.1"></a>

## 1.14.1 — 2026-11-27

### Added

- With Settings › Task Titles on, the words a title will set are highlighted as you type, in Quick Entry and in a task's card, and the line under the title says what they'll set ("Tomorrow · P1 · Errand — set on Return"), or why a word will stay as text ("#utilities isn't one of your tags"). A click or tap on a highlighted word keeps it as text, shown with a dotted underline; another click reads it again.
- Return on a field's button (Start Date, Tags, Deadline, Reminder, Priority, Context, or Quick Entry's Where) finishes, as in Things: Quick Entry saves the task and a task's card closes. Space, or a click, still opens the field's picker.

### Changed

- "From the title: …" says "Tomorrow" for tomorrow, as the Start Date does, not the weekday.

<a id="v1.14.0"></a>

## 1.14.0 — 2026-11-27

### Added

- Dates and details typed in a task's title can set its fields (natural-language entry), once **Settings › Task Titles › Read dates and details from task titles** is switched on; it's off until then, and kept on each device. In Quick Entry, and when a task's title is typed or added to in its card, words such as "tomorrow", "fri", "jan 12" or "in 3 days" set the Start Date; "by fri" or "due jan 12" the deadline; "at 9am", "tomorrow 9am" or "in 30 minutes" a reminder (once reminders are on); "every mon" or "every 15th" a repeat; p1 to p5 the priority; #tag an existing tag and @context an existing context. The words leave the title, and "From the title: …" says what they set, with Undo. Only words just typed are read in a title that's changed, so words already in it stay as they are. Words in quotes are never read, nor short forms that are also everyday words or names ("Tom", "sun", "sat", "wed", "may"), a number alone, or a date in numbers without its year.

<a id="v1.13.7"></a>

## 1.13.7 — 2026-11-26

### Changed

- In a task's card and in Quick Entry, each field's picker is now titled with the field's name (Start Date, Deadline, Reminder, Tags, Priority, Context) on every device, not only on phones; on the Mac, iPad and other wider screens a small arrow points at the button that opened it, and that button is highlighted while the picker is open.

<a id="v1.13.6"></a>

## 1.13.6 — 2026-11-26

### Added

- Quick Entry has the Reminder field too, after Deadline, once the calendar helper writes reminders for the gist: the reminder is set before the task is saved, and saved with it. In a repeating project's template it asks for a time only, as the card does; a time only can't be kept on a task outside a template, so it's dropped.

<a id="v1.13.5"></a>

## 1.13.5 — 2026-11-26

### Changed

- No visible change: the open card and Quick Entry now draw their fields (tags, Start Date, Deadline, Reminder, Priority, Context and Checklist) with one shared component, so they stay alike.

<a id="v1.13.4"></a>

## 1.13.4 — 2026-11-26

### Changed

- Settings › Calendar Events shows its options only once the calendar helper on a Mac has written to the gist. Until then it says that calendar events and reminders need the helper on a Mac, with a link to its setup; for a gist the helper isn't set up for yet, it says only to run the helper's setup again.

### Added

- Settings › Sync shows when the calendar helper last wrote to the gist (its calendar events or its ticks from Reminders), beside Last synced.

<a id="v1.13.3"></a>

## 1.13.3 — 2026-11-25

### Added

- Importing brings reminders across. The Things 3 script writes a to-do's reminder into the `reminder` column: a dated to-do's date and time, a repeating to-do's (or a to-do in a repeating project's) time only; a reminder time on a to-do with no date is kept in its notes ("Things reminder: 9:30 AM"). A Todoist export's REMINDER_DATE is read as a typed date and time (on a repeating task, its time only); one that can't be read, or in another language, and REMINDER_OFFSET are kept as text in the notes, as before, and counted in the preview with the dates it couldn't read. Todoist doesn't document the column's format, so its reading hasn't been checked against a real file.

<a id="v1.13.2"></a>

## 1.13.2 — 2026-11-25

### Added

- Ticking a reminder in Apple Reminders completes its task in My Tasks, at the time it was ticked, after the calendar helper's next reading and the app's next sync. The app says "Completed in Reminders", with Undo; a task reopened stays open. For a repeating task's reminder, the copy for that day is completed. The helper writes the ticks to each gist's `ticks.json`, encrypted like the tasks, and `status` shows any waiting. Unticking in Reminders doesn't reopen a task, and deleting a reminder doesn't complete one.

### Fixed

- The helper's setup no longer takes a key pressed while it was busy (such as a Return while a gist was opening) as the answer to the next question.

<a id="v1.13.1"></a>

## 1.13.1 — 2026-11-25

### Added

- The calendar helper on a Mac turns tasks' reminders into Apple Reminders, in one list for all gists chosen at setup (a list of yours, or one named My Tasks, made for it; 0 leaves reminders off). Each open task with a reminder gets one, with its project's name in the notes; a repeating task gets one repeating reminder, and an after-completion repeat or a repeating project one for each copy. Changing a task's title or reminder changes it; completing the task completes it; canceling, trashing or deleting it, or clearing its reminder, removes it. Anything else set in Reminders, such as Urgent, is left alone, and a reminder ticked or deleted there isn't made again. The helper says so in each gist's calendar file, so the Reminder field appears in the app, and Settings › Calendar Events says "Reminders: on". The helper's `status` shows the list and each gist's number of reminders.
- The helper now has two files, `calendar_sync.py` and `reminders.py`; the Guide's setup lines download both, and update a helper already installed.

<a id="v1.13.0"></a>

## 1.13.0 — 2026-11-25

### Added

- A task can have a reminder: a date and time, set with the bell in the task's card, Reminder… in the task menu (for several selected tasks too), or Cmd+Shift+R (R in a browser tab). Its picker reads typed dates and times ("tomorrow 9am", "fri 2:30pm", "in 2 hours"), and offers Later Today, Tomorrow and On the start date, a calendar and a time. A repeating task keeps only the time, and each copy reminds at that time on its own day. The row shows a small bell. The reminder field shows once the calendar helper on a Mac turns this gist's reminders into Apple Reminders, which comes in the next update.
- Import's CSV format has a `reminder` column: `2026-11-26 09:00`, or the time only for a repeating task.

### Changed

- Tasks and the gist move to schema 15. Every device needs this version before it can sync again; an older one asks to be updated.

<a id="v1.12.0"></a>

## 1.12.0 — 2026-11-25

### Added

- Import… reads Todoist's own export files (a project's ⋯ › Import & export › Export to CSV, with Use relative dates unticked), one project per file, several at once. Sections become headings, labels in a task's name become tags, p1–p3 become P1–P3, descriptions and comments go into the notes, and English dates, deadlines and repeats ("every friday", "every 1st", "every! 3 days") are read. A sub-task becomes a task of its own, naming its parent in its notes. A date that can't be read, and a reminder, are kept as text in the notes. The preview says the file was read as a Todoist export and names each project. The Guide's "Importing from Todoist" section gives the steps and the limits.

<a id="v1.11.8"></a>

## 1.11.8 — 2026-11-24

### Changed

- Wording: gists live in your GitHub account, and a device connects to several of them. The Change Token dialog says the new token is used for every gist connected on the device that used the old one; the Guide, Limitations and Roadmap pages say the same.

<a id="v1.11.7"></a>

## 1.11.7 — 2026-11-24

### Fixed

- Adding an existing gist under a new name wrote the name using the copy of the gist read when its passphrase was entered, so a change another device synced to that gist in the meantime was left out until that device synced again. Add Gist… now reads the gist again just before writing the name.

<a id="v1.11.6"></a>

## 1.11.6 — 2026-11-24

### Changed

- The sidebar now also warns when a gist's file nears its 5 MB limit: from 4.5 MB it says "Your gist is 4.6 MB of 5 MB. Make room", as it does from 4,500 tasks, so tasks with long notes or checklists don't reach the limit unannounced. With both near, it shows both. The size is the gist's as of the last sync. The Guide's "How many tasks" section explains both limits.

<a id="v1.11.5"></a>

## 1.11.5 — 2026-11-24

### Changed

- Change Token (Settings › Sync) now gives the new token to every gist on the device that used the old one, not only the open gist, after checking that it reaches each of them from the same GitHub account. A gist added with a different token keeps its own. Use Change Token once on each device.

<a id="v1.11.4"></a>

## 1.11.4 — 2026-11-24

### Fixed

- After every gist on a device was disconnected, a gist set up there again could take the old gist's place, so adding the old gist back later failed, and wrote its new name into it first. Disconnecting the last gist now starts the device afresh, Add Gist… checks the device before writing anything to the gist, and a device already in this state gives the gist being added a name of its own.

<a id="v1.11.3"></a>

## 1.11.3 — 2026-11-24

### Changed

- The calendar helper on your Mac lets you choose the calendars for each gist, such as only your work calendar in Work. Its setup lists your calendars once, then asks for each gist: press Return for all, or 0 for none. How many months ahead is still set once for all gists. Settings from earlier versions keep working: each gist gets the calendars chosen before, until you run setup again.

<a id="v1.11.2"></a>

## 1.11.2 — 2026-11-24

### Changed

- The calendar helper on your Mac writes your events to every one of your gists, each encrypted with that gist's own passphrase. Its setup asks for each gist's passphrase in turn, by the gist's name; press Return to skip one. `status` shows a line for each gist.
- A gist's name is now also in its description on GitHub, such as "My Tasks · Work", in plain text, so the helper can show it before you enter the passphrase. It updates the next time the gist syncs a change. Your tasks stay encrypted.
- If you change one gist's passphrase, the helper stops writing to that gist only; your other gists keep getting events.
- A gist the helper has no passphrase for, such as one added after its setup, says so in Settings › Calendar Events, with a reminder to run the helper's setup again.

<a id="v1.11.1"></a>

## 1.11.1 — 2026-11-24

### Added

- Add Gist…, in Settings › Sync and in the gist switcher: add another gist to this device, such as Work and Personal. Pick one of your other My Tasks gists and enter its passphrase, or create a new gist with its own passphrase, then give it a name and a colour. The app then opens the new gist.
- With more than one gist on the device, a band under the sidebar's header shows the open gist's name in its colour. Click it to switch to another gist, add one, or manage them. On phones the band is at the top of the lists, and each page shows the gist's name under its title.
- Settings › Sync lists your gists, with Rename… for the open one (its name and colour, kept in the gist so your other devices show them) and Switch for the others.

### Changed

- With more than one gist, Disconnect This Device becomes Disconnect This Gist: it removes only the open gist from this device, and the app opens another.

<a id="v1.11.0"></a>

## 1.11.0 — 2026-11-24

### Added

- Groundwork for several gists on one device (Milestone 19), such as Work and Personal: each gist will have its own copy of its tasks on the device, its own passphrase, and a name and colour. Nothing changes on screen yet; adding and switching gists come in the next version.
- Each gist has a name and a colour, kept encrypted in the gist so every device shows the same. A gist from before this version is named **Default**, and can be renamed once naming arrives.

### Changed

- Backup and archive file names include the gist's name, such as "My Tasks Default backup 2026-11-24 0905.json".
- The theme (Light, Dark or System) is kept for the device rather than with the tasks, so it stays the same whichever gist is open. Your current choice carries over.
- Every device needs this version before it syncs with a device that has it: an older version says "Update needed — reload the app".

<a id="v1.10.5"></a>

## 1.10.5 — 2026-11-23

### Fixed

- Giving a sequential project's next task a later start date (or Deferred) now sticks: the project waits for it, and nothing moves into Today until that date. Before, the next sync put the task straight back in Today. This also applies to a task dated later before its turn: when its turn comes, the project waits for its date instead of bringing it in early.

<a id="v1.10.4"></a>

## 1.10.4 — 2026-11-23

### Fixed

- On phones, Today's ⋯ and Hide / Show dropped to a second line under the title; they now stay on one line.

<a id="v1.10.3"></a>

## 1.10.3 — 2026-11-23

### Added

- Today has a small **Hide** button after its ⋯ when it holds completed tasks: it hides them for now and becomes **Show**, which brings them back. A task you check off still shows for a moment first. The choice is for that device only, and completed tasks show again whenever the app opens.

<a id="v1.10.2"></a>

## 1.10.2 — 2026-11-23

### Added

- While a device is offline, the sidebar counts the changes waiting to sync: "Offline · 3 changes not synced". Until it syncs, those changes are only on that device.

<a id="v1.10.1"></a>

## 1.10.1 — 2026-11-23

### Added

- When a change you made is replaced by a later change to the same part of the task on another device (such as both of you changing its title), your device now tells you after it syncs: "1 of your changes was replaced by a later change from another device", with each task or project and what was replaced, or that it was deleted on another device. Click a task to open it; OK closes the notice. Nothing of the replaced change is kept. No notice when both devices made the same change, or for a priority set automatically.

<a id="v1.10.0"></a>

## 1.10.0 — 2026-11-23

### Changed

- Changes to different parts of the same task on two devices are now all kept. If one device completes a task while offline and another adds a note to it, the task ends up completed with the note, on both. A task's parts are whether it's done, its title, its notes, its dates, its priority, its context, its tags and where it is; projects work the same way. When the same part is changed on two devices before they sync, the later change still wins.
- **Every device needs this version before it can sync again.** A device still on 1.9 says "Update needed — reload the app" until it's updated. (Database schema 13: each task and project records when each of its parts last changed. Your gist grows by a few percent; the 5,000-task limit stays.)

<a id="v1.9.4"></a>

## 1.9.4 — 2026-11-22

### Fixed

- A device opened after a while no longer reopens tasks you completed on another device meanwhile. When the app opened or came back, it moved tasks into Today and made repeat copies from the device's older copy before syncing, and those changes, being newer, replaced the completions on every device. It now syncs first, then moves tasks into Today. Offline, it moves them once the sync gives up.

<a id="v1.9.3"></a>

## 1.9.3 — 2026-11-22

### Changed

- Choosing a priority of None keeps a task in Today without one, but no longer locks it out of the automatic priorities for good. Once the task is outside Today, or enters Today again (a new start date, a sequential project's release, a repeat's copy), the automatic P2, a sequential project's priority and the automatic P1 for a due task apply to it again. Tasks left with a chosen None outside Today are freed the next time My Tasks opens.

<a id="v1.9.2"></a>

## 1.9.2 — 2026-11-22

### Fixed

- A device still on 1.8 or earlier now says "Update needed — reload the app", rather than "Sync error", once the Unscheduled setting from 1.9.0 is in your gist. (Database schema 12; no data changes.)

<a id="v1.9.1"></a>

## 1.9.1 — 2026-11-22

### Changed

- Scheduled lists each day's tasks by priority, P1 first and tasks with no priority last. Tasks with the same priority keep their order.

<a id="v1.9.0"></a>

## 1.9.0 — 2026-11-22

### Added

- Unscheduled shows the first 3 tasks of each project or area, with a grey Show All under the rest. Show All opens that group, and Show 3 under it closes it again. Settings › Unscheduled sets how many: 1, 2, 3, 5, 10, 20 or All.

<a id="v1.8.6"></a>

## 1.8.6 — 2026-11-22

### Fixed

- A task or project that repeats after completion no longer gets stuck when its current copy is moved to the Trash or deleted. The next copy is dated from that day, as when a copy is done. Any already stuck are released the next time My Tasks opens.
- Create Next Copy makes the copy even when that day's copy was deleted (it did nothing before).

<a id="v1.8.5"></a>

## 1.8.5 — 2026-11-22

### Changed

- **Limitations page:** item 7, now "What a web app can't do on its own", says reminders are coming through the helper on a Mac (Mac only for now), instead of ruling them out. Its "Last updated" date, which Setup records when you accept the limitations, is now November 22, 2026.

<a id="v1.8.4"></a>

## 1.8.4 — 2026-11-22

### Fixed

- **An Apple Pencil no longer reorders things by accident.** On iPad, the Pencil started a drag after the slightest movement, as a mouse does, so tapping a project in the sidebar could move it. It now drags only after a long press, as a finger does. A checklist item's ≡ handle still drags at once.

<a id="v1.8.3"></a>

## 1.8.3 — 2026-11-22

### Changed

- **Larger text on the Mac:** task titles 16 px (were 15), the project or area line and the row's details 13 px (were 12), notes, checklist items and the open task's title a size larger, and rows 34 px high (were 32). iPhone and iPad touch sizes are unchanged.

<a id="v1.8.2"></a>

## 1.8.2 — 2026-11-21

### Added

- **Links in checklist items:** an item with a link, written as `[label](https://…)` or just the address, shows it clickable, opening in a new tab. A click or tap anywhere else on the item edits it as typed. Other marks, such as `**`, stay as typed in checklist items.

<a id="v1.8.1"></a>

## 1.8.1 — 2026-11-21

### Fixed

- **Links in notes open on iPhone and iPad.** A tap on a link did nothing.
- **Bullets in notes are solid** in an open task, not hollow circles.
- **"This is a copy of a repeating task"** no longer squeezes into a narrow column on a phone: Show Repeating Task moves under it when there isn't room.
- **A long task title wraps** in the open task instead of running off the edge. Return still closes the task, and a pasted line break becomes a space.

<a id="v1.8.0"></a>

## 1.8.0 — 2026-11-21

### Added

- **Formatted notes:** a task's or project's notes show **bold**, *italic*, bullet and numbered lists, and links once you leave them. Type `**bold**`, `*italic*` or `_italic_`, start lines with `- ` or `1. `, and write links as `[label](https://…)` or just the address. A click on a link opens it in a new tab; a click anywhere else on the notes edits them as typed. Notes are still saved as plain text, and only web and email links become clickable.

<a id="v1.7.0"></a>

## 1.7.0 — 2026-11-21

### Changed

- **A new logo:** "MT" above a check in a circle, in teal, in the sidebar, on Setup, in the browser tab, in every app icon and in the website's header. In a tab at its smallest size it shows just the MT. It follows the system's light or dark appearance in the tab, and Settings › Appearance in the app.

### Good to know

- **An installed app may keep its old icon** until it's removed and installed again. Your tasks stay in your gist, so after reinstalling, connect with your token and passphrase as before.

<a id="v1.6.4"></a>

## 1.6.4 — 2026-11-21

My Tasks as it is today: a free, open-source task manager that works offline and keeps your tasks in step across your devices through your own GitHub Gist, encrypted with your passphrase. There is no My Tasks server.

- **Lists:** Inbox, Today, Scheduled, Unscheduled, Deferred, Completed and Trash, with areas, projects and headings to organize everything.
- **Planning:** start dates and deadlines, typed dates ("next fri"), priorities P1–P5 with your own labels, contexts, tags (nested, with shortcuts), checklists and notes.
- **Today:** grouped by project, priority or context, with your Mac's calendar events through the calendar helper.
- **Repeating tasks and projects,** sequential projects, focus on one area, and Sort by Date.
- **Working fast:** Quick Entry, Quick Find, saved searches, selecting several tasks at once, drag and drop, swipe actions, multi-step undo and redo, and full keyboard shortcuts.
- **Your data:** encrypted sync, backup and restore, Archive, and Import from a CSV file, with a script that writes one from Things 3.
- **Everywhere:** installable on iPhone, iPad, Mac and PC, in light and dark.
