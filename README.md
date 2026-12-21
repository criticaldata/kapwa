# KAPWA

The KAPWA page for MIT Critical Data. It announces the shared first activity (collect a story about flourishing, trust, or life with AI from someone unlike you), describes the three research projects open to newcomers (SALAMIN, WorldMedQA, QISSA), explains how groups work (mixed teams, check-ins in place of deadlines), and holds the story garden where finished pieces are shown.

The content comes from the December 20 KAPWA call and the "KAPWA next steps" summary.

It is a plain static site with no build step: HTML, CSS and a little JavaScript.

```
index.html          the main page
prompt-sheet.html   one-page printable prompt sheet (no script, a few examples)
project-menu.html   printable menu of all six projects, to send with the interest form
consent-form.html   printable consent form for both people (and a guardian if under 18)
css/style.css       all styles
js/config.js        links: interest form, story submission, the three sister sites
js/stories.js       the stories shown in the garden
js/main.js          behaviour: breathing guide, scroll reveals, story filter, ambient sound
js/translate.js     language picker and "read this in your language?" suggestion
assets/             the MIT Critical Data logo
```

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Publish with GitHub Pages

In the repo settings, open Pages and choose "Deploy from a branch", branch `main`, folder `/ (root)`.

## Translation

The globe button in the header (and on the two printable pages) translates the page with Google Translate. Google's script only loads after someone picks a language, so English visitors load nothing from Google. If a visitor's browser prefers a language other than English, a small note offers to translate the page; closing it is remembered. The choice carries across all three pages.

Machine translation makes mistakes, and the note says so. Words that should never be translated (the Kapwa wordmark, SALAMIN, WorldMedQA, QISSA) carry `translate="no"`. To add or remove a language, edit the `LANGS` list at the top of `js/translate.js`.

## Small touches

- **Spark deck** (Themes section): 24 opening questions, eight per theme, dealt one at a time. The cards are written in `index.html`, so they translate with the rest of the page. Add, edit or remove a card by changing its `<li class="spark-card">`.
- **Sky:** the hero's colours follow the visitor's own clock: dawn (5–9), day, dusk (17–20) and night (with a moon and fireflies). Add `?sky=dawn`, `?sky=dusk` or `?sky=night` to the address to preview one.
- **Background sound:** forest wind and chimes, rain, a stream, or birdsong, all generated in the browser with no audio files. Off by default.

## Common edits

**After changing CSS or JS,** bump the `?v=` number on the `css/style.css` and `js/…` links in all four HTML pages, so returning visitors get the new files instead of a cached copy.

**Add a link.** Fill in the URLs in `js/config.js`. Any link left empty shows as "coming soon" on the page instead of breaking.

**Add a story.** Add an entry to `js/stories.js`. The file explains each field and includes an example. Only add a story once both people in the pair have agreed to it being shown publicly. To withdraw a story, delete its entry.

**Change the timeline.** Edit the "The path ahead" section near the bottom of `index.html`.

## Decided

- **The name.** KAPWA is both the Filipino word for the self we share with others and an acronym: Knowledge, AI, and Peer Wellbeing across Ages. The hero shows both.
- **Moderators.** Sparsh Roy, Anthony Nguyen and Nishita Chavan. They are named in the "How we gather" and Join sections, on the prompt sheet, the project menu and the consent form. To change them, search the files for their names.

## Still to decide (from the next-steps summary)

These are not settled yet. The page uses a placeholder or the most cautious option for each.

- **Consent rule.** The "Consent and care" section is a draft: both people agree to recording, both agree separately to public posting, a parent or guardian agrees for anyone under 18, and either person can withdraw a story at any time. The team should confirm or revise it.
- **Submission route and reviewer.** Who receives finished stories and checks them against the consent rule before posting. Set `submitStoryUrl` in `js/config.js` once decided.
- **Sister site links.** Flourishing as an Infrastructure, Trust as an Infrastructure, and the AI stories collection. The AI stories site still needs an owner.
- **Dates.** The timeline uses the suggested sequence from the summary. None of the dates were fixed on the call.
