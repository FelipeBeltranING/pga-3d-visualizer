import '../style.css';
import { DomManager } from './infrastructure/ui/DomManager.js';
import { AppController } from './application/AppController.js';

DomManager.render();

const app = new AppController();

app.init();


