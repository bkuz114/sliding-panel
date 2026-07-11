/**
 * SlidingPanel - A dependency-free, configurable sliding panel for vanilla JS.
 *
 * Supports four directions (left, right, top, bottom), optional overlay,
 * optional toggle and close button selectors, and open/close callbacks.
 *
 * @example
 * // Minimal instantiation
 * const panel = new SlidingPanel({
 *     panelSelector: '#settings-panel',
 *     toggleSelector: '#settings-toggle',
 *     direction: 'right'
 * });
 *
 * @example
 * // With all options
 * const panel = new SlidingPanel({
 *     panelSelector: '#left-panel',
 *     toggleSelector: '#menu-toggle',
 *     closeSelector: '#menu-close',
 *     direction: 'left',
 *     duration: 350,
 *     overlay: true,
 *     onOpen: () => console.log('opened'),
 *     onClose: () => console.log('closed')
 * });
 */
class SlidingPanel {
    /**
     * @param {Object} options
     * @param {string}  options.panelSelector  - CSS selector for the panel element (required)
     * @param {string}  [options.toggleSelector] - CSS selector for the toggle button
     * @param {string}  [options.closeSelector]  - CSS selector for an internal close button
     * @param {'left'|'right'|'top'|'bottom'} [options.direction='left'] - Which edge the panel slides from
     * @param {number}  [options.duration=250]   - Transition duration in milliseconds
     * @param {boolean} [closeOnOutsideClick=true] - Whether clicking outside the panel closes it
     * @param {boolean} [options.overlay=false]  - Whether to show a backdrop overlay
     * @param {Function} [options.onOpen]        - Callback fired after the panel finishes opening
     * @param {Function} [options.onClose]       - Callback fired after the panel finishes closing
     * @throws {Error} If panelSelector does not resolve to a DOM element
     */
    constructor(options = {}) {
        this._validateOptions(options);

        /** @type {HTMLElement} */
        this.panel = document.querySelector(options.panelSelector);

        /** @type {HTMLElement|null} */
        this.toggleBtn = options.toggleSelector ?
            document.querySelector(options.toggleSelector) :
            null;

        /** @type {HTMLElement|null} */
        this.closeBtn = options.closeSelector ?
            this.panel.querySelector(options.closeSelector) :
            null;

        /** @type {'left'|'right'|'top'|'bottom'} */
        this.direction = options.direction ?? 'left';

        /** @type {number} Transition duration in ms */
        this.duration = options.duration ?? 250;

        /** @type {boolean} */
        this.closeOnOutsideClick = options.closeOnOutsideClick ?? true;

        /** @type {boolean} */
        this.overlay = options.overlay ?? false;

        /** @type {Function|null} */
        this.onOpen = options.onOpen ?? null;

        /** @type {Function|null} */
        this.onClose = options.onClose ?? null;

        /** @type {boolean} */
        this._isOpen = false;

        /** @type {HTMLElement|null} */
        this._overlayEl = null;

        /** @type {Function|null} Bound handler retained for teardown */
        this._boundOutsideClick = null;

        /** @type {Function|null} Bound handler for transition end */
        this._boundTransitionEnd = null;

        this._init();
    }

    /* ------------------------------------------------------------------ *
     *  Public methods
     * ------------------------------------------------------------------ */

    /** Open the panel. */
    open() {
        if (this._isOpen) return;
        this._isOpen = true;

        this.panel.classList.add('sliding-panel--open');
        this._showOverlay();

        // user determines if panel should close if clicking outside
        if (this.closeOnOutsideClick) {
            this._addOutsideClickListener();
        }

        // Update ARIA attribute if present
        if (this.panel.hasAttribute('aria-hidden')) {
            this.panel.setAttribute('aria-hidden', 'false');
        }
    }

