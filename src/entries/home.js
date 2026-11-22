// Entrada de la página de inicio (index.html)
import '../../style.css';
import { siteHeader, bindSiteHeader } from '../infrastructure/ui/SiteHeader.js';
import { homePage } from '../infrastructure/ui/pages/HomePage.js';

document.querySelector('#app').innerHTML = siteHeader('home') + homePage();
bindSiteHeader();
