// PASSWORD SETTING: the SHA-256 hash of the site's password, never the password
// itself. Hash the password in small letters. Changing this asks everyone again.
const PASSWORD_HASH = "0f82c38f8b3010cfe2429e5f02294d7b807f7db5835db2034b7be777d7fe1b05";

// Settings: change the follow-up rules here.
const FOLLOW_UP_WAIT_DAYS = 7;   // days to wait before a follow-up
const MAX_FOLLOW_UPS = 1;        // follow-ups allowed per society
const PROBLEM_STATUSES = ["Contact out of date", "No longer active"]; // these go in the problem list
// These don't mean the rep has contacted the society.
const NOT_CONTACT_STATUSES = ["Other rep contacted", ...PROBLEM_STATUSES];
const CLOSED_STATUSES = ["Replied", "Signed", "Other rep contacted", "No longer active"]; // no messages
const TEMPLATE_FILE_NAME = "my-society-templates.json";
const TEMPLATE_FILE_TYPE = "society-outreach-templates";
const PROGRESS_FILE_NAME = "my-society-progress.json";
const PROGRESS_FILE_TYPE = "society-outreach-progress";
const SHEET_FILE_NAME = "my-society-spreadsheet.csv";
const MAX_NOTE_LENGTH = 2000;    // letters allowed in one society's notes
const UNLOCKED_KEY = "unlockedWith"; // where the hash a rep got in with is saved

// Everything below saves here. It's the browser's own storage, unless that's blocked.
const localStorage = chooseStorage();

// Universities: the short code is used in links, such as ?uni=reading.
const UNIVERSITIES = {
  reading: "University of Reading",
  surrey: "University of Surrey",
  kcl: "King's College London",
  brookes: "Oxford Brookes University",
  nottingham: "University of Nottingham",
  birmingham: "University of Birmingham",
  liverpool: "University of Liverpool",
  leeds: "University of Leeds",
  exeter: "University of Exeter",
  newcastle: "Newcastle University",
  bournemouth: "Bournemouth University",
  ntu: "Nottingham Trent University",
  cardiff: "Cardiff University",
  durham: "Durham University",
  leedsbeckett: "Leeds Beckett University",
  york: "University of York",
  manchester: "University of Manchester",
  bristol: "University of Bristol",
  edinburgh: "University of Edinburgh",
  sheffield: "University of Sheffield",
  warwick: "University of Warwick",
  loughborough: "Loughborough University",
  northumbria: "Northumbria University",
  mmu: "Manchester Metropolitan University",
  cambridge: "University of Cambridge"
};

// Use the browser's storage if it can save. If not, use a copy of anything
// already saved, for this visit only. What was saved isn't changed.
function chooseStorage() {
  const items = new Map();
  try {
    const saved = window.localStorage;
    for (let index = 0; index < saved.length; index += 1) {
      items.set(saved.key(index), saved.getItem(saved.key(index)));
    }
    saved.setItem("test", "1");
    saved.removeItem("test");
    return saved;
  } catch {
    return {
      temporary: true,
      get length() { return items.size; },
      getItem: (key) => items.has(key) ? items.get(key) : null,
      setItem: (key, value) => { items.set(key, String(value)); },
      removeItem: (key) => { items.delete(key); }
    };
  }
}

// Email apps: "subject" is that app's own name for the subject in its links.
// "limit" is the longest link, in characters, that we know is safe to use.
const EMAIL_APPS = {
  gmail: {
    choice: "Gmail",
    button: "Open in Gmail",
    link: "https://mail.google.com/mail/?view=cm&fs=1&to=",
    subject: "su",
    limit: 5000
  },
  "outlook-work": {
    choice: "Outlook (uni or work)",
    button: "Open in Outlook",
    link: "https://outlook.office.com/mail/deeplink/compose?to=",
    subject: "subject",
    limit: 2000
  },
  "outlook-personal": {
    choice: "Outlook (personal)",
    button: "Open in Outlook",
    link: "https://outlook.live.com/mail/0/deeplink/compose?to=",
    subject: "subject",
    limit: 2000
  },
  other: {
    choice: "Other email app",
    button: "Open in email",
    limit: 2000
  }
};

// Contacts a rep can change in "My spreadsheet". "clean" gives the tidied
// version, or null if it isn't valid.
const EDITABLE_CONTACTS = {
  email: {
    label: "Email",
    clean: cleanEmail,
    error: "That isn't a valid email, so it hasn't been saved."
  },
  instagramUrl: {
    label: "Instagram",
    clean: cleanInstagram,
    error: "Use a profile link that starts with https://www.instagram.com/. This hasn't been saved."
  }
};

const list = document.getElementById("society-list");
const statusMessage = document.getElementById("status");
const searchBox = document.getElementById("search");
const categorySelect = document.getElementById("category");
let societies = [];
const yourName = document.getElementById("your-name");
const nameError = document.getElementById("name-error");
const messageDialog = document.getElementById("message-dialog");
const messageTitle = document.getElementById("message-title");
const templateSelect = document.getElementById("template");
const messageText = document.getElementById("message");
let templates = [];
let currentSociety = null;
let copyHelp = ""; // what to do if copying failed, kept for when the rep comes back
const statusFilter = document.getElementById("status-filter");
const statuses = ["Not contacted", "Contacted", "Replied", "Signed", ...NOT_CONTACT_STATUSES];
const copyMessageButton = document.getElementById("copy-message");
const openEmailButton = document.getElementById("open-email");
const emailArea = document.getElementById("email-area");
const changeEmailButton = document.getElementById("change-email");
const emailPicker = document.getElementById("email-picker");
const openInstagramButton = document.getElementById("open-instagram");
const messageNote = document.getElementById("message-note");
const undoButton = document.getElementById("undo-contact");
const templatesDialog = document.getElementById("templates-dialog");
const editTemplatesButton = document.getElementById("edit-templates");
const editTemplateSelect = document.getElementById("edit-template");
const editSubjectArea = document.getElementById("edit-subject-area");
const editSubject = document.getElementById("edit-subject");
const editBody = document.getElementById("edit-body");
const resetTemplateButton = document.getElementById("reset-template");
const templateNote = document.getElementById("template-note");
const downloadTemplatesButton = document.getElementById("download-templates");
const loadTemplatesButton = document.getElementById("load-templates");
const templateFileInput = document.getElementById("template-file");
const savingNote = document.getElementById("save-note");
const passwordPage = document.getElementById("password-page");
const passwordForm = document.getElementById("password-form");
const passwordBox = document.getElementById("password");
const showPassword = document.getElementById("show-password");
const passwordError = document.getElementById("password-error");
const universitySelect = document.getElementById("university");
const universityError = document.getElementById("university-error");
const pageMessage = document.getElementById("page-message");
const welcome = document.getElementById("welcome");
const welcomeTitle = document.getElementById("welcome-title");
const welcomeForm = document.getElementById("welcome-form");
const saveDetailsButton = document.getElementById("save-details");
const cancelDetailsButton = document.getElementById("cancel-details");
const repPage = document.getElementById("rep-page");
const repHeading = document.getElementById("rep-heading");
const changeDetailsButton = document.getElementById("change-details");
const repName = document.getElementById("rep-name");
const totals = document.getElementById("totals");
const shareText = document.getElementById("share-text");
const shareArea = document.getElementById("share-area");
const keepShare = document.getElementById("keep-share");
const keepShareText = document.getElementById("keep-share-text");
const shareWarning = document.getElementById("share-warning");
const backUpButton = document.getElementById("back-up");
const restoreButton = document.getElementById("restore");
const restoreArea = document.getElementById("restore-area");
const restoreWelcomeButton = document.getElementById("restore-welcome");
const progressFileInput = document.getElementById("progress-file");
const switchViewButton = document.getElementById("switch-view");
const backToCardsButton = document.getElementById("back-to-cards");
const spreadsheet = document.getElementById("spreadsheet");
const sheetRows = document.getElementById("sheet-rows");
const showAll = document.getElementById("show-all");
const downloadSheetButton = document.getElementById("download-sheet");
const sheet = document.getElementById("sheet");
const sheetTools = document.getElementById("sheet-tools");
const showAllLabel = document.getElementById("show-all-label");
const sheetNote = document.getElementById("sheet-note");
const problemsArea = document.getElementById("problems-area");
const copyProblemsButton = document.getElementById("copy-problems");
const problemsNote = document.getElementById("problems-note");
let problemsNoteTimer = 0;
const filtersButton = document.getElementById("filters-button");
const moreFilters = document.getElementById("more-filters");

// On phones, the spreadsheet is a list of rows that open. style.css has the
// same sizes, so change both together.
const phoneLayout = matchMedia("(max-width: 640px), (max-width: 1000px) and (max-height: 500px)");
const LAPTOP_ORDER = ["Category", "Status", "First contacted", "Last contacted", "Contacted by", "Email", "Instagram", "Notes"];
const PHONE_ORDER = ["Status", "First contacted", "Last contacted", "Notes", "Instagram", "Email"];
let openSocietyId = "";    // the row that's open on a phone
let originalContacts = {}; // each society's contacts as they are in societies.json
let sheetSocieties = [];   // the societies in the table right now

// Make one piece of the page, such as a heading or paragraph, with text in it.
function makeElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

// Add a list of choices to a dropdown.
function addOptions(select, values) {
  for (const value of values) {
    const option = makeElement("option", value);
    option.value = value;
    select.append(option);
  }
}

