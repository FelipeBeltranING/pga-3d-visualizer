// Idiomas: las tres traducciones tienen los mismos textos, con los mismos {marcadores}, y los
// archivos HTML de cada idioma están al día con su plantilla (npm run paginas).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DICTIONARIES } from '../src/i18n/index.js';
import { LANGUAGES, PAGES } from '../src/i18n/languages.js';
import { allPages, renderHtml } from '../src/i18n/html.js';

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const tags = (text) => [...text.matchAll(/<\/?(\w+)/g)].map((m) => m[1]).sort();

/** Recorre dos árboles de textos a la vez y llama a `check` en cada par de hojas. */
const walk = (reference, other, path, check) => {
    if (typeof reference === 'string') {
        assert.equal(typeof other, 'string', `${path}: falta el texto`);
        check(reference, other, path);
        return;
    }
    assert.ok(other && typeof other === 'object', `${path}: falta la sección`);
    if (Array.isArray(reference)) assert.equal(other.length, reference.length, `${path}: distinta cantidad`);
    assert.deepEqual(Object.keys(other).sort(), Object.keys(reference).sort(), `${path}: claves distintas`);
    for (const key of Object.keys(reference)) walk(reference[key], other[key], `${path}.${key}`, check);
};

for (const { code } of LANGUAGES.filter((l) => l.code !== 'es')) {
    test(`${code}: mismos textos, marcadores y etiquetas que el español`, () => {
        walk(DICTIONARIES.es, DICTIONARIES[code], code, (es, other, path) => {
            assert.ok(other.trim().length > 0, `${path}: vacío`);
            assert.deepEqual(placeholders(other), placeholders(es), `${path}: marcadores distintos`);
            assert.deepEqual(tags(other), tags(es), `${path}: etiquetas HTML distintas`);
        });
    });
}

test('los archivos HTML de cada idioma están al día (npm run paginas)', () => {
    for (const { code, page, path } of allPages()) {
        const onDisk = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
        assert.equal(onDisk, renderHtml(code, page), `${path} no coincide: ejecuta npm run paginas`);
    }
});

test('cada página enlaza sus versiones en los tres idiomas', () => {
    for (const { code, page } of allPages()) {
        const html = renderHtml(code, page);
        assert.ok(html.includes(`<html lang="${code}">`), `${code}/${page.id}: lang`);
        for (const other of LANGUAGES) {
            assert.ok(html.includes(`hreflang="${other.code}"`), `${code}/${page.id}: falta hreflang ${other.code}`);
        }
        assert.ok(html.includes('hreflang="x-default"'), `${code}/${page.id}: falta x-default`);
    }
    assert.equal(allPages().length, LANGUAGES.length * PAGES.length);
});
