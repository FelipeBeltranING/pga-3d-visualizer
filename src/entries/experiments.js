// Entrada de la página de experimentos (experimentos.html)
import '../../style.css';
import { siteHeader, bindSiteHeader } from '../infrastructure/ui/SiteHeader.js';
import { experimentsPage } from '../infrastructure/ui/pages/ExperimentsPage.js';
import { ExperimentsController } from '../application/ExperimentsController.js';

document.querySelector('#app').innerHTML = siteHeader('experiments') + experimentsPage();
bindSiteHeader();

new ExperimentsController(document.querySelector('#main')).init();
