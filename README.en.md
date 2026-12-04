# dsh-model-picker

简体中文 | [English](README.md)

Replaces the model picker window at the bottom-right of the DSH Web GUI composer: two-level provider/model navigation with a persistent search box, draft-first model selection with a reasoning-effort slider, confirmed by clicking outside; 6 built-in slider color themes switchable in the settings page.

**Model picker window** (draft-style selection: click a model to check it, adjust effort on the slider, click outside to confirm)

![Model picker window](docs/screenshot-menu.png)

**Settings page · Color themes** (6 built-in slider gradients)

![Settings color themes](docs/screenshot-settings.png)

## Why

| Built-in picker | This plugin |
| --- | --- |
| Two-level drill-down: pick model → submenu for reasoning effort | Level 1 = provider list; tapping a provider pins it on top and lists its models below |
| Reasoning effort is a row of small chips (Default / Off / Low / Medium / High) | Bottom gradient slider, low → high (Off / Low / Medium / High), green → blue fill; no synthetic "Default" tier, leftmost is the lowest real tier |
| Clicking a model applies immediately and closes the menu — no time to adjust effort | Clicking a model only creates a **draft** (check mark + bottom slider); click outside to confirm after tuning effort |
| "Refreshing model list" flashes every time the menu opens | With the directory cached, reopening shows no loading bar |

UI elements:

- Level 1: provider rows (name + "current" mark + model-count badge + ›), directory-load-failure warning row
- Level 2: pinned back row (‹ provider name + model count), model rows (name + badge + current effort + ✓/pending spinner on the current item)
- Draft row: selected model turns blue with a check box and the hint "Selected X (provider) · adjust effort, then click outside to confirm"
- Bottom: "Reasoning effort" slider (gradient fill from green #16a34a to blue #2563eb up to the thumb, light gray to the right, round white thumb), applies to the draft or the current model; hidden automatically for models without effort tiers

## Interaction

- Clicking the model button at the bottom-right of the composer → **goes straight to the current session provider's model list** (top ‹ back row + "Search models…" auto-focused); tap the ‹ back row (or `Esc`) to return to the **level-1 provider list**
- Clicking a provider (or `Enter`) → enters **level 2**: the provider pins to the top (tap ‹ or `Esc` to go back), followed by all of its models
- Type to filter (level 1 filters providers, level 2 filters models; subsequence + substring matching)
- `↑` / `↓` move the highlight (wraps around), `Enter` selects (provider on level 1, draft on level 2), `Esc` clears the draft first, then goes back one level, then closes the menu
- Clicking a model row → enters a **draft**: the row turns blue with a check box and the menu stays open; neither the trigger button nor the session model changes yet
- With a draft, dragging the "Reasoning effort" slider (Off / Low / Medium / High, low → high) only changes the draft; with no draft, dragging creates one for the current model
- **Clicking outside the menu (or `Tab`) → commits the draft**: the model switch + effort are actually submitted and the menu closes; if the draft equals the current selection, no request is sent; failures show an error bar at the bottom and keep the menu open
- The trigger button live-updates as `model · effort`; adapts to light/dark themes (`Canvas`/`CanvasText` + `color-mix`) and does not auto-focus on mobile

## Settings page (color themes)

- The settings dialog (avatar → Settings) gains a **"Model picker window"** section: 6 built-in slider gradients — Aurora (green→blue, default), Sunset (orange→pink), Violet, Ice, Lava, Lime — each with a gradient preview and a selected mark
- Picking a theme applies immediately (an open menu recolors live) and persists in `localStorage` (key `cmp.theme`); `Esc` still closes the settings dialog as usual

## Layout

```
dsh-model-picker/
├── package.json        # dsh.client declaration (platform/immediately/inject) + exports
├── index.js            # Host-side stub (required "." main export)
├── client.js           # All UI: self-contained React component + inline styles (no build step)
├── cordis.patch.yml    # - insert: plugin registration row
├── icon.svg            # Plugin icon
└── docs/DETAIL.md      # Plugin detail page
```

## Install / Update / Uninstall

```
Install: plugin_manager install_bundle target="Y:\AI_Project\DSH-Plugin\dsh-model-picker"
Update: remove_bundle "dsh-model-picker" first, then install_bundle, then refresh the GUI page
Uninstall: plugin_manager remove_bundle target="dsh-model-picker"
```

A refresh of the Web GUI after installing makes it take effect; the desktop app's embedded page works the same.

## How it works

- No DSH source changes, no disabling built-in plugins: via the slots runtime's shadow semantics, it registers a second entry on the `conversation.input.model` single slot at runtime — a dynamically registered entry automatically gets a lower shadow priority than the shipped UI and thus **replaces the rendering**; if this plugin crashes, the slot automatically falls back (abdicate) to the built-in version, so no blank screen.
- Directory data and selection calls reuse the built-in `ModelDirectoryResolver` (`directoryFor(sessionId).store` + `directory.select(ModelSelection)`), behaving exactly like the built-in version (`sameRoute` keeps the current effort, otherwise the provider default).
- The `/model` command palette keeps the built-in version (still usable in the palette context).

## Verified (tested in the agent browser)

- [x] Level 1 provider list: 4 provider rows + model-count badges + "current" mark + › indicator
- [x] Clicking a provider enters level 2: pinned back row (‹ ecloud-cjj 10) + all 10 models of that provider
- [x] Reopening the menu with a cached directory: no "refreshing model list" bar (shown only on first cold load)
- [x] Opening the menu goes straight to the current provider's model list; the back row returns to the level-1 provider list
- [x] Level 2, clicking a model row → draft: blue row + check box + hint, menu stays open, trigger unchanged
- [x] With a draft, the slider updates the header tier live (Off → High); the trigger button keeps the old value (not committed)
- [x] Clicking outside → commit: trigger becomes "GLM-5.3-Flash· High", menu closes, no errors
- [x] Models without effort tiers hide the slider automatically in draft mode, showing only the confirm hint
- [x] `Esc` clears the draft without closing the menu; a second `Esc` returns to level 1
- [x] The search box is focused on open; level-1 placeholder "Search providers…", level-2 "Search models…"
- [x] After testing, the session model and effort were restored to ecloud-cjj / GLM-5.3-Flash / Off
