import BpmnJS from 'bpmn-js/lib/Viewer';

export default class BpmnViewer {
  constructor(container) {
    if (!container || typeof container.appendChild !== 'function') {
      throw new TypeError('A DOM container is required to create the BPMN viewer.');
    }

    this.container = container;
    this.viewer = new BpmnJS({ container });
    this.destroyed = false;
    this.loadQueue = Promise.resolve();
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
          this.viewer.get('canvas').zoom('fit-viewport');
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
    this.errorElement.remove();
    this.viewer.destroy();
  }

  _clearError() {
    this.errorElement.hidden = true;
    this.errorElement.textContent = '';
  }

  _showError(error) {
    const detail = error && typeof error.message === 'string'
      ? error.message
      : String(error);
    this.errorElement.textContent = `BPMN図を表示できませんでした。${detail}`;
    this.errorElement.hidden = false;
  }
}
