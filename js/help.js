'use strict';
/* Tend: Help Center. Step-by-step guides with pictures, found in Settings and in Search.
   Each guide: t (title), s (one line under the title), intro, steps [[step title, text, picture]], tips, see (related guides).
   Pictures live in help/img and use the built-in example data only. tests/help-shots.js retakes them all. Text may use <b>. */
var HELP = {
  groups: [
    { t: 'Getting Started', ids: ['nav', 'find', 'install'] },
    { t: 'Tasks', ids: ['add', 'done', 'home', 'cal', 'bills'] },
    { t: 'Contacts and Belongings', ids: ['contacts', 'items', 'tie'] },
    { t: 'Household and Settings', ids: ['house', 'remind', 'backup', 'starter', 'settings'] }
  ],
  guides: {
    nav: {
      t: 'Getting Around Tend', s: 'The four tabs and the buttons at the top',
      intro: 'Tend keeps your household’s recurring tasks, the people you call for them and the things they’re for in one place. Everything lives under four tabs.',
      steps: [
        ['The four tabs', '<b>Home</b> is today at a glance. <b>Tasks</b> is your whole list. <b>Calendar</b> shows deadlines by day. <b>Directory</b> holds your contacts and belongings.', 'nav-tabs'],
        ['Home', 'The three numbers at the top count what’s overdue, due now and coming up. Tap one to see that list. Below them are the tasks that need attention, what’s coming up in the next 30 days and what was done lately.', 'nav-home'],
        ['Search and Settings', 'The magnifying glass at the top right of every tab searches all of Tend. On Home, the gear beside it opens Settings, where you’ll find this Help Center.', 'nav-top'],
        ['On a computer', 'Tend opens with the tabs in a panel down the left side, and Settings is at the bottom of that panel. Everything else works the same as on a phone.', 'nav-desk']
      ],
      tips: ['Tap <b>Back</b> at the top left to return to where you were.', 'Tend works with no signal. Changes save on your phone and share with your household when you’re back online.'],
      see: ['find', 'home']
    },
    find: {
      t: 'Search Everything', s: 'Find any task, person or belonging from one box',
      intro: 'Search looks through every task, belonging, contact and help guide at once, including notes, phone numbers, VINs and plates.',
      steps: [
        ['Open Search', 'Tap the magnifying glass at the top right of Home, Tasks, Calendar or Directory. The keyboard comes up right away.', 'nav-top'],
        ['Type what you remember', 'Type a few letters of anything: a task, a name, a phone number, part of a VIN, a plate or a word from a note. Results show as you type, grouped into Tasks, Belongings, Contacts and Help Guides.', 'find'],
        ['Open a result', 'Tap any result to open it. Tap <b>Back</b> to return to your search. If a group has more than five matches, tap <b>Show All</b>.', '']
      ],
      tips: ['Type more than one word to narrow it down. <b>oil pilot</b> finds the oil change for the Pilot.', 'Phone numbers match however you type them, with or without dashes.', 'Each tab still has its own search box for just that list.'],
      see: ['nav', 'items']
    },
    install: {
      t: 'Put Tend on Your Home Screen', s: 'Open it like an app, and pull down to refresh',
      intro: 'Tend runs in your browser, but it works best from your Home Screen. It opens full screen, works with no signal and can send a daily heads-up.',
      steps: [
        ['iPhone', 'Open Tend in <b>Safari</b>. Tap the <b>Share</b> button, then <b>Add to Home Screen</b>, then <b>Add</b>.', ''],
        ['Android', 'Open Tend in <b>Chrome</b>. Tap the <b>⋮</b> menu, then <b>Add to Home screen</b> or <b>Install app</b>.', ''],
        ['Pull down to refresh', 'In the Home Screen app, pull down from the top of any screen and let go when the arrow turns solid. Tend gets the newest list and the newest version of the app.', 'ptr'],
        ['Update App', 'Tend updates itself each time you open it. To check right now, open Settings, then <b>About and Updates</b>, and tap <b>Update App</b>.', 'about']
      ],
      tips: ['A new app icon can take a moment to show. If yours still looks old, remove Tend from the Home Screen and add it again. Your list is safe, because it’s saved with your account.'],
      see: ['remind', 'settings']
    },
    add: {
      t: 'Add a Task', s: 'Name it, say how often, and Tend keeps track',
      intro: 'A task is anything that needs doing again and again, like a furnace filter, a car registration or a checkup. Tend works out when it’s next due.',
      steps: [
        ['Start a new task', 'On the <b>Tasks</b> tab, tap <b>Add</b>.', 'list'],
        ['Name, category and how often', 'Give it a name, pick a category, and choose <b>How Often</b>, like Every 3 months or Yearly. Pick <b>Manual (set each time)</b> for things with no set schedule. You choose the next date each time you finish it.', 'add-top'],
        ['Dates', '<b>First Due Date</b> is when it’s next due. <b>Last Completed</b> is when you last did it, if you know. <b>Can Start Early</b> is how far ahead it can be done, so it shows as due before the deadline.', 'add-dates'],
        ['Contact, belonging and notes', 'Connect the person you call for it and the belonging it’s for, like the car or the dishwasher. Add <b>Steps</b> for a checklist you tick off each time, and <b>Instructions</b> for filter sizes, settings or where things are.', 'add-more'],
        ['Save', 'Tap <b>Save</b> at the top right. The task shows on Tasks, on the Calendar and on Home when it’s due.', '']
      ],
      tips: ['Not sure where to start? <b>Suggested Tasks</b> in Settings has lists of things people often forget.', 'To stop a task for a while without deleting it, open it, tap Edit and turn it off with <b>Active</b>.'],
      see: ['done', 'tie', 'starter']
    },
    done: {
      t: 'Finish or Snooze a Task', s: 'Tick it off, add a note, or put it off a week',
      intro: 'When you finish a task, Tend logs it and moves it to its next due date.',
      steps: [
        ['Tick it off', 'Tap the circle on the left of any task. It fills in, and Tend shows when it’s next due. Tap <b>Undo</b> on the message at the bottom if you tapped the wrong one.', 'done-tick'],
        ['Swipe instead', 'On a phone, swipe a task to the right to finish it, or to the left to snooze it for a week.', 'done-swipe'],
        ['Add a date or a note', 'Open the task and tap <b>Mark Complete</b>. Change the date if you did it earlier, and add a note like the cost or the part you used. Then tap <b>Save</b>.', 'done-sheet'],
        ['History', 'Each time it’s done shows under <b>History</b> on the task, with who did it and any note. Tap the x on an entry to remove a mistake.', 'done-hist'],
        ['Add to Calendar', 'Tap <b>Add to Calendar</b> on a task to put its next due date in your phone’s calendar, with an alert.', '']
      ],
      tips: ['Overdue tasks can’t be snoozed. Finish them, or change the date with Edit.', 'A task tied to a belonging, like a registration, asks for the new expiration date when you finish it. See <b>Tie a Task to a Belonging</b>.'],
      see: ['tie', 'home']
    },
    home: {
      t: 'Home and What the Colors Mean', s: 'Overdue, Due Now, Upcoming and Needs Date',
      intro: 'Every task has a status, and its color tells you how soon it needs doing.',
      steps: [
        ['The colors', '<b>Red, Overdue:</b> the deadline has passed. <b>Orange, Due Now:</b> it’s inside its Can Start Early window. <b>Green, Upcoming:</b> not due yet. <b>Grey:</b> snoozed, paused or needs a date.', 'home-stats'],
        ['Needs Attention', 'Home lists everything overdue or due now. Tap <b>See All</b> for the full list.', 'nav-home'],
        ['Just mine', 'If your household shares Tend, the Tasks tab has a <b>Mine</b> switch that shows only the tasks given to you.', '']
      ],
      see: ['done', 'cal']
    },
    cal: {
      t: 'The Calendar', s: 'Deadlines by day, a month at a time',
      intro: 'The Calendar shows every deadline, with a colored dot for each one.',
      steps: [
        ['Pick a day', 'Tap a day with a dot to list its tasks underneath. The arrows at the top move a month at a time, and <b>Today</b> jumps back.', 'cal'],
        ['Open a task', 'Tap any task in the list to open it, or tick its circle to finish it.', '']
      ],
      tips: ['On a computer, the month and the day’s list sit side by side, with a chart of the month’s tasks.'],
      see: ['home', 'done']
    },
    bills: {
      t: 'Bills', s: 'Keep track of what’s due each month',
      intro: 'A bill is a task in the <b>Bills & Finance</b> category with an amount.',
      steps: [
        ['Add a bill', 'Add a task, pick <b>Bills & Finance</b> as the category, then fill in the <b>Amount</b> and whether it’s paid by <b>Autopay</b> or by you.', 'bill-form'],
        ['This month’s bills', 'Home shows this month’s bills, what’s paid and what’s left. Tick a bill off when you pay it.', 'bills']
      ],
      tips: ['Autopay bills still show, so you can check the payment went through.'],
      see: ['add', 'done']
    },
    contacts: {
      t: 'Contacts', s: 'The people and places you call',
      intro: 'Keep the doctor, the mechanic, the HVAC company and everyone else you call in one place, linked to the tasks they help with.',
      steps: [
        ['Your contacts', 'Open <b>Directory</b>, then <b>Contacts</b>. Tap <b>Add</b> to save a person or a business.', 'con-list'],
        ['Call, text, email or map', 'Open a contact for one-tap Call, Text, Email and Map buttons. Businesses can also have their hours, an after-hours number, a website and a login or account number.', 'con-detail'],
        ['Linked tasks', 'Each contact lists the tasks they help with. To link one, pick the contact on the task with Edit.', '']
      ],
      see: ['items', 'add']
    },
    items: {
      t: 'Belongings', s: 'Cars, appliances, documents and pets',
      intro: 'Belongings hold the details you go looking for: a VIN, a plate, an expiration date, a model number or a vet.',
      steps: [
        ['Your belongings', 'Open <b>Directory</b>, then <b>Belongings</b>. Tap <b>Add</b> and pick a category. Each category asks for the details that matter for it.', 'item-list'],
        ['A vehicle', 'A vehicle keeps its description, VIN, plate, insurance, mileage, oil and filters, tires and warranty. Tap <b>Copy</b> beside the VIN, plate or policy number to paste it somewhere else.', 'item-vehicle'],
        ['History', 'Each belonging shows a timeline of everything done on it, gathered from its tasks.', 'item-hist'],
        ['Photos', 'Add photos of a label, a receipt or a part number so you have them when you need them.', '']
      ],
      tips: ['Keep passwords and full ID numbers in your phone’s Passwords app, not in Tend.', 'Expiration dates coming up in the next 60 days show on the Belongings list.'],
      see: ['tie', 'contacts']
    },
    tie: {
      t: 'Tie a Task to a Belonging', s: 'Finish a task and its belonging updates itself',
      intro: 'A task can keep a date on its belonging up to date. Renew a registration and the new expiration is saved on the car. Change the oil and the car’s last oil change updates.',
      steps: [
        ['Remind me to renew', 'On a belonging, find a date like <b>Plates Expire</b> and tap <b>Remind me to renew</b>. Tend makes a task that’s due on that date.', 'tie-item'],
        ['Or pick it on a task', 'On a task with a belonging, choose the date in <b>When Done, Update</b>.', ''],
        ['Finish it', 'When you finish a renewal, Tend asks for the new expiration date and saves it on the belonging. For a vehicle you can add the mileage too.', 'tie-done']
      ],
      tips: ['Undo puts back both the task and the belonging.'],
      see: ['items', 'done']
    },
    house: {
      t: 'Share with Your Household', s: 'Everyone sees the same list',
      intro: 'When you sign in, your list is saved online and shared with everyone in your household. A change on one phone shows on the others within seconds.',
      steps: [
        ['Invite someone', 'Open Settings, then <b>Household and Sharing</b>, and tap <b>Invite Someone</b>. Text them the link. It works once and lasts 14 days.', 'house'],
        ['Who can see it', 'Everyone listed can see and change the tasks, contacts, belongings and photos. No one else can. The owner can remove someone.', ''],
        ['Whose job is it', 'On a task, pick who it belongs to under <b>Whose Job</b>. Each person can then switch Tasks to <b>Mine</b>.', '']
      ],
      tips: ['Your profile stays with your account, so signing in on a new phone brings it with you.', 'Appearance settings stay on each phone.'],
      see: ['remind', 'backup']
    },
    remind: {
      t: 'Reminders and Notifications', s: 'Get a heads-up before things are due',
      intro: 'Tend can put tasks in your calendar, and on a phone with Tend on the Home Screen it can send one short heads-up a day.',
      steps: [
        ['Your reminder settings', 'Open Settings, then <b>Reminders and Notifications</b>. Tap <b>Edit</b> to choose how early tasks show as due, which calendar app you use and what time alerts go off.', 'remind'],
        ['Daily heads-up', 'Tap <b>Turn On Daily Heads-Up</b>, allow notifications, and pick a time. Each day you get one note with what’s overdue, due today and coming up this week. Tap <b>Send a Test</b> to try it.', ''],
        ['Add a task to your calendar', 'Open any task and tap <b>Add to Calendar</b>. Your calendar app does the alerting.', '']
      ],
      tips: ['On iPhone, the heads-up only works from the Home Screen app, on iOS 16.4 or newer.'],
      see: ['install', 'house']
    },
    backup: {
      t: 'Backups and Your Data', s: 'Keep a copy you control',
      intro: 'A backup file is a full copy of your list. It’s worth saving one about once a month, and before you change phones.',
      steps: [
        ['Save a backup', 'Open Settings, then <b>Backup and Data</b>, and tap <b>Save a Backup File</b>. Save it to iCloud Drive or Files.', 'backup'],
        ['Restore', 'Tap <b>Restore from a Backup File</b> and pick the file. It replaces the whole list, so Tend asks first.', ''],
        ['Erase', '<b>Erase All Data and Start Over</b> clears everything. In a shared household it clears the list for everyone, so save a backup first.', '']
      ],
      see: ['house', 'settings']
    },
    starter: {
      t: 'Suggested Tasks', s: 'Lists of things people often forget',
      intro: 'Tell Tend what you look after, like a house, cars, kids or pets, and pick from tasks people often forget.',
      steps: [
        ['What do you tend to?', 'Open Settings and tap <b>Suggested Tasks</b>. Pick what applies to you and fill in names, like your cars or your kids’ birthdays.', 'starter'],
        ['Choose your tasks', 'Uncheck anything that doesn’t apply, then tap <b>Add</b>. Tasks already on your list are skipped.', '']
      ],
      see: ['add']
    },
    settings: {
      t: 'Settings and Appearance', s: 'Your profile, colors and more',
      intro: 'Settings is split into sections. Tap one to open it.',
      steps: [
        ['Open Settings', 'On Home, tap the gear at the top right. On a computer, Settings is at the bottom of the left panel.', 'settings'],
        ['Appearance', 'Choose Light, Dark or Automatic, which follows your phone. Pick a color theme. These only change the phone you’re using.', 'look'],
        ['Your profile', 'Your name marks the tasks you finish. Your birthday adds a yearly reminder to celebrate.', ''],
        ['Privacy', 'Open <b>Privacy</b> to read the Privacy Policy, save a copy of your data, or delete your account. Deleting your account removes your sign-in and profile for good. If you’re the only person in your household, its list and photos go too.', '']
      ],
      see: ['remind', 'backup']
    }
  }
};
function HELP_ORDER() { return HELP.groups.reduce(function (a, g) { return a.concat(g.ids); }, []); }
function helpText(x) { return String(x || '').replace(/<[^>]+>/g, ''); }
function helpHay(k) { var g = HELP.guides[k]; return helpText([g.t, g.s, g.intro].concat((g.steps || []).map(function (x) { return x[0] + ' ' + x[1]; }), g.tips || []).join(' ')).toLowerCase(); }
function helpImg(n) { return n ? 'help/img/' + n + '.webp?v=' + APP_VERSION : ''; }
function helpRow(k) {
  var g = HELP.guides[k];
  return '<button class="lrow setrow" data-act="help-guide" data-k="' + k + '"><span class="col"><span class="t">' + esc(g.t) + '</span><span class="s">' + esc(g.s) + '</span></span>' + ic('next', 18, 2.2) + '</button>';
}
function helpResults() {
  var words = findWords(ui.hq);
  var out = HELP.groups.map(function (gr) {
    var ids = gr.ids.filter(function (k) { return !words.length || wordsIn(words, helpHay(k)); });
    return ids.length ? '<div class="section"><h2 style="font-size:15px" class="seth">' + gr.t + '</h2></div><div class="listcard">' + ids.map(helpRow).join('') + '</div>' : '';
  }).join('');
  return out || emptyBox('help', 'No Guides Match', 'Try a shorter word, like task or car.');
}
function scrHelp() {
  return '<header class="head" style="gap:10px"><div class="headrow">' + backBtn() + '</div><h1>Help Center</h1><span class="sub">How-to guides for every part of Tend, with pictures.</span>' +
    searchBox('hq', ui.hq || '', 'Search, like snooze or VIN', 'Search the guides') + '</header><div id="results">' + helpResults() + '</div><div class="pad-b"></div>';
}
function scrHelpGuide() {
  var k = ui.guide, g = HELP.guides[k]; if (!g) { ui.screen = 'help'; return scrHelp(); }
  var steps = g.steps || [], n = steps.length;
  var h = '<header class="head" style="gap:10px"><div class="headrow">' + backBtn() + '</div><h1>' + esc(g.t) + '</h1><span class="sub">' + esc(g.s) + '</span></header>';
  h += '<p class="hintro">' + g.intro + '</p><ol class="hsteps">' + steps.map(function (x, i) {
    return '<li class="hstep' + (x[2] ? '' : ' noimg') + '"><div class="htx"><div class="hnum">' + (n > 1 ? '<span>' + (i + 1) + '</span>' : '') + '<b>' + esc(x[0]) + '</b></div><p>' + x[1] + '</p></div>' +
      (x[2] ? '<button type="button" class="himg" data-act="help-zoom" data-src="' + helpImg(x[2]) + '" aria-label="See the picture for ' + esc(x[0]) + ' full size"><img src="' + helpImg(x[2]) + '" alt="" loading="lazy" decoding="async"></button>' : '') + '</li>';
  }).join('') + '</ol>';
  if ((g.tips || []).length) h += '<div class="card htips"><b>Good to Know</b><ul>' + g.tips.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
  if ((g.see || []).length) h += '<div class="section"><h2 style="font-size:15px" class="seth">Related Guides</h2></div><div class="listcard">' + g.see.filter(function (x) { return HELP.guides[x]; }).map(helpRow).join('') + '</div>';
  return h + '<div class="pad-b"></div>';
}
/* a picture full size, over everything. Tap anywhere or press Escape to close. */
function helpZoom(src) {
  if (!src) return;
  var z = document.createElement('div'); z.className = 'hzoom'; z.setAttribute('role', 'dialog'); z.setAttribute('aria-label', 'Picture. Tap to close.');
  z.innerHTML = '<img src="' + esc(src) + '" alt=""><button type="button" class="iconbtn" aria-label="Close">' + ic('x', 20, 2.4) + '</button>';
  var shut = function () { z.remove(); document.removeEventListener('keydown', key, true); };
  var key = function (e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } };
  z.addEventListener('click', function (e) { e.stopPropagation(); shut(); });
  document.addEventListener('keydown', key, true);
  document.body.appendChild(z); z.querySelector('button').focus();
}
