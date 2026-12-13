# Roster

A classroom demo of an athlete recruiting website and installable web app by Nathan Carr and Luke Spicer.

## Explore the demo

Use **Open demo** to try the athlete dashboard. You can edit a profile, explore fictional colleges, save schools, try local message drafts, and simulate the four subscription plans.

This is a prototype. All schools, coaches, and athlete examples are fictional. Payments and coach messages are simulated. Changes are saved only in the current browser.

## Source

The site uses HTML, CSS, and JavaScript with no build step or paid API. `index.html` is the entry point. The web app manifest and service worker support installation in compatible browsers and cached offline use.

The logo is the original Roster logo from our business plan.


## Development branch: recruiting workspace

Open the existing athlete dashboard and use **Tools** or **Explore more of Roster** to access college fit, calendar, local feed, sport statistics, activity and the recruiting résumé. Use **For coaches → Open coach workspace** on the landing page to explore sample recruits, shortlist stages, comparison, scouting notes, team planning and fictional job listings. The original profile preview and subscription flows remain available.

All data is fictional or stored locally in the current browser. Do not enter real minor-athlete data, contact details or sensitive records. The coach role is a simulated workspace, not authentication or authorization. No checkout charges, coach messages or job applications are sent.

### Local testing on the iMac

```sh
git fetch origin
git switch upgrade/recruiting-workspace
python3 -m http.server 8000
```

Open http://localhost:8000 in Safari or Chrome. For automated checks, use Node.js 22 or a compatible version in a separate terminal:

```sh
node --test tests/core.test.cjs
npm install --no-save --package-lock=false playwright@1.56.1
npx playwright install chromium webkit
node --test tests/browser.test.cjs
```

The tests cover filtering, saved state, price preservation, parsing, code-size budget, desktop and mobile WebKit workflows, escaped user text, and offline behavior. A browser emulator is not a replacement for testing the actual iPhone. No production database or paid service is required.

### Release checklist

- Confirm all regression tests pass, inspect the original landing page and athlete tools, and review desktop/mobile layouts on real devices.
- Test the existing PWA installation, offline reload and upgrade from the prior service worker version. Check that all original images and fonts load.
- Review keyboard navigation, focus, screen reader labels, contrast and reduced motion. Check Safari Web Inspector and browser console.
- Run Lighthouse for the landing page and dashboard; record actual device performance results. Do not merge until the demo is stable.
- Keep this branch separate until reviewed. Preserve the existing main branch and GitHub Pages deployment.
- Production work remains separate: authentication and role permissions, coach verification, moderation and age-appropriate privacy, consent, real database, audited video storage, payments, compliance and monitoring.

### Roster Studio — expanded recruiting experience

The original logo, editorial landing page, four plans and athlete workflows remain intact. Studio adds a command center, readiness checklist, priority actions, upcoming dates, college-fit recommendations, performance goals and records, a categorized highlight library, and local analytics with a separate fictional activity cohort. The journey board keeps its stage controls and drag-and-drop, with per-school visit details, illustrative offer status and a local timeline.

The coach workspace adds position targets, depth charts, structured evaluations, a prospect watchlist, recruiting territories, a scouting calendar, and 30 fictional coach/program profiles. Global search, grouped/collapsible desktop navigation, an optional dark workspace, mobile controls and reduced-motion-aware styling are included. A guardian checklist and moderation queue are explicitly simulated; they do not grant permissions or collect consent.

There are 150 fictional athletes across 15 sports, 50 fictional schools, 30 illustrative coach profiles, 25 fictional jobs, and 210 illustrative cohort activity records. Athlete discovery paginates results. New data, goals and planning actions are stored only on this device. No live accounts, real recruiting, payments, analytics tracking, moderation privileges or paid services are introduced.

### Mobile release v17

The phone and desktop use the same release. The mobile bottom navigation has a full Menu with every athlete and coach page, direct launch links, quick access to new tools, theme controls and Refresh demo. Online reloads prefer the current deployed HTML; JavaScript and CSS use a release-specific version, and a complete offline snapshot remains available. If an older installed version still appears, reload twice or close and reopen the browser or installed app. Refreshing does not delete browser-local data.

### Coach workflow refinements

Discover now supports sorting by name, GPA and graduation year, and filtering to shortlisted prospects. Jobs can be searched by title, institution or region and filtered by sport, employment type and saved status. The prospect board exports a CSV of fictional athlete details and stages only; private scouting notes and message drafts are excluded. All filters and downloads are local to the demo.

### Security and accessibility safeguards

The static demo validates and bounds stored profile data, school IDs, message drafts, video links, and calendar dates. It recovers from malformed local storage. A restrictive meta Content Security Policy limits executable resources and frames; external video playback is opt-in through the highlight player, without fetching provider thumbnails in the background. Inline styles are retained for the original design. This is defense in depth for a local demo, not server-side authentication or an audited production security boundary. Keyboard skip navigation focuses the current main content without changing the route.

### Artwork performance

The five original PNGs remain in the repository. The web app uses optimized WebP copies: 11,576,981 bytes of original artwork reduced to 607,696 bytes (94.8% smaller). The app icon PNGs are unchanged. Run `python3 scripts/optimize_artwork.py` with Pillow installed to regenerate the copies. Verify visual quality on real devices before release.

## Threadline design preview — v18 (not published)

This separate design branch starts from the tested mobile v17 build. It replaces the campaign with a procedural rotating jersey and interactive scouting story, removes artificial default artwork from rendered views, and applies a shared editorial sports design language to existing screens. No new accounts, tracking, payments or services. The live presentation branch is deliberately unchanged.

Run `python3 -m http.server 8018 --bind 127.0.0.1` from this branch and open `http://127.0.0.1:8018/`. All demo changes remain browser-local. Use a separate port to avoid replacing the public origin's service worker or local data.

## Fieldwork — independent Roster identity (v19)

An alternate review branch, not published. The player file, sport diagrams and athlete/coach roles lead the homepage instead of an illuminated object. Warm paper, cobalt and editorial product typography extend to both workspaces. The interactive jersey is retained as a secondary athlete story. Existing app logic, pricing, data and simulation boundaries are preserved. Run locally with Python on port 8019.
