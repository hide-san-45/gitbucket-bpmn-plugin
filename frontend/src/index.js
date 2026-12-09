import BpmnViewer from './BpmnViewer.js';
import 'bpmn-js/dist/assets/diagram-js.css';
import 'bpmn-js/dist/assets/bpmn-js.css';
import 'bpmn-js/dist/assets/bpmn-font/css/bpmn.css';
import './styles.css';

const canvas = document.querySelector('#bpmn-canvas');
const status = document.querySelector('#bpmn-status');
const sampleUrl = document.querySelector('meta[name="bpmn-sample-url"]')?.content;

if (canvas && status && sampleUrl) {
  const viewer = new BpmnViewer(canvas);
  window.addEventListener('pagehide', () => viewer.destroy(), { once: true });
  status.textContent = '図を読み込み中です。';

  fetch(sampleUrl, { credentials: 'same-origin' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`サンプル図の取得に失敗しました (HTTP ${response.status})。`);
      }
      return response.text();
    })
    .then((xml) => viewer.loadXML(xml))
    .then(() => {
      status.textContent = '図を表示しました。';
    })
    .catch((error) => {
      status.textContent = error.message || 'BPMN図を読み込めませんでした。';
    });
}
