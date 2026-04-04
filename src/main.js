import '/style.css';
import { SceneManager } from './infrastructure/render/SceneManager.js';
import { Controls } from './infrastructure/ui/Controls.js';
import { DomManager } from './infrastructure/ui/DomManager.js';
import { AppController } from './application/AppController.js';

const scene = new SceneManager();
const ui = new Controls();
const DomManager = new DomManager();

DomManager.render();

const appController = new AppController();
appController.init()
