# 04: Page layout: one Whole file panel

**What to build:** The whole-file view, the track strip and the loudness curve stack in one Whole file panel, sharing one time axis under the curve. Export to folder… moves into that panel's title row, next to "34 tracks · 33 included". The Loudness and Tracks panels go, the strip shrinks to 28 px, and the page tightens to 16 px between panels and 24 px side margins. Export to folder… moves above the fold. Spec: `.scratch/ui-revamp/spec.md`, sections "Whole file panel (review page)" and "DESIGN.md".

**Blocked by:** 02 (Loudness controls: summary, inline settings and the ⋯ menu). This ticket moves the Loudness row 02 builds into the Whole file panel.

**Status:** resolved

- [x] The Whole file panel holds, top to bottom: the whole-file view, the track strip, the Loudness row, the unfolded settings when open, the loudness curve, the contrast lane while On, and one time axis.
- [x] Its title row holds "Whole file", "N tracks · M included", and Export to folder… with its current label and disabled rules.
- [x] The Loudness panel and the Tracks panel are gone.
- [x] The track strip is 28 px tall. It shows a block's name only where it fits and no lengths. It keeps the split buttons between blocks, track and split selection, and dashed left-out tracks.
- [x] Panels are 16 px apart, and the page has 24 px side margins.
- [x] The track list and the zoom panel keep their side-by-side row under the Whole file panel.
- [x] DESIGN.md: the Layout section's spacing, and the panel arrangement.
- [x] Specs: `TrackStrip.spec.ts` and its block-layout spec cover the 28 px strip. The page spec's "the export button" block finds Export to folder… in the Whole file panel. `export.spec.ts` follows the button.
- [x] One CHANGELOG line. The Checkpoint tier passes.

## Comments

- The title row reads "N tracks · M included", M being `exportTrackCount`, with "1 track" for a single track. It sits as `muted` text left of Export to folder…, which keeps its label, `primary` `lg` look, its disabled rules and its stop-then-start click.
- The panel stacks the whole-file view, the strip 12px under it, then `LoudnessSettings` 16px under the strip (the Loudness row and its unfolded settings, as ticket 02 built them), then `LoudnessCurve` with its contrast lane and time axis. The whole-file view loses its own axis; the curve's is the panel's one axis, as all three run the panel's content width (measured: x 41 to 1399 at 1440 px wide).
- The strip's height is `STRIP_HEIGHT_PX` (28) in `layout-track-blocks.ts`, beside `SPLIT_ITEM_PX`, so the specs check it as they check the split item's width. `layoutTrackBlocks` drops `showLength`; a block shows its name from 32px, on one line, cut with an ellipsis. The length stays in the `title` and accessible name.
- Spacing: the page is `gap-4 px-6 py-6`: 16px between panels, 24px margins on the sides and above and below. In DESIGN.md the `page` step (32px) is retired; margins use `xl` and the gap `lg`. The tokens live only in DESIGN.md's frontmatter; `main.css` has no spacing tokens, so nothing changed there. The `track-block` padding in the frontmatter now reads `0 4px`, as built.
- The header band keeps its 32px side padding: the spec does not change the header, and DESIGN.md gives it its own padding, not the `page` step. Ticket 05 can align it if wanted.
- `e2e/export.spec.ts` finds Export to folder… in the Whole file region, and the waveform there by its label, since the region now holds several canvases. The FLAC case still checks that no Export to folder… exists anywhere.
- The page spec's "the export button" block gains two cases: the button and the count in the Whole file title row, and the panel holding the waveform, strip, Loudness row and curve over one axis with no Loudness or Tracks panel. "Tracks (1)" checks in the page and App specs now read "1 track · 1 included".
- DESIGN.md: Layout gives the spacing and the review page's arrangement; the strip section says 28px and drops the length. Its word budget held without raising it.
- README.md, docs/architecture.md, GLOSSARY.md, AGENTS.md and the skills: unchanged, as nothing they hold changed.
