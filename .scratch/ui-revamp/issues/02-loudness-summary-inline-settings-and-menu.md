# 02: Loudness controls: summary, inline settings and the ⋯ menu

**What to build:** The Loudness panel's two rows of sliders and buttons become one Loudness row: a summary button naming the settings, Find splits (N), and a `⋯` menu. The summary button unfolds the settings inline, between the Loudness row and the curve, so the whole curve and its threshold line stay in sight while tuning. Whether they are unfolded is remembered in the browser. The `⋯` menu holds Find duplicates and Clear all splits…. The duplicate search reports in the track list's title row, and the contrast lane hides while contrast is Off. Spec: `.scratch/ui-revamp/spec.md`, section "Loudness controls (loudness-curve widget)".

**Blocked by:** 01 (Track list: one row per track). The duplicate search's status moves into the title row 01 rebuilds.

**Status:** ready-for-agent

- [ ] The Loudness row holds the summary button, Find splits (N) and the `⋯` menu button. The panel keeps its place on the page; merging it into the Whole file panel is 04.
- [ ] The summary reads like "−34.7 dB · 2.0 s gap · 15.0 dB deep · contrast off", or "contrast 5.4 dB" while On. It comes from a pure formatter with its own spec, using the sliders' readouts, and updates live.
- [ ] The summary button is a disclosure (`aria-expanded`, `aria-controls`). Unfolded, it shows the silence threshold, minimum gap length, depth, the contrast Off / On control and the contrast threshold (disabled while Off), then Restore built-in and Save as default, with their current tooltips and disabled rules.
- [ ] The unfolded state is kept in browser storage, read and written in try/catch. A throwing storage leaves the settings folded and the page working.
- [ ] Find splits stays in place when nothing new is proposed, disabled, with "No new splits at these settings" as its reason.
- [ ] The `⋯` menu holds Find duplicates and Clear all splits… (in rust). Clear all splits… opens the existing clear-splits dialog. Find duplicates starts the search and closes the menu.
- [ ] The duplicate search's "Finding duplicates…", result line and failure alert show in the track list's title row, after "N of M included".
- [ ] The contrast lane renders only while contrast is On.
- [ ] Dragging the threshold and depth lines on the curve works as before.
- [ ] New `UiMenu` in the kit, on Reka UI, with its spec: button-anchored, icon items, a danger item, separators, flat (no shadow).
- [ ] DESIGN.md: `UiMenu`, and the loudness controls as built.
- [ ] Specs: `LoudnessSettings.spec.ts` covers the summary, unfolding and its storage, the menu and the disabled Find splits. The page spec covers the duplicate status in the track list's title row.
- [ ] One CHANGELOG line. The Checkpoint tier passes.