// Read all the saved statuses from this browser.
function readTracking() {
  return JSON.parse(localStorage.getItem("tracking") || "{}");
}

// Get one society's status, or the starting status if none is saved.
function getTracking(society) {
  return readTracking()[society.id] || { status: "Not contacted", date: "" };
}

// Write a date as year-month-day.
function formatDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Today's date on this computer.
function today() {
  return formatDate(new Date());
}

// Show a year-month-day date the UK way, such as 29/12/2026.
function ukDate(dateString) {
  return dateString.split("-").reverse().join("/");
}

// Add a number of days to a year-month-day date.
function addDays(dateString, days) {
  const [year, month, day] = dateString.split("-").map(Number);
  return formatDate(new Date(year, month - 1, day + days));
}

// Save a society's new status under its id, with today's date.
// The route, such as "email", is left out when the status is changed by hand.
function saveStatus(society, status, route) {
  const tracking = readTracking();
  tracking[society.id] = { status, date: today(), route };
  localStorage.setItem("tracking", JSON.stringify(tracking));
}

// Change a status by hand, from a card or the table. It isn't recorded as a message.
function changeStatus(society, status) {
  // Saving by hand drops the route, so remember how the society was contacted.
  const { route } = getTracking(society);
  if (route && !readContactRoutes()[society.id]) {
    saveContactRoute(society, route);
  }
  // A "Contacted" set by hand keeps its date in the status, so save the date
  // before one of these replaces it.
  const dates = getContactDates(society);
  if (NOT_CONTACT_STATUSES.includes(status) && dates.length > 0 && !readContacts()[society.id]) {
    saveContactDates(society, dates);
  }
  saveStatus(society, status);
  showProblemsNote("");
  updateTotals();
}

// Read how each society was last contacted, such as "email".
function readContactRoutes() {
  return JSON.parse(localStorage.getItem("contactRoutes") || "{}");
}

// Save how a society was contacted. Blank removes it.
function saveContactRoute(society, route) {
  const routes = readContactRoutes();
  if (route) {
    routes[society.id] = route;
  } else {
    delete routes[society.id];
  }
  localStorage.setItem("contactRoutes", JSON.stringify(routes));
}

// Say how a society was contacted. Blank if we don't know.
function contactedBy(society) {
  const route = readContactRoutes()[society.id] || getTracking(society).route || "";
  return route.charAt(0).toUpperCase() + route.slice(1);
}

// Read the rep's notes. They are saved in this browser only.
function readNotes() {
  return JSON.parse(localStorage.getItem("notes") || "{}");
}

function saveNote(society, text) {
  const notes = readNotes();
  if (text.trim() === "") {
    delete notes[society.id];
  } else {
    notes[society.id] = text;
  }
  localStorage.setItem("notes", JSON.stringify(notes));
}

// Read the contacts the rep has changed. They are saved in this browser only.
function readContactEdits() {
  return JSON.parse(localStorage.getItem("contactEdits") || "{}");
}

function cleanEmail(text) {
  const email = text.trim();
  return email.length <= 254 && /^[a-z0-9][a-z0-9._+-]*@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(email)
    ? email
    : null;
}

