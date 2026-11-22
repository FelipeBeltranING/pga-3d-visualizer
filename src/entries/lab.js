// Entrada de la página del laboratorio de rendimiento (laboratorio.html)
import '../../style.css';
import { siteHeader, bindSiteHeader } from '../infrastructure/ui/SiteHeader.js';
import { labPage } from '../infrastructure/ui/pages/LabPage.js';
import { LabController } from '../application/LabController.js';
import { FIGURES } from '../infrastructure/render/BenchmarkScene.js';

const figures = Object.entries(FIGURES).map(([id, { name }]) => ({ id, name }));
document.querySelector('#app').innerHTML = siteHeader('lab') + labPage(figures);
bindSiteHeader();

new LabController(document.querySelector('#main')).init();
