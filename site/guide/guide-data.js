// Made by scripts/guide.mjs from guide/: don't edit. Read by /assets/guide.js.
window.MYTASKS_GUIDE = {
 "articles": [
  {
   "title": "Install My Tasks",
   "url": "/guide/install/",
   "section": "Get started",
   "summary": "Put My Tasks on your device as an app, so it opens in its own window, works offline and keeps its data.",
   "headings": [
    "What you need",
    "Install it",
    "Firefox",
    "If it isn't installed yet"
   ],
   "text": "What you need A free GitHub account . My Tasks keeps your tasks, encrypted, in a secret gist there: a file in your account that isn't listed or searchable. Safari on iPhone or iPad (iOS 18.4 or later) or on a Mac (macOS 14 or later), or Chrome or Edge on a Mac, Windows or Linux. Android works but isn't tested. About ten minutes for your first device. Install it Open mytasks.fyi/app on the device, then add it as an app. Installed, My Tasks opens in its own window, works offline and keeps its data. Mac and PC Safari on a Mac In Safari's menu bar, choose File › Add to Dock… Click Add . Open My Tasks from the Dock. Chrome or Edge Click Install My Tasks at the bottom of the sidebar, or the install button at the right of the address bar. Click Install . iPhone and iPad In Safari, tap the Share button in the toolbar. Scroll down and tap Add to Home Screen . Tap Add , then open My Tasks from your Home Screen. Note: on iPhone and iPad, install My Tasks before you connect it. The Home Screen app keeps its own copy of your tasks, separate from Safari's, so connecting in Safari first sets up the wrong one. Firefox Firefox can't install web apps. My Tasks works in a Firefox tab, or install it from Chrome, Edge or Safari instead. If it isn't installed yet Until My Tasks is installed, the sidebar shows Install My Tasks above the sync line. Click it to see this browser's steps. On iPhone and iPad, the first screen shows Install My Tasks first , with Show me how . A Safari tab and the installed app keep separate copies. If you've used both, connect both to the same gist and they stay in step. Tip: once it's installed, carry on with your GitHub token and passphrase ."
  },
  {
   "title": "Your GitHub token and passphrase",
   "url": "/guide/token-and-passphrase/",
   "section": "Get started",
   "summary": "Connect your first device: a token lets My Tasks keep your tasks in your GitHub account, and your passphrase encrypts them.",
   "headings": [
    "What to keep",
    "Create a GitHub token",
    "Choose a passphrase",
    "Name your gist",
    "When your token expires"
   ],
   "text": "What to keep Setting up your first device takes two things: a GitHub token and a passphrase you choose. Your passphrase is the one thing you must keep. Keep it in a password manager or write it down. You need it on every new device, and it can't be recovered. You don't need to keep a copy of your token. You can make a new one at any time. Keep it private, though: it can read, change and delete all of your gists. Create a GitHub token The first screen asks for a personal access token, which lets My Tasks keep your tasks in a gist in your GitHub account. Click How to get a token , then the link to GitHub's new token page , and sign in. It opens with the name \"My Tasks\" and the gist box ticked. Choose an expiry of a year. Leave only gist ticked, then click Generate token . Copy the token (it starts with ghp_ ) and paste it into Personal access token in My Tasks. Read the risks and limitations , tick the box that says you have, and click Connect . A token with the gist permission can read, change and delete all of your gists, not just My Tasks', so keep it private and give it an expiry. It can't read your tasks without your passphrase. It stays on your device and is used only with GitHub. Choose a passphrase On your first device, My Tasks finds no gist yet and asks for a passphrase. It encrypts your tasks with it before anything leaves your device. Type a passphrase of at least 12 characters in Passphrase , and again in Confirm passphrase . Click Continue . Tip: a password manager, or four random words, makes a good passphrase. Note: if you forget your passphrase and no device is still connected, your tasks can't be read. While a device is still connected, it can set a new one: Settings › Sync and gists , then Change Passphrase . Name your gist Next, My Tasks asks you to Name this gist . Type a name of up to 24 characters, such as \"Personal\". Choose a colour. Click Connect . My Tasks makes a secret gist in your GitHub account and opens your lists. The name is how the gist is listed in Settings and when another device connects. It's kept in the gist's description on GitHub, where it can be read; your tasks stay encrypted. You can change the name and colour in Settings › Sync and gists , with Rename… under Your Gists . When your token expires When a token expires, only the devices using it say \"Token not valid\". On each of them: Make a new token, as above. Open Settings › Sync and gists and click Change Token . Paste the new token. The new token is used for every gist connected on that device that used the old one. Your other devices keep their own tokens. Note: don't use Regenerate token on GitHub. It ends the old token at once, on every device still using it. GitHub also removes tokens that go unused for a year."
  },
  {
   "title": "Your first ten minutes",
   "url": "/guide/first-ten-minutes/",
   "section": "Get started",
   "summary": "Add a few tasks, plan today, make a project, and find your way around.",
   "headings": [
    "Add your first tasks",
    "Plan today",
    "Make a project",
    "Check things off",
    "Find anything",
    "Two switches worth knowing",
    "Where next"
   ],
   "text": "Add your first tasks New tasks with no date or place go to the Inbox , ready to sort later. Mac and PC Click Inbox in the sidebar. Click New Task in the toolbar at the bottom, or press Cmd N ( N in a browser tab). Type the task, such as \"Call the dentist\", and press Return . To jot a task down from any list, press Ctrl Space for Quick Entry , type it, and press Return . iPhone and iPad Tap Inbox . Tap the round + button. Type the task and tap Save . Plan today A task's Start Date is the day you plan to start it. On that day it appears in Today , and it stays there until it's done. Open a task: double-click it, or tap it. Click or tap the Start Date button, the calendar at the lower right of the task. Choose Today , or another day. With a keyboard, select a task and press Cmd T to start it today, or Cmd S to choose a day ( T and W in a browser tab). A task starting later waits in Scheduled . Make a project A project gathers the tasks for one goal, such as \"Plan the garden\". At the bottom of the sidebar, click New List , then New Project . Type its name and press Return . Add tasks on its page, or drag tasks onto it in the sidebar. Check things off Click or tap a task's checkbox. It stays in place, crossed out, then moves to Completed : by default, the next day. To choose when, open Settings › Lists and priorities and change Completed Items . Tip: checked one off by mistake? Click the checkbox again, or press Cmd Z . Find anything Click the magnifier, or press Cmd F or / , to open Quick Find . Type a few words and press Return to search your lists, projects and tasks. Two switches worth knowing Both are off at first, and each is set on each device separately. Open Settings › General , then turn on: Read dates and details from task titles , under Task Titles : type \"Call the dentist tomorrow 9am p1\" and My Tasks sets the date, reminder and priority for you. Show the calendar and daily notes , under Daily Notes : a month calendar in the sidebar, and a few lines about each day. Note: reminders are read from a title only once the calendar helper on a Mac is set up to send them to Apple Reminders. Where next Add another device , such as your phone. Read the free book, My Tasks, Your Way , for a tour through one person's week. Using GTD, PARA or the Eisenhower matrix? See Ways to organize ."
  },
  {
   "title": "Add another device",
   "url": "/guide/another-device/",
   "section": "Get started",
   "summary": "Connect a phone, tablet or second computer to the same tasks.",
   "headings": [
    "Connect it",
    "If you have several gists",
    "If you lose a device"
   ],
   "text": "Connect it Install My Tasks on the device and open it. Paste a token in Personal access token : the same one, or a new one made the same way from the same GitHub account. A new token doesn't affect your other devices. Tick the box that says you've read the risks and limitations, and click Connect . My Tasks finds your gist. Type its passphrase and click Unlock . Anything already on the device is merged in. From then on, each device syncs a few seconds after every change, when you open it, and every 15 minutes while it's on screen. Tip: on iPhone and iPad, connect the app you opened from your Home Screen, not a Safari tab. If you have several gists When your GitHub account holds more than one My Tasks gist, My Tasks lists them by name. Choose one, click Use This Gist , then type its passphrase. A gist with no name shows as Default, and My Tasks asks you to name it once, after its passphrase. To connect another of your gists on the same device later, open Settings › Sync and gists and click Add Gist… under Your Gists . If you lose a device Revoke the token it used at github.com/settings/tokens . On each of your other devices that used that token, make a new token and use Change Token in Settings › Sync and gists . Note: a revoked token stops that device reaching your gist, but the tasks already on it stay there, unencrypted, until it's erased."
  },
  {
   "title": "The lists explained",
   "url": "/guide/all/#everyday",
   "section": "The basics",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Adding and editing tasks",
   "url": "/guide/all/#everyday",
   "section": "The basics",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Start dates and deadlines",
   "url": "/guide/all/#everyday",
   "section": "The basics",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Areas, projects and headings",
   "url": "/guide/all/#everyday",
   "section": "The basics",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Tags and contexts",
   "url": "/guide/all/#everyday",
   "section": "The basics",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Priorities",
   "url": "/guide/all/#everyday",
   "section": "The basics",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Finding things and saved searches",
   "url": "/guide/all/#everyday",
   "section": "The basics",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Daily notes",
   "url": "/guide/all/#daily-notes",
   "section": "Features",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Repeating tasks and projects",
   "url": "/guide/all/#repeating",
   "section": "Features",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Reminders",
   "url": "/guide/all/#reminders",
   "section": "Features",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Calendar events",
   "url": "/guide/all/#calendar",
   "section": "Features",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Typing details in a title",
   "url": "/guide/all/#title-words",
   "section": "Features",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Keyboard shortcuts",
   "url": "/guide/all/#keyboard",
   "section": "Features",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Printing",
   "url": "/guide/all/#everyday",
   "section": "Features",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Syncing your devices",
   "url": "/guide/all/#two-devices",
   "section": "Your data",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Sharing with someone you trust",
   "url": "/guide/all/#sharing",
   "section": "Your data",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Several gists",
   "url": "/guide/all/#several-gists",
   "section": "Your data",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Back up and restore",
   "url": "/guide/all/#backup",
   "section": "Your data",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "Importing your tasks",
   "url": "/guide/all/#todoist",
   "section": "Your data",
   "summary": "",
   "headings": [],
   "text": ""
  },
  {
   "title": "How many tasks",
   "url": "/guide/all/#task-limit",
   "section": "Your data",
   "summary": "",
   "headings": [],
   "text": ""
  }
 ],
 "forward": {
  "before": "/guide/install/#before",
  "install": "/guide/install/",
  "token": "/guide/token-and-passphrase/#token",
  "passphrase": "/guide/token-and-passphrase/#passphrase",
  "another-device": "/guide/another-device/",
  "two-devices": "/guide/all/#two-devices",
  "sharing": "/guide/all/#sharing",
  "sharing-setup": "/guide/all/#sharing-setup",
  "sharing-together": "/guide/all/#sharing-together",
  "sharing-stop": "/guide/all/#sharing-stop",
  "several-gists": "/guide/all/#several-gists",
  "gists-add": "/guide/all/#gists-add",
  "gists-switch": "/guide/all/#gists-switch",
  "gists-what": "/guide/all/#gists-what",
  "gists-size": "/guide/all/#gists-size",
  "everyday": "/guide/all/#everyday",
  "daily-notes": "/guide/all/#daily-notes",
  "title-words": "/guide/all/#title-words",
  "repeating": "/guide/all/#repeating",
  "repeat-setup": "/guide/all/#repeat-setup",
  "repeat-templates": "/guide/all/#repeat-templates",
  "repeat-when": "/guide/all/#repeat-when",
  "repeat-ahead": "/guide/all/#repeat-ahead",
  "repeat-menu": "/guide/all/#repeat-menu",
  "repeat-other": "/guide/all/#repeat-other",
  "repeat-import": "/guide/all/#repeat-import",
  "reminders": "/guide/all/#reminders",
  "reminders-set": "/guide/all/#reminders-set",
  "reminders-ring": "/guide/all/#reminders-ring",
  "calendar": "/guide/all/#calendar",
  "backup": "/guide/all/#backup",
  "archive": "/guide/all/#archive",
  "todoist": "/guide/all/#todoist",
  "todoist-steps": "/guide/all/#todoist-steps",
  "todoist-what": "/guide/all/#todoist-what",
  "todoist-limits": "/guide/all/#todoist-limits",
  "task-limit": "/guide/all/#task-limit",
  "keyboard": "/guide/all/#keyboard",
  "troubleshooting": "/guide/all/#troubleshooting"
 }
};
