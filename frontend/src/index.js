import BpmnViewer from './BpmnViewer.js';
import { mountBpmnFileViewer } from './BpmnFileViewer.js';
import 'bpmn-js/dist/assets/diagram-js.css';
import 'bpmn-js/dist/assets/bpmn-js.css';
import 'bpmn-js/dist/assets/bpmn-font/css/bpmn.css';
import './styles.css';

const sampleCanvas = document.querySelector('#bpmn-canvas');
const sampleStatus = document.querySelector('#bpmn-status');
const sampleUrl = document.querySelector('meta[name="bpmn-sample-url"]')?.content;

if (sampleCanvas && sampleStatus && sampleUrl) {
  const viewer = new BpmnViewer(sampleCanvas);
  window.addEventListener('pagehide', () => viewer.destroy(), { once: true });
  sampleStatus.textContent = 'Loading BPMN diagram...';

  fetch(sampleUrl, { credentials: 'same-origin' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to load the BPMN sample (HTTP ${response.status}).`);
      }
      return response.text();
    })
    .then((xml) => viewer.loadXML(xml))
    .then(() => {
      sampleStatus.textContent = 'BPMN diagram loaded.';
    })
    .catch((error) => {
      console.error('Unable to load the BPMN sample.', error);
      sampleStatus.textContent = 'Failed to load the BPMN diagram.';
    });
}

document.querySelectorAll('[data-bpmn-file-viewer]').forEach(mountBpmnFileViewer);
