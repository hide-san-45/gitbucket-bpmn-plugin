import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import MoveCanvasModule from 'diagram-js/lib/navigation/movecanvas';
import BpmnViewer from '../src/BpmnViewer.js';

const { instances, resizeObservers } = vi.hoisted(() => ({
  instances: [],
  resizeObservers: [],
}));

vi.mock('bpmn-js/lib/Viewer', () => ({
  default: class {
    constructor(options) {
      this.options = options;
      this.importXML = vi.fn().mockResolvedValue({ warnings: [] });
      this.destroy = vi.fn();
      this.zoomLevel = 1;
      this.handlers = new Map();
      this.eventBus = {
        on: vi.fn((name, handler) => this.handlers.set(name, handler)),
        off: vi.fn((name) => this.handlers.delete(name)),
      };
      this.canvas = {
        zoom: vi.fn((value) => {
          if (value === undefined) {
            return this.zoomLevel;
          }
          this.zoomLevel = value === 'fit-viewport' ? 0.75 : value;
          this.handlers.get('canvas.viewbox.changed')?.();
          return this.zoomLevel;
        }),
        viewbox: vi.fn((box) => {
          if (box) {
            this.zoomLevel = Math.min(800 / box.width, 600 / box.height);
            this.handlers.get('canvas.viewbox.changed')?.();
            return box;
          }
          return {
            inner: { x: 10, y: 20, width: 200, height: 100 },
            outer: { width: 800, height: 600 },
          };
        }),
        resized: vi.fn(),
      };
      this.get = vi.fn((service) => (
        service === 'canvas' ? this.canvas : this.eventBus
      ));
      instances.push(this);
    }
  },
}));

const validXml = await readFile(
  resolve(process.cwd(), 'test/fixtures/simple-process.bpmn'),
  'utf8',
);

