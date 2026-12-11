# Fellowship content

Each workbook app is the same code (`app/app.js`, `app/app.css`) with a different content file here.
The content file sets `window.WB` before `app/app.js` loads.

| App | Folder | Content | Book |
|---|---|---|---|
| Life with Hope (Marijuana Anonymous) | `/` | `ma.js` | Free PDF from MA, downloaded once and kept offline |
| Clean Steps (Narcotics Anonymous) | `/na/` | `na.js` | The member adds their own PDF of the Basic Text, 6th Edition |
| Sober Steps (Alcoholics Anonymous) | `/aa/` | `aa.js` | Big Book chapter PDFs on aa.org, opened in the browser |

Each app keeps its own answers (its own IndexedDB database, named by `id`), its own backups and its own service worker cache, so they can be installed side by side on one phone.

## The `WB` object

```js
window.WB={
 id:'cleansteps',            // storage name. Never change it after release: answers are stored under it
 backupApp:'cleansteps-workbook', backupFile:'Clean-Steps', version:1,
 name:'Clean Steps', short:'Clean Steps', tagline:'12 Step workbook for NA members',
 cleanWord:'clean',          // "Time clean", "clean date". AA uses 'sober'
 jft:{title,tab,note},       // optional: the daily actions checklist (default "Just for Today")
 daily:{title,note},         // optional: the daily inventory (default "Daily Check-in")
 P,                          // 12 spiritual principles, one per Step
 T,                          // tables: {key:{r:rows, c:[column | [column, [checkbox options]]]}}
 S,                          // Steps (below)
 D,                          // daily inventory: [question, mode] with mode 0 yes/no, 1 yes/no + detail, 2 text
 JF,                         // daily actions: [{id,q,m:0}]. Ids must stay stable
 book:{...},                 // below
 about:'...'                 // copyright and affiliation note on the Backup tab
};
```

### Steps

`S` is a list of `[step number, step text, sections]`. A section is `[title, page, items]`, where `page` is a printed page number in the book (0 for no 📖 button). An item is:

- `'Question text'`: a text answer
- `['w','Word']`: dictionary definition and "what it means to me"
- `['c','Statement']`: a checkbox
- `['n','Note']`: guidance text, no answer
- `['t','tableKey']`: a table from `T`

Answers are stored by position (`step.section.item`). Adding items at the end of a section is safe; inserting or reordering moves people's existing answers to the wrong question, so only do that before an app is released.

### Book

- `mode:'pdf'`: `url` is a free PDF the app can download. `off` is PDF page minus printed page.
- `mode:'own'`: the member chooses a PDF they own. `off` is the default offset, and the Book tab lets them correct it for their copy. `buy` links to where to get it.
- `mode:'links'`: `links` is `[[title, url, firstPage, lastPage]]`. Page buttons open the chapter PDF that holds the page, at that page.

Common to all: `title`, `tab` (tab label), `stepPages` (one printed page per Step), `readings` (`[[title, page]]`, add a third element `1` when the page is a PDF page rather than a printed page), `readingsNote`, `extra` (`[[title, url]]` web links).

### Optional fields

Used by workbooks made in My Workbooks (`/workbooks/`), and available to any content file:

- `unit`: what a part is called. Default `'Step'`. `''` shows titles only.
- `plain:1`: show "Chapter 2: Title" headings instead of a principle badge. `P` then holds the part titles.
- `nums`: printed numbers for the parts when they don't run 1, 2, 3 (for example `[2,3,5]`).
- `tenth`: show the Step 10 pointer to the daily inventory. Default on for the fellowship apps.
- `counter:false`: hide the clean time counter. Empty `D` or `JF` hides the Inventory or Today tab.
- `homeLink:[url, label]`: a link at the top of the dashboard.
- `book.cal:false`: page numbers are PDF pages, so no "page links landing on the wrong page?" box. `book.addTitle` changes the heading of the "add your copy" card.

## Adding a fellowship

1. Copy `na/` to a new folder and change the name, colours and `theme-color` in its `index.html`, its `manifest.webmanifest`, the cache name prefix in its `sw.js`, and its icons.
2. Write `content/<folder>.js`. Use a new `id`.
3. Add `../content/<folder>.js` to the `SHELL` list in its `sw.js`.

## Copyright

This repository is public. Only put text in a content file that you wrote, or that you have permission to publish.
The MA content is the Life with Hope workbook, used as before. The NA and AA prompts were written for these apps and do not copy the NA Step Working Guides, the Basic Text, the Big Book, or the other reference workbooks. They point to page numbers instead.
