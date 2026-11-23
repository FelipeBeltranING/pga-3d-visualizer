// Corre la simulación de deriva y la medición de costo en un hilo aparte (Web Worker),
// para que la página no se congele mientras compone hasta un millón de rotaciones.
import { simulateDrift, measureCorrectionCost } from '../core/experiments/drift.js';

self.onmessage = ({ data }) => {
    if (data.type === 'simulate') {
        let lastReport = 0;
        const result = simulateDrift(data.options, (fraction) => {
            if (fraction - lastReport >= 0.05 || fraction === 1) {
                lastReport = fraction;
                self.postMessage({ type: 'progress', fraction });
            }
        });
        self.postMessage({ type: 'simulated', result });
    } else if (data.type === 'cost') {
        self.postMessage({ type: 'cost', result: measureCorrectionCost(data.iterations) });
    }
};
