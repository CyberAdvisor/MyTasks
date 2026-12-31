# My Tasks

**Current version 1.32.0**

**Plan. Do. Succeed.**

A better task manager that is **free**, **private** and **secure**. My Tasks gives you a calm, focused way to plan your work, on every device you own, without a subscription or an account with us.

It is part of the "My" family of free utilities from [Michael Lines](https://michaellines.fyi/tools).

**Website:** [mytasks.fyi](https://mytasks.fyi) · **Open the app:** [mytasks.fyi/app](https://mytasks.fyi/app/) · **Guide:** [mytasks.fyi/guide](https://mytasks.fyi/guide/)

> [!NOTE]
> **Ready for use, within its limitations.** Please read the [risks and limitations](https://mytasks.fyi/limitations/) before you rely on it.

![The Today list in My Tasks, with the month calendar, the day’s note and tasks from several projects, their contexts, deadlines and priorities](docs/images/today.png)

## Why My Tasks

**Free, for good.** Every feature, on every device, at no cost. No trial, no paid tier, no limits on projects or lists. Up to 5,000 tasks in each set of tasks you keep in GitHub (the app calls each one a gist), the most one can sync; keep several to go past it (see the [limitations](https://mytasks.fyi/limitations/#not-possible)). My Tasks is open source under the MIT license.

**Private by design.** There is no My Tasks server and no My Tasks account. Your tasks live on your devices and in your own GitHub account, and nowhere else. No analytics or tracking in the app, no ads; the website only counts page views, without cookies.

**Secure.** Your tasks are kept in the cloud, in your own GitHub account, encrypted with the passphrase you choose before they leave your device, so GitHub, or anyone else without your passphrase, can't read them. GitHub can see that the stored file (a gist, in GitHub's word) exists, its size and when it changes, and its description, which holds the name you gave it. The app doesn't store your passphrase or send it anywhere. See [Security](https://mytasks.fyi/security/) for what My Tasks can't protect against.

**On every device.** It runs in any modern browser on iPhone, iPad, Mac, Windows, Linux and Android, and installs like an app on each of them. Your tasks keep working without a connection, and your devices stay in step whenever they're online.

**Familiar.** Inbox, Today, Scheduled, areas, projects, headings and checklists work the way users expect, with familiar keyboard shortcuts where the browser allows.

## How it compares to other popular task managers

|  | **My Tasks** | **Things 3** | **Todoist** | **OmniFocus 4** |
| --- | :---: | :---: | :---: | :---: |
| **Price** | Free | $49.99 Mac, $19.99 iPad, $9.99 iPhone, one-time | Free for 5 projects; Pro $5 a month yearly, or $7 monthly | $74.99 Standard or $149.99 Pro, one-time, for all your Apple devices; or $99.99 a year |
| Open source | ✅ | — | — | — |
| Your data is end-to-end encrypted | ✅ | — ¹ | — ¹ | ✅ |
| iPhone, iPad and Mac | ✅ | ✅ | ✅ | ✅ |
| Windows, Linux, Android and the web | ✅ | — | ✅ | The web, with a subscription |
| Works offline | ✅ | ✅ | ✅ | ✅ |
| Areas, projects and headings | ✅ | ✅ | Projects and sections | Folders, projects and action groups |
| Focus on one area | ✅ | — | Through filters | ✅ Focus (Pro) |
| Separate sets of tasks (Work, Personal, etc.) | ✅ Several separate sets of tasks in your GitHub account, switched in one click ([Guide](https://mytasks.fyi/guide/several-gists/)) | Limited: one library; switch by signing into another Things Cloud account | Team workspaces (team plans), beside personal projects | Limited: one database; switch by changing the sync account |
| Checklists | ✅ | ✅ | Sub-tasks | Action groups |
| Tags | ✅ | ✅ | ✅ | ✅ |
| Priorities | ✅ 5 levels | — | ✅ 4 levels | Flags |
| Contexts | ✅ | — | — | Through tags |
| Saved searches | ✅ | — | ✅ Filters | ✅ Perspectives (Pro) |
| Sequential projects | ✅ | — | — | ✅ |
| Repeating tasks | ✅ | ✅ | ✅ | ✅ |
| Repeating projects | ✅ | ✅ | — | ✅ |
| Typed dates ("next fri") | ✅ | ✅ | ✅ | ✅ |
| Natural language task entry | ✅ | — | ✅ | — |
| Change many tasks at once | ✅ | ✅ | ✅ | ✅ |
| Import from other apps | ✅ Via CSV from popular apps ([Import](https://mytasks.fyi/import/#apps)) | Reminders and Todoist; OmniFocus Pro by script on a Mac | A CSV file, one project at a time | Pasted TaskPaper text, or an OmniOutliner file |
| Export all your data | ✅ All your tasks, any time, free: one readable JSON file ([Back up and restore](https://mytasks.fyi/guide/backup/#locked-in)) | Limited: the database file (needs a database viewer), or print lists to PDF | Limited: one project at a time as CSV; backups of active projects on paid plans, without completed tasks | Limited: full backup in its own format; CSV and plain text leave out folders and on-hold projects |
| Calendar events with your tasks | ✅ The Mac’s calendars, through a helper on the Mac | ✅ | ✅ Google or Outlook | ✅ |
| Reminders and notifications | Limited: reminders through Apple Reminders, with the helper on a Mac (Mac only for now) ([Guide](https://mytasks.fyi/guide/reminders/)) | ✅ | ✅ Custom reminders on paid plans | ✅ |
| Board (Kanban) view | — | — | ✅ | — |
| Sharing with others | Limited: people who trust each other can share one set of tasks, with the cautions on the [Limitations](https://mytasks.fyi/limitations/#sharing) page | — | ✅ | — |
| Daily notes | ✅ | — | — | — |
| Markdown in notes | ✅ | ✅ | ✅ | — |
| Widgets, Siri and Apple Watch | No: no widgets, Siri or Apple Watch app ² | ✅ | ✅ | ✅ |

¹ Things and Todoist encrypt your data on their servers, but they hold the keys, so the company could read it.

² Widgets, Siri and an Apple Watch app aren't possible for a web app without a server, so My Tasks leaves them out.

Comparison as of November 2026. Prices are in US dollars and can change.

## How it works

1. Open [mytasks.fyi/app](https://mytasks.fyi/app/) in your browser and install it: to your Home Screen on iPhone and iPad, to the Dock from Safari on a Mac, or with Chrome's or Edge's install button. The app shows you how.
2. Confirm you've read the [risks and limitations](https://mytasks.fyi/limitations/), connect it to your free GitHub account with a token (the app shows you how), and choose a passphrase.
3. My Tasks keeps your tasks in the cloud, in your own GitHub account, encrypted with your passphrase before they leave your device, so GitHub, or anyone else without it, can't read them. Connect your other devices with the same token and passphrase, and they all stay in step.

Every device keeps its own working copy, so the app is fast and works without a connection. Changes are encrypted and sent to your GitHub account a moment after you make them. You can also save a backup file of your tasks in Settings and restore it later.

## Status

My Tasks is being built in milestones, one pull request at a time. The core of the app is done: lists, projects, tags, priorities, contexts, search, drag and drop, keyboard shortcuts, themes, encrypted sync, installing as an app that works fully offline, and hosting at [mytasks.fyi](https://mytasks.fyi), with its website. See the [Roadmap](https://mytasks.fyi/roadmap/) for what's planned, and [CHANGELOG.md](CHANGELOG.md) for what has changed so far.

The version you're using is shown at the bottom of the sidebar. Click it to open the [Changelog](https://mytasks.fyi/changelog/), which lists what changed in each version. What's planned is on the [Roadmap](https://mytasks.fyi/roadmap/).

## Contributing

My Tasks is open source under the [MIT license](LICENSE). To run it locally or find your way around the code, see [DEVELOPMENT.md](DEVELOPMENT.md). To host your own copy, or change it, see [Your own copy](https://mytasks.fyi/self-hosting/) on the website.

For questions, problems and suggestions, open **Settings › Questions, Problems, Suggestions?** in the app: it writes an email for you to send. If you can't open the app, write to [cyberadvisor@icloud.com](mailto:cyberadvisor@icloud.com). For ideas and news of each new milestone, join [r/mytasksfyi](https://www.reddit.com/r/mytasksfyi/) on Reddit. Bugs are also welcome in [GitHub issues](https://github.com/CyberAdvisor/MyTasks/issues). If My Tasks helps you, you can [support it on Ko-fi](https://ko-fi.com/Z8O623D716).
