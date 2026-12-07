"use strict";

const shapes = {
  house: '<path d="m3 10 9-7 9 7v10H3zM9 20v-6h6v6"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  file: '<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6"/>',
  tools: '<path d="M14 6a5 5 0 0 0-6 6l-5 5a2 2 0 0 0 3 3l5-5a5 5 0 0 0 6-6l-3 3-3-3z"/>',
  vote: '<path d="M4 20h16V11H4zM8 11V4h8v7m-6-4 2 2 2-2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0z"/><circle cx="12" cy="10" r="2"/>',
  alert: '<path d="M12 3 2 20h20zM12 9v4m0 3v.1"/>'
};
const icon = name => '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + shapes[name] + '</svg>';
const tile = name => '<span class="tile">' + icon(name) + '</span>';
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);

const demo = {
  alerts: [
    {id: 1, title: "Brama wjazdowa działa w trybie ręcznym", body: "Serwis przyjedzie między 14:00 a 16:00. Do tego czasu prosimy o zachowanie ostrożności przy wjeździe.", urgent: true, active: true, seen: false},
    {id: 2, title: "Przegląd instalacji wentylacyjnej", body: "Przegląd zaplanowano na 16 grudnia, w godzinach 17:00–20:00. Prosimy o zapewnienie dostępu do lokalu.", urgent: false, active: true, seen: false},
    {id: 3, title: "Zimowe utrzymanie osiedla", body: "Odśnieżanie obejmuje chodniki wspólne i drogę dojazdową na terenie osiedla.", urgent: false, active: true, seen: false}
  ],
  cases: [{id: 1, title: "Domofon przy furtce", place: "Furtka główna", description: "Domofon czasami przerywa połączenie.", status: "Przekazano do serwisu", assignee: "Administracja", history: ["Zgłoszenie przyjęte.", "Przekazano do serwisu."]}],
  polls: [{id: 1, question: "Czy doświetlić dojście do furtki?", options: ["Tak, dodajmy oświetlenie", "Nie, obecne wystarcza"], votes: [7, 2], answer: null, open: true}]
};
const events = [
  ["16", "GRU", "Przegląd wentylacji", "16 grudnia · 17:00–20:00", "Prosimy o dostęp do lokalu na czas przeglądu."],
  ["19", "GRU", "Odbiór odpadów wielkogabarytowych", "19 grudnia · od 07:00", "Termin przykładowy. Punkt odbioru przy altanie śmietnikowej."]
];
const documents = [
  ["Regulamin osiedla", "Zasady korzystania z części wspólnych", "Przykładowy zapis. Przejścia i dojazdy do budynków powinny pozostawać drożne."],
  ["Kontakty do administracji", "Obsługa zgłoszeń i spraw mieszkańców", "W prototypie wybierz Zgłoś sprawę, aby przekazać usterkę do panelu administratora."]
];

const key = "nasza-wspolnota-demo-v1";
const db = JSON.parse(localStorage.getItem(key) || "null") || structuredClone(demo);
const main = document.querySelector("#main");
const sidebar = document.querySelector("#sidebar");
const dialog = document.querySelector("#dialog");
const toast = document.querySelector("#toast");
const pages = [
  ["start", "Start", "house"], ["alerts", "Ogłoszenia", "bell"], ["cases", "Sprawy", "tools"],
  ["polls", "Głosowania", "vote"], ["calendar", "Kalendarz", "calendar"], ["docs", "Dokumenty", "file"]
];
const statuses = ["Nowe", "W trakcie", "Przekazano do serwisu", "Zamknięte"];
let page = "start";
let admin = false;
let toastTimer;
let dialogAction;

function notify(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ""; }, 4200);
}

function save(message) {
  localStorage.setItem(key, JSON.stringify(db));
  render();
  notify(message);
}

const button = (label, action, type = "btn") =>
  '<button type="button" class="' + type + '" data-action="' + action + '">' + label + '</button>';
const heading = (title, action = "") =>
  '<div class="section-head"><h2>' + title + '</h2>' + action + '</div>';
const pill = (text, modifier = "") =>
  '<span class="pill ' + modifier + '">' + escapeHtml(text) + '</span>';
const casePill = item => pill(item.status, item.status === "Nowe" ? "warn" : "");
const empty = text => '<p class="empty">' + text + '</p>';
const pageHead = (title, description) =>
  '<header class="page-head"><h1>' + title + '</h1><p class="muted">' + description + '</p></header>';

