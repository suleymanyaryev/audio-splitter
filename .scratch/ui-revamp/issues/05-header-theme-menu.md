# 05: Header: one theme button with a menu

**What to build:** The header's three-way System / Light / Dark control becomes one icon button. Its icon shows the theme in effect, and it opens a menu with the three choices and the current one checked. The theme store, the remembered choice and the pre-paint head script do not change; only how you reach the choice does. Spec: `.scratch/ui-revamp/spec.md`, section "Header".

**Blocked by:** 02 (Loudness controls: summary, inline settings and the ⋯ menu), which adds `UiMenu` to the kit.

**Status:** ready-for-agent

- [ ] The header shows one theme icon button on both screens, with an accessible name that says the current choice ("Theme: System").
- [ ] It opens a `UiMenu` of System, Light and Dark, with the current choice checked. Choosing one applies it at once and remembers it, as today.
- [ ] Its icon shows the theme in effect: on System, the one the OS gives.
- [ ] The menu works on the band's inverse colours in both themes.
- [ ] DESIGN.md: the header band's theme control.
- [ ] Specs: `App.spec.ts`, where the header's theme control is tested, follows the menu. The Playwright `theme.spec.ts` chooses a theme through the menu.
- [ ] One CHANGELOG line. The Checkpoint tier passes.
- [ ] If this is the last ticket to land, the Final tier runs before the pull request: `pnpm verify`, `pnpm lint`, `pnpm knip`, `pnpm depcruise` and `pnpm test:e2e`. If another ticket lands last, it runs them instead.
