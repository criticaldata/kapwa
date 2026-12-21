# KAPWA

The KAPWA page for MIT Critical Data. It announces the shared first activity (collect a story about flourishing, trust, or life with AI from someone unlike you), describes the three research projects open to newcomers (SALAMIN, WorldMedQA, QISSA), explains how groups work (mixed teams, check-ins in place of deadlines), and holds the story garden where finished pieces are shown.

The content comes from the December 20 KAPWA call and the "KAPWA next steps" summary.

It is a plain static site with no build step: HTML, CSS and a little JavaScript.

```
index.html          the main page
prompt-sheet.html   one-page printable prompt sheet (no script, a few examples)
project-menu.html   printable menu of all six projects, to send with the interest form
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

## Common edits

**Add a link.** Fill in the URLs in `js/config.js`. Any link left empty shows as "coming soon" on the page instead of breaking.

**Add a story.** Add an entry to `js/stories.js`. The file explains each field and includes an example. Only add a story once both people in the pair have agreed to it being shown publicly. To withdraw a story, delete its entry.

**Change the timeline.** Edit the "The path ahead" section near the bottom of `index.html`.

## Still to decide (from the next-steps summary)

These are not settled yet. The page uses a placeholder or the most cautious option for each.

- **The name.** The page uses KAPWA as a plain word, glossed as the Filipino concept of the shared self. The expansion "Knowledge, AI, and Peer Wellbeing across Ages" is not used until the team decides.
- **Consent rule.** The "Consent and care" section is a draft: both people agree to recording, both agree separately to public posting, a parent or guardian agrees for anyone under 18, and either person can withdraw a story at any time. The team should confirm or revise it.
- **Submission route and reviewer.** Who receives finished stories and checks them against the consent rule before posting. Set `submitStoryUrl` in `js/config.js` once decided.
- **Sister site links.** Flourishing as an Infrastructure, Trust as an Infrastructure, and the AI stories collection. The AI stories site still needs an owner.
- **Moderators.** The page says "the moderators" without naming them until the triage team is confirmed.
- **Dates.** The timeline uses the suggested sequence from the summary. None of the dates were fixed on the call.