function alertRow(item) {
  return '<div class="list-row">' + tile("bell") + '<div class="grow">' +
    button(escapeHtml(item.title), "alert:" + item.id, "link") +
    '<p class="muted">' + escapeHtml(item.body) + '</p></div>' +
    (item.urgent ? pill("Pilne", "warn") : "") +
    (!item.active ? pill("Archiwum", "neutral") : "") + '</div>';
}

function caseRow(item) {
  return '<div class="list-row">' + tile("tools") + '<div class="grow">' +
    button(escapeHtml(item.title), "case:" + item.id, "link") +
    '<p class="muted">' + escapeHtml(item.place) + '</p></div>' + casePill(item) + '</div>';
}

function eventRow(event, index) {
  return '<div class="list-row"><span class="date"><b>' + event[0] + '</b><small>' + event[1] +
    '</small></span><div class="grow">' + button(event[2], "event:" + index, "link") +
    '<p class="muted">' + event[3] + '</p></div></div>';
}

function pollCard(poll, onDashboard = false) {
  const title = onDashboard ? heading("Do decyzji", pill("Ankieta")) : "";
  let body = '<h3>' + escapeHtml(poll.question) + '</h3>';
  if (poll.open && poll.answer === null && !admin) {
    body += '<form data-vote="' + poll.id + '"><div class="options">' +
      poll.options.map((option, index) => '<label class="option"><input type="radio" name="answer" required value="' +
        index + '">' + escapeHtml(option) + '</label>').join("") +
      '</div><button class="btn primary" type="submit">Oddaj głos</button></form>';
  } else {
    const total = poll.votes.reduce((sum, count) => sum + count, 0);
    body += '<p class="muted">' + (poll.open ? "Ankieta otwarta" : "Ankieta zamknięta") +
      (poll.answer === null || admin ? "" : " · Twój głos zapisany") + '</p>' +
      poll.options.map((option, index) => '<div class="result"><div class="row-head"><span>' +
        escapeHtml(option) + '</span><strong>' + poll.votes[index] + '</strong></div><progress aria-label="' +
        escapeHtml(option) + '" max="' + Math.max(total, 1) + '" value="' + poll.votes[index] +
        '"></progress></div>').join("");
  }
  if (admin && poll.open) body += button("Zamknij ankietę", "closePoll:" + poll.id);
  return '<section class="card">' + title + body + '</section>';
}

function dashboard() {
  const alert = db.alerts.find(item => item.active && item.urgent);
  const poll = db.polls.find(item => item.open) || db.polls[0];
  return '<header class="hero"><div><div class="eyebrow">Ożarów Mazowiecki · 24 mieszkania</div><h1>' +
    (admin ? "Panel administratora" : "Dzień dobry, sąsiedzi!") +
    '</h1><p>' + (admin ? "Prowadź sprawy i informuj mieszkańców." : "Sprawdź, co dzieje się na naszym osiedlu.") +
    '</p></div></header>' +
    (alert ? '<section class="alert">' + tile("alert") + '<div class="alert-body">' +
      pill("Pilne ogłoszenie", "warn") + '<h3>' + escapeHtml(alert.title) + '</h3><p>' +
      escapeHtml(alert.body) + '</p></div>' + button("Szczegóły →", "alert:" + alert.id, "link") + '</section>' : '') +
    '<div class="grid"><div class="stack"><section class="card">' +
    heading("Aktualności", button("Wszystkie →", "page:alerts", "link")) +
    (db.alerts.filter(item => item.active && !item.urgent).slice(0, 3).map(alertRow).join("") || empty("Brak aktualności.")) +
    '</section><section class="card">' + heading(admin ? "Zgłoszenia mieszkańców" : "Twoje zgłoszenia",
      button("Zobacz sprawy →", "page:cases", "link")) +
    (db.cases.slice(0, 3).map(caseRow).join("") || empty("Brak zgłoszeń.")) +
    '</section></div><div class="stack">' + (poll ? pollCard(poll, true) : "") +
    '<section class="card">' + heading("Najbliższe terminy", button("Kalendarz →", "page:calendar", "link")) +
    events.map(eventRow).join("") + '</section></div></div>';
}