describe('BpmnViewer', () => {
  let container;
  let viewer;
  let wrapper;

  beforeEach(() => {
    instances.length = 0;
    resizeObservers.length = 0;
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback) {
        this.callback = callback;
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        resizeObservers.push(this);
      }
    });
    wrapper = document.createElement('div');
    container = document.createElement('div');
    container.className = 'bpmn-canvas';
    container.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
    wrapper.appendChild(container);
    document.body.appendChild(wrapper);
    viewer = new BpmnViewer(container);
  });

  afterEach(() => {
    viewer.destroy();
    wrapper.remove();
    vi.unstubAllGlobals();
  });

  it('initializes the read-only viewer with the diagram container and pan module', () => {
    expect(instances[0].options.container).toBe(container);
    expect(instances[0].options.additionalModules).toEqual([MoveCanvasModule]);
    expect(wrapper.querySelector('.bpmn-viewer-toolbar')).not.toBeNull();
  });

  it('uses the MoveCanvas drag behavior and traps the click after a drag', () => {
    const handlers = new Map();
    const eventBus = {
      on: vi.fn((name, priorityOrHandler, handler) => {
        handlers.set(name, typeof priorityOrHandler === 'function' ? priorityOrHandler : handler);
      }),
      off: vi.fn((name, handler) => {
        if (handlers.get(name) === handler) {
          handlers.delete(name);
        }
      }),
      once: vi.fn((name, priority, handler) => handlers.set(name, handler)),
      fire: (name, event) => handlers.get(name)?.(event),
    };
    const canvas = { scroll: vi.fn() };
    const MoveCanvas = MoveCanvasModule.moveCanvas[1];
    new MoveCanvas(undefined, eventBus, canvas);
    eventBus.fire('canvas.focus.changed', { focused: true });

    const diagramShape = document.createElement('div');
    const mouseDown = new MouseEvent('mousedown', {
      button: 0,
      clientX: 100,
      clientY: 100,
    });
    diagramShape.dispatchEvent(mouseDown);
    eventBus.fire('element.mousedown', { originalEvent: mouseDown });

    const move = new MouseEvent('mousemove', {
      bubbles: true,
      cancelable: true,
      clientX: 120,
      clientY: 110,
    });
    document.dispatchEvent(move);

    expect(canvas.scroll).toHaveBeenCalledWith({ dx: 20, dy: 10 });
    expect(move.defaultPrevented).toBe(true);
    expect(eventBus.fire('element.click', {})).toBe(false);

    document.dispatchEvent(new MouseEvent('mouseup'));
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 150, clientY: 140 }));
    expect(canvas.scroll).toHaveBeenCalledTimes(1);
  });

  it('imports valid BPMN XML and fits the diagram to the viewport', async () => {
    await viewer.loadXML(validXml);

    expect(instances[0].importXML).toHaveBeenCalledWith(validXml);
    expect(instances[0].canvas.zoom).toHaveBeenCalledWith('fit-viewport');
    expect(viewer.zoomDisplay.textContent).toBe('75%');
  });

  it('shows a generic safe error and rejects invalid BPMN XML', async () => {
    const error = new Error('<script>alert(1)</script>');
    instances[0].importXML.mockRejectedValue(error);

    await expect(viewer.loadXML('<bpmn:definitions/>')).rejects.toBe(error);

    const message = container.querySelector('[role="alert"]');
    expect(message.hidden).toBe(false);
    expect(message.textContent)
      .toBe('Failed to render the BPMN diagram. You can still view the source.');
    expect(message.textContent).not.toContain(error.message);
    expect(message.querySelector('script')).toBeNull();
  });

  it('recovers from a failed load and supports loading another diagram', async () => {
    instances[0].importXML
      .mockRejectedValueOnce(new Error('Invalid diagram'))
      .mockResolvedValueOnce({ warnings: [] });

    await expect(viewer.loadXML('<invalid/>')).rejects.toThrow('Invalid diagram');
    await viewer.loadXML(validXml);

    expect(instances[0].importXML).toHaveBeenCalledTimes(2);
    expect(instances[0].canvas.zoom.mock.calls.filter(([value]) => value === 'fit-viewport'))
      .toHaveLength(1);
    expect(container.querySelector('[role="alert"]').hidden).toBe(true);
  });

  it('fits the diagram again when the diagram mode is shown after source mode', async () => {
    await viewer.loadXML(validXml);
    viewer.fit();

    expect(instances[0].canvas.zoom.mock.calls.filter(([value]) => value === 'fit-viewport'))
      .toHaveLength(2);
  });

  it('does not fit or reset while the viewer viewport is hidden', async () => {
    container.getBoundingClientRect = () => ({ width: 0, height: 0 });

    await viewer.loadXML(validXml);
    viewer.fit();
    viewer.resetZoom();

    expect(instances[0].canvas.zoom).not.toHaveBeenCalledWith('fit-viewport');
    expect(instances[0].canvas.viewbox).not.toHaveBeenCalled();
  });

  it('zooms in and out with a bounded 1.2 step and updates the percentage', () => {
    viewer.zoomIn();
    expect(instances[0].canvas.zoom.mock.calls).toContainEqual([1.2, undefined]);
    expect(viewer.zoomDisplay.textContent).toBe('120%');

    viewer.zoomOut();
    expect(instances[0].canvas.zoom.mock.calls).toContainEqual([1, undefined]);
    expect(viewer.zoomDisplay.textContent).toBe('100%');

    for (let index = 0; index < 30; index += 1) {
      viewer.zoomIn();
    }
    expect(instances[0].zoomLevel).toBe(5);

    for (let index = 0; index < 30; index += 1) {
      viewer.zoomOut();
    }
    expect(instances[0].zoomLevel).toBeCloseTo(0.2);
  });

  it('fits and resets the zoom to 100% while centering the diagram', () => {
    viewer.fit();
    expect(viewer.zoomDisplay.textContent).toBe('75%');

    viewer.resetZoom();
    expect(instances[0].canvas.viewbox).toHaveBeenLastCalledWith({
      x: -290,
      y: -230,
      width: 800,
      height: 600,
    });
    expect(viewer.zoomDisplay.textContent).toBe('100%');
  });

  it('clamps a fit result below the minimum zoom', () => {
    instances[0].canvas.zoom.mockImplementation((value) => {
      if (value === undefined) {
        return instances[0].zoomLevel;
      }
      instances[0].zoomLevel = value === 'fit-viewport' ? 0.1 : value;
      instances[0].handlers.get('canvas.viewbox.changed')?.();
      return instances[0].zoomLevel;
    });

    viewer.fit();

    expect(instances[0].zoomLevel).toBe(0.2);
    expect(viewer.zoomDisplay.textContent).toBe('20%');
  });

  it('zooms around the pointer for Ctrl+Wheel without capturing normal wheel scrolling', () => {
    container.getBoundingClientRect = () => ({
      left: 10,
      top: 20,
      width: 800,
      height: 600,
    });

    const normalWheel = new WheelEvent('wheel', { deltaY: -100, cancelable: true });
    container.dispatchEvent(normalWheel);
    expect(normalWheel.defaultPrevented).toBe(false);
    expect(instances[0].canvas.zoom).not.toHaveBeenCalled();

    const zoomWheel = new WheelEvent('wheel', {
      ctrlKey: true,
      deltaY: -100,
      clientX: 120,
      clientY: 220,
      cancelable: true,
    });
    container.dispatchEvent(zoomWheel);
    expect(zoomWheel.defaultPrevented).toBe(true);
    expect(instances[0].canvas.zoom.mock.calls)
      .toContainEqual([1.2, { x: 110, y: 200 }]);
    expect(viewer.zoomDisplay.textContent).toBe('120%');
  });

  it('handles focused viewer shortcuts and leaves text inputs untouched', () => {
    container.dispatchEvent(new KeyboardEvent('keydown', {
      key: '+',
      bubbles: true,
      cancelable: true,
    }));
    expect(instances[0].zoomLevel).toBe(1.2);

    container.dispatchEvent(new KeyboardEvent('keydown', {
      key: '0',
      bubbles: true,
      cancelable: true,
    }));
    expect(viewer.zoomDisplay.textContent).toBe('100%');

    const input = document.createElement('input');
    container.appendChild(input);
    const inputEvent = new KeyboardEvent('keydown', {
      key: '+',
      bubbles: true,
      cancelable: true,
    });
    input.dispatchEvent(inputEvent);
    expect(inputEvent.defaultPrevented).toBe(false);
    expect(instances[0].zoomLevel).toBe(1);
  });

  it('provides working accessible toolbar controls', () => {
    const toolbar = wrapper.querySelector('[role="toolbar"]');
    expect(toolbar.getAttribute('aria-label')).toBe('BPMN viewer controls');

    const controls = [...toolbar.querySelectorAll('button')];
    expect(controls.map((button) => button.getAttribute('aria-label')))
      .toEqual(['Zoom Out', 'Zoom In', 'Fit to Viewport', 'Reset View']);
    expect(controls.map((button) => button.title))
      .toEqual(['Zoom Out', 'Zoom In', 'Fit to Viewport', 'Reset View']);

    toolbar.querySelector('[aria-label="Zoom In"]').click();

    expect(viewer.zoomDisplay.textContent).toBe('120%');
    expect(toolbar.querySelector('[aria-label="Zoom level"]').textContent).toBe('120%');
  });

  it('refreshes the canvas after visible resizes and disconnects on destruction', () => {
    container.getBoundingClientRect = () => ({ width: 800, height: 600 });
    resizeObservers[0].callback();
    expect(instances[0].canvas.resized).toHaveBeenCalledTimes(1);

    viewer.destroy();
    expect(resizeObservers[0].disconnect).toHaveBeenCalledOnce();
    expect(wrapper.querySelector('.bpmn-viewer-toolbar')).toBeNull();
    expect(instances[0].eventBus.off).toHaveBeenCalledWith(
      'canvas.viewbox.changed',
      expect.any(Function),
    );
  });

  it('rejects empty XML and reports a generic user-facing error', async () => {
    await expect(viewer.loadXML('  ')).rejects.toThrow('non-empty string');

    expect(container.querySelector('[role="alert"]').textContent)
      .toBe('Failed to render the BPMN diagram. You can still view the source.');
  });

  it('destroys the viewer once and rejects subsequent loads', async () => {
    viewer.destroy();
    viewer.destroy();

    expect(instances[0].destroy).toHaveBeenCalledTimes(1);
    await expect(viewer.loadXML(validXml)).rejects.toThrow('destroyed');
  });
});
