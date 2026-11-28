# 01: Track list: one row per track

**What to build:** The track list shows one 28 px row per track instead of a track row and a split row each. A checkbox includes the track in the export. The split a track starts at shows as a confidence dot on its Start time, and clicking that Start time selects the split, drawn as a rust line on the boundary between the two rows. The row's one button, "Delete split N", deletes the split the track starts at, joining it onto the track before. Track removal loses its row button, so it moves to a "Remove track" button in the zoom panel's title row, in the Track view, in this same ticket. Spec: `.scratch/ui-revamp/spec.md`, sections "Track list widget" and "Behaviour that does not change".

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Each track is one row, and the "Split N" rows are gone. Columns: include checkbox, number, name, Start, Length, the row's button.
- [x] The checkbox is checked unless the track is a left-out track, by hand or as a duplicate. Toggling it leaves the track out or brings it back, as the eye button did, and the X key still does the same.
- [x] A likely split shows a hollow rust dot on the Start time, a doubtful one a filled dot, a sure or manual one none. The dot's accessible name and tooltip give the confidence band and its measures.
- [x] Clicking a Start time selects the split there and opens the Split view. Track 1's Start is plain text. Clicking elsewhere on a row selects the track, as now.
- [x] The selected split shows as a 2 px rust line on the top boundary of the row whose track starts at it, with that row's Start in rust.
- [x] "Delete split N" deletes the split the row's track starts at, through the existing delete-split action. Track 1 has no such button.
- [x] The row's button shows on hover, on the selected track's or selected split's row, and on focus-within. Tab reaches it.
- [x] Matches show as chips beside the name. The chip's words select the matched track, and its × dismisses the match.
- [x] Lengths drop the hour field when every track is under an hour. Start times keep their full form for a source file an hour or longer.
- [x] The list fills the zoom panel's height, with its own scroll, instead of a fixed height.
- [x] The title row keeps the track name prefix field and adds "N of M included".
- [x] The zoom panel's title row has "Remove track" in the Track view, doing track removal on the selected track, with no key.
- [x] New `UiCheckbox` in the kit, on Reka UI, with its spec. `UiIconButton` gains the `xs` size (24 px) and the ghost look, covered in its spec.
- [x] The shortcuts dialog's Track list rows say "Click a row: select that track" and "Click a Start time: select the split there".
- [x] DESIGN.md: `UiCheckbox`, the `xs` and ghost icon buttons, table rows use `xs`, and the track list as built.
- [x] Specs: `TrackList.spec.ts` covers the rows, checkbox, dots, lengths, chips and focus. The page spec covers Delete split from a row, selecting a split from a Start time, and Remove track in the Track view. A new Playwright spec covers hover showing a row's button, unchecking leaving a track out, and a Start-time click selecting the split.
- [x] One CHANGELOG line. The Checkpoint tier passes.

## Comments

- The Skill tool refuses `/implement` (model invocation disabled), so this ticket followed `.agents/skills/implement/SKILL.md` by hand, as the run's instructions say. Its code-review step runs once, on the last ticket.
- Start times always keep the hour field. The spec only requires it for files an hour or longer, so the conservative reading keeps the current form for every file.
- Remove track is disabled, with the reason "The only track cannot be removed", while there is one track (the title-row rule: it applies but is blocked).
- Accessible names: the checkbox is "Include track N" (label for screen readers only), a Start time button is "Select split N at h:mm:ss.cc", and a dot is "Likely split: …" or "Doubtful split: …" followed by the measures.
- The selected split marks its Start button with `aria-current`; the selected track still marks its row.
- `UiPanel`: a plain title stays on one line, and the actions side may shrink, so the compact prefix field narrows a little (176 to 170 px at 1440 px wide) rather than overflowing the Track list panel.
- New pure formatter `formatLengths` (`src/shared/lib/time/format-lengths.ts`): every length drops the hour field while all are under an hour.
