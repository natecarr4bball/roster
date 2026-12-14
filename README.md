# Roster

[Open Roster](https://natecarr4bball.github.io/roster/index.html?v=23#home) · [Start the presentation](https://natecarr4bball.github.io/roster/present.html?start&v=23#home)

Roster is a classroom recruiting demo by Nathan Carr and Luke Spicer. Use fictional details only. All recruiting activity, contacts, permissions, payments and applications are simulated. Changes stay in the browser.

## Present

The presentation opens with Jordan Ellis and a populated recruiting workspace. Use **Next** or the scene menu to move through the demo. **Reset** starts fresh, and **Exit** returns to the regular site. The presenter uses temporary storage separate from the regular demo.

Choose **Take the tour** to select a player and college, save an evaluation and open the coach shortlist. The selected player, school and grades appear together on the board.

## Development

GitHub Pages serves the root of `presentation-demo`. This release uses the website files from Roster V2 build `164823b`. Run `node scripts/preview.cjs 8027` to try the site locally at [localhost](http://127.0.0.1:8027/roster/). The checked-in site needs no runtime dependencies.

Edit the source modules named in `scripts/pack.cjs` and rebuild `roster.js` and `present.html` when changing the bundle or the base HTML. The presenter also loads `presentation.css` and `presentation.js`. Keep the asset versions and service worker cache consistent.

```sh
npm install --no-save --package-lock=false playwright@1.56.1 terser@5.51.4
node scripts/pack.cjs --check
node --test tests/core.test.cjs
npx playwright install chromium webkit
node --test tests/browser.test.cjs
```

The original Roster logo, local Barlow Condensed and DM Sans fonts, procedural jersey and field diagrams appear throughout the site. The map uses state boundaries from [U.S. Atlas](https://github.com/topojson/us-atlas). Font and map licenses are included.