function render() {
  sidebar.innerHTML = '<div class="brand"><span class="logo">' + icon("house") +
    '</span><div><strong>Nasza Wspólnota</strong><small>Ożarów Mazowiecki</small></div></div>' +
    '<div><div class="nav-label">OSIEDLE</div><nav aria-label="Menu główne">' +
    pages.map(([id, label, symbol]) => '<button class="nav-button" type="button" data-action="page:' + id +
      '"' + (page === id ? ' aria-current="page"' : '') + '>' + icon(symbol) + label + '</button>').join("") +
    '</nav></div><div class="profile"><label for="role">Widok demonstracyjny</label>' +
    '<select id="role" aria-label="Widok demonstracyjny"><option value="resident">Mieszkaniec</option>' +
    '<option value="admin"' + (admin ? ' selected' : '') + '>Administrator</option></select></div>';

  const top = '<div class="top"><small class="muted">' + icon("pin") + 'Ożarów Mazowiecki</small>' +
    button(icon("plus") + (admin ? "Publikuj ogłoszenie" : "Zgłoś sprawę"), admin ? "newAlert" : "newCase", "btn primary") +
    '</div>';
  const content = {
    start: dashboard,
    alerts: () => pageHead("Ogłoszenia", "Komunikaty dotyczące osiedla.") + '<section class="card">' +
      db.alerts.filter(item => admin || item.active).map(alertRow).join("") + '</section>',
    cases: () => pageHead(admin ? "Zgłoszenia mieszkańców" : "Twoje zgłoszenia", "Status i historia spraw.") +
      '<section class="card">' + db.cases.map(caseRow).join("") + '</section>',
    polls: () => pageHead("Głosowania", "Ankiety opinii mieszkańców.") +
      (admin ? button("Utwórz ankietę", "newPoll", "btn primary") : "") +
      '<div class="stack" style="margin-top:14px">' + db.polls.map(poll => pollCard(poll)).join("") + '</div>',
    calendar: () => pageHead("Kalendarz", "Terminy przeglądów i prac.") + '<section class="card">' +
      events.map(eventRow).join("") + '</section>',
    docs: () => pageHead("Dokumenty", "Dokumenty i informacje dla mieszkańców.") +
      '<section class="card">' + documents.map(([title, description], index) =>
        '<div class="list-row">' + tile("file") + '<div class="grow">' +
        button(title, "doc:" + index, "link") + '<p class="muted">' + description + '</p></div></div>').join("") +
      '</section>'
  };
  main.innerHTML = top + content[page]();
}

function showDialog(title, body, action = null) {
  dialogAction = action;
  dialog.setAttribute("aria-label", title);
  dialog.innerHTML = '<div class="section-head"><h2>' + escapeHtml(title) + '</h2>' +
    button("Zamknij", "dismiss") + '</div>' + body;
  dialog.showModal();
}

const field = (label, name, value = "") => '<label class="field">' + label + '<input required name="' +
  name + '" maxlength="120" value="' + escapeHtml(value) + '"></label>';
const area = (label, name) => '<label class="field">' + label +
  '<textarea required name="' + name + '" maxlength="1000"></textarea></label>';
const submit = label => '<button class="btn primary" type="submit">' + label + '</button>';

