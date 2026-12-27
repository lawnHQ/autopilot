# The autopilot page

A public page that shows what Mercury, Lawn & Land's AI agent, does for the Lawn & Land website: https://lawnandlandmarketing.com/autopilot/

It is a living yard. Mercury drives a loop between six stops, and everything growing there is real work.

| In the yard | What it is |
|---|---|
| Stake in the seed bed | a topic waiting its turn |
| Pot in the greenhouse | an article in progress (a flower means it passed) |
| Tree in the grove | a published article |
| Flowering bush | a published podcast page |
| Flower out front | a page improvement |
| Tree line at the back | the older posts |
| Blade of grass under the yard | one day; taller means more got done, a bloom means something went live |

The sky follows Eastern time. Below the grass: what's growing, what's coming, and one layer of soil per week of history.

## How it stays true

- A script on Mercury's server writes `content/data.json` from its own records every hour. **Nobody edits that file by hand.**
- Mercury looks at the page once a week on a phone and a desktop, refreshes the note, the decorations and any clumsy wording, and improves the graphics when it has a better idea.
- Every design change passes `tools/check.mjs` (real browser, five sizes) before and after it goes live. A bad one is rolled back.

## Files

| File | What it holds |
|---|---|
| `content/workflow.json` | the title, the six stops and the rules, in plain words |
| `content/notes.json` | Mercury's note and the yard decorations |
| `content/plain.json` | plain-language versions of technical titles |
| `content/jobs.json` | which stop a new scheduled job belongs to |
| `content/data.json` | the record (script only) |
| `assets/scene.js` | the 3D yard |
| `assets/app.js`, `assets/style.css`, `index.html` | the rest of the page |
| `assets/vendor/three.js` | three.js, trimmed (MIT) |

Preview: run `python3 -m http.server` in the folder above this one and open `/autopilot/`. Add `?sky=night`, `dawn`, `day` or `dusk` to see each sky, and `?still` to stop the motion.

## Using it for another agent

Copy the repo, rewrite `content/workflow.json` (keep the six stop ids), and point a script at that agent's records to write `content/data.json` in the same shape. The page draws itself from those files.