// Keep only the profile part of the link, without any tracking on the end.
function cleanInstagram(text) {
  const match = text.trim().match(/^https:\/\/www\.instagram\.com\/([a-z0-9._]{1,30})\/?(?:[?#]\S*)?$/i);
  return match ? `https://www.instagram.com/${match[1]}/` : null;
}

// Use the rep's own contacts where they have changed them.
function applyContactEdits() {
  const edits = readContactEdits();
  for (const society of societies) {
    for (const [field, { clean }] of Object.entries(EDITABLE_CONTACTS)) {
      const edited = edits[society.id]?.[field];
      society[field] = (edited && clean(edited)) || originalContacts[society.id][field];
    }
  }
}

function isEdited(society, field) {
  return society[field] !== originalContacts[society.id][field];
}

// Save one changed contact. Blank goes back to the original.
// Says whether it was saved.
function saveContactEdit(society, field, text) {
  const value = text.trim() === "" ? "" : EDITABLE_CONTACTS[field].clean(text);
  if (value === null) {
    return false;
  }

  const edits = readContactEdits();
  const mine = { ...edits[society.id] };
  if (value === "" || value === originalContacts[society.id][field]) {
    delete mine[field];
  } else {
    mine[field] = value;
  }
  if (Object.keys(mine).length > 0) {
    edits[society.id] = mine;
  } else {
    delete edits[society.id];
  }
  localStorage.setItem("contactEdits", JSON.stringify(edits));
  applyContactEdits();
  return true;
}

function dateText(society) {
  const { date } = getTracking(society);
  return date ? `Last changed: ${ukDate(date)}` : "";
}

// Read the dates each society was contacted, saved in this browser.
function readContacts() {
  return JSON.parse(localStorage.getItem("contacts") || "{}");
}

// Get one society's contact dates, oldest first.
// If it was marked "Contacted" by hand, use that date as the first message.
function getContactDates(society) {
  const saved = readContacts()[society.id];
  if (saved) {
    return saved;
  }
  const { status, date } = getTracking(society);
  return status === "Contacted" ? [date] : [];
}

function wasContactedToday(society) {
  return (readContacts()[society.id] || []).includes(today());
}

// Say when a follow-up is available, or when it was used.
function followUpText(society) {
  const dates = getContactDates(society);
  if (dates.length === 0 || CLOSED_STATUSES.includes(getTracking(society).status)) {
    return "";
  }
  const lastDate = dates[dates.length - 1];
  if (dates.length > MAX_FOLLOW_UPS) {
    return `Follow-up used on ${lastDate}.`;
  }
  return `Follow-up available from ${addDays(lastDate, FOLLOW_UP_WAIT_DAYS)}.`;
}

// Explain why a message isn't allowed. Blank means it is allowed.
function whyBlocked(society, type) {
  const { status } = getTracking(society);
  if (CLOSED_STATUSES.includes(status) && NOT_CONTACT_STATUSES.includes(status)) {
    return `This society is marked "${status}", so you shouldn't message it.`;
  }
  if (CLOSED_STATUSES.includes(status)) {
    return `This society is marked "${status}", so it doesn't need another message.`;
  }

  const dates = getContactDates(society);
  const lastDate = dates[dates.length - 1];

  if (type === "first" && dates.length > 0 && dates[0] !== today()) {
    return `The first message was used on ${dates[0]}.`;
  }

  if (type === "follow-up") {
    const usedToday = dates.length > 1 && lastDate === today();
    if (dates.length === 0) {
      return "Send the first message before a follow-up.";
    }
    if (!usedToday && dates.length > MAX_FOLLOW_UPS) {
      return "This society has had all its follow-ups.";
    }
    if (!usedToday && today() < addDays(lastDate, FOLLOW_UP_WAIT_DAYS)) {
      return "It's too soon for a follow-up.";
    }
  }

  return "";
}

// Read how each society looked before it was contacted, so a click can be undone.
function readUndo() {
  return JSON.parse(localStorage.getItem("undo") || "{}");
}

// Record that a society was contacted today. Using several buttons records it once.
function recordContact(society, route) {
  copyHelp = "";
  if (!wasContactedToday(society)) {
    const contacts = readContacts();
    const undo = readUndo();
    undo[society.id] = {
      dates: contacts[society.id] || null,
      tracking: readTracking()[society.id] || null,
      contactRoute: readContactRoutes()[society.id] || null
    };
    localStorage.setItem("undo", JSON.stringify(undo));

    const dates = getContactDates(society);
    if (!dates.includes(today())) {
      dates.push(today());
    }
    contacts[society.id] = dates;
    localStorage.setItem("contacts", JSON.stringify(contacts));
  }

  saveContactRoute(society, route);

  // If a second button is used the same day, keep the latest route.
  const saved = getTracking(society);
  const routeSavedToday = saved.route && saved.date === today();
  if (saved.status === "Not contacted" || routeSavedToday) {
    saveStatus(society, "Contacted", route);
  }
  showSocieties();
}

// Remove today's contact for a society and put its status back.
function undoContact(society) {
  const undo = readUndo();
  const before = undo[society.id];
  if (!before || !wasContactedToday(society)) {
    return;
  }

  const contacts = readContacts();
  const { status } = getTracking(society);
  if (before.dates) {
    contacts[society.id] = before.dates;
  } else if (NOT_CONTACT_STATUSES.includes(status) && before.tracking?.status === "Contacted") {
    // Keep the date of an earlier contact that was set by hand.
    contacts[society.id] = [before.tracking.date];
  } else {
    delete contacts[society.id];
  }
  localStorage.setItem("contacts", JSON.stringify(contacts));

  // If the status was changed by hand since, such as to "Replied", keep it.
  if (status === "Contacted") {
    const tracking = readTracking();
    if (before.tracking) {
      tracking[society.id] = before.tracking;
    } else {
      delete tracking[society.id];
    }
    localStorage.setItem("tracking", JSON.stringify(tracking));
  }

  saveContactRoute(society, before.contactRoute);
  delete undo[society.id];
  localStorage.setItem("undo", JSON.stringify(undo));
  showSocieties();
}

// Build one spreadsheet row: 13 columns with a tab between each.
function makeRow(society) {
  const { status, date, route } = getTracking(society);
  const notContact = NOT_CONTACT_STATUSES.includes(status);
  // Leave the date off these, so it isn't mistaken for a contact date.
  const statusText = notContact ? status : `${status} ${date}`.trim() + (route ? ` via ${route}` : "");
  return [
    "",                                            // 1
    society.name,                                   // 2
    "",                                             // 3
    society.email,                                  // 4
    "", "", "",                                     // 5 to 7
    status === "Not contacted" || notContact ? "FALSE" : "TRUE",  // 8
    "FALSE", "FALSE", "FALSE",                      // 9 to 11
    statusText,                                     // 12
    ""                                              // 13
  ].join("\t");
}

// Copy without navigator.clipboard, which only works on https pages.
// It selects the text in a hidden box and copies that. Says whether it worked.
function copyFromBox(text) {
  const focused = document.activeElement;
  const box = document.createElement("textarea");
  box.value = text;
  box.readOnly = true; // stops a phone's keyboard popping up
  box.style.cssText = "position: fixed; top: 0; left: 0; width: 1px; height: 1px; padding: 0; opacity: 0; font-size: 16px;";
  // While a window is open, only things inside it can be selected.
  (document.querySelector("dialog[open]") || document.body).append(box);
  box.focus({ preventScroll: true });
  box.setSelectionRange(0, text.length);

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch (error) {
    console.error(error);
  }
  box.remove();
  focused?.focus({ preventScroll: true });
  return copied;
}

// Copy some text, using the hidden box if the usual way is missing or fails.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return copyFromBox(text);
  }
}

// A small label for contacts the rep has changed.
function makeEditedMark() {
  const mark = makeElement("span", "Edited");
  mark.className = "edited-mark";
  return mark;
}

// Put the Instagram and society page links on one line.
function makeLinks(society) {
  const line = makeElement("p", "");
  line.className = "links";
  line.hidden = !society.instagramUrl && !society.pageUrl;

  if (society.instagramUrl) {
    const link = makeElement("a", "Instagram page");
    link.href = society.instagramUrl;
    link.setAttribute("aria-label", `Instagram page: ${society.name}`);
    line.append(link);
    if (isEdited(society, "instagramUrl")) {
      line.append(makeEditedMark());
    }
  }

  if (society.pageUrl) {
    const link = makeElement("a", "Visit society page");
    link.href = society.pageUrl;
    link.setAttribute("aria-label", `Visit society page: ${society.name}`);
    line.append(link);
  }
  return line;
}

// Group some elements together, so they stay in one column of the list.
function makeGroup(className, ...parts) {
  const group = document.createElement("div");
  group.className = className;
  group.append(...parts);
  return group;
}

// Build the list row for one society.
function makeCard(society) {
  const card = document.createElement("article");
  card.className = "society";

  const category = makeElement("p", society.category);
  category.className = "category";

  const noContact = society.email || society.instagramUrl ? "" : "No public contact details listed";
  const contact = makeElement("p", society.email || noContact);
  contact.className = society.email ? "email" : "small";
  if (isEdited(society, "email")) {
    contact.append(" ", makeEditedMark());
  }

  const statusLabel = makeElement("label", "Status");
  statusLabel.className = "read-out-only";
  const statusSelect = document.createElement("select");
  statusSelect.id = `status-${society.id}`;
  statusLabel.htmlFor = statusSelect.id;
  statusSelect.setAttribute("aria-label", `Status for ${society.name}`);
  addOptions(statusSelect, statuses);
  statusSelect.value = getTracking(society).status;

  const changed = makeElement("p", dateText(society));
  changed.className = "small";

  const followUp = makeElement("p", followUpText(society));
  followUp.className = "small";

  statusSelect.addEventListener("change", () => {
    changeStatus(society, statusSelect.value);
    changed.textContent = dateText(society);
    followUp.textContent = followUpText(society);
    copyArea.hidden = statusSelect.value === "Not contacted";
    if (statusFilter.value !== "") {
      showSocieties();
    }
  });

  const button = makeElement("button", "Write message");
  button.id = `write-${society.id}`;
  button.className = "write";
  button.type = "button";
  button.setAttribute("aria-label", `Write message to ${society.name}`);
  button.addEventListener("click", () => openMessage(society));

  const copyButton = makeElement("button", "Copy for spreadsheet");
  copyButton.type = "button";
  copyButton.className = "link";
  copyButton.setAttribute("aria-label", `Copy for spreadsheet: ${society.name}`);

  const copyNote = makeElement("p", "Paste into column A of an empty row");
  copyNote.className = "small";

  const copyResult = makeElement("p", "");
  copyResult.className = "small";
  copyResult.setAttribute("role", "status");

  // The spreadsheet row is only needed once the society has been contacted.
  const copyArea = makeGroup("copy-area", copyButton, copyNote, copyResult);
  copyArea.hidden = statusSelect.value === "Not contacted";

  copyButton.addEventListener("click", async () => {
    const copied = await copyText(makeRow(society));
    copyResult.textContent = copied ? "Copied." : "Sorry, the row could not be copied.";
  });

  card.append(
    makeGroup("name", makeElement("h2", society.name), category),
    makeGroup("contacts", contact, makeLinks(society)),
    makeGroup("status", statusLabel, statusSelect),
    button,
    makeGroup("progress", changed, followUp, copyArea)
  );

  return card;
}

// Get a society's first and last contact dates. Blank if there aren't any.
function firstAndLast(society) {
  const dates = getContactDates(society);
  return { first: dates[0] || "", last: dates[dates.length - 1] || "" };
}

// Save dates a rep has typed in, in the same place as the ones we record.
// Two different dates mean the follow-up has been sent.
function saveContactDates(society, dates) {
  const contacts = readContacts();
  if (dates.length > 0) {
    contacts[society.id] = dates;
  } else {
    delete contacts[society.id];
  }
  localStorage.setItem("contacts", JSON.stringify(contacts));

  // "I didn't send this" would bring back the old dates, so it no longer fits.
  const undo = readUndo();
  delete undo[society.id];
  localStorage.setItem("undo", JSON.stringify(undo));
}

// Change the "first" or "last" date. Gives the reason if it isn't allowed.
function changeContactDate(society, which, date) {
  if (date < "2000-01-01") {
    return "Check the year.";
  }
  if (date > today()) {
    return "Can't be in the future.";
  }

  // If there's only one date, use it for both.
  const { first, last } = { first: date, last: date, ...dropBlanks(firstAndLast(society)), [which]: date };
  if (last < first) {
    return which === "first"
      ? `Can't be after last contacted (${ukDate(last)}).`
      : `Can't be before first contacted (${ukDate(first)}).`;
  }

  saveContactDates(society, first === last ? [first] : [first, last]);
  if (getTracking(society).status === "Not contacted") {
    changeStatus(society, "Contacted");
  }
  return "";
}

function dropBlanks(details) {
  return Object.fromEntries(Object.entries(details).filter(([, value]) => value !== ""));
}

// Clear one date. If the other is different, it's used for both. If not,
// there are no dates left, so "Contacted" goes back to "Not contacted".
function clearContactDate(society, which) {
  const { first, last } = firstAndLast(society);
  if (first !== last) {
    saveContactDates(society, [which === "first" ? last : first]);
    return;
  }
  saveContactDates(society, []);
  if (getTracking(society).status === "Contacted") {
    changeStatus(society, "Not contacted");
    saveContactRoute(society, "");
  }
}

// Make one cell of the table. The label shows beside it on phones.
function makeCell(label) {
  const cell = document.createElement("td");
  cell.setAttribute("role", "cell");
  cell.dataset.label = label;
  return cell;
}

function makeReminder(text) {
  const reminder = makeElement("p", text);
  reminder.className = "reminder";
  return reminder;
}

// Make a cell for changing an email or Instagram link.
function makeContactCell(society, field) {
  const { label, error: errorText } = EDITABLE_CONTACTS[field];
  const cell = makeCell(label);

  const input = document.createElement("input");
  input.type = field === "email" ? "email" : "url";
  input.autocomplete = "off";
  input.setAttribute("aria-label", `${label} for ${society.name}`);

  const error = makeElement("p", "");
  error.id = `${field}-error-${society.id}`;
  error.className = "error";
  error.setAttribute("role", "alert");
  input.setAttribute("aria-describedby", error.id);

  const editedLine = makeElement("p", "Edited ");
  editedLine.className = "edited-line";
  const resetButton = makeElement("button", "Reset");
  resetButton.type = "button";
  resetButton.className = "reset-contact";
  resetButton.setAttribute("aria-label", `Reset ${label} for ${society.name}`);
  editedLine.append(resetButton);

  // Links are too long for the box, so show the account name underneath.
  const account = makeElement("a", "");
  account.className = "account";

  const showSaved = () => {
    input.value = society[field];
    input.title = society[field];
    if (field === "instagramUrl") {
      account.hidden = !society[field];
      account.href = society[field];
      account.textContent = `@${society[field].split("/")[3] || ""}`;
    }
    input.removeAttribute("aria-invalid");
    error.textContent = "";
    editedLine.hidden = !isEdited(society, field);
  };

  input.addEventListener("change", () => {
    if (saveContactEdit(society, field, input.value)) {
      showSaved();
    } else {
      input.setAttribute("aria-invalid", "true");
      error.textContent = errorText;
    }
  });
  resetButton.addEventListener("click", () => {
    saveContactEdit(society, field, "");
    showSaved();
    input.focus();
  });

  cell.append(input, error);
  if (field === "email") {
    cell.append(editedLine, makeReminder("Society addresses only, not personal ones."));
  } else {
    cell.append(account, editedLine);
  }
  showSaved();
  return cell;
}

// Make a cell for changing the "first" or "last" contact date.
// Gives the cell, and a way to show the date again after a change elsewhere.
function makeDateCell(society, which, onSaved) {
  const label = which === "first" ? "First contacted" : "Last contacted";
  const cell = makeCell(label);

  const input = document.createElement("input");
  input.type = "date";
  input.setAttribute("aria-label", `${label} for ${society.name}`);

  const error = makeElement("p", "");
  error.id = `${which}-error-${society.id}`;
  error.className = "error";
  error.setAttribute("role", "alert");
  input.setAttribute("aria-describedby", error.id);

  const clearButton = makeElement("button", "Clear");
  clearButton.type = "button";
  clearButton.className = "reset-contact";
  clearButton.setAttribute("aria-label", `Clear ${label.toLowerCase()} for ${society.name}`);

  const show = () => {
    input.value = firstAndLast(society)[which];
    input.max = today();
    clearButton.hidden = input.value === "";
    error.textContent = "";
  };
  const save = () => {
    const unfinished = input.validity.badInput;
    if (input.value === firstAndLast(society)[which] && !unfinished) {
      return;
    }
    if (input.value === "" && !unfinished) {
      clearContactDate(society, which);
      onSaved();
      return;
    }
    const reason = unfinished ? "Not a full date." : changeContactDate(society, which, input.value);
    if (reason) {
      show();
      error.textContent = `${reason} Not saved.`;
    } else {
      onSaved();
    }
  };

  // While a date is being typed, it's briefly a different date. So wait until
  // the rep leaves the box, unless they picked it with a mouse.
  let typing = false;
  input.addEventListener("focus", () => {
    typing = false;
  });
  input.addEventListener("keydown", (event) => {
    typing = true;
    if (event.key === "Enter") {
      save();
    }
  });
  input.addEventListener("change", () => {
    if (!typing && matchMedia("(pointer: fine)").matches) {
      save();
    }
  });
  input.addEventListener("blur", save);
  clearButton.addEventListener("click", () => {
    clearContactDate(society, which);
    onSaved();
    if (phoneLayout.matches) {
      // Going back to the date box would open the phone's date picker.
      cell.closest("tr").querySelector(".row-toggle").focus({ preventScroll: true });
    } else {
      input.focus();
    }
  });

  cell.append(input, error, clearButton);
  show();
  return { cell, show };
}

// Make the notes box as tall as its text, without moving the page.
function fitNotes(box) {
  const top = scrollY;
  box.style.height = "auto";
  box.style.height = `${box.scrollHeight + box.offsetHeight - box.clientHeight}px`;
  scrollTo(scrollX, top);
}

function makeNotesCell(society, onSaved) {
  const cell = makeCell("Notes");
  const notes = document.createElement("textarea");
  notes.rows = 2;
  notes.maxLength = MAX_NOTE_LENGTH;
  notes.value = readNotes()[society.id] || "";
  notes.setAttribute("aria-label", `Notes for ${society.name}`);
  notes.addEventListener("input", () => {
    saveNote(society, notes.value);
    onSaved();
    if (phoneLayout.matches) {
      fitNotes(notes);
    }
  });
  cell.append(notes, makeReminder("Don't put personal details about committee members here."));
  return cell;
}

// Whether a follow-up can be sent now.
function followUpReady(society) {
  const dates = getContactDates(society);
  return dates.length > 0 && dates.length <= MAX_FOLLOW_UPS && whyBlocked(society, "follow-up") === "";
}

// Make the short version of a row that phones show. Tapping it opens the row.
// Gives the button, and a way to bring it up to date after a change.
function makeRowToggle(society) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "row-toggle";

  const makePart = (className, text = "") => {
    const part = makeElement("span", text);
    part.className = className;
    return part;
  };
  const status = makePart("row-status");
  const arrow = makePart("row-arrow", "▾");
  arrow.setAttribute("aria-hidden", "true");
  const topLine = makePart("row-line");
  topLine.append(makePart("row-name", society.name), status, arrow);

  const date = makePart("row-date");
  const route = makePart("row-route");
  const notes = makePart("row-mark", "Notes");
  const followUp = makePart("row-mark ready", "Follow-up ready");
  const notSaved = makePart("row-mark not-saved", "Not saved");
  const bottomLine = makePart("row-line");
  bottomLine.append(date, route, notes, followUp, notSaved);
  button.append(topLine, bottomLine);

  const update = () => {
    const { last } = firstAndLast(society);
    status.textContent = getTracking(society).status;
    date.textContent = last ? ukDate(last) : "No contact date";
    if (last) {
      const label = makePart("read-out-only", "Last contacted ");
      date.prepend(label);
    }
    route.textContent = contactedBy(society);
    notes.hidden = !readNotes()[society.id];
    followUp.hidden = !followUpReady(society);
  };
  update();
  notSaved.hidden = true;
  button.addEventListener("click", () => toggleRow(society));
  return { button, update };
}

