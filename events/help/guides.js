/* Help Center guides for Table & Task. They load the first time someone opens the Help Center.
   Each guide: t (title), s (one line under the title), ic (icon), keys (extra search words), intro,
   steps [[step title, text, picture]], tips, see (related guide ids).
   Pictures live in help/img and show the demo ministry only (made-up people). Text may use <b>. */
window.ED_HELP = {
  groups: [
    { t: 'Getting Started', ids: ['nav', 'search', 'first'] },
    { t: 'Inside An Event', ids: ['team', 'volunteers', 'guests', 'checkin', 'agenda', 'tasks', 'money', 'prayer', 'share', 'emails', 'testimonies'] },
    { t: 'Your Ministry', ids: ['mine', 'directory', 'board', 'settings', 'install', 'notify'] }
  ],
  guides: {
    nav: {
      t: 'Getting Around', s: 'The four tabs, the top buttons and how records open', ic: 'home', keys: 'tabs menu home navigation sidebar',
      intro: 'Everything lives under four tabs. On a phone they sit at the bottom of the screen; on a computer they are on the left.',
      steps: [
        ['The four tabs', '<b>Home</b> is today at a glance, with <b>My Stuff</b> at the top for everything assigned to you. <b>Events</b> lists every event, coming up and past. <b>People</b> holds your contacts. <b>Ministry</b> holds the board, the budget and your equipment.', 'nav-tabs'],
        ['Home', 'The tiles at the top show upcoming events, tasks due this week and volunteers still needed. Tap any tile to jump to that list. Below it are the next event, what needs attention and the week ahead.', 'nav-home'],
        ['The top buttons', 'The magnifying glass searches the whole app. The gear opens Settings, where this Help Center lives.', 'nav-top'],
        ['Inside an event', 'Open an event and its own tabs run across the top: <b>Overview</b>, <b>Plan</b>, <b>Contacts</b>, <b>Prayer</b> and <b>Money</b>. The arrow at the top left goes back to your events.', 'nav-event'],
        ['Records open as cards', 'Tap a task, a contact or a sign-up and it opens as a card over the screen. Make your changes and tap <b>Save</b>, or <b>Cancel</b> to leave it as it was.', 'nav-sheet']
      ],
      tips: ['Only the parts an event needs show up. You can turn parts on or off any time from the event’s menu (the three dots), under Edit Event.'],
      see: ['search', 'first']
    },
    search: {
      t: 'Search Everything', s: 'Find any person, event, task or song from one box', ic: 'search', keys: 'find look up phone number',
      intro: 'The magnifying glass at the top right of every screen searches the whole ministry at once.',
      steps: [
        ['Open Search', 'Tap the magnifying glass at the top right. On a computer you can also press <b>Ctrl+K</b> (Cmd+K on a Mac) or the <b>/</b> key.', 'search-open'],
        ['Type a few letters', 'Type a name, phone number, event, task, place or song. Results show as you type, grouped into Events, Contacts, Vendors, Equipment, Tasks, Agenda, Schedule, Sign-Ups, Connection Cards, Prayer and Set Lists.', 'search-results'],
        ['Open a result', 'Tap a result and it opens right where it lives. A task opens inside its event, ready to edit. A contact opens their record.', 'search-open-result']
      ],
      tips: ['Phone numbers work with or without dashes. Typing 555 0142 finds (555) 555-0142.', 'Each group shows its first 6 matches. Tap Show All to see the rest.'],
      see: ['nav', 'directory']
    },
    first: {
      t: 'Plan Your First Event', s: 'From New Event to a plan the whole team can see', ic: 'cal', keys: 'new event wizard create start next year annual',
      intro: 'New Event walks you through a few short questions, then builds the event with only the parts it needs.',
      steps: [
        ['Start a new event', 'Go to <b>Events</b> and tap the plus at the top right. Give it a name.', 'first-new'],
        ['Dates, times and place', 'Pick the first and last day. A multi-day event can have different times each day. Add the place and the address, which people use for directions.', 'first-when'],
        ['Pick what it needs', 'Turn on the parts this event will have: volunteers, guests and RSVPs, meals, speakers, worship, vendors, equipment, money and more. You can change these later.', 'first-needs'],
        ['Look it over and create', 'Check the summary and tap <b>Create Event</b>. The event opens on its Overview, with a checklist of what to do next.', 'first-overview']
      ],
      tips: ['For an annual event, open last year’s event and choose <b>Start Next Year</b> from its menu. It keeps the plan and resets the dates, tasks and sign-ups.'],
      see: ['team', 'volunteers', 'agenda']
    },
    team: {
      t: 'Team, Speakers And Worship', s: 'Add people to an event from your contacts', ic: 'users', keys: 'leadership ministry team speaker worship band preacher honorarium',
      intro: 'In an event, the Contacts tab holds everyone working it. Each group has its own list.',
      steps: [
        ['Open Contacts, then Team', 'Inside the event, tap <b>Contacts</b>, then <b>Team</b>. You see Leadership, Ministry Team, Speakers and Worship Team.', 'team-list'],
        ['Add from your contacts', 'Tap <b>Add</b> on a group. The list only shows the right people: Speakers shows your speakers, Worship Team shows your worship team, and Ministry Team shows all your team members. Tick everyone you want and tap <b>Add</b>.', 'team-pick'],
        ['Someone new?', 'Tap <b>New Contact</b> at the bottom of the list. They are saved to People with the right type and added to the event in one step.', ''],
        ['Speaker details', 'Tap a speaker to track their status, travel, lodging, honorarium and who pays it.', 'team-speaker']
      ],
      tips: ['A contact only shows under Speakers if their type is Speaker, and under Worship Team if they are in the Worship group. Change that under People.'],
      see: ['directory', 'money']
    },
    volunteers: {
      t: 'Volunteers And Sign-Ups', s: 'Spots to fill, a sign-up link and the roster', ic: 'heart', keys: 'serve volunteer spot shift meals food signup link qr',
      intro: 'Add each shift people can serve in, share one link, and watch the spots fill.',
      steps: [
        ['Add the shifts', 'In the event, tap <b>Contacts</b>, then <b>Volunteers</b>, then <b>Add Shift</b>. Give each one a day, a time and how many people it needs, like Parking Team, 4 people.', 'vol-list'],
        ['Share the sign-up link', 'The bar at the top has the link and a QR code. Tap <b>Copy</b> to text or email it, or <b>QR</b> to show it on a screen. People sign up with no account.', 'vol-share'],
        ['See who signed up', 'Each spot shows how full it is. Tap <b>Show</b> under a spot to see who is coming, call or text them, or remove someone.', ''],
        ['Keep your volunteers', 'After the event, tap <b>Save To Contacts</b> so everyone who served is in People for next time.', '']
      ],
      tips: ['Meals work the same way: add each meal or dish, and people pick what they will bring.'],
      see: ['guests', 'share']
    },
    guests: {
      t: 'Guests, RSVPs And Check-In', s: 'Who is coming, check-in at the door and follow-up', ic: 'check', keys: 'rsvp attend guest check in door connection card follow up salvation',
      intro: 'Guests RSVP with a link, check in at the door, and anyone who fills out a connection card gets followed up.',
      steps: [
        ['Add the services', 'In the event, tap <b>Contacts</b>, then <b>Guests</b>. Add each night or service people can come to, with how many seats you have.', 'guests-list'],
        ['Check people in', 'On the day, open <b>Check-In</b> and pick the day. Type a name or phone number, tap the person, set how many came, and tap <b>Check In</b>. Someone who is not on the list: tap <b>Add Walk-Up</b>, enter a name and phone, and tick the box only if they want to hear about future events. Or share the Self Check-In link so people check themselves in by phone number.', 'guests-checkin'],
        ['Connection cards', 'Cards people fill out come into <b>Follow-Up</b>. Mark each one Contacted or Connected, and see who prayed for salvation or wants a visit.', 'guests-cards']
      ],
      see: ['volunteers', 'share']
    },
    agenda: {
      t: 'Agenda And Schedule', s: 'Each day’s run of service, and the event timeline', ic: 'list', keys: 'agenda segment run of show schedule day night order of service',
      intro: 'The Schedule is the event’s timeline: load-in, rehearsals, services. The Agenda is the order of service, segment by segment, with who leads each part.',
      steps: [
        ['Open the Agenda', 'In the event, tap <b>Plan</b>, then <b>Schedule</b>. Pick a day at the top. That day’s schedule is first and its agenda is right below. Each day has its own agenda.', 'agenda-days'],
        ['Add segments', 'Tap <b>Add Segment</b>. Give it a name, a start time, how many minutes and who leads it. It goes on the day that is selected.', 'agenda-form'],
        ['Same plan the next night?', 'On an empty day, tap <b>Copy Day 1’s Agenda</b>, then change what is different, like the speaker.', 'agenda-copy'],
        ['The Schedule', 'The top of the same page lists everything happening around the services that day, with who is in charge of each.', 'agenda-schedule']
      ],
      tips: ['Tick a segment as it happens to keep everyone on the same page.', 'Print the agenda from Share And Print. A multi-day event prints one table per day.'],
      see: ['tasks', 'share']
    },
    tasks: {
      t: 'Tasks', s: 'Who does what, and by when', ic: 'check', keys: 'todo to do assign due setup teardown reminder',
      intro: 'Tasks cover everything from planning to teardown. Assign each one, set a due date, and tick it off when it is done.',
      steps: [
        ['See the tasks', 'In the event, tap <b>Plan</b>, then <b>Tasks</b>. Sort by segment (planning, setup, during, teardown) or by area (food, stage, parking).', 'tasks-list'],
        ['Add or change a task', 'Tap <b>Add Task</b>, or tap a task to change it. Assign it to one or more people from your contacts, set the due date and how many people it needs.', 'tasks-form'],
        ['Your own tasks', 'Everything assigned to you, across every event, shows on <b>My Stuff</b>, at the top of Home.', '']
      ],
      see: ['mine', 'agenda']
    },
    money: {
      t: 'Money', s: 'Budget, payments owed, offerings and expenses', ic: 'dollar', keys: 'budget cost vendor pay honorarium offering expense receipt',
      intro: 'The Money tab adds up what the event costs and what came in.',
      steps: [
        ['Summary', 'In the event, tap <b>Money</b>. The summary shows the budget, what is committed, what is paid and what is still owed.', 'money-summary'],
        ['Payments', 'Tap <b>Payments</b> for each vendor and speaker you owe, who pays and when it is due.', ''],
        ['Offerings and expenses', 'Record each offering and each expense with a receipt. They roll up into the summary and the event recap.', '']
      ],
      see: ['team', 'share']
    },
    prayer: {
      t: 'Prayer', s: 'Theme, scripture, declarations and prayer needs', ic: 'heart', keys: 'pray intercession declaration scripture verse answered',
      intro: 'Prayer keeps the event’s theme, scripture, declarations and what the team is interceding for in one place.',
      steps: [
        ['Open Prayer', 'In the event, tap <b>Prayer</b>. Switch between Intercession, Declarations and Scripture.', 'prayer-list'],
        ['Answered prayer', 'When God answers, open the need and write what happened. Answers show on the event recap.', '']
      ],
      tips: ['Mark a need as private and it stays off printed prayer guides.'],
      see: ['share']
    },
    share: {
      t: 'Share And Print', s: 'Sign-up links, QR codes and printable lists', ic: 'share', keys: 'print pdf link qr code roster recap flyer',
      intro: 'The share button at the top of an event has every link people need and every list you might print.',
      steps: [
        ['Open Share And Print', 'Inside an event, tap the share button at the top right.', 'share-page'],
        ['Links and QR codes', 'Each public page has its own link and QR code: the event page, volunteer sign-up, RSVP, self check-in and connection card. No one needs an account.', ''],
        ['Print or send a list', 'Pick a list, like the Volunteer Roster or the Agenda, to print it or send it as text.', '']
      ],
      see: ['volunteers', 'guests']
    },
    mine: {
      t: 'My Stuff', s: 'Everything on your plate, across every event', ic: 'user', keys: 'my tasks assigned me reminders',
      intro: 'My Stuff gathers what is yours: tasks assigned to you, segments you lead, cards to follow up and reminders to send.',
      steps: [
        ['Open My Stuff', 'Tap <b>Home</b>, then <b>My Stuff</b> at the top. If the app doesn’t know which contact is you yet, pick yourself once.', 'mine-page'],
        ['Work through it', 'Tick tasks as you finish them. Tap anything to open it inside its event.', '']
      ],
      see: ['tasks']
    },
    directory: {
      t: 'People And Ministry', s: 'Contacts, equipment and the budget', ic: 'book', keys: 'contacts people vendors import spreadsheet equipment budget type group',
      intro: 'People is the ministry’s address book. Ministry is its storeroom and budget. Events pull people and equipment from here.',
      steps: [
        ['Contacts', 'Tap <b>People</b>. Pick a type at the top, like Team, Speakers, Volunteers or Vendors, or search by name.', 'dir-contacts'],
        ['Add a contact', 'Tap the <b>plus</b> at the top right. Choose their type: Board, Team, Worship, Prayer, Speaker, Guest, Volunteer, Vendor or Other. Board, Team, Worship and Prayer contacts also get a Title and Roles. The type decides where they show up in events.', 'dir-form'],
        ['Equipment', 'Tap <b>Ministry</b>, then <b>Equipment</b>, for everything the ministry owns, how many and where it is stored. Events warn you when two events need more than you have.', 'dir-equipment']
      ],
      tips: ['Have a spreadsheet of contacts? Use Import on the Contacts page to bring them all in at once.'],
      see: ['team', 'search']
    },
    settings: {
      t: 'Settings, Team And Backups', s: 'Your profile, who has access and keeping a copy', ic: 'gear', keys: 'settings invite member password email backup notifications calendar version update dark mode theme appearance undo swipe delete bylaws policy policies import file word pdf',
      intro: 'The gear at the top right opens Settings. It is a short menu; each part opens on its own page.',
      steps: [
        ['The menu', 'Settings is grouped into Profile, Ministry, Help, App and Account. Tap a row to open it.', 'settings-menu'],
        ['Invite your team', 'Open <b>Team And Access</b> and tap <b>Invite</b>. Pick a contact or add someone new, choose <b>Team</b> or <b>Admin</b>, and tick <b>Also A Board Member</b> if they sit on the board. Send the link; it works once, for that person, with the access you chose. Their login and their contact in People are one record.', 'settings-team'],
        ['Keep your bylaws and policies', 'Open <b>Policies And Bylaws</b> and tap <b>Add</b>. Pick the kind, such as Bylaws. Write it from the outline, or tap <b>Import From File</b> to bring in a Word, PDF or text document. The words fill the Text box to check before you save, and the original file is kept for the owner and board members to open.', ''],
        ['Back up your data', 'Open <b>Back Up Your Data</b> and tap <b>Download A Backup</b>. Do it once a month; Home reminds you when it has been a while.', 'settings-backup'],
        ['Version History', 'Shows the version you have and what changed lately. Tap <b>Update App</b> if something looks out of date.', 'settings-version'],
        ['Dark mode', 'Open <b>Appearance</b> and pick Light, Dark or Automatic (follows your phone). It is saved on each phone separately.', ''],
        ['Closing and deleting', 'Every form has an <b>X</b> at the top right, and Cancel or Done at the bottom. <b>Delete</b> always asks first: Cancel on the left, Delete on the right. On a phone you can also slide a row to the left to delete it, and a message with <b>Undo</b> shows for a few seconds.', '']
      ],
      see: ['install']
    },
    install: {
      t: 'Put It On Your Home Screen', s: 'Open it like an app, even with no signal', ic: 'phone', keys: 'install iphone android home screen offline app refresh pull',
      intro: 'Table & Task works in the browser, but it is quicker from your Home Screen.',
      steps: [
        ['iPhone', 'Open the app in Safari. Tap the Share button, then <b>Add to Home Screen</b>, then <b>Add</b>.', ''],
        ['Android', 'Open the app in Chrome. Tap the three dots at the top right, then <b>Add to Home screen</b> or <b>Install app</b>.', ''],
        ['Pull down to update', 'In the Home Screen app, pull down from the top of any page. You will see the Table & Task logo and <b>Updating…</b>, then the newest version and your team’s latest changes load.', ''],
        ['No signal?', 'The app opens with the last copy it saved, so event-day lists still work. Changes wait until you are back online.', '']
      ],
      see: ['settings', 'notify']
    },
    board: {
      t: 'Board Meetings And Minutes', s: 'Schedule a meeting, take votes, record it and lock the minutes', ic: 'book', keys: 'board directors minutes motion vote quorum record recording notes illinois nonprofit not for profit agenda approve lock pdf sign signature signing',
      intro: 'The Board page, under <b>Ministry</b>, is only for the owner and the board members listed there. Nobody else on your account can see it. It follows the Illinois rules for a not-for-profit board; your own bylaws still come first.',
      steps: [
        ['List your board members', 'The owner or an admin does this. Open <b>Ministry</b>, then <b>Board</b>, then <b>Choose</b> beside Board Members, and tick your directors from People. You can also open any contact in <b>People</b> and set the type to Team, then Board. Tap a board member to pick the office, and under <b>Login</b> choose their login so they can open the Board tab. A director without a login is still listed for attendance and votes. Illinois needs at least three directors.', ''],
        ['Check items off as you go', 'Each agenda item has a red checkbox on the left. Tick it when the board finishes that item. It is crossed out in red and stamped with the time. Tick it again to clear it.', ''],
        ['Schedule a meeting', 'On the Board page, tap the <b>plus</b> at the top right. Give it a name, date, time and place, tick the board members you expect, and say how notice was given. It starts with a standard agenda that you can change.', ''],
        ['Build the agenda', 'Tap an item, or <b>Add Item</b>. Each item has a title, a <b>Purpose</b> (why it is on the agenda), a <b>Description</b> for background, and who leads it. Turn on <b>A Decision Is Needed</b> when the board must vote. <b>Share Agenda</b> makes a PDF with your logo to send ahead.', ''],
        ['Start the meeting', 'Tap <b>Start Meeting</b>. Mark who made it: <b>Here</b>, <b>Remote</b> or <b>Absent</b>. The app shows whether you have a quorum. Leave <b>Record this meeting</b> ticked if everyone has agreed, then tap <b>Start Meeting</b>. The date and time go into the minutes and the recording begins.', ''],
        ['Notes, motions and votes', 'Tap an agenda item to type discussion notes. For a decision, type the motion, who moved and who seconded, then tap each director’s vote: <b>Yes</b>, <b>No</b>, <b>Abstain</b> or <b>Recused</b>. <b>Everyone Voted Yes</b> fills them all in. The app says whether it passes. Use <b>Tabled</b> for something put off, and write why in the notes.', ''],
        ['Follow-ups', 'At the bottom of an item, write what happens next, who does it and by when. Open follow-ups show on the Board page until someone marks them done.', ''],
        ['While it records', 'Type notes without stopping the recording. Each agenda item has its own box for bullet notes, and General Notes sits under the agenda. Keep the app open and on screen. <b>Stop And Save</b> keeps the audio with the meeting, and <b>Listen</b> plays it back. Tap a note to hear that moment.', ''],
        ['Adjourn and share', 'Tap <b>Adjourn</b> when you close. <b>Share Minutes</b> makes a PDF with your logo at the top left that you can text or email. Until the board approves them, the minutes are marked as a draft.', ''],
        ['Sign the minutes in the app', 'Nobody prints and signs with a pen. Tap <b>Minutes</b>, then <b>Sign</b>. Pick the board member who is signing, check the date and tap <b>Sign And Lock</b>. The name is written as a signature on the minutes and on the PDF, and the minutes are approved and locked.', ''],
        ['Or approve by a vote at the next meeting', 'If your board approves minutes by vote, at the next meeting, open <b>Approve The Last Meeting’s Minutes</b>, read them, and take the vote. When it passes, tap <b>Approve And Lock</b>. Locked minutes can’t be changed; only the account owner can unlock them to correct a mistake.', ''],
        ['Enter a meeting you already held', 'Tap the <b>plus</b> at the top right and pick the past date. The app asks when it started and ended and who was there. Then fill in the agenda, notes and votes. If you have a recording, tick the consent box under Recording and tap <b>Import Audio</b>. The audio is saved with the meeting so the board can listen later. Files up to 50 MB.', '']
      ],
      tips: ['Notes under each agenda item print as bullet points in the minutes. Put each point on its own line.', 'Illinois law requires everyone’s consent before a private meeting is recorded.', 'Tap <b>Illinois Board Meeting Basics</b> on the Board tab for a plain summary of the rules. It is a guide, not legal advice.'],
      see: ['settings', 'directory']
    },
    notify: {
      t: 'Get Notifications On Your Phone', s: 'Pop-ups for sign-ups, tasks due and events coming up', ic: 'bell', keys: 'notifications push pop-up alert phone badge reminders',
      intro: 'Each phone turns notifications on for itself. They are free and do not need texting turned on.',
      steps: [
        ['iPhone first', 'On iPhone, notifications only work from the Home Screen app. Add it first (see Put It On Your Home Screen), then open Table & Task from your Home Screen.', ''],
        ['Turn them on', 'Go to <b>Settings</b>, then <b>Notifications</b>. Under Phone Notifications, tap <b>Turn On</b>, then <b>Allow</b> when your phone asks.', ''],
        ['Check it works', 'A test pop-up arrives in a few seconds. You can send another any time with <b>Send Me A Test</b>.', ''],
        ['Choose what you get', 'The switches under Texts And Emails (Weekly Summary, My Tasks, New Sign-Ups and the rest) decide which notices come to your phone too.', ''],
        ['The number on the icon', 'The red number on the app icon is how many of your tasks are still open.', ''],
        ['Turn them off', 'Tap <b>Turn Off</b> in the same place. Other phones on your account are not affected.', '']
      ],
      see: ['install', 'settings']
    },
    emails: {
      t: 'Designed Emails', s: 'Pick a design, add photos, and send to the people you choose', ic: 'mail', keys: 'email template bulk newsletter photo collage color font logo qr button send invite reminder thank you',
      intro: 'Emails are sent from an event. Open the event, tap the share button at the top, and scroll to Emails.',
      steps: [
        ['Start an email', 'Tap <b>New Email</b>. The event name, date and place fill in on their own.', ''],
        ['Pick a design', 'Under <b>Simple</b> are everyday emails like Invitation, Reminder and Thank You. Under <b>Designed, With Photo Layouts</b> are magazine-style emails such as Spotlight, Bold Blocks and Gallery.', ''],
        ['Add your photos', 'A designed layout tells you how many photos it needs, and in what order. Tap <b>Add</b> for each one. Every photo is cropped to fit its place. Any photo is allowed.', ''],
        ['Label the sections', 'Designed layouts have sections with a title and a sentence or two. Write them in your own words, or clear a box to leave that piece out.', ''],
        ['Buttons and QR codes', 'Choose what the button says and which page it opens: RSVP, volunteer sign-up, the event page, the testimony page or online giving. Add a second button and they sit side by side. Tick <b>Add A QR Code For Each Button</b> for emails that get printed.', ''],
        ['Change the look', 'Under <b>Look</b> you can hide the logo and change the heading font, the fill color and the text color. <b>Back To Our Colors</b> puts it back.', ''],
        ['Choose who gets it', 'Tap <b>Send To</b> and pick one person, a few, a group or everyone. People who unsubscribed or said no to contact are left out.', ''],
        ['Check it, then send', '<b>Preview</b> shows what people will see. <b>Send Me A Test</b> emails it to you first. <b>Send</b> asks once more before it goes out.', '']
      ],
      tips: ['If a photo will not save, the database needs its newest setup. Whoever set up Table & Task runs schema.sql again.', 'Build Your Own lets you choose the parts, their order, and a collage of up to six photos.'],
      see: ['share', 'testimonies']
    },
    testimonies: {
      t: 'Testimonies', s: 'Gather stories of what God did and share them in an email', ic: 'heart', keys: 'testimony testimonies story stories praise report anonymous share encourage',
      intro: 'Each event has its own page where anyone can share a testimony. No account is needed.',
      steps: [
        ['Find the list', 'Open an event, then <b>Contacts</b>, <b>Guests</b>, <b>Testimonies</b>.', ''],
        ['Send people the link', 'At the top is <b>Share A Testimony</b>. Tap <b>Copy</b> to paste the link into a text, or <b>QR</b> to show a code. In an email, set a button to open <b>Share a testimony page</b>.', ''],
        ['What the person sees', 'They write their story, add their name or tick <b>Keep My Name Private</b>, and choose whether you may share it.', ''],
        ['Review what comes in', 'New testimonies land under <b>New</b>. Tap one to read it, then <b>Approve</b>, <b>Hide</b> or <b>Delete</b>.', ''],
        ['Put them in an email', 'In any email, scroll to <b>Testimonies To Include</b> and tick up to six. They appear as quotes with the name, or Anonymous.', '']
      ],
      tips: ['Only approved testimonies from people who said yes to sharing can go in an email. One shared in confidence stays with the team.'],
      see: ['emails', 'guests']
    },
    checkin: {
      t: 'Check-In At The Door', s: 'Find a guest, confirm their party, or add a walk-up', ic: 'check', keys: 'check in checkin door front welcome table walk up walkup party size rsvp arrive attendance',
      intro: 'Check-In is for the welcome table. It works from the RSVPs people already sent in.',
      steps: [
        ['Open Check-In', 'Open the event, then <b>Contacts</b>, <b>Guests</b>, <b>Check-In</b>.', ''],
        ['Find the guest', 'Type a name or phone number in the search box.', ''],
        ['Confirm the party', 'Tap the guest. Ask how many came with them, change the number with plus and minus if it is different, then tap <b>Check In</b>.', ''],
        ['Someone who did not RSVP', 'Tap <b>Add Walk-Up</b>. Ask for a name and phone number, and whether they would like to hear about future events.', ''],
        ['Let people check themselves in', 'Under Share And Print there is a <b>Self Check-In</b> link and QR code. People enter the phone number they signed up with.', '']
      ],
      tips: ['If the phone number matches someone already in your contacts, the app uses that contact and does not make a second one.'],
      see: ['guests', 'share']
    }
  }
};
