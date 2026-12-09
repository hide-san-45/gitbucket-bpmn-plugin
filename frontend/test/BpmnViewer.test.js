import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import BpmnViewer from '../src/BpmnViewer.js';

const { instances } = vi.hoisted(() => ({ instances: [] }));

vi.mock('bpmn-js/lib/Viewer', () => ({
  default: class {
    constructor(options) {
      this.options = options;
      this.importXML = vi.fn().mockResolvedValue({ warnings: [] });
      this.zoom = vi.fn();
      this.destroy = vi.fn();
      this.get = vi.fn(() => ({ zoom: this.zoom }));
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

  beforeEach(() => {
    instances.length = 0;
    container = document.createElement('div');
    viewer = new BpmnViewer(container);
  });

  it('initializes the read-only viewer in the supplied element', () => {
    expect(instances[0].options.container).toBe(container);
  });

  it('imports valid BPMN XML and fits the diagram to the viewport', async () => {
    await viewer.loadXML(validXml);

    expect(instances[0].importXML).toHaveBeenCalledWith(validXml);
    expect(instances[0].zoom).toHaveBeenCalledWith('fit-viewport');
  });

  it('shows a generic safe error and rejects invalid BPMN XML', async () => {
    const error = new Error('<script>alert(1)</script>');
    instances[0].importXML.mockRejectedValue(error);

    await expect(viewer.loadXML('<bpmn:definitions/>')).rejects.toBe(error);

    const message = container.querySelector('[role="alert"]');
    expect(message.hidden).toBe(false);
    expect(message.textContent).toContain('ソース表示を利用できます');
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
    expect(instances[0].zoom).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[role="alert"]').hidden).toBe(true);
  });

  it('fits the diagram again when the diagram mode is shown after source mode', async () => {
    await viewer.loadXML(validXml);
    viewer.fit();

    expect(instances[0].zoom).toHaveBeenCalledTimes(2);
  });

  it('rejects empty XML and reports a generic user-facing error', async () => {
    await expect(viewer.loadXML('  ')).rejects.toThrow('non-empty string');

    expect(container.querySelector('[role="alert"]').textContent)
      .toContain('ソース表示を利用できます');
  });

  it('destroys the viewer once and rejects subsequent loads', async () => {
    viewer.destroy();
    viewer.destroy();

    expect(instances[0].destroy).toHaveBeenCalledTimes(1);
    await expect(viewer.loadXML(validXml)).rejects.toThrow('destroyed');
  });
});