const actions = {
  page(id) {
    page = id;
    render();
    window.scrollTo(0, 0);
    sidebar.querySelector('[aria-current="page"]').focus();
  },
  dismiss() { dialog.close(); },
  newCase() {
    showDialog("Zgłoś sprawę", "<form>" + field("Tytuł", "title") + field("Miejsce", "place") +
      area("Opis usterki", "description") + submit("Wyślij zgłoszenie") + "</form>", data => {
      db.cases.unshift({id: Date.now(), title: data.title, place: data.place, description: data.description,
        status: "Nowe", assignee: "", history: ["Zgłoszenie przyjęte."]});
      save("Zgłoszenie zapisane.");
    });
  },
  case(id) {
    const item = db.cases.find(entry => entry.id === id);
    const history = '<ul class="history">' + item.history.map(note => '<li>' + escapeHtml(note) + '</li>').join("") + '</ul>';
    const details = casePill(item) + '<p class="muted" style="margin-top:10px">' + escapeHtml(item.place) +
      (item.assignee ? " · " + escapeHtml(item.assignee) : "") + '</p><p>' + escapeHtml(item.description) + '</p>' + history;
    const form = admin ? '<form><label class="field">Status<select name="status">' +
      statuses.map(status => '<option' + (item.status === status ? " selected" : "") + '>' + status + '</option>').join("") +
      '</select></label>' + field("Osoba odpowiedzialna", "assignee", item.assignee) +
      area("Informacja dla zgłaszającego", "note") + submit("Zapisz aktualizację") + '</form>' : '';
    showDialog(item.title, details + form, data => {
      item.status = data.status;
      item.assignee = data.assignee;
      item.history.push(data.status + " · " + data.note);
      save("Zaktualizowano zgłoszenie.");
    });
  },
  newAlert() {
    showDialog("Publikuj ogłoszenie", "<form>" + field("Tytuł", "title") + area("Treść", "body") +
      '<label class="field">Ważność<select name="priority"><option value="normal">Zwykłe</option>' +
      '<option value="urgent">Pilne</option></select></label>' + submit("Opublikuj") + '</form>', data => {
      db.alerts.unshift({id: Date.now(), title: data.title, body: data.body, urgent: data.priority === "urgent",
        active: true, seen: false});
      save("Ogłoszenie opublikowane.");
    });
  },
  alert(id) {
    const item = db.alerts.find(entry => entry.id === id);
    showDialog(item.title, '<p>' + escapeHtml(item.body) + '</p><div style="margin-top:14px">' +
      (admin
        ? (item.seen ? "<p>Odczyt potwierdzony.</p>" : "<p>Oczekuje na potwierdzenie odczytu.</p>") +
          (item.active ? button("Przenieś do archiwum", "archiveAlert:" + id) : "")
        : item.seen ? pill("Odczyt potwierdzony") : button("Potwierdź odczyt", "seenAlert:" + id, "btn primary")) +
      '</div>');
  },
  archiveAlert(id) {
    db.alerts.find(entry => entry.id === id).active = false;
    dialog.close();
    save("Ogłoszenie przeniesiono do archiwum.");
  },
  seenAlert(id) {
    db.alerts.find(entry => entry.id === id).seen = true;
    dialog.close();
    save("Potwierdzono odczyt.");
  },
  newPoll() {
    showDialog("Utwórz ankietę", "<form>" + field("Pytanie", "question") +
      field("Pierwsza odpowiedź", "first") + field("Druga odpowiedź", "second") +
      submit("Opublikuj ankietę") + "</form>", data => {
      db.polls.unshift({id: Date.now(), question: data.question, options: [data.first, data.second],
        votes: [0, 0], answer: null, open: true});
      save("Ankieta opublikowana.");
    });
  },
  closePoll(id) {
    const poll = db.polls.find(entry => entry.id === id);
    showDialog("Zamknąć ankietę?", '<p>Po zamknięciu mieszkańcy zobaczą wynik.</p><form>' +
      submit("Zamknij ankietę") + "</form>", () => {
      poll.open = false;
      save("Ankieta zamknięta.");
    });
  },
  event(index) { showDialog(events[index][2], '<p>' + events[index][3] + '</p><p>' + events[index][4] + '</p>'); },
  doc(index) { showDialog(documents[index][0], '<p>' + documents[index][2] + '</p>'); }
};

document.addEventListener("click", event => {
  const clicked = event.target.closest("[data-action]");
  if (!clicked) return;
  const [action, value] = clicked.dataset.action.split(":");
  actions[action](action === "page" ? value : Number(value));
});

sidebar.addEventListener("change", event => {
  admin = event.target.value === "admin";
  render();
  sidebar.querySelector("#role").focus();
});

document.addEventListener("submit", event => {
  event.preventDefault();
  const values = Object.fromEntries([...new FormData(event.target)].map(([name, value]) => [name, value.trim()]));
  if (Object.values(values).some(value => !value)) {
    const invalid = [...event.target.elements].find(input => input.name in values && !values[input.name]);
    invalid.setCustomValidity("Uzupełnij to pole.");
    invalid.reportValidity();
    return;
  }
  if (dialog.contains(event.target) && dialogAction) {
    dialog.close();
    dialogAction(values);
    return;
  }
  const poll = db.polls.find(entry => entry.id === Number(event.target.dataset.vote));
  const answer = Number(values.answer);
  if (!poll || !poll.open || poll.answer !== null || admin || !Number.isInteger(answer) || !(answer in poll.options)) return;
  poll.answer = answer;
  poll.votes[answer]++;
  save("Twój głos został zapisany.");
});

dialog.addEventListener("input", event => event.target.setCustomValidity(""));
render();