// Show which row is open. A change that wasn't saved is pointed out on the
// closed row, as its message is hidden, until the row has been opened again.
function showOpenRow() {
  sheetSocieties.forEach((society, index) => {
    const row = sheetRows.children[index];
    const open = society.id === openSocietyId;
    const wasOpen = row.classList.contains("open");
    const mark = row.querySelector(".not-saved");
    if (open) {
      row.dataset.seen = mark.hidden ? "" : "yes";
      mark.hidden = true;
    } else if (wasOpen) {
      const hasError = [...row.querySelectorAll(".error")].some((error) => error.textContent !== "");
      mark.hidden = !hasError || row.dataset.seen === "yes";
    }
    row.classList.toggle("open", open);
    row.querySelector(".row-toggle").setAttribute("aria-expanded", String(open));
    if (open && phoneLayout.matches) {
      fitNotes(row.querySelector("textarea"));
    }
  });
}

// Open a row, or close it if it's open. The tapped row stays where it is on
// the screen, even if a row above it closes.
function toggleRow(society) {
  const row = sheetRows.children[sheetSocieties.indexOf(society)];
  const button = row.querySelector(".row-toggle");

  // Leave the box being edited first, so it saves before it's hidden.
  const focused = document.activeElement;
  if (sheetRows.contains(focused) && !focused.classList.contains("row-toggle")) {
    focused.blur();
  }

  const before = button.getBoundingClientRect().top;
  openSocietyId = openSocietyId === society.id ? "" : society.id;
  showOpenRow();
  const barBottom = filtersButton.parentElement.getBoundingClientRect().bottom;
  const after = button.getBoundingClientRect().top;
  scrollBy(0, after - Math.max(before, barBottom + 4));
}

// Put a row's boxes in the right order, so the Tab key follows what's on screen.
function arrangeRow(row) {
  const phone = phoneLayout.matches;
  const cells = [...row.children];
  row.setAttribute("role", phone ? "listitem" : "row");
  for (const cell of cells) {
    const tableRole = cell.tagName === "TH" ? "rowheader" : "cell";
    cell.setAttribute("role", phone ? "none" : tableRole);
  }
  for (const label of phone ? PHONE_ORDER : LAPTOP_ORDER) {
    row.append(cells.find((cell) => cell.dataset.label === label));
  }
}

// Set the spreadsheet up as a list on phones, or a table on bigger screens.
function arrangeSheet() {
  const phone = phoneLayout.matches;
  sheet.setAttribute("role", phone ? "list" : "table");
  sheetRows.setAttribute("role", phone ? "none" : "rowgroup");
  if (phone) {
    sheetNote.before(showAllLabel);
  } else {
    sheetTools.append(showAllLabel);
  }
  for (const row of sheetRows.children) {
    arrangeRow(row);
    row.querySelector("textarea").style.height = "";
  }
  showOpenRow();
}

// Say how many filters are on, as they are tucked away on phones.
function updateFiltersButton() {
  const count = [categorySelect, statusFilter].filter((select) => select.value !== "").length;
  filtersButton.textContent = count > 0 ? `Filters: ${count} on` : "Filters";
  filtersButton.classList.toggle("on", count > 0);
}

// Build the table row for one society.
function makeSheetRow(society) {
  const row = document.createElement("tr");
  row.setAttribute("role", "row");

  const name = document.createElement("th");
  name.scope = "row";
  const fullName = makeElement("span", society.name);
  fullName.className = "full-name";
  const toggle = makeRowToggle(society);
  name.append(fullName, toggle.button);

  const category = makeCell("Category");
  category.className = "locked";
  category.textContent = society.category;

  const statusCell = makeCell("Status");
  const statusSelect = document.createElement("select");
  statusSelect.setAttribute("aria-label", `Status for ${society.name}`);
  addOptions(statusSelect, statuses);
  statusCell.append(statusSelect);

  const contactedByCell = makeCell("Contacted by");
  contactedByCell.className = "locked";

  // The status, dates and "Contacted by" can all change each other.
  const showChanges = () => {
    statusSelect.value = getTracking(society).status;
    firstDate.show();
    lastDate.show();
    contactedByCell.textContent = contactedBy(society);
    toggle.update();
  };
  const firstDate = makeDateCell(society, "first", showChanges);
  const lastDate = makeDateCell(society, "last", showChanges);
  showChanges();

  statusSelect.addEventListener("change", () => {
    changeStatus(society, statusSelect.value);
    showChanges();
    // On a phone, the row stays open until the rep has finished with it.
    if (statusFilter.value !== "" && !phoneLayout.matches) {
      showSocieties();
    }
  });

  row.append(
    name,
    category,
    statusCell,
    firstDate.cell,
    lastDate.cell,
    contactedByCell,
    makeContactCell(society, "email"),
    makeContactCell(society, "instagramUrl"),
    makeNotesCell(society, toggle.update)
  );
  arrangeRow(row);
  return row;
}

