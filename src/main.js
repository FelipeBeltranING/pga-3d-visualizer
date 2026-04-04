import '../style.css';
import { DomManager } from './infrastructure/ui/DomManager.js';
import { SceneManager } from './infrastructure/render/SceneManager.js';
import { ModelLoader } from './infrastructure/render/ModelLoader.js';

DomManager.render();

const scene = new SceneManager();
const loader = new ModelLoader(scene.scene);

loader.load('./assets/models/cube.glb');