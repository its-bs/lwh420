# 12 Step workbook apps

Private, offline 12 Step workbooks that run as installable web apps. Answers stay on the phone unless the person shares or backs them up.

- `/` Life with Hope, for Marijuana Anonymous
- `/na/` Clean Steps, for Narcotics Anonymous (unofficial)
- `/aa/` Sober Steps, for Alcoholics Anonymous (unofficial)
- `/workbooks/` My Workbooks: turns any workbook PDF into a workbook app, on the person's own device

All three share `app/app.js` and `app/app.css`. What differs is in `content/`. See [content/README.md](content/README.md) to change content or add another fellowship.

## My Workbooks (`/workbooks/`)

A person chooses a workbook PDF they have. The app reads it in the browser with pdf.js (`app/pdf2wb.js`), guesses its parts (Steps, chapters, days...), sections, questions, reading text, checkboxes and tables, and shows the result for checking (`app/maker.js`). They can fix anything that came out wrong, then save. The workbook then runs on the same app code as the fellowship apps (`workbooks/wb.html` loads it from storage and starts `app/app.js`), with the PDF itself on a PDF tab and its own answers, backups and passcode.

Nothing is uploaded and no PDF is stored in this repository. Backups made inside one of these workbooks carry the workbook too, so the Restore button on the My Workbooks page can rebuild it on a new phone (the PDF is added again on its PDF tab).

What it can't do yet: scanned PDFs (pictures of text, no OCR), and pages laid out in several columns come out jumbled.
