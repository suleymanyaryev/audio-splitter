# 03: Zoom panel: the title-row rule and a player bar

**What to build:** The zoom panel's title row keeps only the Split | Track | Range control and the editing actions of the view on show. A button that cannot apply in that view is hidden; one that applies but is blocked stays, disabled, with a tooltip saying why. A new player bar under the view holds everything about playing: Back to start, Play, the playhead's time over the length, the play speed, the volume, and Export track… or Export range…. Spec: `.scratch/ui-revamp/spec.md`, sections "Zoom panel" and "The title-row rule".

**Blocked by:** 01 (Track list: one row per track). Remove track, which 01 puts in this title row, is one of the actions this ticket arranges.

**Status:** resolved

- [x] Split view title row: Add split and Delete split (disabled with a reason while no split is selected).
- [x] Track view title row: Add pending split, Apply (N) only while pending splits exist, Delete pending split only while one is selected, Remove track.
- [x] Range view title row: Add split.
- [x] No button in a title row is shown in a view where it cannot apply.
- [x] The player bar is a row under the view:
  - Left: Back to start, Play / Pause (the panel's one primary icon button), and the playhead's time over the subject's length ("0:00:41.20 / 0:02:13.15").
  - Right: the play speed control and the volume control unchanged (reset button and slider, mute button and slider), a divider, then Export track… or Export range…, absent in the Split view and disabled with its reason while pending splits exist.
- [x] The saved-file line after a single export shows under the player bar.
- [x] Every key keeps its binding and behaviour; the existing key specs pass unchanged.
- [x] DESIGN.md: the named title-row rule (hidden when it cannot apply, disabled with a reason when blocked, a count in the label when it acts on several), and the player bar.
- [x] Specs: the page spec's "title row's icon buttons", "pending splits", "single export", "the volume" and "the play speed" blocks follow the new places. New cases cover each view's set of buttons and "Apply (N)".
- [x] One CHANGELOG line. The Checkpoint tier passes.

## Comments

- Apply is a text button, `UiButton` `sm` with the Check icon and "Apply (N)", not an icon button: the count is the point of the label and must show without a tooltip. DESIGN.md's list of buttons that keep their words names it.
- Delete split's reason, while no split is selected, is "Select a split first". The other disabled title-row buttons (Add split, Add pending split) keep no reason: the ticket names none for them, and each would need a reason getter on the split store for its several causes. A follow-up if wanted.
- The player bar is a `role="group"` named "Player" in the page, under the view, not a widget: Export comes from the track-strip slice, which split-zoom cannot import. Its left group is Back to start, Play and the time; the right group is the play speed, the volume, the divider and Export.
- The playhead's time is a new `PlayheadTime` component in `src/widgets/split-zoom/ui/`: the time from the start of what is on show over its length, both by `formatHundredths` (the audition's 8 s in the Split view, the track or the range otherwise). It is hidden while nothing is on show. It is a `role="timer"` named "Playhead time", so a screen reader does not announce it on every frame, and it follows the sound by `usePlayheadFrames` while playing.
- Back to start, Export and the mute button are ghost icon buttons, as DESIGN.md gives ghost to player-bar buttons. The play speed's reset stays a secondary `UiButton`, since it shows a value and `UiButton` has no ghost; both controls keep their behaviour.
- Labels and keys do not change: "Back to audition / track / range start", "Play across split" and "Play", "Export track…" and "Export range…".
- DESIGN.md: the Title-Row Rule joins the Components' Named Rules, and a short "Player bar" section joins the components. Its word budget held without raising it.
- The comments at the top of `PlaySpeedControl.vue` and `VolumeControl.vue` now place them in the player bar.
- README.md, docs/architecture.md, GLOSSARY.md, AGENTS.md: unchanged, as nothing they hold changed.
