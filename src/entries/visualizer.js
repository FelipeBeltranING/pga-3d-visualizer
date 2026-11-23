// Entrada de la página del visualizador (visualizer.html)
import '../../style.css';
import { siteHeader, bindSiteHeader } from '../infrastructure/ui/SiteHeader.js';
import { visualizerPage } from '../infrastructure/ui/pages/VisualizerPage.js';
import { AppController } from '../application/AppController.js';

document.querySelector('#app').innerHTML = siteHeader('visualizer') + visualizerPage();
bindSiteHeader();

new AppController().init();
