import '../style.css';
import { DomManager } from './infrastructure/ui/DomManager.js';
import { AppController } from './application/AppController.js';

DomManager.render();

const appController = new AppController();
appController.init()