    /** Close the panel. */
    close() {
        if (!this._isOpen) return;
        this._isOpen = false;

        this.panel.classList.remove('sliding-panel--open');
        this._hideOverlay();
        this._removeOutsideClickListener();

        if (this.panel.hasAttribute('aria-hidden')) {
            this.panel.setAttribute('aria-hidden', 'true');
        }
    }

    /** Toggle the panel open/closed. */
    toggle() {
        if (this._isOpen) {
            this.close();
        } else {
            this.open();
        }
    }

    /** Returns whether the panel is currently open. */
    isOpen() {
        return this._isOpen;
    }

    /**
     * Remove all event listeners and DOM elements created by this instance.
     * Does NOT remove the panel element itself, which is owned by the consumer.
     */
    destroy() {
        if (this._isOpen) {
            this.close();
        }

        this._removeToggleListener();
        this._removeCloseListener();
        this._removeTransitionEndListener();
        this._removeOverlayEl();

        // Null out references to aid garbage collection
        this.panel = null;
        this.toggleBtn = null;
        this.closeBtn = null;
        this._overlayEl = null;
        this._boundOutsideClick = null;
        this._boundTransitionEnd = null;
    }

    /* ------------------------------------------------------------------ *
     *  Initialization
     * ------------------------------------------------------------------ */

    _init() {

        const startsOpen = this.panel.classList.contains('sliding-panel--open');

        // Set direction attribute so CSS can apply the correct transforms
        this.panel.setAttribute('data-direction', this.direction);

        // Override transition duration if non-default
        if (this.duration !== 250) {
            this.panel.style.setProperty(
                '--sliding-panel-duration',
                `${this.duration}ms`
            );
        }

        // Makes panel visible by adding .sliding-panel--initialized
        const makePanelVisible = () => {
            this.panel.classList.add('sliding-panel--initialized');
        }

        // Make panel visible only once the initial transform completes to avoid a FOUC:
        // - .sliding-panel class -- which the panel must have -- sets visibility: hidden
        // because adding the data-direction attr above triggers an initial
        // transform transition which would be visible as a FOUC otherwise
        // - Make visible only after the transform completes to prevent that FOUC
        // - Corner case: if duration is set to 0 (no transition), transitionend
        // will never fire and the panel will remain hidden. A non-zero duration
        // is expected for panels initialized in the visible DOM.
        const handleInitTransitionEnd = (e) => {
            // return unless transform transition (there are other transitions e.g. color)
            if (e.propertyName !== 'transform') return;
            this.panel.removeEventListener('transitionend', handleInitTransitionEnd);
            makePanelVisible();
        };

        if (startsOpen) {
            // Panel should start open. Make it visible, then open.
            makePanelVisible();
            this.open();
        } else {
            // Panel starts closed. Wait for the initial transform to complete
            // before making it visible to avoid a closing-animation FOUC.
            this.panel.addEventListener('transitionend', handleInitTransitionEnd);
        }

        this._addToggleListener();
        this._addCloseListener();
        this._addTransitionEndListener();
    }

    /* ------------------------------------------------------------------ *
     *  Validation
     * ------------------------------------------------------------------ */

    /**
     * @param {Object} options
     * @throws {Error}
     */
    _validateOptions(options) {
        if (!options.panelSelector) {
            throw new Error(
                'SlidingPanel: "panelSelector" is required.'
            );
        }

        const panel = document.querySelector(options.panelSelector);
        if (!panel) {
            throw new Error(
                `SlidingPanel: No element found matching panelSelector "${options.panelSelector}".`
            );
        }

        if (options.direction && !['left', 'right', 'top', 'bottom'].includes(options.direction)) {
            throw new Error(
                `SlidingPanel: "direction" must be 'left', 'right', 'top', or 'bottom'. Received "${options.direction}".`
            );
        }
    }

    /* ------------------------------------------------------------------ *
     *  Overlay
     * ------------------------------------------------------------------ */

