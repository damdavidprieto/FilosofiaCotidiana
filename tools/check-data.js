#!/usr/bin/env node
/**
 * Validador de los datos: integridad, relaciones de maestro y cobertura bilingüe.
 * Uso: node tools/check-data.js     (código de salida 1 si hay errores)
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const ctx = vm.createContext({ console });
const load = file => vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), ctx, { filename: file });

// Mismo orden que index.html (sin el DOM)
vm.runInContext("const I18n = { lang: 'es', SOURCE_LANG: 'es' };", ctx);
const conceptFiles = fs.readdirSync(path.join(root, 'js/data/concepts'))
    .filter(f => f !== '_helper.js').sort().map(f => 'js/data/concepts/' + f);
['js/data/taxonomy.js', 'js/data/philosophers.js', 'js/data/works.js', 'js/data/concepts/_helper.js',
 ...conceptFiles, 'js/data/paradoxes.js', 'js/core/atlas.js', 'js/data/school-test.js', 'js/i18n/ui.js'].forEach(load);

const get = expr => vm.runInContext(expr, ctx);
const PH = get('PHILOSOPHERS'), SC = get('SCHOOLS'), CO = get('CONCEPTS'), PA = get('PARADOXES');
const TOPICS = get('PARADOX_TOPICS'), ERAS = get('ERAS'), LANES = get('LANES');

const errors = [], warnings = [];
const err = m => errors.push(m), warn = m => warnings.push(m);
const dupes = (list, label) => {
    const seen = new Set();
    list.forEach(i => { if (seen.has(i.id)) err(`${label}: id duplicado «${i.id}»`); seen.add(i.id); });
};

dupes(PH, 'autor'); dupes(SC, 'corriente'); dupes(CO, 'concepto'); dupes(PA, 'paradoja');
const phIds = new Set(PH.map(p => p.id)), scIds = new Set(SC.map(s => s.id)), laneIds = new Set(LANES.map(l => l.id));
const phById = new Map(PH.map(p => [p.id, p]));
const nonEmpty = v => typeof v === 'string' && v.trim().length > 0;

// ---- corrientes
SC.forEach(s => {
    if (!laneIds.has(s.lane)) err(`corriente ${s.id}: carril inexistente «${s.lane}»`);
    ['name', 'period', 'desc'].forEach(k => ['es', 'pt'].forEach(l => nonEmpty(s[k][l]) || err(`corriente ${s.id}: falta ${k}.${l}`)));
    if (!PH.some(p => p.schools.includes(s.id))) warn(`corriente ${s.id}: ningún autor la usa`);
});

// ---- autores y relaciones
PH.forEach(p => {
    p.schools.forEach(s => scIds.has(s) || err(`autor ${p.id}: corriente inexistente «${s}»`));
    ['es', 'pt'].forEach(l => nonEmpty(p.bio[l]) || err(`autor ${p.id}: falta bio.${l}`));
    [['teachers', 'maestro'], ['influences', 'influencia']].forEach(([key, label]) => p[key].forEach(r => {
        const other = phById.get(r);
        if (!other) return err(`autor ${p.id}: ${label} inexistente «${r}»`);
        if (other.born >= p.born) err(`autor ${p.id}: ${label} «${r}» no es anterior (${other.born} ≥ ${p.born})`);
    }));
    if (p.died !== null && p.died < p.born) err(`autor ${p.id}: muerte anterior a nacimiento`);
});
// ciclos en la línea de maestros
PH.forEach(p => {
    const seen = new Set(), stack = [p.id];
    while (stack.length) {
        const cur = phById.get(stack.pop());
        for (const t of cur.teachers) {
            if (t === p.id) err(`ciclo de maestros en ${p.id}`);
            if (!seen.has(t)) { seen.add(t); stack.push(t); }
        }
    }
});

// ---- obras
const WO = get('WORKS');
PH.forEach(p => {
    const w = WO[p.id];
    if (!w) return err(`autor ${p.id}: sin entrada de obras (W) en works.js`);
    ['books', 'fragments', 'compiled', 'none'].includes(w.status) || err(`obras ${p.id}: estado inválido «${w.status}»`);
    if (w.status === 'books' && !w.works.length) err(`obras ${p.id}: estado 'books' sin obras`);
    if (w.status === 'none' && w.works.length) err(`obras ${p.id}: estado 'none' con obras`);
    w.works.forEach(x => ['es', 'pt'].forEach(l => nonEmpty(x.title[l]) || err(`obras ${p.id}: título ${l} vacío`)));
});
Object.keys(WO).forEach(id => phIds.has(id) || err(`works.js: autor inexistente «${id}»`));

// ---- conceptos
CO.forEach(c => {
    const tag = `concepto ${c.id}`;
    phIds.has(c.author) || err(`${tag}: autor inexistente «${c.author}»`);
    scIds.has(c.school) || err(`${tag}: corriente inexistente «${c.school}»`);
    ['q', 'i'].includes(c.type) || err(`${tag}: tipo inválido «${c.type}»`);
    [1, 2, 3].includes(c.level) || err(`${tag}: nivel inválido`);
    nonEmpty(c.source) || err(`${tag}: falta fuente`);
    Array.isArray(c.tags) && c.tags.length || warn(`${tag}: sin etiquetas`);
    ['es', 'pt'].forEach(l => ['title', 'quote', 'application', 'prompt'].forEach(k => nonEmpty(c[l][k]) || err(`${tag}: falta ${l}.${k}`)));
    if (c.es.quote === c.pt.quote && c.es.quote.length > 25) warn(`${tag}: cita idéntica en es y pt`);
    if (c.type === 'q' && c.es.quote.length > 260) warn(`${tag}: cita textual muy larga (¿es una cita o un resumen?)`);
    const a = phById.get(c.author);
    if (a && !a.schools.includes(c.school)) warn(`${tag}: la corriente «${c.school}» no figura entre las del autor ${c.author}`);
    if (c.type === 'i' && /^[«"“]/.test(c.es.quote)) warn(`${tag}: es 'idea' pero empieza con comillas`);
});

// ---- paradojas
PA.forEach(x => {
    const tag = `paradoja ${x.id}`;
    TOPICS.some(t => t.id === x.topic) || err(`${tag}: tema inexistente «${x.topic}»`);
    if (x.authorId && !phIds.has(x.authorId)) err(`${tag}: autor inexistente «${x.authorId}»`);
    nonEmpty(x.source) || err(`${tag}: falta fuente`);
    ['es', 'pt'].forEach(l => ['title', 'explanation', 'reflection', 'application'].forEach(k => nonEmpty(x[l][k]) || err(`${tag}: falta ${l}.${k}`)));
});

// ---- mezcla de idiomas y erratas de formato
// Solo palabras exclusivas de cada idioma (sobre, entre, porque… existen en ambos)
const SPANISH_IN_PT = /[¿¡ñ]|\b(el|pero|también|cuando|más|siempre|aunque|tus|donde|hacer)\b/i;
const PORTUGUESE_IN_ES = /[ãõç]|\b(não|você|também|uma|são|mais|seu|sua|quando|fazer)\b/i;
const texts = [];
CO.forEach(c => ['title', 'quote', 'application', 'prompt'].forEach(k => texts.push([`concepto ${c.id}.${k}`, c.es[k], c.pt[k]])));
CO.forEach(c => c.note && texts.push([`concepto ${c.id}.note`, c.note.es, c.note.pt]));
PA.forEach(x => ['title', 'explanation', 'reflection', 'application'].forEach(k => texts.push([`paradoja ${x.id}.${k}`, x.es[k], x.pt[k]])));
PA.forEach(x => x.note && texts.push([`paradoja ${x.id}.note`, x.note.es, x.note.pt]));
PH.forEach(p => texts.push([`autor ${p.id}.bio`, p.bio.es, p.bio.pt]));
SC.forEach(s => texts.push([`corriente ${s.id}.desc`, s.desc.es, s.desc.pt]));
texts.forEach(([where, es, pt]) => {
    if (SPANISH_IN_PT.test(pt)) warn(`${where}: ¿español en el texto portugués? «${pt.match(SPANISH_IN_PT)[0]}»`);
    if (PORTUGUESE_IN_ES.test(es)) warn(`${where}: ¿portugués en el texto español? «${es.match(PORTUGUESE_IN_ES)[0]}»`);
    for (const [lang, txt] of [['es', es], ['pt', pt]]) {
        if (/\s{2,}|\s[.,;:](?!\.)|(?<!\.)\.\.(?!\.)/.test(txt)) warn(`${where} (${lang}): espacios o puntuación raros`);
        if (/["]/.test(txt)) warn(`${where} (${lang}): comillas rectas (usar «» o “”)`);
        if (/^\s|\s$/.test(txt)) warn(`${where} (${lang}): espacios sobrantes`);
    }
});

// ---- test de corrientes (js/data/school-test.js)
const TEST = get('SCHOOL_TEST');
const profileIds = Object.keys(TEST.profiles);
TEST.questions.forEach((q, i) => {
    const tag = `test: pregunta ${i + 1}`;
    ['es', 'pt'].forEach(l => nonEmpty(q.text[l]) || err(`${tag}: falta texto ${l}`));
    if (q.options.length !== 4) err(`${tag}: debe tener 4 opciones (tiene ${q.options.length})`);
    q.options.forEach((o, j) => {
        ['es', 'pt'].forEach(l => nonEmpty(o.text[l]) || err(`${tag}, opción ${j + 1}: falta texto ${l}`));
        const entries = Object.entries(o.points);
        if (!entries.length) err(`${tag}, opción ${j + 1}: no suma a ninguna corriente`);
        entries.forEach(([school, pts]) => {
            if (!TEST.profiles[school]) err(`${tag}, opción ${j + 1}: corriente sin perfil «${school}»`);
            if (![1, 2].includes(pts)) err(`${tag}, opción ${j + 1}: puntos inválidos (${pts})`);
        });
    });
});
const testMax = Object.fromEntries(profileIds.map(s => [s,
    TEST.questions.reduce((sum, q) => sum + Math.max(0, ...q.options.map(o => o.points[s] || 0)), 0)]));
profileIds.forEach(s => {
    const prof = TEST.profiles[s];
    scIds.has(s) || err(`test: perfil de corriente inexistente «${s}»`);
    ['es', 'pt'].forEach(l => nonEmpty(prof.text[l]) || err(`test: perfil ${s} sin texto ${l}`));
    if (!prof.concepts.length) err(`test: perfil ${s} sin conceptos para empezar`);
    prof.concepts.forEach(id => {
        const c = CO.find(x => x.id === id);
        if (!c) return err(`test: perfil ${s}, concepto inexistente «${id}»`);
        if (c.school !== s && !phById.get(c.author).schools.includes(s)) warn(`test: perfil ${s}, el concepto «${id}» no es de esa corriente`);
    });
    if (testMax[s] < 6) err(`test: ${s} apenas aparece (máximo ${testMax[s]} puntos)`);
    // Alcanzable: eligiendo siempre lo más afín, esa corriente queda la primera
    const answers = TEST.questions.map(q => q.options.reduce((b, o, i) => ((o.points[s] || 0) > (q.options[b].points[s] || 0) ? i : b), 0));
    const raw = Object.fromEntries(profileIds.map(x => [x, 0]));
    answers.forEach((a, qi) => Object.entries(TEST.questions[qi].options[a].points).forEach(([x, p]) => { raw[x] += p; }));
    const ranking = profileIds.map(x => [x, raw[x] / testMax[x]]).sort((a, b) => b[1] - a[1]);
    if (ranking[0][0] !== s && ranking[0][1] !== raw[s] / testMax[s]) err(`test: ${s} no puede salir como resultado`);
});
const maxes = Object.values(testMax);
if (Math.max(...maxes) / Math.min(...maxes) > 1.5) err(`test: desequilibrio entre corrientes (máximos ${Math.min(...maxes)}–${Math.max(...maxes)})`);

// ---- juego «¿Quién lo dijo?»: citas que no nombran a su autor
const namedIn = (p, text) => p.name.es.replace(/\s*\([^)]*\)/g, '').toLowerCase().split(/\s+/).some(w => w.length > 3 && text.includes(w));
const quizPool = CO.filter(c => c.type === 'q' && !namedIn(phById.get(c.author), (c.es.quote + ' ' + c.pt.quote).toLowerCase()));
if (quizPool.length < 40) err(`juego: solo ${quizPool.length} citas utilizables`);
if (new Set(quizPool.map(c => c.author)).size < 10) err('juego: muy pocos autores distintos');

// ---- textos de interfaz: mismos en es y pt, y todo lo que se usa existe
const UI = get('I18N_UI');
const esKeys = Object.keys(UI.es), ptKeys = Object.keys(UI.pt);
esKeys.filter(k => !(k in UI.pt)).forEach(k => err(`ui.js: falta «${k}» en pt`));
ptKeys.filter(k => !(k in UI.es)).forEach(k => err(`ui.js: «${k}» solo está en pt`));
['es', 'pt'].forEach(l => Object.entries(UI[l]).forEach(([k, v]) => nonEmpty(v) || err(`ui.js: «${k}» vacío en ${l}`)));
const used = new Set();
const sources = [path.join(root, 'index.html'), ...['js', 'js/core', 'js/features'].flatMap(d =>
    fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.js')).map(f => path.join(root, d, f)))];
sources.forEach(f => {
    // sin comentarios; solo claves literales completas (no las compuestas: 'ach_' + id)
    const code = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const m of code.matchAll(/\bt\(\s*'([a-z0-9_]+)'\s*[,)]/g)) used.add(m[1]);
    for (const m of code.matchAll(/data-i18n(?:-placeholder|-title)?="([a-z0-9_]+)"/g)) used.add(m[1]);
});
[...used].filter(k => !(k in UI.es)).forEach(k => err(`texto usado y no definido en ui.js: «${k}»`));
// Claves que se componen en tiempo de ejecución (logros)
['first_step', 'reader_10', 'reader_50', 'all_eras', 'schools_10', 'paradoxes_10', 'lineage', 'streak_7', 'journal_5',
 'books_3', 'quiz_10', 'quiz_master', 'test_done'].forEach(id => ['ach_' + id, 'ach_' + id + '_desc'].forEach(k => k in UI.es || err(`ui.js: falta «${k}»`)));

// ---- informe
const era = id => PH.filter(p => p.era === id).length;
console.log(`Conceptos: ${CO.length}  (citas textuales: ${CO.filter(c => c.type === 'q').length}, ideas resumidas: ${CO.filter(c => c.type === 'i').length}, con nota de atribución: ${CO.filter(c => c.note).length})`);
console.log(`Paradojas: ${PA.length}   Autores: ${PH.length}   Corrientes: ${SC.length}`);
console.log('Autores por época: ' + ERAS.map(e => `${e.id} ${era(e.id)}`).join(' · '));
const noConcepts = PH.filter(p => !CO.some(c => c.author === p.id)).map(p => p.id);
console.log(`Autores solo de enlace (sin conceptos): ${noConcepts.length} → ${noConcepts.join(', ')}`);
const edges = PH.reduce((n, p) => n + p.teachers.length, 0), infl = PH.reduce((n, p) => n + p.influences.length, 0);
console.log(`Obras listadas: ${Object.values(WO).reduce((n, w) => n + w.works.length, 0)} (autores sin escritos conservados: ${Object.values(WO).filter(w => w.status === 'none').length})`);
console.log(`Relaciones: ${edges} de maestro directo, ${infl} de influencia`);
console.log(`Test: ${TEST.questions.length} preguntas, ${profileIds.length} perfiles, máximos por corriente ${Math.min(...maxes)}–${Math.max(...maxes)}`);
console.log(`Juego: ${quizPool.length} citas de ${new Set(quizPool.map(c => c.author)).size} autores · Textos de interfaz: ${esKeys.length} (es = pt), ${used.size} usados`);
warnings.forEach(w => console.log('  aviso: ' + w));
errors.forEach(e => console.log('  ERROR: ' + e));
console.log(errors.length ? `\n${errors.length} error(es)` : '\nDatos válidos');
process.exit(errors.length ? 1 : 0);
