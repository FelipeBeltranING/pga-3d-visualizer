import '/style.css';
import { SceneManager } from './infrastructure/render/SceneManager.js';
import { Controls } from './infrastructure/ui/Controls.js';
import { DomManager } from './infrastructure/ui/DomManager.js';
import { AppController } from './application/AppController.js';

const scene = new SceneManager();
const ui = new Controls();
const dom = new DomManager();

const app = new AppController(scene, ui, dom);

app.init();
dom.render();