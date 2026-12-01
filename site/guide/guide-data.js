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
   "text": "What to keep Setting up your first device takes two things: a GitHub token and a passphrase you choose. Your passphrase is the one thing you must keep. Keep it in a password manager or write it down. You need it on every new device, and it can't be recovered. You don't need to keep a copy of your token. You can make a new one at any time. Keep it private, though: it can read, change and delete all of your gists. Create a GitHub token The first screen asks for a personal access token, which lets My Tasks keep your tasks in a gist in your GitHub account. Click How to get a token , then the link to GitHub's new token page , and sign in. It opens with the name \"My Tasks\" and the gist box ticked. Choose an expiry of a year. Leave only gist ticked, then click Generate token . Copy the token (it starts with ghp_ ) and paste it into Personal access token in My Tasks. Read the risks and limitations , tick the box that says you have, and click Connect . A token with the gist permission can read, change and delete all of your gists, not just My Tasks', so keep it private and give it an expiry. It can't read your tasks without your passphrase. It stays on your device and is used only with GitHub. Setup, where you paste your token. Choose a passphrase On your first device, My Tasks finds no gist yet and asks for a passphrase. It encrypts your tasks with it before anything leaves your device. Type a passphrase of at least 12 characters in Passphrase , and again in Confirm passphrase . Click Continue . Tip: a password manager, or four random words, makes a good passphrase. Note: if you forget your passphrase and no device is still connected, your tasks can't be read. While a device is still connected, it can set a new one: Settings › Sync and gists , then Change Passphrase . Name your gist Next, My Tasks asks you to Name this gist . Type a name of up to 24 characters, such as \"Personal\". Choose a colour. Click Connect . My Tasks makes a secret gist in your GitHub account and opens your lists. The name is how the gist is listed in Settings and when another device connects. It's kept in the gist's description on GitHub, where it can be read; your tasks stay encrypted. You can change the name and colour in Settings › Sync and gists , with Rename… under Your Gists . When your token expires When a token expires, only the devices using it say \"Token not valid\". On each of them: Make a new token, as above. Open Settings › Sync and gists and click Change Token . Paste the new token. The new token is used for every gist connected on that device that used the old one. Your other devices keep their own tokens. Note: don't use Regenerate token on GitHub. It ends the old token at once, on every device still using it. GitHub also removes tokens that go unused for a year."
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
   "text": "Add your first tasks New tasks with no date or place go to the Inbox , ready to sort later. Mac and PC Click Inbox in the sidebar. Click New Task in the toolbar at the bottom, or press Cmd N ( N in a browser tab). The task opens as a card. Type the task, such as \"Call the dentist\", and press Return . iPhone and iPad Tap Inbox . Tap the round + button. Type the task, then tap outside the card. Plan today A task's Start Date is the day you plan to start it. On that day it appears in Today , and it stays there until it's done. Open a task: double-click it, or tap it. Click or tap the Start Date button, the calendar at the lower left of the task. Choose Today , or another day. With a keyboard, select a task and press Cmd T to start it today, or Cmd S to choose a day ( T and W in a browser tab). A task starting later waits in Scheduled . Today on a Monday morning, by priority, with the day’s events. Make a project A project gathers the tasks for one goal, such as \"Plan the garden\". At the bottom of the sidebar, click New List , then New Project . Type its name and press Return . Add tasks on its page, or drag tasks onto it in the sidebar. Check things off Click or tap a task's checkbox. It stays in place, crossed out, then moves to Completed : by default, the next day. To choose when, open Settings › Lists and priorities and change Completed Items . Tip: checked one off by mistake? Click the checkbox again, or press Cmd Z . Find anything Click the magnifier, or press Cmd F or / , to open Quick Find . Type a few words and press Return to search your lists, projects and tasks. Two switches worth knowing Both are off at first, and each is set on each device separately. Open Settings › General , then turn on: Read dates and details from task titles , under Task Titles : type \"Call the dentist tomorrow 9am p1\" and My Tasks sets the date, reminder and priority for you. Show the calendar and daily notes , under Daily Notes : a month calendar in the sidebar, and a few lines about each day. Note: reminders are read from a title only once the calendar helper on a Mac is set up to send them to Apple Reminders. Where next Add another device , such as your phone. Read the free book, My Tasks, Your Way , for a tour through one person's week. Using GTD, PARA or the Eisenhower matrix? See Ways to organize ."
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
   "text": "The lists in the sidebar Every task shows in exactly one of these lists, chosen by its dates. To move a task from one to another, change its start date. Inbox: new tasks with no date and no project or area, ready to sort. Today: tasks starting today or earlier. A task stays here until it's done; it's never marked late. Today's calendar events show above them. Scheduled: tasks starting on a later day, a day at a time for the next week, then by month. Each day's tasks are in priority order, those with none last. Unscheduled: open tasks with no date, by area and project. Deferred: tasks you've set aside for some day. Completed and Trash: what's done or canceled, and what you've deleted. The sidebar shows how many open tasks each list holds. Today's red number counts what's due or overdue. The lists in the sidebar. The marks on a task A yellow star : it's in Today. A grey date , such as \"Fri\" or \"Dec 3\": it starts that day. A dashed checkbox : it's deferred. No mark: it's unscheduled. A task's second line names its project, with its heading after it, such as \"Vacation : Packing\". When a task moves When a task leaves the list you're looking at, a message says where it went, such as \"Moved to Scheduled for Fri, Nov 20\", with Show to open that list. While the Inbox is on screen, a task you move out of it stays there, with its new mark, under \"1 task moved out of the Inbox\" until you click OK or open another list. And while a task is open for editing, it stays where it is and moves when you close it. See more in Unscheduled Unscheduled shows the first 3 tasks of each project or area. Show All under them shows the rest, and Show 3 hides them again. Open Settings › Lists and priorities . Under Unscheduled , choose Tasks shown per project : 1, 2, 3, 5, 10, 20 or All. When completed tasks move A completed task stays in its list, crossed out, until it moves to Completed. By default that happens at midnight. Open Settings › Lists and priorities . Under Completed Items , choose Move completed items to Completed : Immediately , Daily or Manually . The same section has Move completed tasks to the bottom of the list and Move checked items to the bottom of the checklist . To move them yourself, choose Move Completed Items in the ⋯ menu after a list's, project's or area's title; it moves only what's waiting in that list. Tip: in Today, Hide after the ⋯ hides the completed tasks for now and becomes Show . It's there only when Today has completed tasks, and it applies to that device until the app next opens. In Completed, each day's tasks are listed in the order their projects have in the sidebar, then by priority."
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
   "text": "Add a task Mac and PC Click New Task in the toolbar at the bottom, or press Cmd N ( N in a browser tab), Space or Ctrl Space . It's added below the selected task, or at the end of the list, and opens as a card, ready to type. Type the title, then any details. Return saves it and closes the card. iPhone and iPad Tap the round + button. The task is added below the selected task, or at the end of the list, and opens as a card. Type the task and set any details. Tap outside the card when you're done. A task added in a project, area or list starts there: one added in Today starts today. Added from search results, it goes to the Inbox, which opens with the new card. What you type is saved as you go; a new task closed with nothing typed is removed again. Open and change a task Double-click a task, or select it and press Return (on iPhone and iPad, tap it). A new task opens the same way. The card has the title, notes and checklist, then a row of details, always in the same order: Start Date , Deadline , Priority , Tags , Reminder (once reminders are on), Checklist and Context , with Move and ⋯ at the right (on iPhone, at the top right beside the title, so the details fit one row). An empty detail is a small icon; once set, the same place shows its value. Click it to change it. Tab goes from the title to the notes, the checklist and each detail in turn, opening each detail's choices as it reaches it; Tab again moves on to the next. Space or ↓ also opens a detail's choices; Return picks one and goes back to the detail. Return in the title or on a detail, or Cmd Return from anywhere in the card, saves and closes it. So does Esc , or a click outside. The link under the card names the task's project or area: Go to Project shows it there, and Change Project moves it. An open task, with its note and fields. Complete or cancel Click a task's checkbox to complete it. It stays in its list, crossed out, for a moment. Click it again to reopen the task. To cancel a task instead, Option-click its checkbox (Alt-click on Windows), or right-click it and choose Complete › Mark as Canceled . A canceled task shows an ✕. A completed task opens like any other, without being reopened, and you can still change it. Add a checklist Open the task and click Checklist . Type the first item; Return starts the next. Pasting several lines adds one item per line. Drag the handle (≡) at the end of an item to move it; with a mouse it shows when you point at the item. To delete an item, erase its text and press Delete once more, or leave it empty: empty items go when the task closes. Format notes A task's or project's notes can have **bold** , *italic* , lists (lines starting with - or 1. ) and links, either [label](https://…) or just an address. Once you leave the notes they show formatted, and a click on a link opens it in a new tab. Click anywhere else on the notes to edit them as typed. Only web and email links become clickable. Use a task's menu Right-click a task (or Control-click it) for its menu: Start Date…, Move…, Tags…, Deadline…, Priority, Context, Repeat…, Complete, Duplicate Task, Convert to Project…, Delete Task and more. On iPhone and iPad, open the task and tap ⋯ . Change several tasks at once Mac and PC Cmd-click tasks (Ctrl-click on Windows) to select several, Shift-click to select every task between two, or hold Shift and press ↑ or ↓ . Cmd A selects the whole list. Right-click any of them to change them all, or use the toolbar's Start Date and Move, or a key. Drag any of them to move them all. Esc keeps just one selected. iPhone and iPad Tap Select in the ⋯ menu after the title, or swipe a task from right to left. Tap the tasks you want. Use the bar along the bottom: Start Date, Move, Delete, and ⋯ for the rest. Tap Done . One Undo takes the whole change back. Drag tasks Drag a task to reorder it, or onto a project, area or list in the sidebar to move it there; dropping it on Scheduled asks for the date. On iPhone and iPad, press and hold first, so a quick stroke never moves anything. Swiping a task from left to right opens its start date. Undo and redo Press Cmd Z to undo your last change, and again to go further back, up to 10 changes; Shift Cmd Z redoes them. On iPhone and iPad, tap Undo in the message after a delete or move. Note: Empty Trash, Delete Immediately, Restore from Backup and Archive can't be undone. A change another device has made since says \"Can't undo: changed on another device\"."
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
   "text": "Set a start date A task's Start Date is the day you plan to start it. When that day comes, it moves into Today. Open the task and click Start Date , the calendar at the lower left. With a keyboard, select it and press Cmd S ( W in a browser tab). Choose Today , Tomorrow , This Weekend or Next Week , a day in the calendar, or type one (below). Faster: Cmd T puts the selected tasks in Today, Cmd R in Unscheduled and Cmd O in Deferred ( T , U and F in a browser tab). Press it again to take them back. The Start Date picker on an open task. Type a date In the Start Date or Deadline picker, type in the field under Type a date and press Return . The line under it shows the date it understood. tom or tomorrow ; fri (the next Friday); next fri (Friday of next week; weeks run Sunday to Saturday, as the calendar does) in 3 days , in 2 weeks , next month jan 12 , 12/25 or 2027-01-12 Tip: with typing details in a title turned on, you can type the date in the task's title too, such as \"Call the bank tomorrow\". Set a task aside To keep a task for some day without a date, choose Deferred at the bottom of the Start Date picker. It moves to the Deferred list. Choosing a date takes it out of Deferred again. Add a deadline Open the task and click Deadline , or press Shift Cmd D ( D in a browser tab). Choose the day, or type it. Clear Deadline removes it. The task then shows how many days are left. On its deadline it turns red with a flag, and if it isn't in Today yet, its start date becomes today, so it moves there. A start date can't be later than the deadline With a deadline set, the Start Date picker greys out the days after it. If you choose a deadline earlier than a task's start date, the Deadline picker offers Move Start Date to the deadline , or Cancel . Note: a task whose start date has passed rolls into Today each day and is never marked late. Only a deadline makes a task overdue."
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
   "text": "How they fit together An area is a part of your life you keep up, such as Home or Work. A project is something with an end, such as \"Plan the garden\", inside an area or on its own. A project's tasks can be grouped under headings . Make an area or project At the bottom of the sidebar, click New List . Choose New Project or New Area . Type its name and press Return . To make a project inside an area, right-click the area and choose New Project . Drag projects in the sidebar to reorder them or move them into another area. Use headings On a project's page, click New Heading in the toolbar ( Shift Cmd N ; on phones, Add Heading in the project's ⋯ menu). Drag tasks under it. A heading's ⋯ menu can: Archive it: its tasks are completed and moved to Completed. Convert to Project : it becomes a project of its own, with its tasks. Sort by Date : see below. The arrow before a heading, or before an area in the sidebar, hides or shows what's under it. Your other devices keep the same. A project with its headings. Complete or delete them Choose Complete Project in a project's ⋯ menu. If it still has open tasks, My Tasks asks whether to complete or cancel them. Deleting an area asks whether to keep its projects and tasks or move them to the Trash. Sort a project by date Choose Sort by Date in a project's ⋯ menu to list its tasks with the ones you can do now first, then those starting later by date, then deferred ones. Each heading has its own Sort by Date. Choose it again for your own order. Focus on one area Right-click an area in the sidebar (on iPhone and iPad, open it and tap ⋯ ). Choose Focus on this Area . Every list, count and search then shows only that area's projects and tasks, plus the Inbox, and tasks you add to Today or Scheduled go in that area. To leave, click the ✕ on \"Focus: area \" or choose Leave Focus . Each device keeps its own focus. Note: focus only changes what's shown. It gives no privacy between people sharing a gist. Make a project sequential A sequential project keeps one task at a time in Today: when you complete it, the next one moves in. Open Settings › Lists and priorities . Under Sequential Projects , click Add Tag and choose a tag, with the priority and context its tasks get in Today. Give a project that tag. A task moved in shows its place, such as \"Vacation · task 2 of 5\". Unchecking a task takes back the one it moved. If the next task starts later or is deferred, the project waits for it. If more than one of its tasks ends up in Today, right-click the one to keep and choose Reset Other Tasks… . Resize or hide the sidebar Drag the sidebar's right edge to resize it; double-click the edge to reset it. To hide it, drag the edge all the way to the left, then pull the window's left edge to bring it back. Cmd / hides and shows it too. On iPad, tap the sidebar button above a list's title."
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
   "text": "Tags and contexts A tag is any label, such as Errand or Waiting; a task or project can have several. A context is where or how a task gets done, such as Home, Office or Phone; a task has one or none. Tag a task Open the task and click Tags , or select it and press Shift Cmd T ( # in a browser tab). Type in Find or create a tag and choose one, or press Return to make a new one. Rename, nest and order tags Open Settings › Tags and contexts . Under Tags you can rename a tag, add one with Add Tag , and delete one. To nest a tag, such as Groceries under Errand, drag it by its icon onto the other tag, or use its ⋯ button and choose Nest Under . Filtering by Errand then shows tasks tagged Groceries too. Deleting a tag deletes the tags nested under it. Give a tag a shortcut In Settings › Tags and contexts , click the tag's box. Press a letter or digit, such as G . Then Ctrl G adds the tag to the selected tasks, or removes it if they all have it. On Windows, use Alt . Filter a list by tag The bar under a list's title shows the tags its tasks have. Click one to see only those tasks; All shows them all again. A tag with others nested under it shows as \"Errand…\", and choosing it adds a pill for each to narrow it down. Use contexts Open Settings › Tags and contexts and, under Contexts , click Add Context . Give a task its context: open it and click Context . To see the tasks in one context, choose Group By › Contexts in Today's ⋯ menu, make a saved search with that context, or search for its name. Today grouped by context, with the tag bar above."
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
   "text": "Set a priority A task has one priority, P1 (highest) to P5, or none. It shows as a coloured chip on the task. Mac and PC Open the task with a double-click. Click the Priority button at the lower left of the card. Choose P1 to P5, or None. Faster: select tasks and press Opt 1 to Opt 5 ( Alt on Windows); Opt 0 clears it. iPhone and iPad Tap the task to open it. Tap the Priority button. Choose P1 to P5, or None. Tip: type p1 to p5 in a task's title, such as \"Call the bank p1\", once typing details in a title is turned on. The Priority picker on an open task. Priorities My Tasks sets for you Two rules help keep Today in order. Both are on until you turn them off. Due or overdue becomes P1. A task in Today whose deadline is today or earlier gets P1, unless you've set its priority yourself. New in Today becomes P2. A task that comes into Today with no priority gets P2. To turn a rule off: Open Settings › Lists and priorities . Under Priority Settings , in Automatic priority , turn off Set P1 automatically for due and overdue tasks in Today , Set P2 by default for tasks added to Today , or both. Turning a rule off keeps the priorities it has already set. The switches are the same on all your devices. Note: a priority you choose is never changed by these rules. Choosing None keeps a task in Today without a priority; once it leaves Today, or comes back with a new start date, the rules apply to it again. Rename and recolour P1 to P5 Open Settings › Lists and priorities . Under Priority Settings , in Labels and colours , type a new label, such as \"Urgent\", beside any priority. Click the colour swatch beside it and choose one of ten colours. Reset puts back its default, and Reset All Colours all of them. Labels and colours are the same on all your devices. See your tasks by priority In Today, click ⋯ after the title and choose Group By › Priorities . Drag a task into another group to give it that priority. Scheduled already lists each day's tasks by priority, and Completed lists each day's by project, then priority. To see every open task with a priority, wherever it is, type p1 (or its name) in Quick Find and choose Priority: P1 ; save it as a search to keep it in the sidebar. See Find tasks by priority ."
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
    "Find tasks by priority",
    "Change or delete a saved search"
   ],
   "text": "Find with Quick Find Click the magnifier, or press Cmd F or / . Type a few words and press Return . Choose a result with the arrow keys and Return , or click it. Quick Find lists the lists, saved searches, areas, projects and tags whose name matches, and any priority you name, then the tasks holding every word, open ones first. With daily notes turned on, it finds them too. The last row, Search for \"…\" , opens every result on a page of its own. Tip: Quick Find searches when you press Return , not as you type, so it stays quick with thousands of tasks. Quick Find’s results for “episode”. Three lists you reach from Quick Find Type part of their name, such as \"dead\": Deadlines: every open task with a deadline. All Projects: every open project. Completed Projects: the projects you've finished. Save a search Search, then open the full results with Search for \"…\" . Click Save Search . Give it a Name . You can also narrow it with Only tasks tagged , Only tasks in context and Only tasks with priority . Click Save . The saved search shows under Saved Searches in the sidebar, its results worked out each time you open it. Find tasks by priority To keep a list of your most important tasks in the sidebar, such as every open P1 task: Open Quick Find, type p1 , or the name you gave P1 in Priority Settings, and press Return . Choose Priority: P1 . It shows how many open tasks have that priority. Click Save Search , give it a Name and click Save . Type no priority for the tasks without one. In the Save Search and Edit Saved Search dialogs, Only tasks with priority lets you choose more than one, such as P1 and P2: a task matches when it has any of them. You can combine it with words, tags and a context, and a search can have a priority and no words at all. Note: A task counts by the priority it shows, whether you set it or My Tasks set it automatically, such as P1 for a task due today. Save Search, opened from Quick Find’s first priority: its row of priorities, with that one chosen. Change or delete a saved search Choose Edit Search… in its ⋯ menu, or right-click it in the sidebar, to change its name, text, tags, context or priorities. Delete… removes it; the tasks it found stay where they are."
  },
  {
   "title": "Daily notes",
   "url": "/guide/daily-notes/",
   "section": "Features",
   "summary": "Keep a few lines about each day beside your tasks, and look back at any day with the sidebar's calendar.",
   "headings": [
    "Turn on daily notes",
    "Write today's note",
    "Use the calendar",
    "Look back, or plan ahead",
    "Find and print your notes",
    "On more than one device",
    "Keep the notes file small"
   ],
   "text": "Turn on daily notes A daily note is a few lines about a day, kept beside your tasks: what happened, what you decided, what to remember. Daily notes are off until you turn them on, on each device where you want them. Open Settings › General . Under Daily Notes , turn on Show the calendar and daily notes . A month calendar appears at the top of the sidebar, and today's note appears in Today. Note: the switch only shows or hides the notes on this device. Your other devices keep syncing the notes either way, so they're all there when you turn it on. Write today's note Today's Daily Note sits in Today, between your calendar events and your tasks. Mac and PC Click Add a line… in the Daily Note. Type a line. Press Return to start the next bullet. Click anywhere outside the note when you're done. It's saved as you type. iPhone and iPad Tap Add a line… in the Daily Note. Type a line. Tap return to start the next bullet. Tap outside the note when you're done. It's saved as you type. Each line is a bullet. Bold, italic and links work as in a task's notes: **bold** , *italic* , and [label](https://…) or just an address. To change the note, click or tap it anywhere but on a link. Tip: empty bullets are dropped when the note is saved, and a note you clear is removed. The calendar in the sidebar, and today’s note in Today. Use the calendar The calendar is at the top of the sidebar, and on iPhone at the top of your lists. Today is filled in, past days are dimmed, and the day you're looking at has a ring. A blue dot under a day means it has a note. A grey dot under a later day means it has scheduled tasks. ‹ and › show other months. Click or tap the month's name to come back to this month. The arrow before the month's name folds the calendar away, and opens it again. Each device remembers. With a keyboard, the arrow keys move between days. On an iPhone, the calendar sits at the top of the lists. Look back, or plan ahead Click or tap a day in the calendar to open it. ‹ Today above its title takes you back (on iPhone, ‹ Lists ). A past day shows its note, then Completed that day : the tasks you completed or canceled that day, grouped by project in the order the projects have in the sidebar, then by priority. A completed task opens without being reopened, so you can still change it. A later day shows its calendar events, its note and the tasks scheduled for it. Write the note ahead of time, if you like. A task you add there starts on that day. Find and print your notes While daily notes are on, Quick Find searches your notes too, after your tasks: each match shows as \"Daily note\" with its day and the line that matched. Choose one to open its day. Printing Today, or a day's view, includes its note. See Printing . On more than one device Each gist keeps its own notes, encrypted with its passphrase, in a file of their own beside your tasks. They sync about two seconds after you stop typing, like your tasks. Note: if the same day's note is changed on two devices before they sync, the later change is kept, and the other device says that its change was replaced. Keep the notes file small Your notes have their own 5 MB, about ten years of everyday notes. From 4.5 MB, the sidebar warns you, and the size in Settings becomes a warning too. To make room: Open Settings › Your data . Under Daily Notes , set Archive notes older than a number of days (365 unless you change it). Click Archive Notes… , check the count, and confirm. My Tasks saves those notes to a Markdown file, a heading for each day with its bullets, and then removes them from every device. Note: the archive file isn't encrypted, and it can't be read back into My Tasks. Keep it somewhere safe. A note written ahead is never archived until its day has passed."
  },
  {
   "title": "Repeating tasks and projects",
   "url": "/guide/repeating/",
   "section": "Features",
   "summary": "Set a task or a whole project to repeat, and My Tasks makes a fresh copy each time it comes round.",
   "headings": [
    "Make a task or project repeat",
    "Templates and copies",
    "When copies appear",
    "Work ahead",
    "Change, pause or stop a repeat",
    "Bring repeats in from another app"
   ],
   "text": "Make a task or project repeat A task or a whole project can repeat: a weekly review, a monthly bill, a trip you pack for every year. You set it up once, and My Tasks makes a fresh copy each time it comes round. Mac and PC Right-click the task and choose Repeat… . For a project, right-click it in the sidebar, or click ⋯ after its title, and choose Repeat… . Choose how often: daily , weekly (on the days you pick), monthly (on a date such as the 16th or the last day, or a day such as the 2nd Tuesday), yearly , or after completion (a set time after you finish the last copy). Set Every , the date of the Next copy, and when it Ends : never, after a number of times, or on a date. Optional: tick Add deadlines to give each copy a deadline, and have it start some days earlier. Click OK . iPhone and iPad Open the task, tap ⋯ and choose Repeat… . For a project, open it, tap ⋯ after its title and choose Repeat… . Choose Regularly or After Completion at the top, then how often and when it starts and ends. Tap ✓ . Tip: with typing details in a title turned on, type \"every mon\" or \"every! 2 weeks\" in a new task's title. The Repeat dialog. Templates and copies What you set to repeat becomes its template : the pattern each copy is made from. A repeating task shows a blue repeat icon and the date of its next copy. A repeating project shows a repeat icon in the sidebar. Its page says \"You're editing the template of a repeating project\", with its rule and next dates under the title: click them to change the rule. Each copy is an ordinary task or project that you work on and check off as usual. A task's copy has a small grey repeat icon. A project's copy is the whole project: its notes, tags and area, its headings, and its tasks with their checklists, all open. In a copy, Show Repeating Task or Show Repeating Project takes you to its template. Note: a repeating project's template keeps no dates on its tasks, since those belong to each copy. Its tasks show only on its page, never in Today, Unscheduled, search or the counts. When copies appear Copies are made when you open My Tasks, at midnight, and when you come back to it, so each one is there on its day. If My Tasks wasn't opened for several of the dates, one copy is made, for the latest, so a week away doesn't fill Today. A repeat after completion waits: its next copy comes only once you've finished the last one. A task's copy appears in Today. A project's copy appears in the sidebar; its tasks are listed in Unscheduled until you give them dates. Scheduled shows what's coming: a repeating task on its next date, and a repeating project on its next copy's date, with how many tasks it has. Copies are shared across your devices: two devices making the same copy end up with one. Work ahead A repeating task: check off the template itself. Its next copy is made and completed now, and the template moves on to the date after. Complete › Mark as Canceled skips the next copy the same way. A repeating project: choose Complete Project on the template. Its next copy is made now and completed, with its tasks completed or canceled as you choose. A task in a project's template: checking it off, or giving it a date, asks Create Copy Now? Create Copy makes the next copy at once and makes your change on that copy's task. One Undo takes it all back. Change, pause or stop a repeat Right-click a repeating task, or a repeating project's template, and choose Repeat (on iPhone and iPad, open it and tap ⋯ ): Edit Rule… changes the schedule. Show Previous Copy goes to the latest copy. Create Next Copy makes the next copy now, on its day, and moves the template on. Pause stops making copies for a while; Resume starts again, making any copy that has come due. Stop… ends the repeat, after asking. The template and its copies become ordinary tasks or projects. A repeating project's banner has Show Previous Copy and Create Next Copy too. Note: completing a project, or archiving a heading, stops the repeating tasks in it, after saying so. Duplicating a template or a copy gives an ordinary task or project. Deleting a project's template removes its future copies; copies already made stay. When a repeat ends, its template goes to Completed. Bring repeats in from another app Import… brings in repeating tasks and projects from a CSV file, through its repeat columns, and the script for Things 3 writes them for you. A repeating project always comes in as a new project, its template, and today's copy is made as it comes in if it's due. The columns and an example are on Import from other apps ."
  },
  {
   "title": "Reminders",
   "url": "/guide/reminders/",
   "section": "Features",
   "summary": "Be alerted at a set time on your iPhone, iPad, Mac and Apple Watch, through Apple Reminders.",
   "headings": [
    "How reminders work",
    "Set a reminder",
    "When it rings",
    "Tick it off in Reminders",
    "Reminders from another app"
   ],
   "text": "How reminders work A task can have a reminder: a date and time at which you're alerted. My Tasks can't send alerts itself, so reminders ring through Apple Reminders: the calendar helper on your Mac adds each one to a Reminders list, and Apple Reminders alerts you on your iPhone, iPad, Mac and Apple Watch. Note: it's Mac only for now: you need a Mac running the helper, set up with a Reminders list. Until then, tasks have no Reminder field. Setting up the helper is in Calendar events ; its last question is the Reminders list. Set a reminder Mac and PC Open the task, and click the bell at the lower left of the card. Or right-click the task and choose Reminder… , or select it and press Cmd Shift R ( R in a browser tab). Type a date and time, such as \"tomorrow 9am\", \"fri 2:30pm\" or \"in 30 minutes\", and press Return . Or choose Later Today , Tomorrow or On the start date , or pick a day in the calendar and set the Time . iPhone and iPad Tap the task to open it, then tap the bell . Or tap ⋯ and choose Reminder… . Type a date and time, such as \"tomorrow 9am\", and tap return . Or tap Later Today, Tomorrow or On the start date, or pick a day and set the Time. The card shows the reminder as a blue chip with a bell, and the task's row shows a bell with the time. Clear Reminder , in the same picker, removes it. A date alone means 9:00 AM, and a time alone, such as \"9pm\", means today. With several tasks selected, Reminder… sets the same reminder on all of them. A new task's card has the same bell, after Tags. On a repeating task you set only a time, and each copy reminds at that time on its own day. Tip: with typing details in a title turned on, type \"tomorrow 9am\" or \"at 3pm\" in the title. A repeating task’s reminder, at 8:00 AM on each copy’s day. When it rings A new or changed reminder reaches Apple Reminders at the helper's next reading: up to its interval later (5 to 60 minutes, 15 unless you changed it), and only while your Mac is awake. A reminder set for a few minutes from now can be late. To have a reminder ring as an alarm, mark it Urgent in Reminders. My Tasks leaves it as you set it. Changing a task's title or reminder changes its reminder. Completing the task completes it; canceling, trashing or deleting the task, or clearing its reminder, removes it. Tick it off in Reminders Ticking a reminder in Reminders completes its task in My Tasks, at the time you ticked it. It arrives after the helper's next reading and the app's next sync, and the app says Completed in Reminders , with Undo to reopen the task. For a repeating task, the copy for that day is completed. Note: unticking a reminder doesn't reopen its task, and deleting a reminder doesn't complete it. A task you reopen in My Tasks stays open. Reminders from another app Reminders come across when you import from Todoist, or from Things 3 with its script. See Import from other apps ."
  },
  {
   "title": "Calendar events",
   "url": "/guide/calendar-events/",
   "section": "Features",
   "summary": "See your Mac's calendar events beside your tasks, on all your devices, with a small helper on your Mac.",
   "headings": [
    "What you'll see",
    "Set up the helper",
    "Check that it's working",
    "Show or hide events",
    "When to run setup again"
   ],
   "text": "What you'll see My Tasks can show the events from your Mac's calendars beside your tasks, on all your devices. A small helper on your Mac reads the calendars you choose and puts the events in your gist, encrypted with your passphrase like your tasks. In Today, under the title: each of today's events on one line, with its time or a bar in its calendar's colour. In Scheduled, above each of the next seven days' tasks, then by day for the rest of this month and each month after it. A repeating event is listed once, with how many times it occurs. In a later day's view, opened from the sidebar's calendar when daily notes are on. Events are read-only. Click or tap one to see its time, place, link, attendees and notes. Note: the helper runs only on a Mac, and without it no events show. Google and Outlook calendars you've added to the Mac's Calendar app come through like any other. The same helper adds your tasks' reminders to Apple Reminders. Today’s events above its tasks. Set up the helper You need your Mac, the GitHub token and passphrase you use for My Tasks, and about ten minutes. Open Terminal (in Applications › Utilities). Paste these three lines and press Return . They make a folder for the helper in your home folder, download its two files there (read calendar_sync.py and reminders.py on GitHub), and install the one package it needs for the encryption, for your user only (no admin rights needed). mkdir -p ~/MyTasksHelper && cd ~/MyTasksHelper curl -fsSLO https://raw.githubusercontent.com/CyberAdvisor/MyTasks/main/helper/calendar_sync.py -O https://raw.githubusercontent.com/CyberAdvisor/MyTasks/main/helper/reminders.py python3 -m pip install --user cryptography If your Mac offers to install the command line developer tools, install them (they include Python) and paste the lines again. Run the setup: python3 calendar_sync.py setup Answer its questions, in this order: your token; the passphrase of each of your gists, asked for by the gist's name ( Return skips one; a passphrase you've already typed is tried on the next gists first); the calendars to show in each gist ( Return for all, or 0 for none); how many months ahead besides this one, for all gists (1 to 6; Return for 4); the Reminders list for your tasks' reminders: a number for one of your lists, Return for a list named My Tasks (made if you don't have one), or 0 to leave reminders off. If macOS asks whether Terminal may access your calendars or your reminders, click Allow . Your token and passphrases are kept in your Mac's Keychain. At the end, setup prints a start line: copy it. Open Shortcuts , create a new shortcut named My Tasks Calendar , add the Run Shell Script action, and paste the start line into it. The line ends in --every 15 : the helper reads your calendars every 15 minutes (5 to 60) and writes only when something changed. Run the shortcut. The first time, macOS asks whether Shortcuts may access your calendars and, with a Reminders list chosen, your reminders: click Allow each time. The helper then keeps running in the background. Tip: so the helper starts again after your Mac restarts, add an automation in Shortcuts: Automation › Time of Day , daily, running My Tasks Calendar. Running it while the helper is already running just replaces it. The same three lines also update a helper you already have. Check that it's working Within a few minutes the events appear: allow up to the helper's interval after setup, plus the app's next sync. Settings › Calendar and reminders , under Calendar Events , says when the helper last wrote the events. Until it first writes to a gist, it says only \"Calendar events and reminders need the My Tasks helper on a Mac.\" Settings › Sync and gists shows Calendar helper last updated beside the last sync. The helper writes only when something changed, so on a quiet calendar that time can be days old while it's running. On the Mac, in Terminal, cd ~/MyTasksHelper && python3 calendar_sync.py status says whether it's running and when it last wrote. python3 calendar_sync.py stop stops it. Show or hide events Open Settings › Calendar and reminders . Under Calendar Events , turn Show calendar events in Today and Scheduled off or on. The switch is for the open gist, and the same on all your devices. To change which calendars a gist shows, run the helper's setup again. When to run setup again Run python3 calendar_sync.py setup again, in the helper's folder, if you change a gist's passphrase in My Tasks, add a gist, or want different calendars or a different Reminders list. Until you do, the helper doesn't write to a gist whose passphrase changed, and that gist's Settings › Calendar and reminders says so; your other gists keep getting events."
  },
  {
   "title": "Typing details in a title",
   "url": "/guide/title-words/",
   "section": "Features",
   "summary": "Type a date, priority, tag or project in a task's title, as you'd say it, and My Tasks sets it for you.",
   "headings": [
    "Turn it on",
    "What you can type",
    "See what it will read",
    "When it's read",
    "What stays in the title"
   ],
   "text": "Turn it on Type a task's details in its title, as you'd say them: \"Call the dentist tomorrow 9am p1 #errand\". My Tasks takes out the words it understands and sets them for you. It's off until you turn it on, on each device where you want it. Open Settings › General . Under Task Titles , turn on Read dates and details from task titles . What you can type A start date: \"today\", \"tomorrow\", a weekday (\"fri\", \"next friday\"), \"next week\", \"in 3 days\", a month and day (\"jan 12\"), or a date in numbers with its year (\"1/12/27\"). A deadline: \"by\" or \"due\" before a date: \"by fri\", \"due jan 12\". A reminder, once reminders are set up: \"at 9am\", \"tomorrow 9am\", \"in 30 minutes\". A time alone is for the task's start date, or today. A repeat: \"every day\", \"every mon\", \"every 15th\", \"every 2nd tue\", or \"every! 2 weeks\" to repeat 2 weeks after you complete it. A priority: p1 to p5. A tag: #errand, or #home/garden for a nested tag. A context: @home. Only tags and contexts you already have are read. A project: a plus sign and its name, \"+Garden\", or a name with spaces in quotes, +\"Kitchen Remodel\". Only open projects count, and while you focus on an area, only its projects. See what it will read As you type, the words that will be read are highlighted, and the line under the title says what they'll set, such as \"Tomorrow · P1 · Errand\", or why a word will stay in the title, such as \"#utilities isn't one of your tags\". Mac and PC To keep a highlighted word as text, click it: it gets a dotted underline. Click it again to have it read after all. iPhone and iPad To keep a highlighted word as text, tap it: it gets a dotted underline. Tap it again to have it read after all. A new task, with the words it will read highlighted. When it's read In a task's card, new or not, when you press Return , leave the title or close the card. Only the words you've just typed are read: words already in the title stay as they are. A task given a +Project moves there when you close the card. A message says what was set, such as \"From the title: Tomorrow · reminder 9:00 AM · P1 · Errand\". Undo takes it all back, the title included. What stays in the title Words in quotes: Plan the \"next week\" party. Short forms that are also everyday words or names, such as \"Tom\", \"sun\", \"sat\", \"wed\" and \"may\". Type \"tomorrow\", \"saturday\" or \"may 4\" instead. A number alone, \"2 weeks\" without \"in\", and a date in numbers without its year. A second date, priority or project: only the first of each kind is read. A start date later than the deadline, and a project name that matches several open projects, or none. The line under the title says why. Note: a repeating task, or a task in a repeating project, takes only a time, a priority, tags and a context from its title. Titles are read in English only, and only as you type: imported tasks keep their titles as they are."
  },
  {
   "title": "Keyboard shortcuts",
   "url": "/guide/keyboard/",
   "section": "Features",
   "summary": "Every key, in the installed app and in a browser tab.",
   "headings": [
    "Which keys apply",
    "Add and find",
    "Change the selected tasks",
    "Select and open",
    "While editing a task",
    "Get around"
   ],
   "text": "Which keys apply The installed app uses the keys in the first column. In a browser tab, some of those belong to the browser, so the second column applies. On Windows and Linux, use Ctrl for Cmd and Alt for Opt . Tip: press ? in the app (or Cmd ? ) for Keyboard Help, the keys that work where you are right now. Keyboard Shortcuts in the installed app on a Mac. Add and find Action Installed app Browser tab New task Cmd N , Space or Ctrl Space N , Space or Ctrl Space New heading Cmd Shift N Opt H New project Cmd Opt N the same Quick Find (type, then Return to search) Cmd F , or just start typing / or Cmd F Change the selected tasks These act on the open task, or on every selected task. Action Installed app Browser tab Complete Cmd K X Cancel Cmd Opt K Shift X Start Date Cmd S W Deadline Cmd Shift D D Reminder (once reminders are set up) Cmd Shift R R Today, Unscheduled, Deferred Cmd T , Cmd R , Cmd O T , U , F Tags Cmd Shift T # Move Cmd Shift M M Checklist Cmd Shift C C Priority 1 to 5, or clear it Opt 1 to Opt 5 , Opt 0 the same Add or remove a tag (each tag's key is set in Settings › Tags and contexts) Control and the tag's key the same Duplicate Cmd D Opt D Delete (to the Trash) Delete the same Move up or down in the list Cmd ↑ , Cmd ↓ the same Select and open Action Keys Select the task above or below ↑ , ↓ Add the task above or below to the selection Shift ↑ , Shift ↓ Select every task in the list Cmd A Keep just one task selected Esc Open the selected task, or close it Return , Esc While editing a task Action Keys Next or previous field: title, notes, Start Date, Deadline, Priority, Tags, Reminder (once reminders are on), Checklist, Context. Each field's picker opens as Tab reaches it; Tab again closes it and opens the next. Tab , Shift Tab Open a field's picker Space or ↓ Move between a picker's options, then choose (focus goes back to the field) ↑ ↓ , then Return Close a picker without choosing Esc In the title or on a field's button: save and close the task Return From anywhere in the task: save and close it Cmd Return ( Ctrl Return outside the Mac), or Esc Move the checklist item you're typing in up or down Cmd ↑ , Cmd ↓ (or Opt ) A new line in the notes; the next checklist item, or the next bullet in a daily note Return Get around Action Installed app Browser tab Go to Inbox, Today, Scheduled, Unscheduled, Deferred, Completed, Trash Opt Cmd 1 to Opt Cmd 7 G then I , T , S , U , D or C (no key for Trash) Change how Today is grouped Cmd G G G Show or hide the sidebar Cmd / the same Move between Settings' categories (Mac and iPad) ↑ , ↓ the same Move between days in the sidebar's calendar arrow keys the same Print Cmd P the same Undo, Redo Cmd Z , Shift Cmd Z the same Keyboard Help ? the same Note: in a browser tab the single-letter keys work only when you're not typing in a field. Filtering a list by a tag has no key: use the bar under the list's title."
  },
  {
   "title": "Printing",
   "url": "/guide/printing/",
   "section": "Features",
   "summary": "Print any list, project, area or saved search as you see it, or save it as a PDF.",
   "headings": [
    "Print a list",
    "What's printed",
    "On iPhone and iPad"
   ],
   "text": "Print a list You can print any list, project, area or saved search, as you see it on screen. Open the list, project, area or saved search. Click ⋯ after its title and choose Print… , or press Cmd P ( Ctrl P on Windows). Choose your printer, or Save as PDF, in the print dialog. You can also right-click a project, area or saved search in the sidebar and choose Print… . What's printed The page prints as you see it: its grouping, the tag you've filtered by, and sections you've folded. Completed tasks you've hidden in Today stay hidden. A \"Printed\" line with the date follows the title, on paper only. The sidebar, toolbars, menus and Today's calendar events are left off, and every page is black on white. The list runs its full length, and no task is split across two pages. The daily note of Today or a day's view is printed with it. Tip: to print just what you need, filter by a tag, or choose a grouping in Today, before you print. On iPhone and iPad The installed app on iPhone and iPad can't print: Safari doesn't let it. Choosing Print… there says so. To print from an iPhone or iPad, open mytasks.fyi/app in Safari, connect it to your gist, and print from there. Or print from My Tasks on a Mac or PC."
  },
  {
   "title": "Appearance and Settings",
   "url": "/guide/appearance-and-settings/",
   "section": "Features",
   "summary": "Choose light or dark, find your way around Settings, and see which settings each device keeps for itself.",
   "headings": [
    "Open Settings",
    "Choose light or dark",
    "What's in each category",
    "On this device, or everywhere"
   ],
   "text": "Open Settings Mac and PC Click the gear at the bottom of the sidebar. The categories are listed on the left: click one, or move through them with ↑ and ↓ . iPhone and iPad Tap the gear at the bottom of the sidebar (on iPhone, at the bottom of your lists). On iPad the categories are listed on the left; on iPhone, tap one to open it and ‹ Settings to come back. Choose light or dark Open Settings › General . Under Appearance , choose a Theme : System follows your device's light or dark setting, or choose Light or Dark . Each device keeps its own choice. Tip: to make more room for your tasks, drag the sidebar's right edge, or hide the sidebar with Cmd / . See Areas, projects and headings . What's in each category Category What's there General Appearance ; Task Titles , to type details in a title ; Daily Notes , to turn on the calendar and daily notes . Sync and gists Sync : your gists, with Add Gist…; when this device last synced; what's in your gist; Sync Now, Change Token, Change Passphrase and Disconnect. Your data Backup , Archive , the Daily Notes file with Archive Notes…, and Import From Other Apps . Lists and priorities Completed Items (when completed tasks move to Completed), Unscheduled (tasks shown per project), Priority Settings ( labels, colours and the automatic rules ) and Sequential Projects . Tags and contexts Tags , with their shortcut keys and nesting, and Contexts . See Tags and contexts . Calendar and reminders Calendar Events : whether the calendar helper is set up, showing or hiding events, and whether reminders are on. About My Tasks Links to the website, this Guide, the book, the risks and limitations, Privacy, Security, and r/mytasksfyi for help. In this Guide, \"Settings › Your data\" means that category, and the name after it, such as Backup , a section on its page. Settings › General. On this device, or everywhere Most settings belong to your gist: they're the same on all your devices, and for everyone who shares the gist. A few are for this device only, so each device can have its own: Appearance; Task Titles' Read dates and details from task titles ; Daily Notes' Show the calendar and daily notes , and whether the calendar is folded; the sidebar's width, and whether it's hidden; the area you're focused on. Note: with more than one gist connected, the settings that belong to a gist are kept for each gist on its own."
  },
  {
   "title": "Syncing your devices",
   "url": "/guide/syncing/",
   "section": "Your data",
   "summary": "How your devices stay in step through your gist, offline or online, and what happens when two change the same task.",
   "headings": [
    "How syncing works",
    "Working offline",
    "Changing the same task on two devices",
    "When a change is replaced",
    "Sync settings",
    "A device that's been away"
   ],
   "text": "How syncing works Each device keeps its own copy of your tasks and syncs it with your gist on GitHub: a couple of seconds after every change, when you open or come back to My Tasks, when the network returns, and every 15 minutes while it's on screen. Your tasks are encrypted with your passphrase before they leave the device. The bottom of the sidebar shows when this device last synced, such as Synced 7:40 AM . Click or tap it to sync now. (On iPhone it's at the bottom of your lists.) Tip: before you switch to another device, let this one sync: the sidebar shows Synced with the time. Working offline You can keep working with no connection. Every change is saved on the device, and the sidebar says Offline — changes saved on this device , or how many changes are waiting, such as Offline · 3 changes not synced . They sync as soon as GitHub can be reached. Until then they're only on this device. Changing the same task on two devices Changes to different tasks on different devices are all kept, and so are changes to different parts of the same task: whether it's done, its title, its notes, its dates, its priority, its context, its tags, and where it is. Projects work the same way. For example, John completes \"Buy milk\" at 9:00 while his phone is offline, and Jane adds a note to the same task at 10:00. When John's phone syncs again, the task is completed and has Jane's note, on both phones. When the same part of a task is changed on two devices before they've synced, the later change is kept, judged by each device's clock, and the earlier one is lost. A task deleted on one device and changed on another goes by whichever happened later. A day's daily note works the same way, the whole note at a time. Note: keep your devices' clocks set automatically, so \"later\" means later. When a change is replaced The device whose change was replaced shows a notice after it syncs, such as \"1 of your changes was replaced by a later change from another device\". It lists each task, project or daily note and what was replaced (completed, title, notes, dates, priority, context, tags, checklist or place), or that it was deleted on another device. Click or tap a title in the notice to open it, and redo anything you need. Click OK to close the notice. The replaced change isn't kept anywhere. There's no notice when both devices made the same change, such as both completing a task, or for a priority My Tasks set by itself. Undo can also refuse a step with \"Can't undo: changed on another device\", when another device has changed that task since. Sync settings Open Settings › Sync and gists . Under Sync you'll find: Your Gists , with Add Gist… (see Several gists ); when this device last synced and, with the calendar helper, when it last updated your gist; In your gist : how many tasks and projects are open, completed, in the Trash and deleted, and the file's size against its 5 MB; Sync Now , Change Token , Change Passphrase and Disconnect This Device ( Disconnect This Gist with more than one gist connected). Disconnect removes this device's copy, token and key, and keeps your gist on GitHub. Settings › Sync and gists. A device that's been away A device that hasn't synced for over 170 days, such as an old iPad in a drawer, waits instead of syncing: the sidebar says Not synced since and the date, with Fix . Settings › Sync and gists explains, and offers Save Backup and then Replace With Gist , which replaces this device's tasks and daily notes with the ones in your gist. This keeps tasks deleted long ago on your other devices from coming back."
  },
  {
   "title": "Sharing with someone you trust",
   "url": "/guide/sharing/",
   "section": "Your data",
   "summary": "Share one set of tasks with a partner or household, and stop sharing when you need to.",
   "headings": [
    "Who it's for",
    "Set it up",
    "Working together",
    "Stop sharing"
   ],
   "text": "Who it's for People who trust each other, such as a couple or a household, can share one set of tasks. You all use the same gist, token and passphrase, so everyone can see and change everything. Note: it isn't made for teams: there are no separate sign-ins, no permissions and no record of who changed what. The more people share a gist, the more likely changes collide, and one person's action, such as Empty Trash, surprises the others. Read Sharing with someone else before you start. Set it up Give each person an area of their own, such as \"Michael\" and \"Jane\", and a shared one for household tasks if you like. On each of their devices, install My Tasks, paste the same token you use, and enter your passphrase (see Add another device ). Each of you focuses on your own area: right-click it in the sidebar and choose Focus on this Area (on iPhone and iPad, open the area and tap ⋯ ). It only changes what you see: the others' tasks are still there. Working together Changes to different tasks, and to different parts of the same task, are all kept. When two of you change the same part before your devices sync, the later change wins, and only the person whose change was replaced sees the notice (see Syncing your devices ). Settings are shared , apart from the few each device keeps (see Appearance and Settings ). So are tags and contexts: renaming or deleting one changes everyone's tasks. Some actions affect everyone: Empty Trash, Delete Immediately, Archive, Archive Notes…, Restore from Backup…, Move Completed Items and Change Passphrase. Agree that only one of you runs them. There's one daily note per day for the gist: you both see and edit it. The 5,000-task limit counts everyone's tasks. If one of you runs the calendar helper on a Mac, its events show for all of you, and every task's reminder goes to that person's Apple Reminders. Stop sharing On GitHub, make a new token (see Your GitHub token and passphrase ). On each of your own devices, open Settings › Sync and gists and choose Change Token . It covers every gist on the device that used the old token. On GitHub, revoke the old token (Settings › Developer settings › Personal access tokens). The other person's devices stop syncing; they keep the tasks they already have until Disconnect This Device is used on them. In Settings › Sync and gists , choose Change Passphrase . Note: earlier versions in the gist's history stay encrypted with the old passphrase: anyone who has the gist's address and that passphrase can still open them."
  },
  {
   "title": "Several gists",
   "url": "/guide/several-gists/",
   "section": "Your data",
   "summary": "Keep separate sets of tasks, such as Work and Personal, and switch between them in one click.",
   "headings": [
    "What a gist is",
    "Add a gist",
    "Switch, rename and remove",
    "What's kept per gist",
    "More than 5,000 tasks"
   ],
   "text": "What a gist is Your GitHub account can hold more than one My Tasks gist, each a separate set of tasks, such as Work and Personal. Each has its own tasks, projects, areas, tags, settings and daily notes, its own passphrase, and a name and colour. A device can connect to several of them and keeps its own copy of each. One is open at a time, and only the open one syncs. Add a gist Open Settings › Sync and gists and, under Your Gists , choose Add Gist… . It uses your current token; choose Use a different token only for a gist in another GitHub account. Pick one of your other My Tasks gists and enter its passphrase, or create a new gist and choose its passphrase. Use a different passphrase from your other gists. Give it a name (up to 24 characters, different from the device's other gists) and one of six colours. The app then opens it. To have the same gist on another device, choose Add Gist… there and pick it. Add Gist…, when your account has no other gists. Switch, rename and remove Mac and PC With more than one gist connected, a band under the sidebar's header shows the open gist's name in its colour. Click it to switch to another gist, add one, or choose Manage Gists… . iPhone and iPad The band is at the top of your lists on iPhone (in the sidebar on iPad), and each page shows the gist's name under its title. Tap the band to switch. In Settings › Sync and gists › Your Gists , Rename… changes the open gist's name and colour on all your devices, and Switch opens another. Disconnect This Gist removes only the open gist's copy from this device and opens another one; the gist itself stays on GitHub. Removing the last one returns to Setup. What's kept per gist Per gist: its tasks, settings and daily notes, sync, the focused area, Backup, Archive and Import (the file names include the gist's name), the 5,000-task limit, the 170-day rule, and calendar events and reminders. Per device, for all gists: Appearance, Task Titles, Daily Notes' switch, and the sidebar's width and whether it's hidden. Nothing works across gists: search, Today and the other lists show only the open gist, and tasks can't be moved from one gist to another. Note: the calendar helper writes your events to every gist, each with the calendars you chose for it. After adding a gist, run its setup again on your Mac (see Calendar events ). A gist's name is also in its description on GitHub, such as \"My Tasks · Work\", in plain text; its tasks stay encrypted. More than 5,000 tasks Each gist has its own 5,000-task limit, so splitting your tasks into separate gists gives you more room: for example, a gist for a large project or for an area of your life. Since nothing works across gists, split where you rarely need to see both at once."
  },
  {
   "title": "Back up and restore",
   "url": "/guide/backup/",
   "section": "Your data",
   "summary": "Keep your own copy of your tasks, put it back when you need to, and archive what's long done.",
   "headings": [
    "Save a backup",
    "Restore from a backup",
    "Archive old completed tasks",
    "Archive old daily notes"
   ],
   "text": "Save a backup Your gist is where every device's tasks are kept. A backup file is a separate copy that you keep yourself. Mac and PC Open Settings › Your data . Under Backup , click Save Backup . The file goes to your Downloads folder. iPhone and iPad Open Settings › Your data . Under Backup , tap Save Backup , then choose Save to Files in the share sheet. The file holds the open gist's tasks, projects, areas, tags, contexts, saved searches, synced settings and daily notes. Its name has the date, and the gist's name if it has one. Note: the backup file isn't encrypted. Keep it somewhere safe. Settings › Your data. Restore from a backup Open Settings › Your data . Under Backup , choose Restore from Backup… and pick the file. Read the confirmation, which gives the backup's date and what it holds. Click Save Backup First if you want a copy of what you have now, then Restore . Restore replaces all the gist's tasks and daily notes with the file's: on this device, in your gist and, once they sync, on your other devices. Anything created since the backup is deleted. Your theme, token, passphrase and gist connection don't change. Note: Restore can't be undone, and it needs a working sync connection. A backup from another gist replaces this gist's tasks; it doesn't add to them. Archive old completed tasks Archive keeps your gist small by moving old completed tasks into a file. Open Settings › Your data . Under Archive , type a number of days in Archive items completed more than … days ago (90 unless you change it). Click Archive… , check the counts, and confirm. The completed and canceled tasks and projects finished before then are saved to a new CSV file, then removed from My Tasks on every device. A completed project goes with its headings and tasks. If the file isn't saved, nothing is removed. Tip: keep the archive file: Import… can bring its items back. Archive old daily notes Daily notes are archived on their own, to a Markdown file, with Archive Notes… under Daily Notes in the same Settings page. See Daily notes ."
  },
  {
   "title": "Importing your tasks",
   "url": "/guide/importing/",
   "section": "Your data",
   "summary": "Bring tasks in from a CSV file, from Things 3, or straight from Todoist's own export.",
   "headings": [
    "Import a file",
    "Move a project from Todoist",
    "What comes across from Todoist",
    "Todoist limits"
   ],
   "text": "Import a file Import… adds tasks from a file to what you have in the open gist. It never replaces anything. Open Settings › Your data . Under Import From Other Apps , click Import… and choose the file. Check the preview: it says what the file holds, such as \"120 tasks, 8 projects, 3 areas\", and which of your areas and projects it adds to. Click Import . One Undo takes it all back. It reads a CSV file in My Tasks' own format, made by hand or by the script for Things 3, and Todoist's own export files. A file, or several picked together, can be up to 5 MB. The format, a template, a sample and the Things 3 steps are on Import from other apps . Note: areas, projects, headings, tags and contexts with the same name as ones you have are added to. Titles aren't read for dates or details when importing. The preview before anything is imported. Move a project from Todoist In Todoist on the web or the desktop app, open the project, click its ⋯ menu, and choose Import & export › Export to CSV . Untick Use relative dates , so dates are written as dates (\"Nov 26\") and not as \"+1 day\", then click Export . Do this for each project you want. In My Tasks, open Settings › Your data , click Import… under Import From Other Apps , and choose the file, or several of them at once. The preview says it read a Todoist export and names the project each file makes. Click Import . Check the project against Todoist. If anything came across wrong, report it as an issue on GitHub. What comes across from Todoist Each file becomes a project named after the file, with no area: drag it onto an area afterwards. Its description becomes its notes. Sections become headings, and labels in a task's name (\"@phone\") become tags. Priorities p1 to p3 become P1 to P3; p4, Todoist's \"no priority\", becomes none. A task's description becomes its notes, and each comment is added to them with its date. Dates, deadlines, reminders and repeats such as \"every friday\", \"every other week\" and \"every! 3 days\" (counted from completion). A repeat starts at its next date from today. A sub-task becomes a task of its own, under the same heading, with \"Sub-task of:\" and its parent's name in its notes. Todoist limits English only: dates and repeats are read only from a file exported in English. A date My Tasks can't read is left off and kept as text in the task's notes (\"Todoist date: …\"); the preview says how many. Times of day are dropped. A reminder My Tasks can't read, or one set as a time before the due date, is kept as text in the notes. A reminder rings only once reminders are set up. Completed tasks, durations, assignees and section descriptions aren't brought in."
  },
  {
   "title": "How many tasks",
   "url": "/guide/how-many-tasks/",
   "section": "Your data",
   "summary": "Each gist holds up to 5,000 tasks or 5 MB: see where you are, and make room.",
   "headings": [
    "The limits",
    "When you're near the limit",
    "Make room",
    "Go past 5,000 tasks"
   ],
   "text": "The limits Each gist holds up to 5,000 tasks , counting completed tasks and the Trash, in a file of up to 5 MB , whichever comes first. Tasks with long notes or checklists can fill the 5 MB before 5,000 tasks. Daily notes have their own 5 MB beside the tasks'. To see where you are, open Settings › Sync and gists : In your gist counts your tasks and shows the file's size. The daily notes' size is in Settings › Your data , under Daily Notes . When you're near the limit From 4,500 tasks or 4.5 MB, the bottom of the sidebar says how near you are, with Make room , which opens this page. At 5,000 tasks, adding a task says there's no room, and keeps what you typed. Past 5 MB, the gist can't be updated: the sidebar says Sync error — too large , and your changes wait on the device until you make room. A repeating task still makes its next copy, and tasks from your other devices still arrive, even at the limit. Make room Archive old completed tasks: they're saved to a file, then removed (see Back up and restore ). Or empty the Trash, then delete completed tasks you no longer need: in Completed, select them ( Cmd A selects them all), press Delete , then empty the Trash. To keep a record first, save a backup. For the 5 MB, shorten very long notes too. For daily notes, use Archive Notes… (see Daily notes ). Note: deleted items still take a little room until they're cleared, 180 days after deletion. Go past 5,000 tasks The limit is per gist. To go past it, split your tasks into separate gists, for example one for a large project. See Several gists ."
  },
  {
   "title": "Troubleshooting",
   "url": "/guide/troubleshooting/",
   "section": "Troubleshooting",
   "summary": "What each message means, and what to do: sync errors, an expired token, a changed passphrase.",
   "headings": [
    "Sync problems",
    "Other messages",
    "Other problems",
    "Still stuck?"
   ],
   "text": "Sync problems A sync problem shows at the bottom of the sidebar, with Fix , which opens Settings › Sync and gists , where the full message is. You see What to do Offline — changes saved on this device Nothing: your changes are kept and sync when GitHub can be reached again. Offline · 3 changes not synced The same. It counts the changes on this device that your other devices don't have yet; until they sync, they're only here. Sync error — token rejected Token not valid, or it is missing the gist scope. The token has expired or was revoked. Make a new one with only gist ticked, then use Change Token in Settings › Sync and gists (see Your GitHub token and passphrase ). Passphrase changed The passphrase was changed on another device. Click Enter it and type the new one. Sync error — too large Your tasks are too large to upload… Your changes are still on this device and your gist is unchanged. Make room (see How many tasks ), then use Sync Now . This token belongs to a different GitHub account…, or can't reach your My Tasks gist. Make the token in the GitHub account that owns your gist. If the gist was deleted, use Disconnect This Device and set it up again. Sync error — gist not found It may have been deleted on GitHub. Click Recreate Gist to make it again from the tasks on this device. Update needed — reload the app Your tasks were saved by a newer version of My Tasks. Reload the app, or close and reopen it, to update it. Not synced since … This device has been away over 170 days. See A device that's been away . GitHub busy — will retry Nothing: GitHub is limiting requests for a while, and My Tasks tries again by itself. Other messages You see What to do 1 of your changes was replaced by a later change from another device Open each task listed and redo what you need. See When a change is replaced . Can't undo: changed on another device Another device changed that task since. Make the change again by hand. This file isn't a My Tasks backup. Choose a file saved with Save Backup . Nothing was changed. Restore needs a working sync connection. Fix the problem shown in Settings › Sync and gists, or wait until you're online, then restore again. Nothing was changed. Storage is full This device has no room left for My Tasks. Free up space on it, then reload the app. Changes made before are kept. Couldn't save The change you just made hasn't happened. Click Reload and try again. If it keeps happening, report it on GitHub. Update available Click Restart to load the new version. What you're typing is saved first. Other problems A list looks different on iPhone and in Safari. The installed app and Safari keep separate copies. Use the installed app, or connect both to the same gist. No calendar events, or no Reminder field. The helper on your Mac may have stopped, or need its setup run again. See Check that it's working . A shortcut does nothing. In a browser tab, some keys belong to the browser. See Keyboard shortcuts . Printing does nothing on iPhone or iPad. The installed app can't print there. See Printing . Still stuck? Ask in r/mytasksfyi on Reddit, or report a bug on GitHub ."
  }
 ],
 "forward": {
  "before": "/guide/install/#before",
  "install": "/guide/install/",
  "token": "/guide/token-and-passphrase/#token",
  "passphrase": "/guide/token-and-passphrase/#passphrase",
  "another-device": "/guide/another-device/",
  "everyday": "/guide/adding-and-editing/",
  "daily-notes": "/guide/daily-notes/",
  "repeating": "/guide/repeating/",
  "repeat-setup": "/guide/repeating/#set",
  "repeat-templates": "/guide/repeating/#templates",
  "repeat-when": "/guide/repeating/#when",
  "repeat-ahead": "/guide/repeating/#ahead",
  "repeat-menu": "/guide/repeating/#menu",
  "repeat-other": "/guide/repeating/#menu",
  "repeat-import": "/guide/repeating/#import",
  "reminders": "/guide/reminders/",
  "reminders-set": "/guide/reminders/#set",
  "reminders-ring": "/guide/reminders/#ring",
  "calendar": "/guide/calendar-events/",
  "title-words": "/guide/title-words/",
  "keyboard": "/guide/keyboard/",
  "two-devices": "/guide/syncing/#two-devices",
  "sharing": "/guide/sharing/",
  "sharing-setup": "/guide/sharing/#setup",
  "sharing-together": "/guide/sharing/#together",
  "sharing-stop": "/guide/sharing/#stop",
  "several-gists": "/guide/several-gists/",
  "gists-add": "/guide/several-gists/#add",
  "gists-switch": "/guide/several-gists/#switch",
  "gists-what": "/guide/several-gists/#kept",
  "gists-size": "/guide/several-gists/#room",
  "backup": "/guide/backup/",
  "archive": "/guide/backup/#archive",
  "todoist": "/guide/importing/#todoist",
  "todoist-steps": "/guide/importing/#todoist",
  "todoist-what": "/guide/importing/#todoist-what",
  "todoist-limits": "/guide/importing/#todoist-limits",
  "task-limit": "/guide/how-many-tasks/",
  "troubleshooting": "/guide/troubleshooting/"
 }
};