// The table starts with only the societies a rep has done something with.
function inSpreadsheet(society) {
  return showAll.checked
    || getTracking(society).status !== "Not contacted"
    || Boolean(readNotes()[society.id]);
}

function showingSpreadsheet() {
  return !spreadsheet.hidden;
}

// Swap between the cards and the table.
function switchView() {
  spreadsheet.hidden = !spreadsheet.hidden;
  openSocietyId = "";
  showProblemsNote("");
  list.hidden = showingSpreadsheet();
  document.body.classList.toggle("wide", showingSpreadsheet());
  showHeading();
  showSocieties();
  (showingSpreadsheet() ? backToCardsButton : switchViewButton).focus();
}

// Make text safe for one cell of a CSV file. Excel runs text that starts with
// =, +, - or @ as a formula, so an apostrophe goes in front to stop it.
function csvCell(text) {
  const safe = /^\s*[=+\-@＝＋－＠]/.test(text) || /^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

// Turn the societies in the table into a CSV file.
function makeCsv() {
  const notes = readNotes();
  const rows = sheetSocieties.map((society) => [
    society.name,
    society.category,
    getTracking(society).status,
    ukDate(firstAndLast(society).first),
    ukDate(firstAndLast(society).last),
    contactedBy(society),
    society.email,
    society.instagramUrl,
    notes[society.id] || ""
  ]);
  const headings = ["Society", "Category", "Status", "First contacted", "Last contacted",
    "Contacted by", "Email", "Instagram", "Notes"];
  // The first character tells Excel to read £ signs and accents properly.
  return "\uFEFF" + [headings, ...rows].map((row) => row.map(csvCell).join(",") + "\r\n").join("");
}

// List the societies at the rep's university that are marked as having a problem.
function problemSocieties() {
  return universitySocieties()
    .filter((society) => PROBLEM_STATUSES.includes(getTracking(society).status));
}

// Show the button only when there's something to copy, with how many.
function updateProblemsButton() {
  const count = problemSocieties().length;
  problemsArea.hidden = count === 0;
  copyProblemsButton.textContent = `Copy problem list (${count})`;
}

// Show a message under the button for a few seconds. Blank clears it.
function showProblemsNote(text) {
  clearTimeout(problemsNoteTimer);
  problemsNote.textContent = text;
  if (text) {
    problemsNoteTimer = setTimeout(() => showProblemsNote(""), 6000);
  }
}

// List the societies the rep has marked as having a problem, as text with a tab
// between each column. It covers the whole university, whatever the filters say.
// The rep's notes are left out on purpose.
function makeProblemList() {
  const problems = problemSocieties();
  const rows = problems.map((society) => [
    society.name,
    society.university,
    getTracking(society).status,
    society.email || "None",
    society.instagramUrl || "None"
  ]);
  const headings = ["Society", "University", "Status", "Email", "Instagram"];
  return { count: problems.length, text: [headings, ...rows].map((row) => row.join("\t")).join("\n") };
}

// Copy the problem list. Nothing is sent.
async function copyProblems() {
  const { count, text } = makeProblemList();
  if (count === 0) { // such as when they were changed in another tab
    updateProblemsButton();
    return;
  }
  const copied = await copyText(text);
  showProblemsNote(copied
    ? `Copied ${count} ${count === 1 ? "society" : "societies"}. Nothing has been sent.`
    : "Sorry, the list could not be copied.");
}

// List every society at the rep's university.
function universitySocieties() {
  return societies.filter((society) => society.university === universitySelect.value);
}

// List the rep's own share, or every society if they don't have one.
function mySocieties() {
  const share = savedShare();
  return universitySocieties()
    .filter((society) => !share || repFor(society, share.of) === share.rep);
}

// Turn a society's id into a rep number. The same id always gives the same rep,
// so never change an id once reps are using the site.
function repFor(society, of) {
  let number = 0;
  for (const letter of society.id) {
    number = (number * 31 + letter.charCodeAt(0)) % 1000003;
  }
  return number % of + 1;
}

// Check a share makes sense, such as rep 1 of 2.
function isShare(share) {
  return Number.isInteger(share?.rep) && Number.isInteger(share?.of)
    && share.rep >= 1 && share.rep <= share.of && share.of <= 100;
}

function savedShare() {
  const share = JSON.parse(localStorage.getItem("share") || "null");
  return isShare(share) ? share : null;
}

// Read the share from a link like ?uni=reading&rep=1&of=2.
function shareFromLink() {
  const link = new URLSearchParams(location.search);
  const share = { rep: Number(link.get("rep")), of: Number(link.get("of")) };
  return isShare(share) ? share : null;
}

// A share belongs to one university, so drop it if the university changes.
function shareToKeep(university) {
  return university === savedUniversity() ? savedShare() : null;
}

// List each category once, in A to Z order, below "All categories".
function addCategoryOptions() {
  const categories = [...new Set(mySocieties().map((society) => society.category))].sort();
  categorySelect.length = 1;
  addOptions(categorySelect, categories);
}

// Count the societies at each status, using the same statuses as the filter.
function updateTotals() {
  totals.textContent = ["Contacted", "Replied", "Signed"]
    .map((status) => {
      const count = mySocieties().filter((society) => getTracking(society).status === status).length;
      return `${status}: ${count}`;
    })
    .join(" · ");
  updateProblemsButton();
}

function savedName() {
  return (localStorage.getItem("yourName") || "").trim();
}

function savedUniversity() {
  const saved = localStorage.getItem("university");
  return Object.values(UNIVERSITIES).includes(saved) ? saved : "";
}

// Read the university from a link like ?uni=reading, if it's one we know.
function universityFromLink() {
  const code = (new URLSearchParams(location.search).get("uni") || "").toLowerCase();
  return Object.hasOwn(UNIVERSITIES, code) ? UNIVERSITIES[code] : "";
}

// Remember the rep's details in this browser only.
function saveDetails(name, university, share) {
  localStorage.setItem("yourName", name);
  localStorage.setItem("university", university);
  if (share) {
    localStorage.setItem("share", JSON.stringify(share));
  } else {
    localStorage.removeItem("share");
  }
  // Tidy the address, so an old link can't undo a later change.
  history.replaceState(null, "", location.pathname);
}

// Show the welcome screen, or the same form for changing details.
function showWelcome() {
  const changing = savedName() !== "" && savedUniversity() !== "";
  welcomeTitle.textContent = changing ? "Change your details" : "Welcome to Society Outreach";
  saveDetailsButton.textContent = changing ? "Save" : "Start";
  cancelDetailsButton.hidden = !changing;
  restoreArea.hidden = changing;
  nameError.textContent = "";
  universityError.textContent = "";
  yourName.value = savedName();
  // Blank shows "Choose your university".
  universitySelect.value = universityFromLink() || savedUniversity();

  const share = savedShare();
  shareArea.hidden = !changing || !share;
  keepShare.checked = true;
  keepShareText.textContent = share ? `Only show my share (rep ${share.rep} of ${share.of})` : "";
  shareWarning.textContent = "";

  repPage.hidden = true;
  welcome.hidden = false;
}

function showHeading() {
  repName.textContent = savedName().split(/\s+/)[0];
  repHeading.textContent = showingSpreadsheet()
    ? `My spreadsheet: ${savedUniversity()}`
    : savedUniversity();
}

// Show the rep's own page.
function showRepPage() {
  yourName.value = savedName();
  universitySelect.value = savedUniversity();
  showHeading();
  shareText.textContent = savedShare()
    ? `Your share: ${mySocieties().length} of ${universitySocieties().length} societies`
    : "";
  showPageMessage("");
  showProblemsNote("");
  addCategoryOptions();
  showSocieties();
  welcome.hidden = true;
  repPage.hidden = false;
}

// Go straight to the rep's page if we know their name and university.
function startPage() {
  const link = new URLSearchParams(location.search);
  const wrongShare = (link.has("rep") || link.has("of")) && !shareFromLink();
  const university = universityFromLink() || savedUniversity();

  if (savedName() && university) {
    saveDetails(savedName(), university, shareFromLink() || shareToKeep(university));
    showRepPage();
  } else {
    showPageMessage("");
    showWelcome();
  }
  if (wrongShare) {
    showPageMessage("The rep number in this link isn't right, so it was ignored. Please ask for a new link.", true);
  }
}

// Show a message at the top of either screen.
function showPageMessage(text, isError = false) {
  pageMessage.textContent = text;
  pageMessage.classList.toggle("error", isError);
  if (isError) {
    pageMessage.scrollIntoView({ block: "nearest" });
  }
}

// Show only the societies that match the search, category and status.
function showSocieties() {
  applyContactEdits();
  const searchText = searchBox.value.trim().toLowerCase();
  const category = categorySelect.value;
  const status = statusFilter.value;

  const matches = mySocieties().filter((society) => {
    const nameMatches = society.name.toLowerCase().includes(searchText);
    const categoryMatches = category === "" || society.category === category;
    const statusMatches = status === "" || getTracking(society).status === status;
    return nameMatches && categoryMatches && statusMatches
      && (!showingSpreadsheet() || inSpreadsheet(society));
  });

  // Only fill in the view that's showing.
  sheetSocieties = showingSpreadsheet() ? matches : [];
  sheetRows.replaceChildren(...sheetSocieties.map(makeSheetRow));
  showOpenRow();
  list.replaceChildren(...(showingSpreadsheet() ? [] : matches).map(makeCard));
  downloadSheetButton.disabled = matches.length === 0;
  updateFiltersButton();

  if (matches.length === 0 && showingSpreadsheet() && !showAll.checked) {
    statusMessage.textContent = "Nothing to show yet. Societies appear here once you've contacted them or added notes. Tick \"Show all societies\" to see the rest.";
  } else if (matches.length === 0) {
    statusMessage.textContent = "No societies match. Try a different name, category or status.";
  } else if (matches.length === 1) {
    statusMessage.textContent = "1 society";
  } else {
    statusMessage.textContent = `${matches.length} societies`;
  }
  updateTotals();
}

// Show the matches from the top. The filters stay on screen while scrolling,
// so without this a rep could land halfway down the new list.
function filterSocieties() {
  showSocieties();
  if (statusMessage.getBoundingClientRect().top < 0) {
    statusMessage.scrollIntoView({ block: "start" });
  }
}

// Read the rep's own wording. It is saved in this browser only.
function readMyTemplates() {
  return JSON.parse(localStorage.getItem("myTemplates") || "{}");
}

// Read the wording loaded from a file. It is also saved in this browser only.
function readLoadedTemplates() {
  return JSON.parse(localStorage.getItem("loadedTemplates") || "{}");
}

// Find the rep's wording: their own edits first, then the loaded version.
function myWording(template, part) {
  return readMyTemplates()[template.id]?.[part]
    || readLoadedTemplates()[template.id]?.[part]
    || "";
}

// Use the rep's wording if there is any, otherwise the default.
function templateText(template, part) {
  return myWording(template, part) || template[part];
}

// Save one subject or body. Blank text goes back to the default.
function saveMyText(template, part, text) {
  const mine = readMyTemplates();
  mine[template.id] = { ...mine[template.id], [part]: text.trim() === "" ? "" : text };
  localStorage.setItem("myTemplates", JSON.stringify(mine));
}

// Remove the rep's edits and any loaded version, so the default is used.
function resetMyTemplate(template) {
  for (const key of ["myTemplates", "loadedTemplates"]) {
    const saved = JSON.parse(localStorage.getItem(key) || "{}");
    delete saved[template.id];
    localStorage.setItem(key, JSON.stringify(saved));
  }
}

// Show the chosen template in the editing window.
function showTemplateToEdit() {
  const template = templates[editTemplateSelect.value];

  editSubjectArea.hidden = !template.subject;
  editSubject.value = templateText(template, "subject") || "";
  editBody.value = templateText(template, "body");
  showTemplateNote("");
  updateResetButton();
  fitTextBox(editBody);
}

function showTemplateNote(text, isError = false) {
  templateNote.textContent = text;
  templateNote.classList.toggle("error", isError);
  if (isError) {
    templateNote.scrollIntoView({ block: "nearest" });
  }
}

// There's only something to reset if the rep has their own wording.
function updateResetButton() {
  const template = templates[editTemplateSelect.value];
  resetTemplateButton.disabled = !myWording(template, "subject") && !myWording(template, "body");
}

function saveTemplateEdit(part, text) {
  saveMyText(templates[editTemplateSelect.value], part, text);
  showTemplateNote("Saved");
  updateResetButton();
}

// Go back to the default wording.
function resetTemplate() {
  const template = templates[editTemplateSelect.value];
  if (!confirm(`Replace your wording for "${template.title}" with the default? This can't be undone.`)) {
    return;
  }
  resetMyTemplate(template);
  showTemplateToEdit();
  showTemplateNote("Back to the default");
  editBody.focus();
}

// Collect the rep's wording only: no name, statuses or counts.
function collectWording() {
  const wording = {};
  for (const template of templates) {
    for (const part of ["subject", "body"]) {
      const text = myWording(template, part);
      if (text) {
        wording[template.id] = { ...wording[template.id], [part]: text };
      }
    }
  }
  return wording;
}

// Download some text as a file on the rep's device.
function downloadFile(text, type, fileName) {
  const file = new Blob([text], { type });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function downloadJson(data, fileName) {
  downloadFile(JSON.stringify(data, null, 2), "application/json", fileName);
}

// Save the rep's wording as one file on their computer.
function downloadTemplates() {
  const wording = collectWording();
  if (Object.keys(wording).length === 0) {
    showTemplateNote("There's nothing to download, because you're using the default wording.", true);
    return;
  }

  // Warn if the rep typed their name instead of using {name}.
  const name = yourName.value.trim().toLowerCase();
  const usesName = Object.values(wording).some((parts) =>
    Object.values(parts).some((text) => text.toLowerCase().includes(name)));
  if (name && usesName && !confirm("Your wording includes your name. Use {name} instead to keep it out of the file. Download anyway?")) {
    return;
  }

  downloadJson({ type: TEMPLATE_FILE_TYPE, version: 1, templates: wording }, TEMPLATE_FILE_NAME);
  showTemplateNote("Downloaded. Share the file privately.");
}

// Check a template file and pick out its wording. Gives null if it's wrong.
function readTemplateFile(fileText) {
  let data;
  try {
    data = JSON.parse(fileText);
  } catch {
    return null;
  }
  if (data?.type !== TEMPLATE_FILE_TYPE || !data.templates) {
    return null;
  }
  const wording = pickWording(data.templates);
  return wording && Object.keys(wording).length > 0 ? wording : null;
}

// Pick out the wording for templates we know. Gives null if any of it isn't text.
function pickWording(saved) {
  const wording = {};
  for (const template of templates) {
    for (const part of ["subject", "body"]) {
      const text = saved[template.id]?.[part];
      if (text === undefined || !template[part]) {
        continue;
      }
      if (typeof text !== "string") {
        return null;
      }
      if (text.trim() !== "") {
        wording[template.id] = { ...wording[template.id], [part]: text };
      }
    }
  }
  return wording;
}

// Save the rep's progress as one file on their device.
function backUpProgress() {
  downloadJson({
    type: PROGRESS_FILE_TYPE,
    version: 1,
    savedOn: today(),
    name: savedName(),
    university: savedUniversity(),
    share: savedShare(),
    emailApp: savedEmailApp(),
    statuses: readTracking(),
    contactDates: readContacts(),
    contactRoutes: readContactRoutes(),
    notes: readNotes(),
    contactEdits: readContactEdits(),
    templates: collectWording()
  }, PROGRESS_FILE_NAME);
  showPageMessage("Backup downloaded. It includes your name and notes, so keep it private.");
}

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDate(text) {
  return typeof text === "string" && /^\d{4}-\d{2}-\d{2}$/.test(text);
}

// Check the parts that older backups don't have.
function newerPartsLookRight({ contactRoutes = {}, notes = {}, contactEdits = {} }) {
  return isPlainObject(contactRoutes)
    && Object.values(contactRoutes).every((route) => typeof route === "string")
    && isPlainObject(notes)
    && Object.values(notes).every((note) => typeof note === "string")
    && isPlainObject(contactEdits)
    && Object.values(contactEdits).every((edits) => isPlainObject(edits)
      && Object.entries(edits).every(([field, value]) =>
        Object.hasOwn(EDITABLE_CONTACTS, field)
        && typeof value === "string"
        && EDITABLE_CONTACTS[field].clean(value) !== null));
}

// Check every part of a backup file. Gives null if anything is wrong.
function readProgressFile(fileText) {
  let data;
  try {
    data = JSON.parse(fileText);
  } catch {
    return null;
  }

  const looksRight = data?.type === PROGRESS_FILE_TYPE
    && isDate(data.savedOn)
    && typeof data.name === "string" && data.name.trim() !== ""
    && Object.values(UNIVERSITIES).includes(data.university)
    && (data.share === null || isShare(data.share))
    && (data.emailApp === undefined || data.emailApp === null || isEmailApp(data.emailApp))
    && isPlainObject(data.statuses)
    && Object.values(data.statuses).every((saved) =>
      statuses.includes(saved?.status) && isDate(saved.date)
      && (saved.route === undefined || typeof saved.route === "string"))
    && isPlainObject(data.contactDates)
    && Object.values(data.contactDates).every((dates) =>
      Array.isArray(dates) && dates.length > 0 && dates.every(isDate))
    && isPlainObject(data.templates)
    && newerPartsLookRight(data);
  const templatesInFile = looksRight ? pickWording(data.templates) : null;
  return templatesInFile ? { ...data, templates: templatesInFile } : null;
}

// Restore a backup, asking before it replaces anything.
async function restoreProgress() {
  const file = progressFileInput.files[0];
  progressFileInput.value = "";
  if (!file) {
    return;
  }

  const data = file.size < 5000000 ? readProgressFile(await file.text()) : null;
  if (!data) {
    showPageMessage(`That isn't a progress backup from this site, so nothing has changed. Look for a file called ${PROGRESS_FILE_NAME}.`, true);
    return;
  }
  // Older backups have no notes or edited contacts, so any on this device stay.
  const hasNotes = data.notes !== undefined && data.contactEdits !== undefined;
  const staying = hasNotes ? "" : " Your notes and edited contacts will stay, because this older backup doesn't include any.";
  // The remembered password isn't progress, so it doesn't count here.
  const passwordItems = localStorage.getItem(UNLOCKED_KEY) === null ? 0 : 1;
  if (localStorage.length > passwordItems
    && !confirm(`Replace everything saved in this browser with the backup from ${data.savedOn}? This can't be undone.${staying}`)) {
    return;
  }

  localStorage.setItem("tracking", JSON.stringify(data.statuses));
  localStorage.setItem("contacts", JSON.stringify(data.contactDates));
  localStorage.setItem("contactRoutes", JSON.stringify(data.contactRoutes || {}));
  if (hasNotes) {
    localStorage.setItem("notes", JSON.stringify(data.notes));
    localStorage.setItem("contactEdits", JSON.stringify(data.contactEdits));
  }
  localStorage.setItem("myTemplates", JSON.stringify(data.templates));
  localStorage.removeItem("loadedTemplates");
  localStorage.removeItem("undo");
  // Older backups have no email app, so the rep is asked again.
  if (data.emailApp) {
    localStorage.setItem("emailApp", data.emailApp);
  } else {
    localStorage.removeItem("emailApp");
  }
  saveDetails(data.name.trim(), data.university, data.share);
  showRepPage();
  showPageMessage(`Progress restored from ${data.savedOn}.`);
}

// Load a template file, asking before it replaces any wording.
async function loadTemplateFile() {
  const file = templateFileInput.files[0];
  templateFileInput.value = "";
  if (!file) {
    return;
  }

  const wording = file.size < 100000 ? readTemplateFile(await file.text()) : null;
  if (!wording) {
    showTemplateNote(`That isn't a template file from this page, so nothing has changed. Look for a file called ${TEMPLATE_FILE_NAME}.`, true);
    return;
  }

  const current = collectWording();
  const replaced = templates
    .filter((template) => wording[template.id] && current[template.id])
    .map((template) => `"${template.title}"`);
  if (replaced.length > 0 && !confirm(`Replace your wording for ${replaced.join(", ")}? This can't be undone.`)) {
    return;
  }

  const mine = readMyTemplates();
  for (const id of Object.keys(wording)) {
    delete mine[id];
  }
  localStorage.setItem("loadedTemplates", JSON.stringify({ ...readLoadedTemplates(), ...wording }));
  localStorage.setItem("myTemplates", JSON.stringify(mine));
  showTemplateToEdit();
  showTemplateNote("Templates loaded. You can now edit your own copy.");
}

// Square brackets mark a part that still needs writing.
function hasBrackets(text) {
  return text.includes("[") || text.includes("]");
}

// Check whether a template suits the society's contact routes.
function templateFits(template, society) {
  if (template.route === "email") {
    return Boolean(society.email);
  }
  if (template.route === "instagram") {
    return Boolean(society.instagramUrl);
  }
  if (template.route === "none") {
    return !society.email && !society.instagramUrl;
  }
  return true;
}

// List these templates in a dropdown. The first one is picked automatically.
function showTemplateOptions(select, offered) {
  select.replaceChildren();
  for (const template of offered) {
    const option = makeElement("option", template.title);
    option.value = templates.indexOf(template);
    select.append(option);
  }
}

// Open the message window for one society.
function openMessage(society) {
  currentSociety = society;
  messageTitle.textContent = `Message to ${society.name}`;
  showTemplateOptions(templateSelect, templates.filter((template) => templateFits(template, society)));
  emailPicker.hidden = true;
  messageDialog.showModal();
  fillMessage();
  messageDialog.scrollTop = 0; // always start at the society's name
}

// Make "the {university}" read naturally: "the University of Surrey", but
// "King's College London" with no "the". Works for edited templates too.
function fixThe(text) {
  if (universitySelect.value.startsWith("University of")) {
    return text.replace(/\b(at|from|of|in|for|to|with|by)(\s+)(?=\{university\})/gi, "$1$2the ");
  }
  return text.replace(/\bthe\s+(?=\{university\})/gi, "");
}

// Swap {society}, {university} and {name} for the real values.
function fillText(text) {
  return fixThe(text)
    .replaceAll("{society}", () => currentSociety.name)
    .replaceAll("{university}", () => universitySelect.value)
    .replaceAll("{name}", () => yourName.value.trim());
}

// Put the chosen template in the message box, with the blanks filled in.
function fillMessage() {
  copyHelp = "";
  const template = templates[templateSelect.value];
  messageText.value = fillText(templateText(template, "body"));
  fitTextBox(messageText);
  updateMessageButtons();
}

// Make a text box tall enough to show all its text.
function fitTextBox(box) {
  const dialog = box.closest("dialog");
  const scrollPosition = dialog.scrollTop;
  const borders = box.offsetHeight - box.clientHeight;
  box.style.height = "auto";
  box.style.height = `${box.scrollHeight + borders}px`;
  dialog.scrollTop = scrollPosition;
}

// Turn the message buttons on or off, and explain why.
function updateMessageButtons(result = "") {
  const template = templates[templateSelect.value];
  if (!template) {
    return;
  }

  let reason = whyBlocked(currentSociety, template.type);
  if (!reason && messageText.value.trim() === "") {
    reason = "Write a message first.";
  }
  if (!reason && hasBrackets(messageText.value)) {
    reason = "Finish the part in square brackets first.";
  }
  const noRoute = currentSociety.email || currentSociety.instagramUrl
    ? ""
    : "There's no public email or Instagram. Try the society's page instead.";

  // Show only the buttons that match the template and the society.
  emailArea.hidden = !currentSociety.email || template.route === "instagram";
  openInstagramButton.hidden = !currentSociety.instagramUrl || template.route === "email";

  showEmailApp();

  // Turn every button off if a message isn't allowed.
  for (const button of [copyMessageButton, openEmailButton, openInstagramButton]) {
    button.disabled = reason !== "";
  }

  // The subject is only needed for email, so check it separately.
  let subjectNote = "";
  if (!reason && !emailArea.hidden && hasBrackets(templateText(template, "subject"))) {
    subjectNote = "The email subject still has square brackets. Finish it in \"Edit my templates\".";
    openEmailButton.disabled = true;
  }

  undoButton.hidden = !wasContactedToday(currentSociety) || !readUndo()[currentSociety.id];
  messageNote.textContent = [result, reason, subjectNote, noRoute, followUpText(currentSociety)]
    .filter((text) => text !== "")
    .join(" ");
}

// Copy the message and record the contact.
async function copyMessage() {
  updateMessageButtons();
  if (copyMessageButton.disabled) {
    return;
  }

  if (!await copyText(messageText.value)) {
    updateMessageButtons("Sorry, the message could not be copied.");
    return;
  }
  recordContact(currentSociety, "copied message");
  updateMessageButtons("Message copied.");
}

// Copy the message, then open the society's Instagram in a new tab.
// The rep pastes it and sends it themselves.
async function openInstagram() {
  updateMessageButtons();
  if (openInstagramButton.disabled) {
    return;
  }

  // iPhones block a new tab unless it opens straight away, during the tap.
  // So copy from the hidden box first, because that doesn't need any waiting.
  const society = currentSociety;
  const text = messageText.value;
  let copied = copyFromBox(text);
  const otherWay = copied ? null : navigator.clipboard?.writeText(text);
  const tab = window.open(society.instagramUrl, "_blank");
  if (tab) {
    tab.opener = null; // stops the new page controlling this one
  }

  if (otherWay) {
    copied = await otherWay.then(() => true, () => false);
  }
  if (!copied) {
    copyHelp = "The message couldn't be copied, so this hasn't been recorded. "
      + (tab ? "" : "The new tab was blocked too, so use the Instagram link on the card. ")
      + "Select and copy the message here by hand, then paste it into Instagram. Once you've sent it, set the status on the card to Contacted.";
    updateMessageButtons(copyHelp);
    return;
  }

  recordContact(society, "Instagram");
  if (tab) {
    updateMessageButtons("Message copied. Paste it into Instagram and send it yourself.");
  } else {
    updateMessageButtons("Message copied, but the new tab was blocked. Use the Instagram link on the card.");
  }
}

// Check an email app is one we know.
function isEmailApp(app) {
  return typeof app === "string" && Object.hasOwn(EMAIL_APPS, app);
}

// The rep's email app, saved in this browser only. Null if not chosen yet.
function savedEmailApp() {
  const saved = localStorage.getItem("emailApp");
  return isEmailApp(saved) ? saved : null;
}

// Phones and tablets open their own email app, so there's no need to ask.
// iPads say they're a Mac, but a real Mac has no touch screen.
function onPhone() {
  return /Android|iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);
}

// Name the email button after the chosen app.
function showEmailApp() {
  const app = onPhone() ? null : savedEmailApp();
  openEmailButton.textContent = EMAIL_APPS[app || "other"].button;
  changeEmailButton.hidden = !app;
  if (emailArea.hidden) {
    emailPicker.hidden = true;
  }
}

function showEmailPicker() {
  emailPicker.hidden = false;
  emailPicker.querySelector("button").focus();
  emailPicker.scrollIntoView({ block: "nearest" }); // show every choice
}

// Add one button for each email app.
function addEmailChoices() {
  for (const [app, { choice }] of Object.entries(EMAIL_APPS)) {
    const button = makeElement("button", choice);
    button.type = "button";
    button.className = "secondary";
    button.addEventListener("click", () => chooseEmailApp(app));
    emailPicker.append(button);
  }
}

// Remember the choice. This doesn't open an email or record a contact.
function chooseEmailApp(app) {
  localStorage.setItem("emailApp", app);
  emailPicker.hidden = true;
  updateMessageButtons(`Saved. Use "${EMAIL_APPS[app].button}" when you're ready.`);
  (openEmailButton.disabled ? changeEmailButton : openEmailButton).focus();
}

// Build the link that opens a draft with everything filled in.
// encodeURIComponent keeps line breaks, emojis, & and £ safe inside a link.
function makeEmailLink(app, to, subject, body) {
  const { link = "mailto:", subject: subjectName = "subject" } = EMAIL_APPS[app];
  const joiner = app === "other" ? "?" : "&";
  const safeBody = encodeURIComponent(body.replaceAll("\n", "\r\n"));
  const safeTo = app === "other" ? to : encodeURIComponent(to);
  return `${link}${safeTo}${joiner}${subjectName}=${encodeURIComponent(subject)}&body=${safeBody}`;
}

// Open a draft in the rep's email app. They check it and send it themselves.
function openEmail() {
  updateMessageButtons();
  if (openEmailButton.disabled) {
    return;
  }

  const app = onPhone() ? "other" : savedEmailApp();
  if (!app) {
    showEmailPicker();
    return;
  }

  const subject = fillText(templateText(templates[templateSelect.value], "subject"));
  const link = makeEmailLink(app, currentSociety.email, subject, messageText.value);
  if (link.length > EMAIL_APPS[app].limit) {
    updateMessageButtons("This message is too long to open in email. Use \"Copy message\" instead, then paste it into a new email.");
    return;
  }

  if (app === "other") {
    recordContact(currentSociety, "email");
    updateMessageButtons("Opening your email app. Nothing is sent until you send it there.");
    window.location.href = link;
    return;
  }

  const tab = window.open(link, "_blank");
  if (!tab) {
    updateMessageButtons("The new tab was blocked, so this hasn't been recorded. Allow pop-ups for this site and try again.");
    return;
  }
  tab.opener = null; // stops the new page controlling this one
  recordContact(currentSociety, "email");
  updateMessageButtons(`Opened ${EMAIL_APPS[app].choice} in a new tab. Nothing is sent until you send it there.`);
}

// Read one JSON file.
async function loadJson(file) {
  const response = await fetch(file, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Could not load ${file} (${response.status})`);
  }
  return response.json();
}

// Turn text into its SHA-256 hash, written the usual way.
async function hashText(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Check the password. Phones add capitals and spaces, so those are ignored.
async function checkPassword() {
  let hash;
  try {
    hash = await hashText(passwordBox.value.trim().toLowerCase());
  } catch (error) {
    console.error(error);
    passwordError.textContent = "This browser can't check the password. Please try a different or newer one.";
    return;
  }
  if (hash !== PASSWORD_HASH) {
    passwordError.textContent = "That password isn't right. Try again.";
    passwordBox.focus();
    return;
  }

  try {
    localStorage.setItem(UNLOCKED_KEY, hash);
  } catch (error) {
    console.error(error); // it couldn't be saved, but still let them in this time
  }
  passwordPage.hidden = true;
  passwordBox.value = "";
  showPageMessage("Loading…");
  await loadPage();
  repHeading.focus();
}

// Go straight in with the current password, or ask for it. Nothing else loads first.
function openSite() {
  if (localStorage.temporary) {
    savingNote.textContent = "This browser is blocking saving, so anything you change will be lost when you close or refresh this page.";
    repPage.querySelector("header").append(savingNote); // at the top, where it's seen
    sheetNote.textContent = "Changes won't be kept after this visit. The download is a copy.";
  }
  if (localStorage.getItem(UNLOCKED_KEY) === PASSWORD_HASH) {
    loadPage();
    return;
  }
  showPageMessage("");
  passwordPage.hidden = false;
  passwordBox.focus();
}

// Read both data files, then set up the page.
async function loadPage() {
  try {
    [societies, templates] = await Promise.all([
      loadJson("societies.json"),
      loadJson("templates.json")
    ]);
    originalContacts = Object.fromEntries(societies.map(({ id, email, instagramUrl }) => [id, { email, instagramUrl }]));
    addOptions(universitySelect, Object.values(UNIVERSITIES));
    addOptions(statusFilter, statuses);
    showTemplateOptions(editTemplateSelect, templates);
    addEmailChoices();
    editTemplatesButton.addEventListener("click", () => {
      templatesDialog.showModal();
      showTemplateToEdit();
    });
    searchBox.addEventListener("input", filterSocieties);
    categorySelect.addEventListener("change", filterSocieties);
    statusFilter.addEventListener("change", filterSocieties);
    showAll.addEventListener("change", filterSocieties);
    switchViewButton.addEventListener("click", switchView);
    backToCardsButton.addEventListener("click", switchView);
    filtersButton.addEventListener("click", () => {
      const open = moreFilters.classList.toggle("open");
      filtersButton.setAttribute("aria-expanded", String(open));
    });
    phoneLayout.addEventListener("change", arrangeSheet);
    arrangeSheet();
    copyProblemsButton.addEventListener("click", copyProblems);
    downloadSheetButton.addEventListener("click", () => downloadFile(makeCsv(), "text/csv;charset=utf-8", SHEET_FILE_NAME));
    startPage();
  } catch (error) {
    console.error(error);
    showPageMessage("Sorry, the page could not load its data. Please try refreshing.", true);
  }
}

passwordForm.addEventListener("submit", (event) => {
  event.preventDefault();
  checkPassword();
});

passwordBox.addEventListener("input", () => {
  passwordError.textContent = "";
});

showPassword.addEventListener("change", () => {
  passwordBox.type = showPassword.checked ? "text" : "password";
});

yourName.addEventListener("input", () => {
  nameError.textContent = "";
});

universitySelect.addEventListener("change", () => {
  universityError.textContent = "";
});

welcomeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = yourName.value.trim();
  const university = universitySelect.value;
  nameError.textContent = name ? "" : "Please fill in your name first.";
  universityError.textContent = university ? "" : "Please choose your university first.";
  if (!name || !university) {
    (name ? universitySelect : yourName).focus();
    return;
  }
  const share = shareFromLink() || (keepShare.checked ? shareToKeep(university) : null);
  if (university !== savedUniversity()) {
    // Clear old filters, so they don't hide the new university's societies.
    searchBox.value = "";
    statusFilter.value = "";
  }
  saveDetails(name, university, share);
  showRepPage();
  repHeading.focus();
});

// Warn about overlap before a rep switches to the full list.
keepShare.addEventListener("change", () => {
  shareWarning.textContent = keepShare.checked
    ? ""
    : "You'll see every society, including ones another rep may be contacting.";
});

changeDetailsButton.addEventListener("click", () => {
  showWelcome();
  yourName.focus();
});

cancelDetailsButton.addEventListener("click", () => {
  showRepPage();
  changeDetailsButton.focus();
});

templateSelect.addEventListener("change", fillMessage);
messageText.addEventListener("input", () => {
  fitTextBox(messageText);
  updateMessageButtons();
});
window.addEventListener("resize", () => {
  fitTextBox(messageText);
  fitTextBox(editBody);
});

editTemplateSelect.addEventListener("change", showTemplateToEdit);
editSubject.addEventListener("input", () => saveTemplateEdit("subject", editSubject.value));
editBody.addEventListener("input", () => {
  saveTemplateEdit("body", editBody.value);
  fitTextBox(editBody);
});
resetTemplateButton.addEventListener("click", resetTemplate);
downloadTemplatesButton.addEventListener("click", downloadTemplates);
loadTemplatesButton.addEventListener("click", () => templateFileInput.click());
templateFileInput.addEventListener("change", loadTemplateFile);

backUpButton.addEventListener("click", backUpProgress);
restoreButton.addEventListener("click", () => progressFileInput.click());
restoreWelcomeButton.addEventListener("click", () => progressFileInput.click());
progressFileInput.addEventListener("change", restoreProgress);

copyMessageButton.addEventListener("click", copyMessage);
openEmailButton.addEventListener("click", openEmail);
changeEmailButton.addEventListener("click", () => {
  if (emailPicker.hidden) {
    showEmailPicker();
  } else {
    emailPicker.hidden = true;
  }
});
openInstagramButton.addEventListener("click", openInstagram);
undoButton.addEventListener("click", () => {
  undoContact(currentSociety);
  updateMessageButtons("Done. Today's contact has been removed.");
  templateSelect.focus();
});

// Return to the right card when the message window closes.
messageDialog.addEventListener("close", () => {
  document.getElementById(`write-${currentSociety.id}`)?.focus();
});

// Check the follow-up rules again when you come back to the page, such as the next day.
window.addEventListener("focus", () => {
  updateMessageButtons(copyHelp);
});

// Save a date that's still being edited when the page closes.
window.addEventListener("pagehide", () => document.activeElement?.blur());

openSite();
