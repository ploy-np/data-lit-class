/* Weekly schedule: reads schedule/<semester>.txt and builds the table in schedule.html.
   Each week has two sessions: Tuesday (1 hr) and Friday (2 hr, the lecture).
   The text format is described at the top of each .txt file. No dependencies.
   Page set-up (in schedule.html):  <body data-semester="2026-2nd" data-repo="owner/repo">
   Optional:  data-details="file.txt"  a second file that adds
   note, activities, due, present and clo to each week, shown in an extra column.
   URL options:  ?s=2025-2nd  opens an archived semester;  ?today=2027-01-13  fakes today's date. */
(function () {
  "use strict";

  var COURSE = "2301266 Elementary Data Literacy";
  var HEADER_KEYS = ["semester", "year", "time", "room", "announcement"];
  var WEEK_KEYS = ["week", "date", "kind", "title", "lesson", "note", "materials", "activities", "due", "present", "clo",
                   "tue", "tue-topic", "tue-kind", "fri", "fri-topic", "fri-kind"];
  var KINDS = ["", "exam", "break"];
  var SESSIONS = [
    { day: "Tue", key: "tue", hrs: "1 hr" },
    { day: "Fri", key: "fri", hrs: "2 hr" }
  ];
  var MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  var DATE_RE = /^(\d{1,2})(?:\s*[–-]\s*\d{1,2})?\s+([A-Za-z]{3})/;

  var params = new URLSearchParams(location.search);
  var body = document.body;
  var semester = (params.get("s") || body.getAttribute("data-semester") || "").replace(/[^A-Za-z0-9_-]/g, "");
  var file = "schedule/" + semester + ".txt";
  var details = body.getAttribute("data-details") || "", COLS = details ? 4 : 3;
  var SPAN = details ? ' colspan="2"' : "";
  var warnings = [];

  function $(id) { return document.getElementById(id); }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function warn(line, msg) { warnings.push("line " + line + ": " + msg); }

  /* ---------- inline text: [text](url) and **bold** ---------- */
  function inline(raw, line) {
    if (/\[[^\]]*\]\([^)]*$/.test(raw) || /\[[^\]]*$/.test(raw)) warn(line, "a link is missing its closing bracket: " + raw);
    var out = esc(raw);
    out = out.replace(/\[([^\]]+)\]\(([^)\s]*)\)/g, function (m, text, url) {
      if (/^todo/i.test(url) || url === "") return '<span class="todo" title="link coming soon">' + text + "</span>";
      if (!/^(https?:\/\/|mailto:|[\w.\/#-]+$)/i.test(url)) { warn(line, "not a web link: " + url); return text; }
      var ext = /^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : "";
      return '<a href="' + url + '"' + ext + ">" + text + "</a>";
    });
    return out.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
  }

  /* ---------- parser ---------- */
  function parse(text, tag) {
    var blocks = [{ fields: {}, line: 1 }], cur = blocks[0], lastKey = null;
    text.split(/\r?\n/).forEach(function (rawLine, i) {
      var n = tag ? tag + " " + (i + 1) : i + 1, s = rawLine.trim();
      if (s === "" || s.charAt(0) === "#") return;
      if (/^-{3,}$/.test(s)) { cur = { fields: {}, line: n }; blocks.push(cur); lastKey = null; return; }
      var item = s.match(/^[-*]\s+(.*)$/);
      if (item) {
        if (!lastKey) { warn(n, "a list item with no key above it"); return; }
        cur.fields[lastKey].push({ text: item[1], line: n });
        return;
      }
      var kv = s.match(/^([A-Za-z][A-Za-z-]*)\s*:\s*(.*)$/);
      var allowed = blocks.length === 1 ? HEADER_KEYS : WEEK_KEYS;
      if (kv && allowed.indexOf(kv[1].toLowerCase()) >= 0) {
        lastKey = kv[1].toLowerCase();
        cur.fields[lastKey] = kv[2] ? [{ text: kv[2], line: n }] : [];
        return;
      }
      if (kv && /^[a-z-]+$/i.test(kv[1]) && !/^https?$/i.test(kv[1])) warn(n, 'unknown key "' + kv[1] + '" (ignored)');
      else warn(n, "not understood (missing a key, or a \"- \" in front?): " + s);
      lastKey = null;
    });
    var header = {};
    Object.keys(blocks[0].fields).forEach(function (k) { header[k] = (blocks[0].fields[k][0] || {}).text || ""; });
    return { header: header, weeks: blocks.slice(1).filter(function (b) { return Object.keys(b.fields).length; }) };
  }

  // add the details file to the weeks, matched by week number
  function merge(weeks, extra) {
    extra.forEach(function (x) {
      var w = first(x, "week"), b = weeks.filter(function (y) { return first(y, "week") === w; })[0];
      if (!w || !b) { warn(x.line, "no week " + (w || "number") + " in " + file); return; }
      ["note", "activities", "due", "present", "clo"].forEach(function (k) { if (x.fields[k]) b.fields[k] = x.fields[k]; });
    });
  }

  function first(b, k) { var v = b.fields[k]; return v && v.length ? v[0].text : ""; }
  function lineOf(b, k) { return (b.fields[k] || [{ line: b.line }])[0].line; }

  /* ---------- sessions: the Tue and Fri rows of a week ---------- */
  function sessionsOf(b) {
    return SESSIONS.filter(function (s) { return b.fields[s.key]; }).map(function (s) {
      return { def: s, date: first(b, s.key), line: lineOf(b, s.key) };
    });
  }

  /* ---------- dates: "6 Jan" + year; a month that goes backwards moves to the next year ---------- */
  function assignDates(weeks, year) {
    var y = parseInt(year, 10), prevMonth = -1;
    function toDate(text, line, day) {
      var m = text.match(DATE_RE);
      if (!m || !(m[2].toLowerCase() in MONTHS)) { warn(line, 'date should look like "6 Jan": ' + text); return null; }
      var mon = MONTHS[m[2].toLowerCase()];
      if (prevMonth >= 0 && mon < prevMonth) y += 1;
      prevMonth = mon;
      if (isNaN(y)) return null;
      var d = new Date(y, mon, parseInt(m[1], 10));
      if (day && ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()] !== day)
        warn(line, text + " " + y + " is not a " + { Tue: "Tuesday", Fri: "Friday" }[day]);
      return d;
    }
    weeks.forEach(function (b) {
      b.sessions = sessionsOf(b);
      b.sessions.forEach(function (s) { if (s.date) s.when = toDate(s.date, s.line, s.def.day); });
      var d = first(b, "date");
      if (d) b.when = toDate(d, lineOf(b, "date"));
    });
  }
  function today() {
    var t = params.get("today"), m = t && t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    var d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  /* ---------- rendering ---------- */
  function list(entries, fn) {
    if (!entries || !entries.length) return "";
    if (entries.length === 1) return "<div>" + fn(entries[0]) + "</div>";
    return "<ul>" + entries.map(function (e) { return "<li>" + fn(e) + "</li>"; }).join("") + "</ul>";
  }
  function inl(e) { return inline(e.text, e.line); }
  function rowAttrs(cls, isNow) { return ' class="' + cls.join(" ") + '"' + (isNow ? ' id="now"' : ""); }
  function stateClasses(x) { var c = []; if (x.isNow) c.push("now"); if (x.isPast) c.push("past"); return c; }
  function nowTag(x) { return x.isNow ? '<span class="now-tag">next class</span>' : ""; }

  // a whole-week row: midterm week, exams, breaks
  function wholeRow(b, kind) {
    var cls = ["k-" + (kind || "class")].concat(stateClasses(b));
    var head = '<td class="c-week" data-label="Week">' + esc(first(b, "week")) + "</td>" +
               '<td class="c-date" data-label="Date">' + esc(first(b, "date") || (kind === "exam" ? "TBA" : "")) + nowTag(b) + "</td>";
    if (kind === "break")
      return "<tr" + rowAttrs(cls, b.isNow) + ">" + head + '<td class="c-break"' + SPAN + '>' +
        inline(first(b, "title") || "No class", lineOf(b, "title")) + "</td></tr>";
    var lesson = list(b.fields.lesson, inl), mat = list(b.fields.materials, inl);
    if (mat) mat = '<div class="scope">' + (kind === "exam" ? '<div class="scope-label">Scope</div>' : "") + mat + "</div>";
    return "<tr" + rowAttrs(cls, b.isNow) + ">" + head + '<td class="c-lesson" data-label="Topic"' + SPAN + ">" + lesson + mat + "</td></tr>";
  }

  function sessionDate(s) {
    return '<span class="day">' + s.def.day + "</span> " + esc(s.date) + '<span class="hrs">' + s.def.hrs + "</span>" + nowTag(s);
  }

  // the Friday lecture: the topic cell; rowspan > 1 when Tuesday shares it;
  // onTue: the lecture is on Tuesday only, because Friday has no class
  function lectureCell(b, rowspan, onTue) {
    var span = rowspan > 1 ? ' rowspan="' + rowspan + '"' : "", sh = rowspan > 1 || onTue ? " shared" : "";
    var lesson = list(b.fields.lesson, inl) || '<span class="tba">To be announced</span>';
    if (b.fields.note) lesson += '<div class="note">' + b.fields.note.map(inl).join("<br>") + "</div>";
    if (b.fields.materials) lesson += '<div class="mat">' + list(b.fields.materials, inl) + "</div>";
    var cell = '<td class="c-lesson' + sh + '" data-label="Topic"' + span + ">" + lesson + "</td>";
    if (!details) return cell;
    var acts = list(b.fields.activities, inl);
    (b.fields.present || []).forEach(function (e) { acts += '<div><span class="pill pink">' + inl(e) + "</span></div>"; });
    (b.fields.due || []).forEach(function (e) { acts += '<div><span class="pill yellow">Due: ' + inl(e) + "</span></div>"; });
    if (first(b, "clo")) acts += '<div class="clo">CLO ' + esc(first(b, "clo")) + "</div>";
    return cell + '<td class="c-act' + sh + '" data-label="Lab & project"' + span + ">" + acts + "</td>";
  }

  function weekRows(b) {
    var rows = [], n = b.sessions.length;
    // tue-topic: same  →  Tuesday and Friday share one topic cell
    var same = first(b, "tue-topic").toLowerCase() === "same" && !first(b, "tue-kind");
    var friKind = first(b, "fri-kind").toLowerCase(), friBreak = friKind === "break";
    if (friKind && !friBreak) warn(lineOf(b, "fri-kind"), 'fri-kind should be break: "' + friKind + '"');
    var shared = n === 2 && same && !friBreak;
    b.sessions.forEach(function (s, i) {
      var cls = ["k-class", "s-" + s.def.key].concat(stateClasses(s));
      var week = i === 0 ? '<td class="c-week" data-label="Week" rowspan="' + n + '">' + esc(first(b, "week")) + "</td>" : "";
      var date = '<td class="c-date" data-label="Session">' + sessionDate(s) + "</td>";
      if (shared) {
        if (i === 0) cls.push("s-shared");
        rows.push("<tr" + rowAttrs(cls, s.isNow) + ">" + week + date + (i === 0 ? lectureCell(b, n) : "") + "</tr>");
        return;
      }
      if (s.def.key === "fri" && friBreak) {
        cls[0] = "k-break";
        rows.push("<tr" + rowAttrs(cls, s.isNow) + ">" + week + date + '<td class="c-break"' + SPAN + '>' +
          (list(b.fields["fri-topic"], inl) || "No class") + "</td></tr>");
        return;
      }
      if (s.def.key === "tue" && same && friBreak) {
        cls.push("s-shared");
        rows.push("<tr" + rowAttrs(cls, s.isNow) + ">" + week + date + lectureCell(b, 1, true) + "</tr>");
        return;
      }
      if (s.def.key === "tue") {
        var tkind = first(b, "tue-kind").toLowerCase(), topic = b.fields["tue-topic"];
        if (tkind && tkind !== "break") warn(lineOf(b, "tue-kind"), 'tue-kind should be break: "' + tkind + '"');
        if (tkind === "break") {
          cls[0] = "k-break";
          rows.push("<tr" + rowAttrs(cls, s.isNow) + ">" + week + date + '<td class="c-break"' + SPAN + '>' +
            (topic ? list(topic, inl) : "No class") + "</td></tr>");
          return;
        }
        var t = topic && topic.length ? list(topic, inl) : '<span class="tba">To be announced</span>';
        rows.push("<tr" + rowAttrs(cls, s.isNow) + ">" + week + date + '<td class="c-lesson" data-label="Topic"' + SPAN + ">" + t + "</td></tr>");
        return;
      }
      // Friday: the lecture
      rows.push("<tr" + rowAttrs(cls, s.isNow) + ">" + week + date + lectureCell(b, 1) + "</tr>");
    });
    return rows.join("");
  }

  function rowHTML(b) {
    var kind = first(b, "kind").toLowerCase();
    if (KINDS.indexOf(kind) < 0) { warn(lineOf(b, "kind"), 'kind should be exam or break: "' + kind + '"'); kind = ""; }
    if (kind || !b.sessions.length) return wholeRow(b, kind);
    return weekRows(b);
  }

  function render(texts) {
    var data = parse(texts[0]), h = data.header;
    if (details) merge(data.weeks, parse(texts[1], "details").weeks);
    assignDates(data.weeks, h.year);
    var t = today(), next = null;
    // every dated item (sessions and whole-week rows), in file order
    var items = [];
    data.weeks.forEach(function (b) { if (b.sessions.length) items.push.apply(items, b.sessions); else items.push(b); });
    items.forEach(function (x) {
      if (!x.when) return;
      if (x.when < t) x.isPast = true;
      else if (!next) next = x;
    });
    // teacher version only: highlight the next class (today included) if it is at most 6 days away
    if (details && next && (next.when - t) / 864e5 <= 6) next.isNow = true;

    if (h.semester) { $("sched-semester").textContent = "Semester " + h.semester; document.title = "Weekly schedule " + h.semester + " · " + COURSE; }
    $("sched-when").textContent = [h.time, h.room].filter(Boolean).join(" · ");
    if (h.announcement) { var a = $("sched-announce"); a.innerHTML = inline(h.announcement, 0); a.hidden = false; }

    $("sched-body").innerHTML = data.weeks.map(rowHTML).join("");
    if ($("now") && $("sched-jump")) $("sched-jump").hidden = false;
    showWarnings();
  }

  function showWarnings() {
    var box = $("sched-warn");
    if (!warnings.length) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = "<b>Check " + esc(file) + ":</b><ul>" + warnings.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>";
  }

  /* edit link for the GitHub web editor */
  var repo = body.getAttribute("data-repo");
  if (repo && $("sched-edit")) $("sched-edit").href = "https://github.com/" + repo + "/edit/main/" + file;
  else if ($("sched-edit")) $("sched-edit").hidden = true;

  if (!semester) { $("sched-body").innerHTML = '<tr><td colspan="' + COLS + '">No semester set.</td></tr>'; return; }
  function load(f) {
    return fetch(f, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(f + ": " + r.status + " " + r.statusText); return r.text(); });
  }
  Promise.all((details ? [file, details] : [file]).map(load))
    .then(render)
    .catch(function (e) {
      var hint = location.protocol === "file:" ? " Opened from a file: run  python3 -m http.server  in this folder and open http://localhost:8000/schedule.html" : "";
      $("sched-body").innerHTML = '<tr><td colspan="' + COLS + '">Could not load ' + esc(file) + " (" + esc(String(e.message || e)) + ")." + esc(hint) + "</td></tr>";
    });
})();
