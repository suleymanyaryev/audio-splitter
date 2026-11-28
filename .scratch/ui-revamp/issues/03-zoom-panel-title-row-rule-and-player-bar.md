# 03: Zoom panel: the title-row rule and a player bar

**What to build:** The zoom panel's title row keeps only the Split | Track | Range control and the editing actions of the view on show. A button that cannot apply in that view is hidden; one that applies but is blocked stays, disabled, with a tooltip saying why. A new player bar under the view holds everything about playing: Back to start, Play, the playhead's time over the length, the play speed, the volume, and Export track… or Export range…. Spec: `.scratch/ui-revamp/spec.md`, sections "Zoom panel" and "The title-row rule".

**Blocked by:** 01 (Track list: one row per track). Remove track, which 01 puts in this title row, is one of the actions this ticket arranges.

**Status:** ready-for-agent

- [ ] Split view title row: Add split and Delete split (disabled with a reason while no split is selected).
- [ ] Track view title row: Add pending split, Apply (N) only while pending splits exist, Delete pending split only while one is selected, Remove track.
- [ ] Range view title row: Add split.
- [ ] No button in a title row is shown in a view where it cannot apply.
- [ ] The player bar is a row under the view:
  - Left: Back to start, Play / Pause (the panel's one primary icon button), and the playhead's time over the subject's length ("0:00:41.20 / 0:02:13.15").
  - Right: the play speed control and the volume control unchanged (reset button and slider, mute button and slider), a divider, then Export track… or Export range…, absent in the Split view and disabled with its reason while pending splits exist.
- [ ] The saved-file line after a single export shows under the player bar.
- [ ] Every key keeps its binding and behaviour; the existing key specs pass unchanged.
- [ ] DESIGN.md: the named title-row rule (hidden when it cannot apply, disabled with a reason when blocked, a count in the label when it acts on several), and the player bar.
- [ ] Specs: the page spec's "title row's icon buttons", "pending splits", "single export", "the volume" and "the play speed" blocks follow the new places. New cases cover each view's set of buttons and "Apply (N)".
- [ ] One CHANGELOG line. The Checkpoint tier passes.
