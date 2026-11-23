// npm run models: genera las figuras de public/models/ con Blender (scripts/blender/figuras.py).
//
// Busca Blender en este orden: la variable de entorno BLENDER, el PATH y las rutas habituales
// de Windows (instalador, Microsoft Store, Steam), macOS y Linux. Si no lo encuentra, explica
// cómo indicarlo:  BLENDER="ruta/a/blender" npm run models
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(root, 'scripts', 'blender', 'figuras.py');
const output = join(root, 'public', 'models');

const candidates = () => {
    const list = [];
    if (process.env.BLENDER) list.push(process.env.BLENDER);
    list.push(process.platform === 'win32' ? 'blender.exe' : 'blender'); // en el PATH
    if (process.platform === 'win32') {
        const foundation = 'C:\\Program Files\\Blender Foundation';
        if (existsSync(foundation)) {
            for (const dir of readdirSync(foundation).sort().reverse()) list.push(join(foundation, dir, 'blender.exe'));
        }
        list.push('C:\\Program Files (x86)\\Steam\\steamapps\\common\\Blender\\blender.exe');
        list.push('C:\\Program Files\\Steam\\steamapps\\common\\Blender\\blender.exe');
    } else if (process.platform === 'darwin') {
        list.push('/Applications/Blender.app/Contents/MacOS/Blender');
    } else {
        list.push('/usr/bin/blender', '/snap/bin/blender');
    }
    return list;
};

const works = (exe) => spawnSync(exe, ['--version'], { stdio: 'ignore' }).status === 0;
const blender = candidates().find((exe) => (exe.includes('\\') || exe.includes('/') ? existsSync(exe) : true) && works(exe));

if (!blender) {
    console.error('No se encontró Blender. Instálalo (https://www.blender.org) o indica su ruta:');
    console.error('  BLENDER="C:\\ruta\\a\\blender.exe" npm run models');
    process.exit(1);
}

console.log(`Usando Blender: ${blender}`);
const run = spawnSync(blender, ['--background', '--factory-startup', '--python', script, '--', output], { encoding: 'utf8' });
const lines = `${run.stdout}\n${run.stderr}`.split('\n').filter((l) => /^(FIGURA|LISTO)|Error|Traceback/.test(l));
console.log(lines.join('\n'));
process.exit(run.status ?? 1);
