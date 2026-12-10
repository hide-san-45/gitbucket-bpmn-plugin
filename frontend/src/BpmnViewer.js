import BpmnJS from 'bpmn-js/lib/Viewer';
import MoveCanvasModule from 'diagram-js/lib/navigation/movecanvas';

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 5;
const ZOOM_FACTOR = 1.2;

export default class BpmnViewer {
  constructor(container) {
    if (!container || typeof container.appendChild !== 'function') {
      throw new TypeError('A DOM container is required to create the BPMN viewer.');
    }

    this.container = container;
    this.viewer = new BpmnJS({
      container,
      additionalModules: [MoveCanvasModule],
    });
    this.destroyed = false;
    this.loadQueue = Promise.resolve();
    this.canvas = this.viewer.get('canvas');
    this.eventBus = this.viewer.get('eventBus');
    this.toolbarElement = this._createToolbar();
    this._onViewboxChanged = () => this._updateZoomDisplay();
    this._onWheel = (event) => this._handleWheel(event);
    this._onKeyDown = (event) => this._handleKeyDown(event);
    this.eventBus.on('canvas.viewbox.changed', this._onViewboxChanged);
    this.container.addEventListener('wheel', this._onWheel, { passive: false });
    this.container.addEventListener('keydown', this._onKeyDown);

    if (this.container.parentNode) {
      this.container.parentNode.insertBefore(this.toolbarElement, this.container);
    }

    this._observeResize();
    this.errorElement = document.createElement('div');
    this.errorElement.className = 'bpmn-viewer-error';
    this.errorElement.setAttribute('role', 'alert');
    this.errorElement.hidden = true;
    this.container.appendChild(this.errorElement);
  }

  loadXML(xml) {
    const operation = this.loadQueue.catch(() => undefined).then(async () => {
      if (this.destroyed) {
        throw new Error('The BPMN viewer has been destroyed.');
      }

      this._clearError();

      try {
        if (typeof xml !== 'string' || xml.trim() === '') {
          throw new TypeError('BPMN XML must be a non-empty string.');
        }

        const result = await this.viewer.importXML(xml);
        if (!this.destroyed) {
          this.fit();
        }
        return result;
      } catch (error) {
        if (!this.destroyed) {
          this._showError(error);
        }
        throw error;
      }
    });

    this.loadQueue = operation;
    return operation;
  }

  destroy() {
    if (this.destroyed) {
      return;
    }

    this.destroyed = true;
    this.eventBus.off('canvas.viewbox.changed', this._onViewboxChanged);
    this.container.removeEventListener('wheel', this._onWheel);
    this.container.removeEventListener('keydown', this._onKeyDown);
    this.resizeObserver?.disconnect();
    if (this.onWindowResize) {
      window.removeEventListener('resize', this.onWindowResize);
    }
    this.toolbarElement.remove();
    this.errorElement.remove();
    this.viewer.destroy();
  }

  fit() {
    if (!this.destroyed && this._isViewportVisible()) {
      const zoom = this.canvas.zoom('fit-viewport');
      if (zoom < MIN_ZOOM) {
        this.canvas.zoom(MIN_ZOOM);
      }
      this._updateZoomDisplay();
    }
  }

  zoomIn() {
    this._zoomBy(ZOOM_FACTOR);
  }

  zoomOut() {
    this._zoomBy(1 / ZOOM_FACTOR);
  }

  resetZoom() {
    if (this.destroyed || !this._isViewportVisible()) {
      return;
    }

    const { inner, outer } = this.canvas.viewbox(false);
    if (outer.width > 0 && outer.height > 0 && inner.width > 0 && inner.height > 0) {
      this.canvas.viewbox({
        x: inner.x + inner.width / 2 - outer.width / 2,
        y: inner.y + inner.height / 2 - outer.height / 2,
        width: outer.width,
        height: outer.height,
      });
    } else {
      this.canvas.zoom(1);
    }

    this._updateZoomDisplay();
  }

  _zoomBy(factor, position) {
    if (this.destroyed) {
      return;
    }

    const zoom = this.canvas.zoom();
    const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * factor));
    if (newZoom !== zoom) {
      this.canvas.zoom(newZoom, position);
      this._updateZoomDisplay();
    }
  }

  _handleWheel(event) {
    if (!event.ctrlKey || event.deltaY === 0) {
      return;
    }

    event.preventDefault();
    const bounds = this.container.getBoundingClientRect();
    const factor = event.deltaY < 0 ? ZOOM_FACTOR : 1 / ZOOM_FACTOR;
    this._zoomBy(factor, {
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    });
  }

  _handleKeyDown(event) {
    const target = event.target;
    if (
      target.isContentEditable
      || target.closest('input, textarea, select, [contenteditable="true"]')
    ) {
      return;
    }

    const shortcuts = {
      '+': () => this.zoomIn(),
      '-': () => this.zoomOut(),
      '0': () => this.resetZoom(),
      f: () => this.fit(),
    };
    const action = shortcuts[event.key];
    if (action) {
      event.preventDefault();
      event.stopPropagation();
      action();
    }
  }

  _createToolbar() {
    const toolbar = document.createElement('div');
    toolbar.className = 'bpmn-viewer-toolbar';
    toolbar.setAttribute('role', 'toolbar');
    toolbar.setAttribute('aria-label', 'BPMN viewer controls');

    const zoomOutButton = this._createButton('−', 'Zoom Out', () => this.zoomOut());
    const zoomDisplay = document.createElement('output');
    zoomDisplay.className = 'bpmn-viewer-zoom';
    zoomDisplay.setAttribute('aria-label', 'Zoom level');
    zoomDisplay.setAttribute('aria-live', 'polite');
    zoomDisplay.textContent = '100%';
    const zoomInButton = this._createButton('+', 'Zoom In', () => this.zoomIn());
    const fitButton = this._createButton('Fit', 'Fit to Viewport', () => this.fit());
    const resetButton = this._createButton('Reset', 'Reset View', () => this.resetZoom());

    this.zoomDisplay = zoomDisplay;
    toolbar.append(zoomOutButton, zoomDisplay, zoomInButton, fitButton, resetButton);
    return toolbar;
  }

  _createButton(label, accessibleLabel, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'bpmn-viewer-control';
    button.textContent = label;
    button.setAttribute('aria-label', accessibleLabel);
    button.title = accessibleLabel;
    button.addEventListener('click', onClick);
    return button;
  }

  _updateZoomDisplay() {
    if (!this.destroyed) {
      this.zoomDisplay.textContent = `${Math.round(this.canvas.zoom() * 100)}%`;
    }
  }

  _observeResize() {
    const onResize = () => {
      if (!this.destroyed && this._isViewportVisible()) {
        this.canvas.resized();
        this._updateZoomDisplay();
      }
    };

    if (typeof ResizeObserver === 'function') {
      this.resizeObserver = new ResizeObserver(onResize);
      this.resizeObserver.observe(this.container);
    } else {
      this.onWindowResize = onResize;
      window.addEventListener('resize', this.onWindowResize);
    }
  }

  _isViewportVisible() {
    const { width, height } = this.container.getBoundingClientRect();
    return width > 0 && height > 0;
  }

  _clearError() {
    this.errorElement.hidden = true;
    this.errorElement.textContent = '';
  }

  _showError() {
    this.errorElement.textContent = 'Failed to render the BPMN diagram. You can still view the source.';
    this.errorElement.hidden = false;
  }
}
