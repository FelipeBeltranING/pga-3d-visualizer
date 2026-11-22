// Entrada de la página de inicio (index.html)
import '../../style.css';
import { siteHeader, bindSiteHeader } from '../infrastructure/ui/SiteHeader.js';
import { homePage } from '../infrastructure/ui/pages/HomePage.js';
import { StoryController } from '../application/StoryController.js';
import { STORY_STEPS } from '../application/story/steps.js';

document.querySelector('#app').innerHTML = siteHeader('home') + homePage(STORY_STEPS);
bindSiteHeader();

new StoryController(
    document.getElementById('story-canvas'),
    [...document.querySelectorAll('.story-step')],
).init();
