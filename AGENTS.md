# Rules for anyone (or any agent) changing this page

This repo is **public**. Read this before touching it.

1. **True only.** Everything shown comes from the record. Never add a number, result or claim the record doesn't hold. No rankings, traffic or money.
2. **Never public:** client names (podcast guests on published pages are fine), people's names, emails, prices, server paths, keys, internal ids.
3. **`content/data.json` is written by the script.** Don't edit it.
4. **Plain words.** A landscaping owner should get it in one read. Short sentences, no jargon, no em dashes, no emoji, no eyebrow labels.
5. **The look.** Midnight #191919, Cloud #F5F7F2, Limeade #ACE71D, Gator #5DCA4A, Twilight #6938EF. Anton for headings, Inter for the rest. Green and purple never blend. No snow, no holiday lights. Keep it a yard: new ideas should be things you'd find in one, and each should mean something or be a small seasonal joy.
6. **Fast on phones.** Under 400 draw calls (`tools/check.mjs` prints them), no video, no outside scripts, fonts or images.
7. **Decor** lives in `content/notes.json`: `{"type": "gnome", "at": [x, z], "from": "2027-02-10", "until": "2027-02-16"}`. Types: birdbath, gnome, pumpkin, flamingo, flag, bench, feeder. Two to four at a time. New types go in `DECOR` in `assets/scene.js`; add the name here too.
8. **Look at it** at phone and desktop size, by day and at night, before and after shipping. A passing check is not a look.
9. **Ship only through the ship command** on Mercury's server. It checks, publishes, checks again and rolls back a bad version.
