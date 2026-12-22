---
title: Make a theme
lede: "Change the panel's colors, fonts, logo and defaults for everyone, without running any code."
---

## Start a theme {#start}

A theme is one `imperium.json` plus the files it points at: a stylesheet, fonts and a logo. Nothing in it can run, so a theme is always safe to install.

```sh title="Terminal"
bunx create-imperium-plugin my-theme --theme
cd my-theme
bun install
bun run pack
```

Then install the `.imp` in **Admin, Themes**. The starter sets round corners, a green accent for light and dark, a logo and a one-line stylesheet, so you can see each part working.

## What a theme can set {#fields}

```json title="imperium.json"
{
  "id": "acme.midnight",
  "name": "Midnight",
  "version": "1.0.0",
  "kind": "theme",
  "engine": ">=0.5.0-beta.2",
  "author": { "name": "Acme", "url": "https://example.net" },
  "description": "Ink blue at night, crisp paper by day.",
  "icon": "logo.svg",
  "tweaks": { "sidebar": "floating", "radius": "round" },
  "tokens": {
    "light": { "accent": "#3355ff", "bg": "#f6f7fb" },
    "dark": { "accent": "#6d8cff", "bg": "#0a0d16" }
  },
  "fonts": [{ "family": "Acme Sans", "file": "fonts/acme-sans.woff2", "weight": "100 900" }],
  "css": "theme.css",
  "logo": "logo.svg"
}
```

