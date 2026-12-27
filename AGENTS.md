# Rules for anyone (or any agent) changing this page

This repo is **public**. Read this before touching it.

1. **True only.** Everything shown comes from the record. Never add a number, result or claim the record doesn't hold. No rankings, traffic or money.
2. **Never public:** client names (podcast guests on published pages are fine), people's names, emails, prices, server paths, keys, internal ids.
3. **`content/data.json` is written by the script.** Don't edit it.
4. **Plain words.** A landscaping owner should get it in one read. Short sentences, no jargon, no em dashes, no emoji, no eyebrow labels.
5. **The look.** Midnight #191919, Cloud #F5F7F2, Limeade #ACE71D, Gator #5DCA4A, Twilight #6938EF. Anton for headings, Inter for the rest. Green and purple never blend. No snow, no holiday lights. Keep it a yard: new ideas should be things you'd find in one, and each should mean something or be a small seasonal joy.
6. **Fast on phones.** At most 420 draw calls on a desktop and 350 on a phone (`tools/check.mjs` prints them), no video, no outside scripts, fonts or images. Every texture is drawn in code. Small parts don't cast shadows: each shadow is a second draw. The yard has three quality levels: `high` (desktop), `mid` (phones, older laptops) and `low` (no graphics chip: one finished still picture). Test the others with `?q=mid` and `?q=low`.
7. **Decor** lives in `content/notes.json`: `{"type": "gnome", "at": [x, z], "from": "2027-02-10", "until": "2027-02-16"}`. Types: birdbath, gnome, pumpkin, flamingo, flag, bench, feeder. Two to four at a time. New types go in `DECOR` in `assets/yard/build.js`; add the name here too. Keep decor off the spots where Mercury parks.
8. **Look at it** at phone and desktop size, by day and at night, before and after shipping. A passing check is not a look. The yard has to look real: real materials, real light, nothing flat or toy-like. If a change looks less real than what's there, drop it.
9. **Ship only through the ship command** on Mercury's server. It checks, publishes, checks again and rolls back a bad version.
10. **Who did what is a fact too.** Which model did a step comes from the record. If the record doesn't say, the page says we didn't record it. Never guess a model. The roles and the "who does which part" list are in `content/workflow.json` (`crew`, `parts`); change them only when Mercury's jobs really change.
11. **Not for search engines.** The robots line in `index.html` and the header on the website keep this page out of Google. Neither comes off without Matt's yes.
12. **A new file in `assets/yard/`** also needs a line in the import map in `index.html`, or browsers can mix old and new parts.
13. **The button at the top answers one question: does a person have to do anything?** It only says yes when Mercury has really asked someone something, and tapping it always says what to do and how. Never show a problem without the next step. No vague lines like "waiting on a person".
