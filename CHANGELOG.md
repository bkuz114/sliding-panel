# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-07-11

### Added

- Initial release of the SlidingPanel library.
- `SlidingPanel` class with constructor accepting `panelSelector`, `toggleSelector`, `closeSelector`, `direction`, `duration`, `overlay`, `closeOnOutsideClick`, `onOpen`, and `onClose` options.
- Public methods: `open()`, `close()`, `toggle()`, `isOpen()`, `destroy()`.
- Support for four sliding directions: `left`, `right`, `top`, `bottom`.
- Optional overlay backdrop created and managed automatically by the library.
- `closeOnOutsideClick` option for drawer-style panels that only close via their close button.
- Panels can start in the open state by adding the `sliding-panel--open` class in HTML.
- CSS custom properties for theming: background, border, shadow, duration, z-index, and overlay.
- `onOpen` and `onClose` callbacks fire after transition completes (not on initialization).
- FOUC prevention via `visibility: hidden` and a one-time `transitionend` listener during initialization.
- Demo page showcasing all four directions, overlay, programmatic toggle, and default-open behavior.
- Full README with API reference, usage guide, and implementation notes.
