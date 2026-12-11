// Entrada de la página de inicio (index.html)
import '../../style.css';
import { siteHeader, bindSiteHeader } from '../infrastructure/ui/SiteHeader.js';
import { homePage } from '../infrastructure/ui/pages/HomePage.js';
import { StoryController } from '../application/StoryController.js';
import { STORY_STEPS, storyText } from '../application/story/steps.js';
import { t } from '../i18n/index.js';

const steps = STORY_STEPS.map((step) => ({ ...step, ...storyText(step, t.story) }));
document.querySelector('#app').innerHTML = siteHeader('home') + homePage(steps);
bindSiteHeader();

new StoryController(
    document.getElementById('story-canvas'),
    [...document.querySelectorAll('.story-step')],
).init();
