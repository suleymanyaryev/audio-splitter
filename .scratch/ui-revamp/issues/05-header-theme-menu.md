# 05: Header: one theme button with a menu

**What to build:** The header's three-way System / Light / Dark control becomes one icon button. Its icon shows the theme in effect, and it opens a menu with the three choices and the current one checked. The theme store, the remembered choice and the pre-paint head script do not change; only how you reach the choice does. Spec: `.scratch/ui-revamp/spec.md`, section "Header".

**Blocked by:** 02 (Loudness controls: summary, inline settings and the ⋯ menu), which adds `UiMenu` to the kit.

**Status:** resolved

- [x] The header shows one theme icon button on both screens, with an accessible name that says the current choice ("Theme: System").
- [x] It opens a `UiMenu` of System, Light and Dark, with the current choice checked. Choosing one applies it at once and remembers it, as today.
- [x] Its icon shows the theme in effect: on System, the one the OS gives.
- [x] The menu works on the band's inverse colours in both themes.
- [x] DESIGN.md: the header band's theme control.
- [x] Specs: `App.spec.ts`, where the header's theme control is tested, follows the menu. The Playwright `theme.spec.ts` chooses a theme through the menu.
- [x] One CHANGELOG line. The Checkpoint tier passes.
- [x] If this is the last ticket to land, the Final tier runs before the pull request: `pnpm verify`, `pnpm lint`, `pnpm knip`, `pnpm depcruise` and `pnpm test:e2e`. If another ticket lands last, it runs them instead. Final tier passes: run on 3f5ae31, after the code review and its four fix commits; verify 2685 tests, e2e 23 tests.

## Comments

- The button is a `UiMenu` with the `inverse` variant at `md` (36px), the size of the shortcuts button beside it. It sits where the three-way control sat, before "Local only", in a `ml-auto` wrapper: the menu renders no element of its own to carry the class. Its accessible name and tooltip are "Theme: System", "Theme: Light" or "Theme: Dark", the choice; its icon is Sun or Moon, the theme in effect, so on System it is the OS's. Monitor appears only beside System in the menu.
- `UiMenu` gains `checked?: boolean` on an item and `inverse` in `variant`. An item with `checked` is a `menuitemradio` with `aria-checked`, and the checked one ends in a 16px Check. Reka's own radio item needs a radio group around it, which would change the menu's data shape; an item with the radio role keeps the flat list of entries. Choosing closes the menu as any item does. Items without `checked` are unchanged (`menuitem`).
- The menu itself stays on the page's colours (`surface`, `edge`, the land tint), in both themes; only the trigger is inverse. Checked in Chrome on both screens, light and dark.
- `theme.ts` and `index.html` are untouched. Its comment "What the header's switch and the canvases read" still reads true enough, so it was left rather than touch the module.
- `UiSegmentedControl`'s `inverse` variant has no caller now. It stays, with its spec and its DESIGN.md bullet: removing it is outside this ticket. A later clean-up can drop it.
- Specs: `UiMenu.spec.ts` covers the choice items, choosing one, and the inverse trigger. `App.spec.ts`'s "the theme button" block covers the name on both screens, the menu's three choices with the current one checked, choosing Dark (stored, renamed, checked on reopening), the saved choice, and the icon following the OS on System (a dark OS stood in for jsdom's missing `matchMedia`). `e2e/theme.spec.ts` chooses through the button and its menu and reads the choice from the button's name and the checked item.
- DESIGN.md: the header band's theme button, the menu's choice item; to stay within the word budget, three sentences elsewhere were shortened (the focus note's list, the menu's "no shadow" already covered by the Flat Sleeve Rule, the inverse button's ring detail already in the Ink Focus Rule and the code, the contrast note's wording).
- README.md, docs/architecture.md, GLOSSARY.md, AGENTS.md and the skills: unchanged, as nothing they hold changed.
- Code review (Standards and Spec) ran on `3ad1aeb...e5e97ff`. Its findings went into four fix commits: the DESIGN.md rules in the track list and player bar, the reasons on Add split and Add pending split, the settings-disclosure store with the duplicate line moved to the page, and the stale docs. Left as follow-ups: `SpectrogramReadout.vue`'s older `tabular-nums`, `UiSegmentedControl`'s `icon` option (now without a caller), and whether the header band's 32 px padding should match the 24 px page margins.
