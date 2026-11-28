# 04: Page layout: one Whole file panel

**What to build:** The whole-file view, the track strip and the loudness curve stack in one Whole file panel, sharing one time axis under the curve. Export to folder… moves into that panel's title row, next to "34 tracks · 33 included". The Loudness and Tracks panels go, the strip shrinks to 28 px, and the page tightens to 16 px between panels and 24 px side margins. Export to folder… moves above the fold. Spec: `.scratch/ui-revamp/spec.md`, sections "Whole file panel (review page)" and "DESIGN.md".

**Blocked by:** 02 (Loudness controls: summary, inline settings and the ⋯ menu). This ticket moves the Loudness row 02 builds into the Whole file panel.

**Status:** ready-for-agent

- [ ] The Whole file panel holds, top to bottom: the whole-file view, the track strip, the Loudness row, the unfolded settings when open, the loudness curve, the contrast lane while On, and one time axis.
- [ ] Its title row holds "Whole file", "N tracks · M included", and Export to folder… with its current label and disabled rules.
- [ ] The Loudness panel and the Tracks panel are gone.
- [ ] The track strip is 28 px tall. It shows a block's name only where it fits and no lengths. It keeps the split buttons between blocks, track and split selection, and dashed left-out tracks.
- [ ] Panels are 16 px apart, and the page has 24 px side margins.
- [ ] The track list and the zoom panel keep their side-by-side row under the Whole file panel.
- [ ] DESIGN.md: the Layout section's spacing, and the panel arrangement.
- [ ] Specs: `TrackStrip.spec.ts` and its block-layout spec cover the 28 px strip. The page spec's "the export button" block finds Export to folder… in the Whole file panel. `export.spec.ts` follows the button.
- [ ] One CHANGELOG line. The Checkpoint tier passes.
