import BpmnViewer from './BpmnViewer.js';

const initializedRoots = new WeakSet();

function decodeXml(base64) {
  const binary = atob(base64.trim());
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  return new TextDecoder('utf-8').decode(bytes);
}

export function mountBpmnFileViewer(root) {
  if (!root || initializedRoots.has(root)) {
    return () => {};
  }

  const diagram = root.querySelector('[data-bpmn-diagram]');
  const source = root.querySelector('[data-bpmn-source]');
  const sourceCode = source?.querySelector('code');
  const xmlData = root.querySelector('[data-bpmn-xml]');
  const fallback = root.querySelector('[data-bpmn-fallback]');
  const status = root.querySelector('[data-bpmn-status]');
  const buttons = [...root.querySelectorAll('[data-bpmn-mode]')];

  if (!diagram || !source || !sourceCode || !xmlData || !status || buttons.length !== 2) {
    return () => {};
  }

  initializedRoots.add(root);
  let viewer;
  let loaded = false;
  let destroyed = false;
  const modeListeners = [];

  const setMode = (mode) => {
    const showDiagram = mode === 'diagram';
    diagram.hidden = !showDiagram;
    source.hidden = showDiagram;
    if (viewer?.toolbarElement) {
      viewer.toolbarElement.hidden = !showDiagram;
    }

    buttons.forEach((button) => {
      const selected = button.dataset.bpmnMode === mode;
      button.setAttribute('aria-selected', String(selected));
    });

    if (showDiagram && loaded) {
      viewer.fit();
    }
  };

  buttons.forEach((button) => {
    const listener = () => setMode(button.dataset.bpmnMode);
    button.addEventListener('click', listener);
    modeListeners.push([button, listener]);
  });

  try {
    const xml = decodeXml(xmlData.textContent);
    sourceCode.textContent = xml;
    viewer = new BpmnViewer(diagram);
    if (fallback) {
      fallback.hidden = true;
    }
    status.textContent = 'Loading BPMN diagram...';
    viewer.loadXML(xml)
      .then(() => {
        loaded = true;
        if (!destroyed) {
          status.textContent = 'BPMN diagram loaded.';
        }
      })
      .catch((error) => {
        console.error('Unable to render BPMN XML.', error);
        if (!destroyed) {
          status.textContent = 'Failed to render the BPMN diagram. You can still view the source.';
        }
      });
  } catch (error) {
    console.error('Unable to initialize the BPMN viewer.', error);
    status.textContent = 'Failed to load the BPMN file.';
  }

  const onPageHide = () => {
    if (destroyed) {
      return;
    }

    destroyed = true;
    initializedRoots.delete(root);
    modeListeners.forEach(([button, listener]) => {
      button.removeEventListener('click', listener);
    });
    viewer?.destroy();
    window.removeEventListener('pagehide', onPageHide);
  };
  window.addEventListener('pagehide', onPageHide);

  return onPageHide;
}