    _showOverlay() {
        if (!this.overlay) return;
        if (!this._overlayEl) {
            this._overlayEl = document.createElement('div');
            this._overlayEl.className = 'sliding-panel-overlay';
            document.body.appendChild(this._overlayEl);

            // Clicking the overlay closes the panel
            this._overlayEl.addEventListener('click', () => this.close());
        }
        this._overlayEl.classList.add('sliding-panel-overlay--visible');
    }

    _hideOverlay() {
        if (!this._overlayEl) return;
        this._overlayEl.classList.remove('sliding-panel-overlay--visible');
    }

    _removeOverlayEl() {
        if (this._overlayEl) {
            this._overlayEl.remove();
            this._overlayEl = null;
        }
    }

    /* ------------------------------------------------------------------ *
     *  Outside click
     * ------------------------------------------------------------------ */

    _addOutsideClickListener() {
        if (this._boundOutsideClick) return; // already listening
        this._boundOutsideClick = this._handleOutsideClick.bind(this);
        // Defer to avoid capturing the click that triggered the open
        setTimeout(() => {
            document.addEventListener('click', this._boundOutsideClick);
        }, 0);
    }

    _removeOutsideClickListener() {
        if (this._boundOutsideClick) {
            document.removeEventListener('click', this._boundOutsideClick);
        }
        this._boundOutsideClick = null;
    }

    /**
     * @param {MouseEvent} e
     */
    _handleOutsideClick(e) {
        if (!this._isOpen) return;
        // return if user does no want
        // closed when clicking outside (this should never
        // fire but add for defensive measure)
        if (!this.closeOnOutsideClick) return;

        // Ignore clicks inside the panel
        if (this.panel.contains(e.target)) return;

        // Ignore clicks on the toggle button (prevents flicker)
        if (this.toggleBtn && this.toggleBtn.contains(e.target)) return;

        // Ignore clicks on the overlay (handled separately)
        if (this._overlayEl && this._overlayEl.contains(e.target)) return;

        this.close();
    }

    /* ------------------------------------------------------------------ *
     *  Toggle button
     * ------------------------------------------------------------------ */

    _addToggleListener() {
        if (!this.toggleBtn) return;
        this._onToggleClick = (e) => {
            e.stopPropagation();
            this.toggle();
        };
        this.toggleBtn.addEventListener('click', this._onToggleClick);
    }

    _removeToggleListener() {
        if (this.toggleBtn && this._onToggleClick) {
            this.toggleBtn.removeEventListener('click', this._onToggleClick);
            this._onToggleClick = null;
        }
    }

    /* ------------------------------------------------------------------ *
     *  Close button
     * ------------------------------------------------------------------ */

    _addCloseListener() {
        if (!this.closeBtn) return;
        this._onCloseClick = (e) => {
            e.stopPropagation();
            this.close();
        };
        this.closeBtn.addEventListener('click', this._onCloseClick);
    }

    _removeCloseListener() {
        if (this.closeBtn && this._onCloseClick) {
            this.closeBtn.removeEventListener('click', this._onCloseClick);
            this._onCloseClick = null;
        }
    }

    /* ------------------------------------------------------------------ *
     *  Transition end (for callbacks)
     * ------------------------------------------------------------------ */

    _addTransitionEndListener() {
        this._boundTransitionEnd = (e) => {
            // Only respond to the transform transition, not child transitions
            if (e.propertyName !== 'transform') return;

            if (this._isOpen && typeof this.onOpen === 'function') {
                this.onOpen();
            } else if (!this._isOpen && typeof this.onClose === 'function') {
                this.onClose();
            }
        };
        this.panel.addEventListener('transitionend', this._boundTransitionEnd);
    }

    _removeTransitionEndListener() {
        if (this.panel && this._boundTransitionEnd) {
            this.panel.removeEventListener(
                'transitionend',
                this._boundTransitionEnd
            );
        }
    }
}

// Support both ES modules and direct <script> inclusion
if (typeof module !== 'undefined' && typeof module.exports !== 'undefined') {
    module.exports = SlidingPanel;
}