- `id`, `name`, `version`, `engine`, `author`, `description`, `icon`: the same as for plugins. See [The manifest](/docs/plugins-manifest#common).
- `kind`: always `theme`.
- `tweaks`: defaults for the Customize panel.
- `tokens`: colors for light and dark.
- `fonts`: font files to load.
- `css`: a stylesheet for anything the rest cannot reach.
- `logo`: replaces the Imperium mark in the sidebar.

A theme may not have `permissions`, `network`, `client`, `server` or `settings`. `validate` tells you if one slipped in.

Start with `tweaks` and `tokens`. They cover most of what people want, they survive panel updates, and they stay right in every layout. Reach for `css` last.

## Tweaks {#tweaks}

Everything in the panel's **Customize** panel can be given a default by your theme:

```json
"tweaks": { "sidebar": "floating", "radius": "round", "icons": "phosphor", "timeline": "line" }
```

Each key, its values, and the panel's own default first:

- `icons`: lucide (default), tabler, phosphor, phosphor-duotone, phosphor-fill, solar-linear, solar-duotone, heroicons, iconoir, mingcute, hugeicons, fontawesome, fontawesome-regular, reicon.
- `layout`: side (default), top.
- `sidebar`: classic (default), rail, floating, minimal, dual, glass, inset, dark.
- `sideWidth`: normal (default), narrow, wide.
- `sidePos`: left (default), right.
- `active`: fill (default), bar, text, tint, solid.
- `transition`: slide (default), none, fade, blur, scale.
- `speed`: normal (default), fast, relaxed.
- `switcher`: glide (default), slide, instant.
- `density`: cozy (default), compact, roomy.
- `radius`: default (default), sharp, subtle, round, soft.
- `border`: hairline (default), none, strong, dashed.
- `shadow`: soft (default), flat, lifted.
- `edges`: on (default), off.
- `glass`: off (default), frost, clear.
- `background`: plain (default), dots, grid, mesh, aurora, grain.
- `accent`: blue (default), cobalt, teal, emerald, orange, rose, graphite.
- `font`: geist (default), inter, manrope, jakarta, dyslexic.
- `mono`: geist (default), jetbrains, plex.
- `console`: paper (default), white, dark, midnight.
- `timeline`: dither (default), halftone, gradient, line, bars, stepped, heat, scatter.
- `cpu`: matrix (default), spark, bars, ring, pulse.
- `memory`: ticks (default), bar, blocks, ring.
- `network`: mirror (default), lines, area.

Values are strings. Anything else fails validation with the list of what is allowed.

These are defaults, not locks. When a theme is applied, the panel sets each of your tweaks only where the person still has the panel default, or the value a previous theme set. Anything a person changed themselves stays as they left it. Switching away from your theme puts your values back to the panel defaults, again leaving people's own choices alone.

Accent tokens and the `accent` tweak do not mix. Your `accent`, `accent-deep` and `accent-tint` tokens are used while the person's accent is still the panel default. If they pick another accent in Customize, their pick wins. So set accent tokens or the `accent` tweak, not both.

## Tokens {#tokens}

Tokens are the panel's colors. Give a set for `light`, for `dark`, or both.

```json
"tokens": {
  "light": { "accent": "#3355ff", "bg": "#f6f7fb", "surface": "#ffffff", "ink": "#121521" },
  "dark": { "accent": "#6d8cff", "bg": "#0a0d16", "surface": "#121624", "ink": "#e8ebf4" }
}
```

- `accent`: primary buttons, links, focus rings, toggles and the active sidebar item.
- `accent-deep`: the accent on hover and press, and accent text on tinted backgrounds.
- `accent-tint`: soft accent backgrounds.
- `bg`: the page behind everything.
- `surface`: cards and sheets.
- `inset`: fields and recessed areas inside cards.
- `well`: the deepest fills, such as tracks, bars and hovered rows.
- `line`: hairlines and dividers.
- `edge`: stronger borders, like the edge of a toggle.
- `ink`: main text.
- `ink-2`: secondary text. This is the lightest text the panel uses for anything people need to read, so keep it readable.
- `ink-3`: placeholders and decoration only.
- `good`, `warn`, `bad`: status colors for running, needs attention and failed.

Values must be colors the browser understands: `#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb()`, `rgba()`, `hsl()`, `hsla()`, `oklch()`, `oklab()`, `lab()`, `lch()` or `color-mix()`. The panel ignores a token that is not a color, and token names it does not know.

The rules validation checks:

- Names start with a lowercase letter, then lowercase letters, digits and hyphens, up to 40 characters.
- Values are up to 200 characters, made only of letters, digits, spaces and `# . , % ( ) + - /`. So no quotes, colons, `@`, `;`, braces or `url()`.
- Up to 100 tokens per mode.

How the two sets combine:

- Tokens you leave out keep the panel's own value for that mode.
- If you give no `dark` set at all, dark mode uses the accents from `light`. A `dark` set without accent tokens keeps the panel's own accent.
- Every other token has no fallback between modes, so a light `bg` never leaks into dark mode.
- Plugins see your tokens too. Sandboxed plugin pages get them as `--imp-*` variables, so plugins match your theme without knowing about it.

Check contrast in both modes. `ink-2` on `surface` and on `inset` should reach 4.5:1. White text on `accent` should too, because primary buttons put it there.

## Fonts {#fonts}

```json
"fonts": [
  { "family": "Acme Sans", "file": "fonts/acme-sans.woff2", "weight": "100 900" },
  { "family": "Acme Sans", "file": "fonts/acme-sans-italic.woff2", "weight": "100 900", "style": "italic" },
  { "family": "Acme Mono", "file": "fonts/acme-mono.woff2", "weight": "400" }
]
```

- `family`: letters, digits, spaces, `-` and `_`, up to 64 characters.
- `file`: a `.woff2`, `.woff`, `.ttf` or `.otf` in the package. Prefer `.woff2`.
- `weight`: `400`, `bold`, or a range like `100 900` for variable fonts. Defaults to `100 900`.
- `style`: `normal` or `italic`. Defaults to `normal`.

You can ship up to 16 files. The panel loads them with `font-display: swap`, so text shows straight away in the fallback font.

The panel picks roles by name. The first family with `mono` or `code` in its name becomes the monospace font, used for the console, ids and paths. The first other family becomes the main font.

Like accents, your fonts are used while the person's `font` and `mono` choices are still the panel defaults. If a theme ships no fonts, the `font` and `mono` tweaks apply as usual. Fonts only apply to the panel itself. Sandboxed plugin frames get the font names but cannot load your files, so they fall back to the system font.

Only ship fonts whose licence lets you share them.

## Logo {#logo}

```json
"logo": "logo.svg"
```

An image in the package: `.svg`, `.png`, `.webp`, `.avif`, `.jpg`, `.jpeg` or `.gif`. It replaces the Imperium mark at the top of the sidebar, next to the panel's name. It is drawn 26 pixels tall and at most four times as wide, so a square or a short wordmark works best. Make sure it reads on both light and dark sidebars.

If the admin uploaded their own logo in **Admin, Settings**, theirs wins.

## Stylesheet {#css}

For what tokens and tweaks cannot reach:

```json
"css": "theme.css"
```

```css title="theme.css"
:root[data-theme="dark"] .sheet {
  box-shadow: 0 0 0 1px var(--color-line);
}

.kbd {
  font-family: var(--font-mono);
}
```

Your stylesheet goes into its own cascade layer, `imperium-theme`, after the panel's own layers. A plain rule of yours beats the panel's layered rules at the same specificity, without `!important`. Inline styles and the few rules the panel keeps outside layers, such as the root variables, still win. So set colors with `tokens`, not by redefining variables in CSS.

`:root[data-theme="light"]` and `:root[data-theme="dark"]` select the mode. Stable class names worth targeting are `.sheet` (cards), `.btn`, `.btn-primary`, `.chrome-bar` (the top bar) and `.kbd`. Other class names can change between panel versions, so keep selectors short and check your theme after updating the panel.

`url()` takes a path to a font or image in your package, relative to the stylesheet. So `url(img/grain.png)` in `theme.css` points at `img/grain.png`:

```css
.sheet {
  background-image: url(img/grain.png);
}
```

`@media`, `@supports`, `@font-face`, `@keyframes` and `@layer` are fine. Keep in mind that your CSS applies to every page and every person. Do not hide things people need, and never use CSS to hide a warning.

## What CSS is refused {#css-rules}

The panel checks the stylesheet on install and refuses the package, with a message naming the problem, if it has:

- `@import`, `@charset`, `@namespace` or `@document`
- a `url()` that is not a relative path inside the package: no `https:`, `data:`, `//`, leading `/`, `..` past the package root, `?` or `#`
- `image-set()`, `image()`, `src()` or `cross-fade()`
- `expression()`, `javascript:`, `vbscript:`, `-moz-binding` or `behavior:`
- HTML such as `</style>` or `<!--`
- CSS escapes used to hide any of the above
- an unclosed comment, or unbalanced braces or quotes
- more than 512 KB

The panel serves a cleaned copy, and the browser checks it again before applying it. It removes comments, drops any `@import`, `@charset` or `@namespace`, makes `expression()`, `image-set()`, `src()`, `javascript:`, `behavior:` and `-moz-binding` harmless, and replaces any `url()` that does not point inside your package with `none`.

If the result still does not parse cleanly, the whole stylesheet is left out and admins see "The theme CSS could not be read, so it was left out." Your tokens, tweaks, fonts and logo still apply.

## Who sees which theme {#who}

In **Admin, Themes**:

- Each installed theme has a switch. A theme that is on can be picked by anyone.
- **Default theme** sets what everyone sees unless they pick something else. "Imperium" means no theme.

In **Account, Appearance**, under **Panel theme**, each person can choose "Panel default", any theme that is on, or plain Imperium. That choice is saved with their other Customize settings in their browser.

Turning a theme off also stops it being the default. People who picked it go back to the default.

## Example: Midnight {#midnight}

[Midnight](https://github.com/imperiumhq/plugins/tree/main/examples/midnight-theme) is a complete theme. It gives the panel a deep ink blue at night and a cool paper white by day, with a floating sidebar and rounder corners. It has three files: `imperium.json`, `logo.svg` and `theme.css`.

The tweaks set a floating sidebar, round corners, Phosphor icons and the line style for the activity timeline:

```json
"tweaks": { "sidebar": "floating", "radius": "round", "icons": "phosphor", "timeline": "line" }
```

The tokens are a full set for each mode, so none of the panel's warm greys show through:

```json
"tokens": {
  "light": {
    "accent": "#3355ff",
    "accent-deep": "#2140d9",
    "accent-tint": "#e8ecff",
    "bg": "#f6f7fb",
    "surface": "#ffffff",
    "inset": "#f3f5fa",
    "well": "#e9ecf4",
    "line": "#e3e6ee",
    "edge": "#cfd4e1",
    "ink": "#121521",
    "ink-2": "#4f566b",
    "ink-3": "#808aa3"
  },
  "dark": {
    "accent": "#6d8cff",
    "accent-deep": "#a9bbff",
    "accent-tint": "#1a2246",
    "bg": "#0a0d16",
    "surface": "#121624",
    "inset": "#0e121e",
    "well": "#1b2133",
    "line": "#1f2638",
    "edge": "#2d3651",
    "ink": "#e8ebf4",
    "ink-2": "#a3abc2",
    "ink-3": "#6c7592"
  }
}
```

`good`, `warn` and `bad` are left alone, so status colors stay the ones people know. In dark mode `accent-deep` is lighter than `accent`, not darker. It is used for hover and for accent text on tinted backgrounds, and on a dark page that needs to go lighter to stand out.

The stylesheet has three small rules: a hairline around cards in dark mode, where a shadow alone would vanish against the blue-black page, a see-through top bar, and monospace keyboard hints.

```css title="theme.css"
:root[data-theme="dark"] .sheet {
  box-shadow: 0 0 0 1px var(--color-line);
}

:root[data-theme="dark"] .chrome-bar {
  background: color-mix(in srgb, var(--page) 80%, transparent);
}

.kbd {
  font-family: var(--font-mono);
}
```

`logo.svg` is a rounded square in the accent blue with a white mark. It is both the theme's `icon` in **Admin, Themes** and the sidebar `logo`.

To try it from a clone of [imperiumhq/plugins](https://github.com/imperiumhq/plugins):

```sh title="Terminal"
cd examples/midnight-theme
bun ../../cli/imperium-plugin.ts validate .
bun ../../cli/imperium-plugin.ts pack .
```

Install `acme.midnight-1.0.0.imp` in **Admin, Themes**, turn it on and pick it as the default.

## Checklist {#checklist}

- `validate` passes.
- Light and dark both look finished, including a server's console and the Admin pages.
- `ink-2` text is readable on `surface` and `inset` in both modes.
- The logo reads on both sidebars.
- It looks right at 390 pixels wide.
- Fonts are licensed for sharing.
- No `!important` unless you truly need it.
