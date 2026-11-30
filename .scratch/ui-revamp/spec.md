# UI revamp: a calmer, more compact review screen

Status: ready-for-agent

A layout revamp of the review screen, outside the milestone sets: it teaches no audio idea, so it has no concept note. Settled in a grilling session on 2026-11-28. The sketch is the design canvas "Review Screen Revamp" (https://claude.ai/artifact/XjFPQqVoJJE9FfWoJ4B892): the whole screen, a close-up of the track list's row states, and the loudness controls unfolded. Where the sketch and this spec differ, this spec wins.

One pull request on `feat/ui-revamp`, one commit per area in this order: track list, loudness controls, zoom panel, page layout, header. Each commit carries its own CHANGELOG line and DESIGN.md change and passes the Checkpoint tier.

## Problem Statement

- Many features landed recently and the review screen has become confusing. Every button is on screen all the time, including the ones that cannot do anything right now ("Find splits (0)", "Save as default", "Restore built-in", the Apply and pending-split buttons in the zoom panel). Greyed-out buttons still take room and attention.
- The Loudness panel mixes settings I tune once per file (four sliders and the contrast switch) with actions I press often, in two right-aligned rows. The panel's title sits halfway between the two rows and lines up with neither.
- The track list is too spacious. Every row is as tall as a 32 px button, and every track takes two rows: a track row and a "Split N" row that repeats the next track's start time. Only about four tracks fit in view.
- The zoom panel's title row is the most crowded on the screen: the view switch, up to six icon buttons, the play speed and an always-visible volume slider.
- The page spends height on panels that repeat each other. The Tracks panel at the bottom repeats the whole-file view's numbered splits, and Export to folder… sits below the fold on a 1100 px tall window.

## Solution

- **Track list: one row per track.** Rows are 28 px.
  - A checkbox includes the track in the export; unchecked means a left-out track.
  - The split a track starts at is no longer a row of its own. Its confidence shows as a dot on the track's Start time: hollow for likely, filled for doubtful, none for sure or manual. Clicking the Start time selects that split, and the selected split shows as a rust line on the boundary between the two rows.
  - The row's one button, "Delete split N", deletes the split the track starts at, joining the track onto the one before. It shows on hover, on the selected row and whenever focus is inside the row.
  - A match shows as a small chip beside the name, which dismisses it.
  - The title row keeps the track name prefix field and says how many tracks are included. The duplicate search's progress, result and failure also show there.
  - Track lengths read `2:13` when every track is under an hour.
- **Whole file panel: one panel for the whole file.** The whole-file view, the track strip and the loudness curve stack under one title.
  - Export to folder… moves into this panel's title row, beside "34 tracks · 33 included".
  - The track strip is 28 px. It keeps the split buttons between blocks, dashes left-out tracks, and shows names only where they fit; lengths go.
  - A Loudness row sits above the curve. It holds:
    - A summary button that names the settings ("−34.7 dB · 2.0 s gap · 15.0 dB deep · contrast off").
    - Find splits (N).
    - A `⋯` menu holding Find duplicates and Clear all splits….
  - The summary button unfolds the settings inline, between the Loudness row and the curve, so the whole curve and its threshold line stay in sight while tuning. The four settings, Save as default and Restore built-in live there. Whether they are unfolded is remembered in the browser.
  - The contrast lane is hidden while contrast is Off.
  - Find splits stays in place when nothing new is proposed, disabled, with "No new splits at these settings" as its reason.
- **Zoom panel: editing in the title row, playing under the view.**
  - The title row holds the Split | Track | Range control and the editing actions of the view on show: Add split, Add pending split, Apply (N), Delete pending split, Delete split, and Remove track in the Track view.
  - A player bar under the view holds: Back to start, Play, the playhead's time over the length, the play speed (its reset button and slider), the volume (its mute button and slider), and Export track… or Export range…. Both controls keep today's behaviour; they only move.
- **The title-row rule**, for every panel: a button that cannot apply in the current view is hidden; a button that applies but is blocked right now stays, disabled, and its tooltip says why. Apply shows only while there are pending splits, as "Apply (N)".
- **Header**: one theme button showing the theme in effect, opening a System / Light / Dark menu.
- **Spacing**: 16 px between panels and 24 px page side margins.

## User Stories

### Track list

1. As a reviewer, I want each track on one row, so that I see three times as many tracks without scrolling.
2. As a reviewer, I want 28 px rows, so that the list reads as a compact table instead of a column of buttons.
3. As a reviewer, I want a checkbox at the start of each row, so that I can see at a glance which tracks the export will skip.
4. As a reviewer, I want to uncheck a track to leave it out and check it to bring it back, so that the box does what the eye button did.
5. As a reviewer, I want a track left out as a duplicate to show unchecked, so that left out by hand and left out as a duplicate look the same in the list.
6. As a reviewer, I want a hollow rust dot on a track's Start time when the split it starts at is likely, so that I can find splits worth a second listen.
7. As a reviewer, I want a filled rust dot when that split is doubtful, so that the least sure splits stand out the most.
8. As a reviewer, I want no dot when the split is sure or manual, so that the dots mean "check me".
9. As a reviewer, I want the dot's tooltip to give the confidence and its measures, so that I learn why the splitter doubts it.
10. As a reviewer, I want clicking a track's Start time to select the split it starts at, so that I can still select a split from the list without split rows.
11. As a reviewer, I want clicking anywhere else on a row to select the track, so that track selection works as before.
12. As a reviewer, I want the selected split drawn as a rust line on the boundary between its two rows, with its Start time in rust, so that the list shows the selected split as the whole-file view does.
13. As a reviewer, I want a "Delete split N" button on a row, so that I can join a track onto the one before without opening the split.
14. As a reviewer, I want the first track to have no Delete split button, so that the button never offers a split that does not exist.
15. As a reviewer, I want a row's button to show only on hover, on the selected row and while focus is inside the row, so that the list is calm until I reach for a row.
16. As a keyboard user, I want Tab to reach a row's button and show it, so that hiding it on hover does not hide it from me.
17. As a reviewer, I want a match shown as a chip beside the track's name ("duplicate of 05", "part of 18 from 1:40.2"), so that it takes no extra row.
18. As a reviewer, I want the chip's × to dismiss the match, and clicking its words to select the matched track, so that both still work.
19. As a reviewer, I want the track name prefix field to stay in the track list's title row, so that I see the names update as I type, right above them.
20. As a reviewer, I want the title row to say "33 of 34 included", so that I know what the export will write.
21. As a reviewer, I want the duplicate search's progress, result and failure in the track list's title row, so that they appear where the matches land.
22. As a reviewer, I want track lengths written as `2:13` while every track is under an hour, so that the Length column is narrow and quick to read.
23. As a reviewer, I want the track list as tall as the zoom panel beside it, so that the space next to the zoom view is used.
24. As a reviewer, I want renaming a track to work as before (click the name, type, Enter), so that the compact row does not cost me the inline field.

### Whole file panel

25. As a reviewer, I want the whole-file view, the track strip and the loudness curve in one panel, so that the three timelines line up and the page loses two title rows.
26. As a reviewer, I want Export to folder… in the Whole file panel's title row, so that the main action is above the fold.
27. As a reviewer, I want the title row to say "34 tracks · 33 included", so that the count the old Tracks panel gave is still there.
28. As a reviewer, I want the track strip 28 px tall, still selecting tracks and splits, still dashing left-out tracks, so that it keeps its jobs in less room.
29. As a reviewer, I want a block's name shown only when it fits, so that a long file's strip does not overflow.
30. As a reviewer, I want a summary button naming the current settings, so that I can read them without the sliders on screen.
31. As a reviewer, I want that button to unfold the settings inline, between the Loudness row and the curve, so that the whole curve and its threshold line stay visible while I tune.
32. As a reviewer, I want the summary to update live as I move a slider, so that it always names what is in effect.
33. As a reviewer, I want whether the settings are unfolded remembered across a reload, so that I do not reopen them for every file.
34. As a reviewer, I want Save as default and Restore built-in inside the unfolded settings, so that they sit next to the values they save and restore.
35. As a reviewer, I want the contrast threshold disabled while contrast is Off, so that it is clear the threshold does nothing then.
36. As a reviewer, I want the contrast lane hidden while contrast is Off, so that the panel is shorter when I am not using contrast.
37. As a reviewer, I want Find splits (N) beside the summary, so that the action I press most stays in sight.
38. As a reviewer, I want Find splits to stay in place, disabled, with "No new splits at these settings" when N is 0, so that the row does not jump as I move a slider.
39. As a reviewer, I want Find duplicates and Clear all splits… in a `⋯` menu, so that a rare action and a destructive one are out of the everyday row.
40. As a reviewer, I want Clear all splits… to still ask before it deletes my edits, so that moving it into a menu does not make it riskier.
41. As a reviewer, I want dragging the threshold and depth lines on the curve to work as before, so that the curve stays a direct control.

### Zoom panel

42. As a reviewer, I want only the view switch and that view's editing actions in the zoom panel's title row, so that the row is short and every button in it does something.
43. As a reviewer, I want a button that cannot apply in the view on show hidden (Delete split outside the Split view, Add split in the Track view), so that I am not shown buttons I cannot use.
44. As a reviewer, I want a button that applies but is blocked right now disabled, with a tooltip saying why (Export track while pending splits exist), so that I know what to do to unblock it.
45. As a reviewer, I want Apply to appear only while there are pending splits, as "Apply (N)", so that it tells me how many it will apply.
46. As a reviewer, I want Delete pending split to appear only while a pending split is selected, so that it shows when it has a subject.
47. As a reviewer, I want a Remove track button in the Track view's title row, so that track removal keeps a home now the track list's rows lost theirs.
48. As a reviewer, I want Back to start, Play, the playhead's time, the play speed and the volume in a bar under the view, so that playing sits next to what I am hearing.
49. As a reviewer, I want the playhead's time shown as "0:00:41.20 / 0:02:13.15", so that I know where I am in what is playing.
50. As a reviewer, I want the mute button and the play speed's reset button to work as before in the player bar, so that moving them costs me nothing.
51. As a reviewer, I want Export track… or Export range… at the end of the player bar, so that exporting what I hear is next to playing it.
52. As a reviewer, I want every key of the review screen to work as before, so that the layout change costs me no habits.

### Header and page

53. As a user, I want one theme button showing the theme in effect, which opens a System / Light / Dark menu, so that the header has room to spare.
54. As a user, I want the theme choice remembered and applied before first paint as before, so that the new button changes only how I reach it.
55. As a reviewer, I want 16 px between panels and 24 px page margins, so that more of the review fits on one screen.
56. As a reviewer, I want the shortcuts dialog to describe the new gestures (clicking a Start time selects a split), so that it stays true to the screen.

## Implementation Decisions

### Behaviour that does not change

- Nothing in the split store's rules changes. Deleting a split, track removal, leaving a track out, renaming, matches, pending splits, the discard question and the edit ledger keep their actions and meaning. This is a layout change on top of them.
- The row's button is "Delete split N", where N is the split the row's track starts at. It calls the existing delete-split action, not track removal. No new term enters the glossary: the label names a split, not a merge.
- Track removal (both ends of a track, as GLOSSARY.md defines it) moves to a "Remove track" icon button in the zoom panel's title row, in the Track view only. It gets no key.

### Track list widget

- One row per track. The track row's columns: include checkbox, number, name (with its match chips), Start (with the confidence dot), Length, the row's button.
- The include checkbox drives the existing leave-out toggle. It is checked when the track is not left out, for any reason.
- The Start cell is its own button: clicking it selects the split the track starts at. Track 1 has no such split, so its Start is plain text. Clicking the rest of the row selects the track, as now.
- The selected split marks the top boundary of the row whose track starts at it: a 2 px rust line, and that row's Start in rust. It is the same rust the whole-file view and the strip light.
- The confidence dot replaces the "likely" / "doubtful" word. Its accessible name and tooltip carry the band and the measures, as the word's tooltip does now.
- The row's button uses the new `xs` icon button. It is visible on hover, on the selected track's row, on the selected split's row, and on focus-within.
- Match chips replace the match line under the name: the chip's words select the matched track, its × dismisses the match.
- Lengths drop the hour field when every track is under an hour. Start times keep their full form whenever the source file is an hour or longer.
- The list fills the height the zoom panel sets beside it, with its own scroll, instead of a fixed height.
- The title row holds, in order: the title, "N of M included", the duplicate search status, and the prefix field (compact text field, unchanged).
- The duplicate search status moves here from the loudness settings: "Finding duplicates…" while running, the result line after, the failure as an alert in rust.

### Loudness controls (loudness-curve widget)

- The settings component splits into a Loudness row and an unfolded settings area.
- The Loudness row holds the summary button, Find splits (N) and the `⋯` menu button.
- The summary button is a disclosure (`aria-expanded`, `aria-controls`). Its text is built by a pure formatter from the current settings, with the same readouts the sliders show (the silence threshold in dB, not the offset the save-as-default tooltip names).
- The unfolded area holds the silence threshold, minimum gap length, depth, the contrast Off / On control and the contrast threshold (disabled while Off), then Restore built-in and Save as default.
- The unfolded state is a per-viewer convenience in browser storage, read and written defensively (a failing storage leaves it folded), the way the theme choice is stored. It is not file-level state and not an edit.
- The contrast lane renders only while contrast is On.
- The `⋯` menu holds Find duplicates and Clear all splits…. Clear all splits… opens the existing clear-splits dialog. Find duplicates starts the search and closes the menu.

### Whole file panel (review page)

- The Whole file panel holds the whole-file view, the track strip, the Loudness row, the unfolded settings and the loudness curve, sharing one time axis under the curve.
- The Loudness and Tracks panels are removed. The Tracks panel's export button moves to the Whole file title row unchanged: same label, same disabled rules.
- The strip's height drops to 28 px. Its block layout stops showing lengths and shows a name only where it fits. Split buttons between blocks and dashed left-out blocks stay.

### Zoom panel (review page and split-zoom widget)

- Title row: the Split | Track | Range control, then the editing actions under the title-row rule:
  - Split view: Add split, Delete split.
  - Track view: Add pending split, Apply (N) while pending splits exist, Delete pending split while one is selected, Remove track.
  - Range view: Add split.
- Player bar, a new row under the view, in order:
  - Left: Back to start, Play / Pause (the panel's one primary icon button), the playhead's time over the subject's length.
  - Right: the play speed control and the volume control as they are today (reset button and compact slider; mute button and compact slider), a divider, Export track… or Export range… (absent in the Split view).
- The speaker button keeps muting. Hiding the volume slider behind it was dropped: it would take mute away and need a popover the kit lacks, and the player bar has room.
- The saved-file line after a single export stays under the player bar.
- Every key keeps its binding and behaviour.

### Header

- The three-way theme control becomes one icon button. Its icon shows the theme in effect, and it opens a menu of System / Light / Dark with the current choice checked. The theme store and the pre-paint head script do not change.

### Kit

- **`UiMenu`** (new): a button-anchored menu on Reka UI's dropdown menu. Items are buttons with an optional icon, a danger variant in rust, and separators. Flat: surface, an edge border, panel corners, no shadow.
- **`UiCheckbox`** (new): a native-feeling checkbox on Reka UI's checkbox. A label (visible or accessible-only), `control` corners, an ink check on surface, the focus ring.
- **`UiIconButton`** gains `xs` (24 px) for table rows, and a ghost look for in-row and player-bar buttons: no border at rest, the edge border on hover.

### DESIGN.md

- Layout: 16 px between panels and 24 px page side margins (the `page` and `xl` steps change, or new steps are added and the old ones retired).
- Components: `UiMenu`, `UiCheckbox`, the `xs` and ghost icon buttons. Table rows use `xs`, replacing "`sm` for table rows".
- A named rule for title-row buttons: hidden when it cannot apply, disabled with a reason when blocked, a count in the label when it acts on several.
- The track list and the loudness controls described as built.

### Docs

- CHANGELOG.md: one line per area commit.
- The shortcuts dialog's Track list section changes: "Click a row: select that track" and "Click a Start time: select the split there".
- AGENTS.md's code layout: unchanged. No slice is added or removed. The Tracks panel's export stays in the track-strip slice.
- GLOSSARY.md: unchanged.

## Testing Decisions

- A good test drives the screen as the user does, through roles, labels and visible text, and asserts what the user sees or what the stores now hold. It does not assert classes, layout pixels or component internals. Hover-only visibility is asserted through focus-within and the selected row, which jsdom can model, and left to the browser spec for the pointer.
- **The page spec (`ReviewPage.spec.ts`) is the main seam.** It mounts the whole review screen on real stores. New and changed cases:
  - A row's Delete split deletes the split its track starts at.
  - Clicking a Start time selects that split and opens the Split view.
  - The duplicate search reports in the track list's title row.
  - Remove track in the Track view removes the selected track.
  - The title-row rule for each view: which buttons exist, which are disabled and with what reason, and "Apply (N)".
  - The player bar's controls play, pause, go back to start and export.
  - Export to folder… is in the Whole file panel.
  - Its existing "title row's icon buttons", "Delete split", "pending splits" and "single export" blocks are updated rather than duplicated.
- **Widget specs** for behaviour inside one widget:
  - `TrackList.spec.ts`: one row per track, the checkbox, the dots and their accessible names, lengths without hours, match chips, buttons reachable by focus.
  - `LoudnessSettings.spec.ts`: the summary text, unfolding and its remembered state (including a throwing storage), the `⋯` menu items, Find splits disabled with its reason, the contrast threshold disabled while Off.
  - `TrackStrip.spec.ts` and its block layout spec: the shorter strip still selects splits and tracks and dashes left-out tracks; names only where they fit.
  - `ShortcutsDialog.spec.ts`: follows the shortcut text change.
- **Kit specs**: new `UiMenu.spec.ts` and `UiCheckbox.spec.ts` beside the existing `UiSegmentedControl.spec.ts` and `UiDialog.spec.ts`, their prior art. `UiIconButton.spec.ts` gains the `xs` size and the ghost look.
- **Playwright joins the Final tier**:
  - `export.spec.ts` follows Export to folder… to the Whole file panel.
  - `theme.spec.ts` follows the theme menu.
  - A new spec covers the track list in a real browser: hover shows a row's button, unchecking leaves a track out, clicking a Start time selects the split.
- The formatters (the settings summary, lengths without hours) are pure functions with their own specs, after the `format-readout` and `format-spectrogram-readout` prior art.

## Out of Scope

- Any change to detection, the split store's rules, matches, export output or file names.
- New keys or gestures, beyond the Start-time click.
- A phone or narrow-window layout: the app stays desktop Chrome only.
- Moving the track name prefix anywhere else.
- Dropping the track strip or the contrast lane altogether.
- Restyling the canvases (waveform, loudness curve, spectrogram) beyond the strip's height and the contrast lane's visibility.

## Further Notes

- Albert Sans has no tabular figures (see the ui-polish spec), so the Start and Length columns align by a fixed column width, not by `font-variant-numeric`.
- The sketch's waveforms and data are generated, not a real file. Its spacing and sizes follow DESIGN.md's tokens, and the build follows DESIGN.md where the two disagree.
- The release type follows CHANGELOG.md's version rules: the layout changes, nothing the export writes does.
