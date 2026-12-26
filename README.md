# 2301266 Elementary Data Literacy: course site

A small course site for GitHub Pages, using the same Chula theme and schedule engine as `../../2301458-Applied-DL/applied-dl-class`. The content comes from `../Elementary Data Literacy - Course Plan and Projects v2.docx`.

```
index.html              the homepage: about the course, slide cards (one per deck)
schedule.html           the weekly schedule, scoring and grading; opened from the homepage button
schedule/2026-2nd.txt   the semester's weeks, in plain text: the only file to edit during the semester
assets/js/schedule.js   reads schedule/<semester>.txt and builds the schedule table (two sessions a week)
assets/css/theme.css    the shared Chula theme; the 2301266 additions are at the end
assets/js/icons.js      shared line icons
assets/img/             Chula logos
wNN-*.html              lecture decks (Friday sessions); PDFs in pdf/
assets/js/slides.js     the slide engine (with assets/js/math.js and assets/vendor/katex/ for formulas)
code/wNN-demo.ipynb     live-demo notebooks, one per deck (built by tools/make_demo_notebooks.py)
data/shop/              synthetic data for the running example, the Baan Khanom (บ้านขนม) online shop
tools/                  scripts that build the data, the figures and the notebooks
```

## Weekly schedule

Every week has two sessions: **Tuesday (1 hr)** and **Friday (2 hr)**. The Friday session holds the lecture and lab. The Tuesday session shows "To be announced" until you give it a `tue-topic:`. The format is explained at the top of the `.txt` file. Use `tue:` and `fri:` for the dates and `lesson:`, `note:`, `materials:`, `activities:`, `due:`, `present:` and `clo:` for the Friday lecture. Use `tue-topic:` for Tuesday (`tue-topic: same` gives Tuesday the same topic as Friday, in one merged cell), and `tue-kind: break` for a Tuesday holiday. Whole-week rows (midterm week, exams) use `kind: break` or `kind: exam`.

**Edit during the semester.** On github.com, open `schedule/<semester>.txt`, click the pencil, edit and click *Commit changes*. The page updates after about a minute. If a line can't be read, or a date is not a Tuesday/Friday, a red box under the table names the line.

**New semester.**
1. Copy the last file to `schedule/<new semester>.txt`, then update `semester:`, `year:` (the calendar year of the first class) and the dates.
2. In `schedule.html`, change `data-semester="..."` on `<body>`.
3. Commit. Old semesters stay online at `schedule.html?s=2026-2nd`.

The next class is highlighted automatically. To preview another date, add `?today=2027-02-03` to the schedule page URL. To view the page locally, run `python3 -m http.server` in this folder and open `http://localhost:8000/`. The site is public: keep student names and scores out of it.

## Lecture slides

Each deck is one HTML file (`w08-preprocessing.html`, `w09-text-preprocessing.html`, `w10-dim-reduction.html`). Open it in a browser, locally or on the site.

**Keys:** → / space next step, ← back, **N** speaker notes (only in the teacher's local copy, see below), **O** overview of all slides, **P** print view, **F** full screen. Slides advance one fragment at a time; quick-check answers appear on the next →.

**New deck.** Copy an existing deck and keep the structure: `<section class="slide">` per frame, `class="divider" data-title="..."` for section dividers (the roadmap builds itself), `class="fragment"` for step-by-step reveals, and `<aside class="notes">` for draft notes, which `python3 tools/split_notes.py` moves out before you commit. Add a `materials:` link in `schedule/<semester>.txt` and a card in `index.html` (copy an `<article class="ch">`).

**PDF for students.** `./make-pdf.sh w08-preprocessing` (needs Google Chrome) writes `pdf/w08-preprocessing.pdf`; with no argument it builds every `wNN-*.html`.

## Speaker notes are private
The notes are not in the public slides. They live in `speaker-notes/<deck>.js`, which git ignores, so they never reach GitHub or the class site. **N** works only when you open a deck from the folder on the teacher's computer; on the public site there are no notes and no notes button.

- **Change a note:** edit `speaker-notes/<deck>.js`. The key (`n012`) matches `data-note="n012"` on the slide.
- **Add notes to a new slide:** write `<aside class="notes">…</aside>` in the slide, then run `python3 tools/split_notes.py` before committing. It moves the note to the private file.
- **Never** use `git add -f` on `speaker-notes/`. A pre-commit hook on the teacher's computer blocks notes from being committed. A new clone does not have the hook or the notes.
- Git does not back the notes up. The only copies are on the teacher's computer and wherever odrive syncs them.

## Data and figures

The shop data is synthetic (fixed seed) and has planted problems: duplicated exports, text prices, Buddhist Era dates, province spellings, duplicate customer ids, messy review text. Rebuild in this order (needs pandas, scikit-learn, matplotlib, umap-learn, pythainlp, nbformat):

```
python tools/make_shop_data.py        # data/shop/*.csv
python tools/export_figs.py           # assets/fig/*/*.svg and assets/fig/numbers.json (numbers quoted on the slides)
python tools/make_demo_notebooks.py   # code/w08-demo.ipynb, w09, w10
```

If you change the data, re-run all three and check the slide numbers against `assets/fig/numbers.json` and the notebook outputs. `data/shop/clean/` is the **answer key** (the true, clean tables): the W8 notebook checks its result against it. It is public on the site; leave it out of the repo before a graded lab uses the same data.

The notebooks open in Colab from the schedule links and read the data from the site; run locally (from `code/`), they read `../data/shop/`. Edit the cells in `tools/make_demo_notebooks.py`, not in the `.ipynb` files.

