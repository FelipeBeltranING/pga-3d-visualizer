import { computeMotor } from '../core/MotionLogic.js';
import { serializeToUniforms } from '../core/PgaEngine.js';

export class AppController {
    constructor(sceneManager, uiController, domManager) {
        this.scene = sceneManager;
        this.ui = uiController;
        this.dom = domManager;
        
        this.state = {
            axis: 'X',
            angle: 0,      // En grados (desde la UI)
            distance: 0,
            color: '#ffffff',
            model: 'cube'
        };
    }

    init() {
        // 1. Escuchar cambios en los controles de movimiento (Ejes, Ángulo, Distancia)
        this.ui.onParameterChange((newParams) => {
            this.state = { ...this.state, ...newParams };
            this.updateTransformation();
        });

        // 2. Escuchar cambios estéticos (Color y Forma) gestionados por DomManager
        this.dom.onAppearanceChange((appearance) => {
            this.state = { ...this.state, ...appearance };
            
            if (appearance.color) this.scene.updateUniforms('u_color', appearance.color);
            if (appearance.model) this.scene.switchModel(appearance.model);
        });

        // 3. Ejecución inicial para proyectar la figura en el arranque [cite: 23]
        this.updateTransformation();
    }

    updateTransformation() {
        // Conversión técnica: PGA requiere radianes para la función exponencial 
        const paramsForMath = {
            ...this.state,
            angle: this.state.angle * (Math.PI / 180) 
        };

        const motor = computeMotor(paramsForMath);
        const motorData = serializeToUniforms(motor);
        this.scene.updateUniforms('u_motor', motorData);
    }
}