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
   "url": "/guide/lists/",
   "section": "The basics",
   "summary": "How Inbox, Today, Scheduled, Unscheduled, Deferred and Completed work, and what the marks on a task mean.",
   "headings": [
    "The lists in the sidebar",
    "The marks on a task",
    "When a task moves",
    "See more in Unscheduled",
    "When completed tasks move"
   ],
   "text": "The lists in the sidebar Every task shows in exactly one of these lists, chosen by its dates. To move a task from one to another, change its start date. Inbox: new tasks with no date and no project or area, ready to sort. Today: tasks starting today or earlier. A task stays here until it's done; it's never marked late. Today's calendar events show above them. Scheduled: tasks starting on a later day, a day at a time for the next week, then by month. Each day's tasks are in priority order, those with none last. Unscheduled: open tasks with no date, by area and project. Deferred: tasks you've set aside for some day. Completed and Trash: what's done or canceled, and what you've deleted. The sidebar shows how many open tasks each list holds. Today's red number counts what's due or overdue. The marks on a task A yellow star : it's in Today. A grey date , such as \"Fri\" or \"Dec 3\": it starts that day. A dashed checkbox : it's deferred. No mark: it's unscheduled. A task's second line names its project, with its heading after it, such as \"Vacation : Packing\". When a task moves When a task leaves the list you're looking at, a message says where it went, such as \"Moved to Scheduled for Fri, Nov 20\", with Show to open that list. While the Inbox is on screen, a task you move out of it stays there, with its new mark, under \"1 task moved out of the Inbox\" until you click OK or open another list. And while a task is open for editing, it stays where it is and moves when you close it. See more in Unscheduled Unscheduled shows the first 3 tasks of each project or area. Show All under them shows the rest, and Show 3 hides them again. Open Settings › Lists and priorities . Under Unscheduled , choose Tasks shown per project : 1, 2, 3, 5, 10, 20 or All. When completed tasks move A completed task stays in its list, crossed out, until it moves to Completed. By default that happens at midnight. Open Settings › Lists and priorities . Under Completed Items , choose Move completed items to Completed : Immediately , Daily or Manually . The same section has Move completed tasks to the bottom of the list and Move checked items to the bottom of the checklist . To move them yourself, choose Move Completed Items in the ⋯ menu after a list's, project's or area's title; it moves only what's waiting in that list. Tip: in Today, Hide after the ⋯ hides the completed tasks for now and becomes Show . It's there only when Today has completed tasks, and it applies to that device until the app next opens. In Completed, each day's tasks are listed in the order their projects have in the sidebar, then by priority."
  },
  {
   "title": "Adding and editing tasks",
   "url": "/guide/adding-and-editing/",
   "section": "The basics",
   "summary": "Add tasks, open and change them, complete or cancel them, and change several at once.",
   "headings": [
    "Add a task",
    "Open and change a task",
    "Complete or cancel",
    "Add a checklist",
    "Format notes",
    "Use a task's menu",
    "Change several tasks at once",
    "Drag tasks",
    "Undo and redo"
   ],
   "text": "Add a task Mac and PC Click New Task in the toolbar at the bottom, or press Cmd N ( N in a browser tab). It's added below the selected task. Press Ctrl Space for Quick Entry , which adds a task from anywhere in the app. Its fields set the details as you type; Return saves it. iPhone and iPad Tap the round + button. Type the task, set any details below it, and tap Save . A task added in a project, area or list starts there: one added in Today starts today. Open and change a task Double-click a task, or select it and press Return (on iPhone and iPad, tap it). The task opens as a card with its title, notes and checklist. Its other details are small buttons at the lower right: Start Date , Tags , Checklist , Deadline , Priority and Context , then Move and ⋯ . A detail that's set shows as a chip on the left; click it to change it. Tab goes from the title to the notes, the checklist and each detail in turn. Return in the title, or Cmd Return from anywhere in the card, saves and closes it. So does Esc , or a click outside. The link under the card names the task's project or area: Go to Project shows it there, and Change Project moves it. Complete or cancel Click a task's checkbox to complete it. It stays in its list, crossed out, for a moment. Click it again to reopen the task. To cancel a task instead, Option-click its checkbox (Alt-click on Windows), or right-click it and choose Complete › Mark as Canceled . A canceled task shows an ✕. A completed task opens like any other, without being reopened, and you can still change it. Add a checklist Open the task and click Checklist . Type the first item; Return starts the next. Pasting several lines adds one item per line. Drag the handle (≡) at the end of an item to move it; with a mouse it shows when you point at the item. To delete an item, erase its text and press Delete once more, or leave it empty: empty items go when the task closes. Format notes A task's or project's notes can have **bold** , *italic* , lists (lines starting with - or 1. ) and links, either [label](https://…) or just an address. Once you leave the notes they show formatted, and a click on a link opens it in a new tab. Click anywhere else on the notes to edit them as typed. Only web and email links become clickable. Use a task's menu Right-click a task (or Control-click it) for its menu: Start Date…, Move…, Tags…, Deadline…, Priority, Context, Repeat…, Complete, Duplicate Task, Convert to Project…, Delete Task and more. On iPhone and iPad, open the task and tap ⋯ . Change several tasks at once Mac and PC Cmd-click tasks (Ctrl-click on Windows) to select several, Shift-click to select every task between two, or hold Shift and press ↑ or ↓ . Cmd A selects the whole list. Right-click any of them to change them all, or use the toolbar's Start Date and Move, or a key. Drag any of them to move them all. Esc keeps just one selected. iPhone and iPad Tap Select in the ⋯ menu after the title, or swipe a task from right to left. Tap the tasks you want. Use the bar along the bottom: Start Date, Move, Delete, and ⋯ for the rest. Tap Done . One Undo takes the whole change back. Drag tasks Drag a task to reorder it, or onto a project, area or list in the sidebar to move it there; dropping it on Scheduled asks for the date. On iPhone and iPad, press and hold first, so a quick stroke never moves anything. Swiping a task from left to right opens its start date. Undo and redo Press Cmd Z to undo your last change, and again to go further back, up to 10 changes; Shift Cmd Z redoes them. On iPhone and iPad, tap Undo in the message after a delete or move. Note: Empty Trash, Delete Immediately, Restore from Backup and Archive can't be undone. A change another device has made since says \"Can't undo: changed on another device\"."
  },
  {
   "title": "Start dates and deadlines",
   "url": "/guide/start-dates-and-deadlines/",
   "section": "The basics",
   "summary": "Plan when to start a task, type dates, set tasks aside, and keep track of what's due.",
   "headings": [
    "Set a start date",
    "Type a date",
    "Set a task aside",
    "Add a deadline",
    "A start date can't be later than the deadline"
   ],
   "text": "Set a start date A task's Start Date is the day you plan to start it. When that day comes, it moves into Today. Open the task and click Start Date , the calendar at the lower right. With a keyboard, select it and press Cmd S ( W in a browser tab). Choose Today , Tomorrow , This Weekend or Next Week , a day in the calendar, or type one (below). Faster: Cmd T puts the selected tasks in Today, Cmd R in Unscheduled and Cmd O in Deferred ( T , U and F in a browser tab). Press it again to take them back. Type a date In the Start Date or Deadline picker, type in the field under Type a date and press Return . The line under it shows the date it understood. tom or tomorrow ; fri (the next Friday); next fri (Friday of next week; weeks run Sunday to Saturday, as the calendar does) in 3 days , in 2 weeks , next month jan 12 , 12/25 or 2027-01-12 Tip: with typing details in a title turned on, you can type the date in the task's title too, such as \"Call the bank tomorrow\". Set a task aside To keep a task for some day without a date, choose Deferred at the bottom of the Start Date picker. It moves to the Deferred list. Choosing a date takes it out of Deferred again. Add a deadline Open the task and click Deadline , or press Shift Cmd D ( D in a browser tab). Choose the day, or type it. Clear Deadline removes it. The task then shows how many days are left. On its deadline it turns red with a flag, and if it isn't in Today yet, its start date becomes today, so it moves there. A start date can't be later than the deadline With a deadline set, the Start Date picker greys out the days after it. If you choose a deadline earlier than a task's start date, the Deadline picker offers Move Start Date to the deadline , or Cancel . Note: a task whose start date has passed rolls into Today each day and is never marked late. Only a deadline makes a task overdue."
  },
  {
   "title": "Areas, projects and headings",
   "url": "/guide/areas-and-projects/",
   "section": "The basics",
   "summary": "Organize your tasks into areas and projects, focus on one area, and make a project sequential.",
   "headings": [
    "How they fit together",
    "Make an area or project",
    "Use headings",
    "Complete or delete them",
    "Sort a project by date",
    "Focus on one area",
    "Make a project sequential",
    "Resize or hide the sidebar"
   ],
   "text": "How they fit together An area is a part of your life you keep up, such as Home or Work. A project is something with an end, such as \"Plan the garden\", inside an area or on its own. A project's tasks can be grouped under headings . Make an area or project At the bottom of the sidebar, click New List . Choose New Project or New Area . Type its name and press Return . To make a project inside an area, right-click the area and choose New Project . Drag projects in the sidebar to reorder them or move them into another area. Use headings On a project's page, click New Heading in the toolbar ( Shift Cmd N ; on phones, Add Heading in the project's ⋯ menu). Drag tasks under it. A heading's ⋯ menu can: Archive it: its tasks are completed and moved to Completed. Convert to Project : it becomes a project of its own, with its tasks. Sort by Date : see below. The arrow before a heading, or before an area in the sidebar, hides or shows what's under it. Your other devices keep the same. Complete or delete them Choose Complete Project in a project's ⋯ menu. If it still has open tasks, My Tasks asks whether to complete or cancel them. Deleting an area asks whether to keep its projects and tasks or move them to the Trash. Sort a project by date Choose Sort by Date in a project's ⋯ menu to list its tasks with the ones you can do now first, then those starting later by date, then deferred ones. Each heading has its own Sort by Date. Choose it again for your own order. Focus on one area Right-click an area in the sidebar (on iPhone and iPad, open it and tap ⋯ ). Choose Focus on this Area . Every list, count and search then shows only that area's projects and tasks, plus the Inbox, and tasks you add to Today or Scheduled go in that area. To leave, click the ✕ on \"Focus: area \" or choose Leave Focus . Each device keeps its own focus. Note: focus only changes what's shown. It gives no privacy between people sharing a gist. Make a project sequential A sequential project keeps one task at a time in Today: when you complete it, the next one moves in. Open Settings › Lists and priorities . Under Sequential Projects , click Add Tag and choose a tag, with the priority and context its tasks get in Today. Give a project that tag. A task moved in shows its place, such as \"Vacation · task 2 of 5\". Unchecking a task takes back the one it moved. If the next task starts later or is deferred, the project waits for it. If more than one of its tasks ends up in Today, right-click the one to keep and choose Reset Other Tasks… . Resize or hide the sidebar Drag the sidebar's right edge to resize it; double-click the edge to reset it. To hide it, drag the edge all the way to the left, then pull the window's left edge to bring it back. Cmd / hides and shows it too. On iPad, tap the sidebar button above a list's title."
  },
  {
   "title": "Tags and contexts",
   "url": "/guide/tags-and-contexts/",
   "section": "The basics",
   "summary": "Label tasks with tags, nest them, give them shortcuts, and filter a list by tag or context.",
   "headings": [
    "Tags and contexts",
    "Tag a task",
    "Rename, nest and order tags",
    "Give a tag a shortcut",
    "Filter a list by tag",
    "Use contexts"
   ],
   "text": "Tags and contexts A tag is any label, such as Errand or Waiting; a task or project can have several. A context is where or how a task gets done, such as Home, Office or Phone; a task has one or none. Tag a task Open the task and click Tags , or select it and press Shift Cmd T ( # in a browser tab). Type in Find or create a tag and choose one, or press Return to make a new one. Rename, nest and order tags Open Settings › Tags and contexts . Under Tags you can rename a tag, add one with Add Tag , and delete one. To nest a tag, such as Groceries under Errand, drag it by its icon onto the other tag, or use its ⋯ button and choose Nest Under . Filtering by Errand then shows tasks tagged Groceries too. Deleting a tag deletes the tags nested under it. Give a tag a shortcut In Settings › Tags and contexts , click the tag's box. Press a letter or digit, such as G . Then Ctrl G adds the tag to the selected tasks, or removes it if they all have it. On Windows, use Alt . Filter a list by tag The bar under a list's title shows the tags its tasks have. Click one to see only those tasks; All shows them all again. A tag with others nested under it shows as \"Errand…\", and choosing it adds a pill for each to narrow it down. Use contexts Open Settings › Tags and contexts and, under Contexts , click Add Context . Give a task its context: open it and click Context . To see the tasks in one context, choose Group By › Contexts in Today's ⋯ menu, make a saved search with that context, or search for its name."
  },
  {
   "title": "Priorities",
   "url": "/guide/priorities/",
   "section": "The basics",
   "summary": "Mark what matters most, from P1 to P5, and let My Tasks flag what's due.",
   "headings": [
    "Set a priority",
    "Priorities My Tasks sets for you",
    "Rename and recolour P1 to P5",
    "See your tasks by priority"
   ],
   "text": "Set a priority A task has one priority, P1 (highest) to P5, or none. It shows as a coloured chip on the task. Mac and PC Open the task with a double-click. Click the Priority button at the lower right of the card. Choose P1 to P5, or None. Faster: select tasks and press Opt 1 to Opt 5 ( Alt on Windows); Opt 0 clears it. iPhone and iPad Tap the task to open it. Tap the Priority button. Choose P1 to P5, or None. Tip: type p1 to p5 in a task's title, such as \"Call the bank p1\", once typing details in a title is turned on. Priorities My Tasks sets for you Two rules help keep Today in order. Both are on until you turn them off. Due or overdue becomes P1. A task in Today whose deadline is today or earlier gets P1, unless you've set its priority yourself. New in Today becomes P2. A task that comes into Today with no priority gets P2. To turn a rule off: Open Settings › Lists and priorities . Under Priority Settings , in Automatic priority , turn off Set P1 automatically for due and overdue tasks in Today , Set P2 by default for tasks added to Today , or both. Turning a rule off keeps the priorities it has already set. The switches are the same on all your devices. Note: a priority you choose is never changed by these rules. Choosing None keeps a task in Today without a priority; once it leaves Today, or comes back with a new start date, the rules apply to it again. Rename and recolour P1 to P5 Open Settings › Lists and priorities . Under Priority Settings , in Labels and colours , type a new label, such as \"Urgent\", beside any priority. Click the colour swatch beside it and choose one of ten colours. Reset puts back its default, and Reset All Colours all of them. Labels and colours are the same on all your devices. See your tasks by priority In Today, click ⋯ after the title and choose Group By › Priorities . Drag a task into another group to give it that priority. Scheduled already lists each day's tasks by priority, and Completed lists each day's by project, then priority."
  },
  {
   "title": "Finding things and saved searches",
   "url": "/guide/finding/",
   "section": "The basics",
   "summary": "Find any task with Quick Find, and keep a search in the sidebar.",
   "headings": [
    "Find with Quick Find",
    "Three lists you reach from Quick Find",
    "Save a search",
    "Change or delete a saved search"
   ],
   "text": "Find with Quick Find Click the magnifier, or press Cmd F or / . Type a few words and press Return . Choose a result with the arrow keys and Return , or click it. Quick Find lists the lists, saved searches, areas, projects and tags whose name matches, then the tasks holding every word, open ones first. With daily notes turned on, it finds them too. The last row, Search for \"…\" , opens every result on a page of its own. Tip: Quick Find searches when you press Return , not as you type, so it stays quick with thousands of tasks. Three lists you reach from Quick Find Type part of their name, such as \"dead\": Deadlines: every open task with a deadline. All Projects: every open project. Completed Projects: the projects you've finished. Save a search Search, then open the full results with Search for \"…\" . Click Save Search . Give it a Name . You can also narrow it with Only tasks tagged and Only tasks in context . Click Save . The saved search shows under Saved Searches in the sidebar, its results worked out each time you open it. Change or delete a saved search Choose Edit Search… in its ⋯ menu, or right-click it in the sidebar, to change its name, text, tag or context. Delete… removes it; the tasks it found stay where they are."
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
