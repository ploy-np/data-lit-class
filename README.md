# 2301266 Elementary Data Literacy: course site

A one-page course site for GitHub Pages, using the same Chula theme and schedule engine as `../../2301458-Applied-DL/applied-dl-class`. The content comes from `../Elementary Data Literacy - Course Plan and Projects v2.docx`.

```
index.html              the page: weekly schedule, about the course, scoring, assessment criteria (rubrics)
schedule/2026-2nd.txt   the semester's weeks, in plain text: the only file to edit during the semester
assets/js/schedule.js   reads schedule/<semester>.txt and builds the schedule table (two sessions a week)
assets/css/theme.css    the shared Chula theme; the 2301266 additions are at the end
assets/js/icons.js      shared line icons
assets/img/             Chula logos
```

## Weekly schedule

Every week has two sessions: **Tuesday (1 hr)** and **Friday (2 hr)**. The Friday session holds the lecture and lab. The Tuesday session shows "To be announced" until you give it a `tue-topic:`. The format is explained at the top of the `.txt` file. Use `tue:` and `fri:` for the dates and `lesson:`, `note:`, `materials:`, `activities:`, `due:`, `present:` and `clo:` for the Friday lecture. Use `tue-topic:` for Tuesday, and `tue-kind: break` for a Tuesday holiday. Whole-week rows (midterm week, exams) use `kind: break` or `kind: exam`.

**Edit during the semester.** On github.com, open `schedule/<semester>.txt`, click the pencil, edit and click *Commit changes*. The page updates after about a minute. If a line can't be read, or a date is not a Tuesday/Friday, a red box under the table names the line.

**New semester.**
1. Copy the last file to `schedule/<new semester>.txt`, then update `semester:`, `year:` (the calendar year of the first class) and the dates.
2. In `index.html`, change `data-semester="..."` on `<body>`.
3. Commit. Old semesters stay online at `index.html?s=2026-2nd`.

The next class is highlighted automatically. To preview another date, add `?today=2027-02-03` to the URL. To view the page locally, run `python3 -m http.server` in this folder and open `http://localhost:8000/`. The site is public: keep student names and scores out of it.
