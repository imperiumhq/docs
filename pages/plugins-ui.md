---
title: The UI kit
lede: "Make plugin pages look like the rest of the panel, in light and dark and under any theme."
---

## What it is {#what}

A sandboxed page starts as an empty frame. The UI kit, `@imperiumpanel/sdk/ui`, gives it the panel's type, buttons, fields, lists and colors, and follows whatever theme the admin picked.

There is nothing to install. In a sandbox the stylesheet and three custom elements are loaded before your `render` runs. Import from `@imperiumpanel/sdk/ui` for the `h` helper and for types:

```ts
import { h } from '@imperiumpanel/sdk/ui'
```

Trusted plugins get the same kit. Their `render` functions draw into a container with the `imp-kit` class, the theme variables and `data-mode`. The kit's styles only apply inside it, so a plugin looks the same trusted or not, and never restyles the rest of the panel. A trusted plugin may also use the panel's own classes and [Vue components](/docs/plugins-client#vue).

## The h helper {#h}

A tiny helper for making elements, so you do not need a framework.

```ts
const save = h('button', { class: 'imp-btn imp-btn-primary', onclick: () => imperium.toast('Saved') }, 'Save')
root.append(h('div', { class: 'imp-stack' }, h('h1', {}, 'Hello'), save))
```

`h(tag, props?, ...children)` works like this:

- `class` sets the class name.
- A prop starting with `on` that is a function adds an event listener, such as `onclick`, `oninput`, `onsubmit` or `onchange`.
- A prop the element already has, given a value that is not a string, is set as a property, such as `checked: true`, `disabled: true` or `options: [...]`.
- Anything else is set as an attribute. `true` sets an empty attribute. `false`, `null` and `undefined` are skipped.
- Children can be elements, strings or arrays of them. `null`, `false` and `undefined` are skipped.

It returns the right element type, so `h('input', {})` is an `HTMLInputElement`.

You can use any framework instead, such as Preact, Svelte, Vue or Lit. Bundle it into your single client file. The classes below work with all of them.

## Type {#type}

`h1`, `h2` and `h3` are styled like the panel's headings. Use one `h1` at the top of a page and `h2` for section titles.

- `imp-h1`, `imp-h2`, `imp-h3`: heading styles on any element.
- `imp-muted`: secondary text, in `--imp-ink-2`.
- `imp-small`: 12.5px text.
- `imp-mono`: monospace, for ids, paths and code.
- `imp-good`, `imp-warn`, `imp-bad`: status text colors.

## Layout {#layout}

- `imp-stack`: a vertical stack with a 12px gap.
- `imp-inline`: a row with an 8px gap that wraps.
- `imp-grow`: takes the remaining width in a row.

## Sheets and lists {#sheets}

A sheet is the panel's card. A list puts dividers between rows.

```ts
h(
  'div',
  { class: 'imp-sheet' },
  h('div', { class: 'imp-sheet-head' }, h('h2', {}, 'Backups')),
  h(
    'div',
    { class: 'imp-list' },
    h('div', { class: 'imp-row' }, h('div', { class: 'imp-grow' }, h('div', { class: 'imp-row-title' }, 'Nightly'), h('div', { class: 'imp-row-sub' }, '2.1 GB, today at 03:00'))),
    h('div', { class: 'imp-row' }, h('div', { class: 'imp-grow' }, h('div', { class: 'imp-row-title' }, 'Before update'), h('div', { class: 'imp-row-sub' }, '2.0 GB, yesterday'))),
  ),
)
```

- `imp-sheet`: a card surface with the theme's card radius.
- `imp-sheet-head`: a 48px header row inside a sheet, with a divider.
- `imp-sheet-body`: 16px padding.
- `imp-inset`: a recessed area inside a sheet.
- `imp-list`: rows with dividers.
- `imp-row`: one row, at least 44px tall.
- `imp-row-title`, `imp-row-sub`: the main line and the line under it.

Widgets are already inside a card, so draw a list or rows straight into `root` rather than another sheet.

## Buttons {#buttons}

```ts
h('button', { class: 'imp-btn' }, 'Cancel')
h('button', { class: 'imp-btn imp-btn-primary' }, 'Save')
```

- `imp-btn`: the quiet default.
- `imp-btn-primary`: the accent color. One per view.
- `imp-btn-dark`: ink colored, for a strong second action.
- `imp-btn-danger`: for destructive actions.
- `imp-btn-ghost`: no background until hover.
- `imp-icon-btn`: square, for a button with only an icon. Give it an `aria-label`.

Disabled buttons fade and stop reacting.

## Fields {#fields}

```ts
h('label', { class: 'imp-label' }, 'Player', h('input', { class: 'imp-field', placeholder: 'Player name' }))
h('label', { class: 'imp-label' }, 'Note', h('textarea', { class: 'imp-field' }))
```

- `imp-field`: inputs and textareas. Textareas start at 84px and resize vertically.
- `imp-label`: a label with its field under it.

Forms submit normally, so `onsubmit` with `e.preventDefault()` works and Enter submits. Always add a handler: the frame may not open other pages, and the panel stops a plugin whose frame leaves its page.

## Small things {#small}

- `imp-dot`: a 6px status dot. Color it with `style` or a status class.
- `imp-spin`: a small spinner in the accent color.
- `imp-empty`, `imp-empty-title`, `imp-empty-body`: the parts of an empty state, if you build one by hand.

## imp-toggle {#toggle}

A switch that matches the panel's:

```ts
const toggle = h('imp-toggle', { checked: true, label: 'Ask before deleting' })
toggle.addEventListener('change', () => imperium.storage.set('confirmDelete', toggle.checked))
```

- `checked`: an attribute or a property.
- `disabled`: an attribute.
- `label`: the accessible name. Always set one.
- `change`: fires when the person flips it.

## imp-select {#select}

A dropdown that matches the panel's, with keyboard support. Use it instead of a native `select`, which looks different on every system.

```ts
const pick = h('imp-select', { options: [{ value: 'day', label: 'Every day' }, { value: 'week', label: 'Every week' }], value: 'week' })
pick.addEventListener('change', () => imperium.toast(`Picked ${pick.value}`))
```

- `options`: a property with `{ value, label }[]`, or the `options` attribute as JSON.
- `value`: a property or attribute. Defaults to the first option.
- `change`: fires when the person picks something.

## imp-empty {#empty}

What to show when there is nothing yet:

```ts
h('imp-empty', { heading: 'No notes yet', body: 'Write the first one above.' })
```

`heading` is the short line and `body` the one under it. Keep both to a sentence.

## Colors for your own drawing {#colors}

Every class above is built on the theme variables, so it follows the admin's theme and the person's light or dark choice on its own. When you need a color for something custom, like a chart, use the same variables:

```ts
h('div', { style: 'height:4px;border-radius:2px;background:var(--imp-accent)' })
```

The full list is in [Theme tokens](/docs/plugins-client#tokens). Avoid hard-coded colors: they will look wrong in one of the two modes, or under a theme.

## Writing for the panel {#writing}

A few habits make a plugin feel built in:

- Sentence case everywhere: "Save note", not "Save Note".
- Plain words. "Could not reach the server", not "Error 503".
- Show status as text with a small colored icon or dot, never a colored pill.
- One primary button per view.
- No glows, gradients on text or heavy shadows.
- Check your page at 390px wide and in dark mode.
