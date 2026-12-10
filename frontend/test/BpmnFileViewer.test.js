import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountBpmnFileViewer } from '../src/BpmnFileViewer.js';

const { instances, failures } = vi.hoisted(() => ({ instances: [], failures: [] }));

vi.mock('../src/BpmnViewer.js', () => ({
  default: class {
    constructor(container) {
      this.container = container;
      this.toolbarElement = document.createElement('div');
      this.toolbarElement.className = 'bpmn-viewer-toolbar';
      container.parentNode?.insertBefore(this.toolbarElement, container);
      this.loadXML = vi.fn(() => (
        failures.length ? Promise.reject(failures[0]) : Promise.resolve({ warnings: [] })
      ));
      this.fit = vi.fn();
      this.destroy = vi.fn(() => this.toolbarElement.remove());
      instances.push(this);
    }
  },
}));

function encodeXml(xml) {
  const bytes = new TextEncoder().encode(xml);
  return btoa(String.fromCharCode(...bytes));
}

function createViewerRoot(xml = (
  '<bpmn:definitions><bpmn:process id="Process_1" name="日本語のプロセス"/></bpmn:definitions>'
)) {
  const root = document.createElement('section');
  root.innerHTML = `
    <div role="tablist">
      <button type="button" role="tab" data-bpmn-mode="diagram" aria-selected="true">Diagram</button>
      <button type="button" role="tab" data-bpmn-mode="source" aria-selected="false">Source</button>
    </div>
    <p data-bpmn-status role="status">Loading</p>
    <p data-bpmn-fallback>Open XML fallback</p>
    <div data-bpmn-diagram></div>
    <pre data-bpmn-source hidden><code></code></pre>
    <script type="application/json" data-bpmn-xml>${encodeXml(xml)}</script>
  `;
  return root;
}

describe('BpmnFileViewer', () => {
  beforeEach(() => {
    instances.length = 0;
    failures.length = 0;
  });

  afterEach(() => {
    window.dispatchEvent(new Event('pagehide'));
    instances.length = 0;
    failures.length = 0;
  });

  it('shows English mode controls and preserves BPMN XML text without interpreting markup', async () => {
    const xml = (
      '<bpmn:definitions><bpmn:process id="Process_1" name="日本語のプロセス"/>'
      + '<script>危険</script></bpmn:definitions>'
    );
    const root = createViewerRoot(xml);
    document.body.appendChild(root);

    mountBpmnFileViewer(root);
    expect(root.querySelector('[data-bpmn-status]').textContent).toBe('Loading BPMN diagram...');
    await Promise.resolve();

    const diagram = root.querySelector('[data-bpmn-diagram]');
    const source = root.querySelector('[data-bpmn-source]');
    expect(root.querySelector('[data-bpmn-status]').textContent).toBe('BPMN diagram loaded.');
    expect(root.querySelector('[data-bpmn-fallback]').hidden).toBe(true);
    expect([...root.querySelectorAll('[data-bpmn-mode]')].map((button) => button.textContent))
      .toEqual(['Diagram', 'Source']);
    const [diagramTab, sourceTab] = root.querySelectorAll('[data-bpmn-mode]');

    expect(instances[0].loadXML).toHaveBeenCalledWith(xml);
    expect(source.querySelector('code').textContent).toBe(xml);
    expect(source.querySelector('script')).toBeNull();
    expect(diagram.hidden).toBe(false);
    expect(source.hidden).toBe(true);

    sourceTab.click();
    expect(diagram.hidden).toBe(true);
    expect(source.hidden).toBe(false);
    expect(instances[0].toolbarElement.hidden).toBe(true);
    expect(sourceTab.getAttribute('aria-selected')).toBe('true');

    diagramTab.click();
    expect(diagram.hidden).toBe(false);
    expect(source.hidden).toBe(true);
    expect(instances[0].toolbarElement.hidden).toBe(false);
    expect(instances[0].fit).toHaveBeenCalledTimes(1);
  });

  it('keeps Source mode available when diagram rendering fails', async () => {
    const root = createViewerRoot();
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    failures.push(new Error('parser internals'));
    document.body.appendChild(root);
    mountBpmnFileViewer(root);

    await Promise.resolve();
    await Promise.resolve();

    expect(root.querySelector('[data-bpmn-status]').textContent)
      .toBe('Failed to render the BPMN diagram. You can still view the source.');
    root.querySelector('[data-bpmn-mode="source"]').click();
    expect(root.querySelector('[data-bpmn-source]').hidden).toBe(false);
    expect(root.querySelector('[data-bpmn-status]').textContent)
      .not.toContain('parser internals');
    logError.mockRestore();
  });

  it('shows an English error when the BPMN file cannot be loaded', () => {
    const root = createViewerRoot();
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    root.querySelector('[data-bpmn-xml]').textContent = '!';
    document.body.appendChild(root);

    mountBpmnFileViewer(root);

    expect(root.querySelector('[data-bpmn-status]').textContent)
      .toBe('Failed to load the BPMN file.');
    expect(instances).toHaveLength(0);
    logError.mockRestore();
  });

  it('does not initialize the same viewer root twice and cleans up on pagehide', () => {
    const root = createViewerRoot();
    document.body.appendChild(root);

    mountBpmnFileViewer(root);
    mountBpmnFileViewer(root);

    expect(instances).toHaveLength(1);
    window.dispatchEvent(new Event('pagehide'));
    expect(instances[0].destroy).toHaveBeenCalledTimes(1);
    root.querySelector('[data-bpmn-mode="source"]').click();
    expect(root.querySelector('[data-bpmn-source]').hidden).toBe(true);
  });
});
