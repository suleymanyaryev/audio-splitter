# 02: Loudness controls: summary, inline settings and the ⋯ menu

**What to build:** The Loudness panel's two rows of sliders and buttons become one Loudness row: a summary button naming the settings, Find splits (N), and a `⋯` menu. The summary button unfolds the settings inline, between the Loudness row and the curve, so the whole curve and its threshold line stay in sight while tuning. Whether they are unfolded is remembered in the browser. The `⋯` menu holds Find duplicates and Clear all splits…. The duplicate search reports in the track list's title row, and the contrast lane hides while contrast is Off. Spec: `.scratch/ui-revamp/spec.md`, section "Loudness controls (loudness-curve widget)".

**Blocked by:** 01 (Track list: one row per track). The duplicate search's status moves into the title row 01 rebuilds.

**Status:** resolved

- [x] The Loudness row holds the summary button, Find splits (N) and the `⋯` menu button. The panel keeps its place on the page; merging it into the Whole file panel is 04.
- [x] The summary reads like "−34.7 dB · 2.0 s gap · 15.0 dB deep · contrast off", or "contrast 5.4 dB" while On. It comes from a pure formatter with its own spec, using the sliders' readouts, and updates live.
- [x] The summary button is a disclosure (`aria-expanded`, `aria-controls`). Unfolded, it shows the silence threshold, minimum gap length, depth, the contrast Off / On control and the contrast threshold (disabled while Off), then Restore built-in and Save as default, with their current tooltips and disabled rules.
- [x] The unfolded state is kept in browser storage, read and written in try/catch. A throwing storage leaves the settings folded and the page working.
- [x] Find splits stays in place when nothing new is proposed, disabled, with "No new splits at these settings" as its reason.
- [x] The `⋯` menu holds Find duplicates and Clear all splits… (in rust). Clear all splits… opens the existing clear-splits dialog. Find duplicates starts the search and closes the menu.
- [x] The duplicate search's "Finding duplicates…", result line and failure alert show in the track list's title row, after "N of M included".
- [x] The contrast lane renders only while contrast is On.
- [x] Dragging the threshold and depth lines on the curve works as before.
- [x] New `UiMenu` in the kit, on Reka UI, with its spec: button-anchored, icon items, a danger item, separators, flat (no shadow).
- [x] DESIGN.md: `UiMenu`, and the loudness controls as built.
- [x] Specs: `LoudnessSettings.spec.ts` covers the summary, unfolding and its storage, the menu and the disabled Find splits. The page spec covers the duplicate status in the track list's title row.
- [x] One CHANGELOG line. The Checkpoint tier passes.

## Comments

- The Loudness row and the unfolded settings are one component, `LoudnessSettings`, in the Loudness panel's body above the curve, so 04 can move it into the Whole file panel whole. Until then the panel's title row holds only "Loudness".
- The unfolded state is folded on a first visit, as for blocked storage. It lives in `src/widgets/loudness-curve/api/saved-settings-unfolded.ts` (key `audio-splitter:loudness-settings-unfolded`) and a `ref` in the component, with no store: only that component reads it.
- The summary button carries a chevron (ChevronDown folded, ChevronUp unfolded) and a tooltip, "Show the settings" or "Hide the settings". Its accessible name is the summary itself.
- The ⋯ button is named "More actions". Find duplicates uses ScanSearch, Clear all splits… uses Eraser, so it shares no icon with Delete split (Trash2).
- Find duplicates is a disabled menu item while it cannot run, which includes while a search runs. Clear all splits… is a disabled item while there is no split.
- Clear all splits… keeps today's rule: it asks first only when there are edits or pending splits to lose, and clears at once otherwise. The dialog's title and buttons ("Clear splits?", "Keep splits", "Clear splits") do not change.
- In the unfolded settings, Restore built-in comes before Save as default, as the ticket lists them. Contrast and its threshold wrap as one group, so the threshold stays beside its switch.
- The duplicate status in the track list's title row: "Finding duplicates…" and the result line share one `role="status"` line, and the failure is a `role="alert"` in rust. The status checks moved from `LoudnessSettings.spec.ts` to the page spec.
- `UiMenu` takes its items as data (`label`, `icon`, `danger`, `disabled`, `select`, or `'separator'`) and its trigger is a `UiIconButton`. It is not modal, so the page keeps scrolling while it is open.
- New pure formatter `formatSettingsSummary` (`src/widgets/loudness-curve/lib/format-settings-summary.ts`).
- README.md and docs/architecture.md list the unfolded state among what is kept in `localStorage`.
