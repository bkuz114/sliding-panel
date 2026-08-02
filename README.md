# SlidingPanel

A dependency-free, vanilla JavaScript sliding panel library supporting four directions (left, right, top, bottom). No frameworks, no build step — just include the files and go.

▶ [Live demo](https://bkuz114.github.io/sliding-panel/demo.html)

## Demo

Open [demo.html](https://bkuz114.github.io/sliding-panel/demo.html) in any browser to see all four panel directions in action, including overlay, programmatic toggle, and default-open behavior.

## Installation

Copy `src/SlidingPanel.js` and `src/sliding-panel.css` into your project. Link the CSS in your `<head>` and include the JS via a `<script>` tag before your instantiation code:

```html
<link rel="stylesheet" href="path/to/sliding-panel.css" />
<script src="path/to/SlidingPanel.js"></script>
```

Alternatively, add this repository as a Git submodule.

## Basic Usage

**HTML** — provide a panel element with the `.sliding-panel` class and a button to toggle it:

```html
<button id="menu-toggle">Menu</button>

<div id="menu-panel" class="sliding-panel" aria-hidden="true">
    <div class="panel-header">
        <h3>Menu</h3>
        <button class="close-btn">&times;</button>
    </div>
    <div class="panel-body">
        <p>Panel content goes here.</p>
    </div>
</div>
```

**JavaScript** — instantiate with the required selectors and direction:

```javascript
const menuPanel = new SlidingPanel({
    panelSelector: '#menu-panel',
    toggleSelector: '#menu-toggle',
    closeSelector: '.close-btn',
    direction: 'right'
});
```

The panel is now functional. Click the toggle button to open it; click outside the panel or the close button to dismiss it.

## API Reference

### Constructor Options

| Option | Type | Default | Description |
|---|---|---|---|
| `panelSelector` | `string` | *(required)* | CSS selector for the panel element |
| `toggleSelector` | `string` | `null` | CSS selector for the toggle button |
| `closeSelector` | `string` | `null` | CSS selector for a close button **inside** the panel |
| `direction` | `'left'` \| `'right'` \| `'top'` \| `'bottom'` | `'left'` | Edge the panel slides from |
| `duration` | `number` | `250` | Transition duration in milliseconds |
| `overlay` | `boolean` | `false` | Show a backdrop overlay behind the panel |
| `closeOnOutsideClick` | `boolean` | `true` | Whether clicking outside the panel closes it |
| `onOpen` | `function` | `null` | Callback fired after the panel finishes opening |
| `onClose` | `function` | `null` | Callback fired after the panel finishes closing |

### Public Methods

**`open()`**
Opens the panel. No-op if already open.

**`close()`**
Closes the panel. No-op if already closed.

**`toggle()`**
Opens the panel if closed, closes it if open.

**`isOpen()`**
Returns `true` if the panel is currently open, `false` otherwise.

**`destroy()`**
Removes all event listeners and DOM elements created by this instance (overlay div, etc.). Does **not** remove the panel element itself — that is owned by the consumer. Safe to call multiple times.

## Directions

The `direction` option controls which edge the panel is anchored to and which direction it slides.

| Direction | Anchored to | Dimensions | Closed transform |
|---|---|---|---|
| `left` | left edge | `width: clamp(18rem, 25vw, 26rem)` | `translateX(-100%)` |
| `right` | right edge | `width: clamp(18rem, 25vw, 26rem)` | `translateX(100%)` |
| `top` | top edge | `height: clamp(12rem, 30vh, 20rem)` | `translateY(-100%)` |
| `bottom` | bottom edge | `height: clamp(12rem, 30vh, 20rem)` | `translateY(100%)` |

The direction is set via a `data-direction` attribute on the panel element. All positioning is handled in CSS — no inline styles are injected by the library.

## Overlay

When `overlay: true` is set, the library creates a semi-transparent backdrop behind the panel. Clicking the overlay closes the panel. The overlay div is created and destroyed by the library; no consumer markup is required.

Overlay appearance can be themed via CSS custom properties (see [Styling / Theming](#styling--theming)).

## Callbacks

`onOpen` and `onClose` are called after the panel's open or close transition completes. Callbacks receive no arguments.

**Important:** Callbacks fire only for state changes that occur **after initialization**. They do **not** fire on page load for panels that start open (via the `sliding-panel--open` class) or for panels that start closed. This is intentional: the callbacks represent a change in state, not the initial state itself. If you need to know the panel's initial state, call `panel.isOpen()` after construction.

## Starting a Panel Open

To have a panel open when the page loads, add the `sliding-panel--open` class to the panel element in your HTML:

```html
<div id="persistent-panel" class="sliding-panel sliding-panel--open" aria-hidden="true">
    ...
</div>
```

The library detects this class during initialization and synchronizes its internal state accordingly. The `onOpen` callback will **not** fire for this initial state.

This is done in HTML rather than via a constructor option because the panel's initial visual state must be correct at parse time, before JavaScript runs, to avoid a flash of incorrectly-positioned content (see [Implementation Notes](#implementation-notes)).

## Styling / Theming

The library exposes CSS custom properties on `:root` for easy theming. Override them in your own stylesheet:

| Property | Default | Controls |
|---|---|---|
| `--sliding-panel-bg` | `#1e1e2e` | Panel background color |
| `--sliding-panel-border-color` | `rgba(255,255,255,0.08)` | Panel border color |
| `--sliding-panel-shadow` | `0 0 24px rgba(0,0,0,0.4)` | Panel box shadow |
| `--sliding-panel-duration` | `250ms` | Open/close transition duration |
| `--sliding-panel-z-index` | `1000` | Panel z-index |
| `--sliding-panel-overlay-bg` | `rgba(0,0,0,0.4)` | Overlay background color |
| `--sliding-panel-overlay-z-index` | `999` | Overlay z-index |

Example — a lighter panel with a faster transition:

```css
:root {
    --sliding-panel-bg: #ffffff;
    --sliding-panel-border-color: #e0e0e0;
    --sliding-panel-duration: 150ms;
}
```

## Implementation Notes

*Details that may be useful for contributors or curious users. Not required reading for basic usage.*

### FOUC Prevention

On page load, a panel has no `data-direction` attribute (it is set by JavaScript). Without a direction, no closed-state transform is applied, so the panel would render visibly in the viewport. When JavaScript sets `data-direction`, the closed-state transform takes effect — and because a CSS transition is active on `transform`, this change would animate, causing the panel to visibly slide closed on page load.

We cannot supply a default closed-state transform in the base `.sliding-panel` class because it is shared by all four directions. A default that works for `left` would misplace `right`, `top`, and `bottom` panels.

**Solution:** The panel starts with `visibility: hidden`. JavaScript sets `data-direction` (triggering the closed-state transform off-screen), waits for that initial `transitionend` event, then adds the `.sliding-panel--initialized` class which sets `visibility: visible`. The panel appears already in its closed position with no visible animation.

**Edge case:** If `duration` is set to `0` (no transition), `transitionend` will never fire and the panel remains hidden. A non-zero duration is expected for panels initialized in the visible DOM. Panels that start open (via `sliding-panel--open`) bypass the `transitionend` wait entirely.

### Directional Positioning

The base `.sliding-panel` class owns only direction-agnostic properties (`position`, `z-index`, `transition`, `background`, etc.). All directional properties (`top`, `left`, `right`, `bottom`, `width`, `height`, and the relevant `border-*`) live exclusively within each `[data-direction]` rule. This prevents cascade conflicts where a default anchor in the base class would compete with a direction-specific rule.

### `closeSelector` Scoping

The close button query runs against `this.panel.querySelector()`, not `document.querySelector()`. This means two panels can both use `<button class="close-btn">` without ambiguity — each panel resolves its close button relative to itself.

### Callback Initialization Design

`onOpen` and `onClose` do not fire on page load, even for panels that start open or closed. This avoids ambiguity between initialization and user-triggered state changes. The consumer owns the initial state (declared in HTML) and can query it via `isOpen()`. Callbacks fire only for subsequent open/close actions.

## License

MIT
