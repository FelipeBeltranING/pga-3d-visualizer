// Entrada de la página del laboratorio de rendimiento (laboratorio.html)
import '../../style.css';
import { siteHeader, bindSiteHeader } from '../infrastructure/ui/SiteHeader.js';
import { labPage } from '../infrastructure/ui/pages/LabPage.js';
import { LabController } from '../application/LabController.js';
import { FIGURES } from '../infrastructure/render/BenchmarkScene.js';
import { t } from '../i18n/index.js';

const figures = Object.keys(FIGURES).map((id) => ({ id, name: t.catalog.figures[id] }));
document.querySelector('#app').innerHTML = siteHeader('lab') + labPage(figures);
bindSiteHeader();

new LabController(document.querySelector('#main')).init();
