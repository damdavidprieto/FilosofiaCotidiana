#!/usr/bin/env node
/**
 * Pruebas de extremo a extremo en un navegador real (Playwright + Chromium).
 *
 * Uso:   node tools/e2e.js [url]          (por defecto http://localhost:8765/index.html)
 * Antes: python3 -m http.server 8765      (desde la raíz del proyecto)
 *
 * Requiere el paquete «playwright» instalado (no es dependencia del proyecto).
 */
const { chromium } = require('playwright');
const URL = process.argv[2] || 'http://localhost:8765/index.html';

let failures = 0;
const ok = (name, cond, extra = '') => {
    if (!cond) failures++;
    console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}${extra !== '' ? '  → ' + extra : ''}`);
};

(async () => {
    const browser = await chromium.launch();
    const errors = [];
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => m.type() === 'error' && errors.push('console: ' + m.text()));

    const count = sel => page.locator(sel).count();
    const text = sel => page.textContent(sel);
    const cards = '[data-view=concepts] .concept-card';

    // Favoritos guardados por la versión anterior (objetos con título en español)
    await page.addInitScript(() => {
        if (!localStorage.getItem('philosophy-favorites')) {
            localStorage.setItem('philosophy-favorites', JSON.stringify([{ title: 'Dicotomía del Control' }, { title: 'Concepto que ya no existe' }]));
        }
    });
    await page.goto(URL);

    // ----- carga y datos -----
    ok('sin errores al cargar', errors.length === 0, errors.join(' | '));
    ok('recuento real en «Explorar»', (await text('#explore-counts')).startsWith(String(await page.evaluate(() => CONCEPTS.length))));
    ok('10 tarjetas por página en escritorio', (await count(cards)) === 10);
    ok('migración de favoritos antiguos (1 válido de 2)', (await text('#favorites-count')) === '1');
    ok('tarjetas muestran fuente y tipo (cita/idea)', (await count(cards + ' .source')) === 10 && (await count(cards + ' .kind-badge')) === 10);

    // ----- explorar por corriente -----
    await page.click('.explore-card[data-id=estoicismo]');
    ok('filtro por corriente (Estoicismo)', (await count(cards)) === 9, await text('[data-view=concepts] [data-role=count]'));
    ok('chip de filtro activo', (await count('[data-role=active-filters] .chip.removable')) === 1);
    ok('ficha de la corriente con autores', (await count('.context-card .chips .chip')) >= 4);

    // corriente + época
    await page.click('[data-tab=eras]');
    await page.click('.explore-card.era[data-id=moderna]');
    ok('corriente + época incompatibles → vacío', (await count('[data-view=concepts] .empty-state')) === 1);
    await page.click('[data-remove=school]');
    ok('quitar filtro de corriente deja la época', (await count(cards)) > 0 && (await count('[data-role=active-filters] .chip.removable')) === 1);
    await page.click('[data-remove=all]');
    ok('quitar todos los filtros', (await count('[data-role=active-filters] .chip.removable')) === 0 && (await text('[data-view=concepts] [data-role=count]')).startsWith(await page.evaluate(() => String(CONCEPTS.length))));

    // ----- por autor y cadena de maestros -----
    await page.click('[data-tab=authors]');
    await page.fill('[data-role=author-search]', 'arist');
    await page.click('.author-item');
    const chain = await page.locator('.context-card .chain li').allTextContents();
    ok('cadena de maestros de Aristóteles = Sócrates → Platón → Aristóteles', chain.map(s => s.trim()).join('>') === 'Sócrates>Platón>Aristóteles', chain.join('>'));
    ok('filtra conceptos del autor', (await count(cards)) === 8);
    ok('URL compartible del autor', await page.evaluate(() => location.hash) === '#/autor/aristoteles');
    ok('ficha con obras principales', (await count('.context-card .works li')) >= 4);
    ok('enlace de consulta de obra', (await page.getAttribute('.context-card .work-link', 'href')).startsWith('https://www.google.com/search?tbm=bks'));
    ok('enlace a textos de dominio público', (await count('.context-card .ext-links a')) === 2);
    ok('conceptos del autor en la ficha', (await count('.context-card .concept-chip')) === 8);
    await page.click('.context-card .relation .chip:has-text("Platón")');
    const students = await page.locator('.context-card .relation:has(h4:text("Discípulos")) .chip').allTextContents();
    ok('Platón: discípulo directo Aristóteles', students.some(s => s.includes('Aristóteles')), students.join(','));
    await page.goBack();
    ok('botón «atrás» vuelve al autor anterior', await page.evaluate(() => location.hash) === '#/autor/aristoteles' && (await text('.context-card h3')) === 'Aristóteles');
    await page.click('[data-remove=all]');
    await page.selectOption('[data-filter=school]', 'estoicismo');
    ok('selector de corriente en «Conceptos»', (await count(cards)) === 9);
    await page.selectOption('[data-filter=era]', 'antigua');
    ok('corriente + época con selectores', (await count(cards)) === 9 && (await count('[data-role=active-filters] .chip.removable')) === 2);
    await page.click('[data-remove=all]');
    ok('autor sin escritos lo indica (Sócrates)', await page.evaluate(() => WORKS.socrates.status === 'none'));

    // ----- mapa de linaje -----
    await page.click('[data-tab=lineage]');
    ok('el mapa dibuja todos los autores', (await count('.lineage-svg .node')) === (await page.evaluate(() => PHILOSOPHERS.length)));
    await page.click('.lineage-svg .node[data-id=foucault]');
    ok('selección resalta linaje', (await count('.lineage-svg .node.related')) >= 4 && (await count('.lineage-svg.has-selection')) === 1);
    ok('ficha de Foucault: maestro Canguilhem', (await text('.context-card')).includes('Georges Canguilhem'));
    ok('el mapa no se vuelve a dibujar al seleccionar (conserva scroll)', (await count('.lineage-svg')) === 1);
    await page.click('[data-remove=all]');

    // ----- búsqueda, favoritos, diálogo -----
    await page.fill('[data-view=concepts] [data-role=search]', 'epicteto');
    ok('búsqueda por autor', (await count(cards)) === 2);
    await page.fill('[data-view=concepts] [data-role=search]', 'zzzz');
    ok('estado vacío', (await count('[data-view=concepts] .empty-state')) === 1);
    await page.fill('[data-view=concepts] [data-role=search]', '');
    await page.click(cards + ':first-child [data-action=favorite]');
    ok('favorito suma', (await text('#favorites-count')) === '2');
    await page.click('#favorites-only-btn');
    ok('solo favoritos', (await count(cards)) === 2);
    await page.click('#favorites-only-btn');

    await page.focus(cards + ':first-child [data-action=detail]');
    await page.keyboard.press('Enter');
    ok('el botón «leer más» abre el detalle con el teclado', await page.locator('#concept-dialog').evaluate(d => d.open));
    ok('detalle muestra fuente y aviso de cita/idea', (await text('#concept-dialog')).includes('Fuente:'));
    await page.click('#concept-dialog [data-author]');
    ok('autor del diálogo abre el explorador', !(await page.locator('#concept-dialog').evaluate(d => d.open)) && (await count('.context-card h3')) === 1);
    await page.click(cards + ':first-child');
    await page.keyboard.press('Escape');
    ok('Esc cierra el diálogo', !(await page.locator('#concept-dialog').evaluate(d => d.open)));

    // ----- paradojas -----
    ok('paradojas paginadas', (await count('[data-view=paradoxes] .paradox-card')) === 10);
    await page.click('[data-view=paradoxes] .paradox-category-pill:has-text("Lógica")');
    const logica = await count('[data-view=paradoxes] .paradox-card');
    ok('filtro por tema de paradoja', logica >= 2 && logica < 10, logica);
    await page.click('[data-view=paradoxes] .paradox-card:first-child');
    ok('detalle de paradoja con fuente', (await text('#paradox-dialog')).includes('Fuente:'));
    await page.keyboard.press('Escape');

    // ----- portugués -----
    await page.click('.lang-btn[data-lang=pt]');
    ok('PT sin recargar: título', (await text('.header-title')).includes('Filosofia'));
    ok('PT: tarjetas traducidas', (await text(cards + ':first-child')).length > 0 && !(await text(cards + ':first-child .kind-badge')).match(/Cita$/));
    ok('PT: html lang', (await page.getAttribute('html', 'lang')) === 'pt');
    await page.click('[data-tab=schools]');
    if (await count('[data-remove=all]')) await page.click('[data-remove=all]');
    ok('PT: corrientes traducidas', (await text('.explore-card[data-id=epicureismo]')).includes('Epicurismo'));
    await page.fill('[data-view=concepts] [data-role=search]', 'dicotomia');
    ok('PT: búsqueda en portugués', (await count(cards)) >= 1);
    await page.fill('[data-view=concepts] [data-role=search]', '');
    const ptTitles = await page.locator(cards + ' .concept-title').allTextContents();
    const knownPt = await page.evaluate(() => CONCEPTS.map(c => c.pt.title));
    ok('PT: los títulos visibles son los del portugués', ptTitles.length === 10 && ptTitles.every(t => knownPt.includes(t)), ptTitles.slice(0, 2).join(' | '));

    // ----- diario -----
    await page.fill('#journal-entry', 'Reflexão <b>teste</b>');
    page.once('dialog', d => d.accept());
    await page.click('[data-action=save-journal]');
    await page.click('[data-action=toggle-history]');
    ok('diario escapa HTML', (await page.innerHTML('#journal-entries-list')).includes('&lt;b&gt;'));

    // ----- persistencia y tema -----
    await page.reload();
    ok('idioma persiste', (await page.getAttribute('html', 'lang')) === 'pt');
    await page.click('[data-action=toggle-theme]');
    ok('tema oscuro', (await page.getAttribute('html', 'data-theme')) === 'dark');

    // ----- móvil -----
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    ok('móvil: 5 tarjetas', (await count(cards)) === 5, await count(cards));
    ok('móvil: barra de navegación inferior visible', await page.isVisible('.bottom-nav'));
    await page.click(cards + ':first-child [data-action=detail]');
    const box = await page.locator('#concept-dialog').boundingBox();
    ok('móvil: el detalle ocupa toda la pantalla', box.width >= 389 && box.height >= 840, `${box.width}x${box.height}`);
    await page.click('#concept-dialog .dialog-x');
    ok('móvil: sin desbordamiento horizontal de la página', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    await page.click('[data-tab=lineage]');
    ok('móvil: el mapa se desplaza dentro de su contenedor', await page.evaluate(() => {
        const el = document.querySelector('.lineage-scroll');
        return el.scrollWidth > el.clientWidth && document.documentElement.scrollWidth <= window.innerWidth + 1;
    }));

    // ===== funciones nuevas (escritorio) =====
    const desk = await browser.newPage({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
    desk.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await desk.goto(URL);
    const dCount = sel => desk.locator(sel).count();
    const dText = sel => desk.textContent(sel);

    ok('concepto del día fijo para la fecha', (await dText('#featured-title')) === await desk.evaluate(() => Atlas.text(conceptOfTheDay()).title));
    await desk.click('[data-action=featured-next]');
    ok('«otro concepto» cambia la etiqueta y ofrece volver', (await dText('#featured-label')) !== 'Concepto del día' && await desk.isVisible('#featured-today'));
    await desk.click('#featured-today');
    ok('volver al concepto del día', (await dText('#featured-title')) === await desk.evaluate(() => Atlas.text(conceptOfTheDay()).title));

    // navegación en el detalle
    await desk.click('[data-view=concepts] .concept-card:first-child [data-action=detail]');
    const total = await desk.evaluate(() => CONCEPTS.length);
    ok('detalle con posición en la lista', (await dText('#concept-dialog .nav-pos')) === `1 / ${total}`);
    const t1 = await dText('#concept-dialog h2');
    await desk.click('#concept-dialog [data-step="1"]');
    ok('botón «siguiente» pasa al concepto siguiente', (await dText('#concept-dialog h2')) !== t1 && (await dText('#concept-dialog .nav-pos')) === `2 / ${total}`);
    await desk.keyboard.press('ArrowRight');
    ok('flecha del teclado avanza', (await dText('#concept-dialog .nav-pos')) === `3 / ${total}`);
    await desk.keyboard.press('Escape');
    await desk.selectOption('[data-filter=author]', 'kant');
    await desk.click('[data-view=concepts] .concept-card:first-child [data-action=detail]');
    ok('navega dentro de la lista filtrada (Kant)', (await dText('#concept-dialog .nav-pos')).endsWith('/ 5'), await dText('#concept-dialog .nav-pos'));
    await desk.keyboard.press('Escape');

    // lista de lectura
    await desk.goto(URL + '#/autor/kant'); await desk.reload();
    await desk.click('.context-card .rl-btn >> nth=0');
    ok('marcar obra como «quiero leer»', (await dCount('#reading-list li')) === 1 && (await dText('#reading-list')).includes('Crítica de la razón pura'));
    await desk.click('.context-card .rl-btn >> nth=0');
    ok('marcar obra como «leída» suma al contador', (await dText('#read-count')) === '1');
    await desk.reload();
    ok('la lista de lectura persiste', (await dCount('#reading-list li')) === 1);

    // recordatorio .ics
    await desk.fill('#reminder-time', '07:45');
    const [download] = await Promise.all([desk.waitForEvent('download'), desk.click('[data-action=download-reminder]')]);
    const ics = require('fs').readFileSync(await download.path(), 'utf8');
    ok('recordatorio .ics diario a la hora elegida', /RRULE:FREQ=DAILY/.test(ics) && /DTSTART:\d{8}T074500/.test(ics) && /BEGIN:VALARM/.test(ics));

    // árbol de linaje
    await desk.click('[data-tab=lineage]');
    await desk.click('[data-lineage-view=tree]');
    ok('árbol de maestros con los autores', (await dCount('.tree-node')) >= 30);
    await desk.click('.tree-node[data-id=aristoteles] >> nth=0');
    ok('árbol: selección y camino resaltados', (await dCount('.tree-node.selected')) >= 1 && (await dCount('.tree-node.on-path')) >= 2);

    // ===== deslizar en móvil =====
    const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mob = await touch.newPage();
    mob.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await mob.goto(URL);
    ok('móvil: el linaje se abre en vista de árbol', await mob.evaluate(() => { document.querySelector('[data-tab=lineage]').click(); return document.querySelectorAll('.tree-node').length > 0; }));
    await mob.evaluate(() => document.querySelector('[data-view=concepts] .concept-card [data-action=detail]').click());
    const before = await mob.textContent('#concept-dialog .nav-pos');
    await mob.evaluate(() => {
        const d = document.getElementById('concept-dialog');
        const mk = x => new Touch({ identifier: 1, target: d, clientX: x, clientY: 400 });
        d.dispatchEvent(new TouchEvent('touchstart', { touches: [mk(320)], changedTouches: [mk(320)], bubbles: true }));
        d.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [mk(120)], bubbles: true }));
    });
    ok('móvil: deslizar a la izquierda pasa al siguiente', (await mob.textContent('#concept-dialog .nav-pos')) !== before, before + ' → ' + await mob.textContent('#concept-dialog .nav-pos'));

    ok('sin errores de consola en toda la sesión', errors.length === 0, errors.join(' | '));
    console.log(failures ? `\n${failures} prueba(s) fallida(s)` : '\nTodas las pruebas pasan');
    await browser.close();
    process.exit(failures ? 1 : 0);
})();
