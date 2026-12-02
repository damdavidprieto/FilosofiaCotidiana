/**
 * Feature · progreso y logros
 *
 * Registra lo que la persona ha visitado (conceptos, paradojas, corrientes, autores) y
 * evalúa logros a partir de ese registro y del resto de módulos personales (racha,
 * bitácora, lecturas, juego, test). Todo se guarda solo en este navegador.
 *
 * Al desbloquear un logro se muestra un aviso breve (Toast) accesible (aria-live); si hay
 * un diálogo abierto, al cerrarlo.
 */

const Toast = (() => {
    const DURATION = 5000;
    let el, timer, clearTimer;
    return {
        /** La región aria-live existe siempre (vacía si no hay aviso) para que se anuncie. */
        show(html) {
            el = el || document.getElementById('toast');
            if (!el) return;
            clearTimeout(timer);
            clearTimeout(clearTimer);
            el.classList.remove('visible');
            el.textContent = '';
            requestAnimationFrame(() => {
                el.innerHTML = `<div class="toast-card">${html}</div>`;
                el.classList.add('visible');
            });
            timer = setTimeout(() => {
                el.classList.remove('visible');
                clearTimer = setTimeout(() => { el.textContent = ''; }, 400);
            }, DURATION);
        }
    };
})();

const Progress = (() => {
    const KEY = 'philosophy-progress';
    const KINDS = ['concept', 'paradox', 'school', 'author', 'lineage'];
    let data = { seen: {}, unlocked: {} };       // seen: { kind: [ids] }, unlocked: { id: timestamp }
    let sets = {};
    let sources = {};                            // métricas de otros módulos (funciones)
    let onUnlock = null;

    function load() {
        const stored = Store.get(KEY, null);
        if (stored && typeof stored === 'object') data = { seen: stored.seen || {}, unlocked: stored.unlocked || {} };
        sets = Object.fromEntries(KINDS.map(k => [k, new Set(Array.isArray(data.seen[k]) ? data.seen[k] : [])]));
    }

    function save() {
        data.seen = Object.fromEntries(KINDS.map(k => [k, [...sets[k]]]));
        Store.set(KEY, data);
    }

    const conceptById = new Map(CONCEPTS.map(c => [c.id, c]));
    const seenConcepts = () => [...sets.concept].map(id => conceptById.get(id)).filter(Boolean);
    const conceptEras = () => new Set(seenConcepts().map(Atlas.eraOfConcept));
    /** Corrientes (con conceptos) abiertas en el explorador o de las que se ha leído algo. */
    const schoolsExplored = () => {
        const fromConcepts = seenConcepts().map(c => c.school);
        return new Set([...sets.school, ...fromConcepts].filter(id => Atlas.conceptCount.school(id) > 0));
    };
    const metric = name => (sources[name] ? sources[name]() : 0);

    /** Logros: [id, icono, objetivo, valor actual()] — textos en ui.js (ach_<id>, ach_<id>_desc). */
    const ACHIEVEMENTS = [
        ['first_step', '🌱', 1, () => sets.concept.size],
        ['reader_10', '📜', 10, () => sets.concept.size],
        ['reader_50', '🏛️', 50, () => sets.concept.size],
        ['all_eras', '⏳', 4, () => conceptEras().size],
        ['schools_10', '🧭', 10, () => schoolsExplored().size],
        ['paradoxes_10', '🌀', 10, () => sets.paradox.size],
        ['lineage', '🌳', 1, () => sets.lineage.size],
        ['streak_7', '🔥', 7, () => metric('streak')],
        ['journal_5', '✍️', 5, () => metric('reflections')],
        ['books_3', '📚', 3, () => metric('booksRead')],
        ['quiz_10', '🎯', 10, () => metric('quizCorrect')],
        ['quiz_master', '🦉', 20, () => metric('quizMastered')],
        ['test_done', '🔎', 1, () => metric('testDone')]
    ];

    /**
     * Aviso de logro. Con un diálogo abierto se espera a que se cierre: dentro taparía la
     * cita o el resultado, y fuera quedaría oculto tras el fondo del diálogo.
     */
    let pending = [];
    const dialogOpen = () => Boolean(document.querySelector('dialog[open]'));
    function announce(ids) {
        pending.push(...ids);
        if (!dialogOpen()) flush();
    }
    function flush() {
        if (!pending.length) return;
        const ids = pending;
        pending = [];
        const icon = id => ACHIEVEMENTS.find(a => a[0] === id)[1];
        Toast.show(`<span class="toast-icon" aria-hidden="true">${ids.map(icon).join(' ')}</span>
            <span class="toast-text"><strong>${esc(t(ids.length > 1 ? 'ach_unlocked_many' : 'ach_unlocked'))}</strong>
            <span>${ids.map(id => esc(t('ach_' + id))).join(' · ')}</span></span>`);
    }
    // «close» no burbujea: se escucha en captura. Al cambiar de capa se abre otra enseguida.
    document.addEventListener('close', () => setTimeout(() => { if (!dialogOpen()) flush(); }, 350), true);

    function check() {
        const fresh = ACHIEVEMENTS.filter(([id, , goal, value]) => !data.unlocked[id] && value() >= goal);
        if (!fresh.length) return [];
        fresh.forEach(([id]) => { data.unlocked[id] = Date.now(); });
        save();
        announce(fresh.map(([id]) => id));
        onUnlock?.(fresh.map(([id]) => id));
        return fresh.map(([id]) => id);
    }

    return {
        /** sources: { streak, reflections, booksRead, quizCorrect, quizMastered, testDone } → funciones */
        init(options = {}) {
            load();
            sources = options.sources || {};
            onUnlock = options.onUnlock || null;
            // Logros que ya se cumplían (p. ej. reflexiones de versiones anteriores), sin avisos
            ACHIEVEMENTS.forEach(([id, , goal, value]) => { if (!data.unlocked[id] && value() >= goal) data.unlocked[id] = Date.now(); });
            save();
        },
        has: (kind, id) => Boolean(sets[kind]?.has(id)),
        /** Registra una visita. Devuelve true si era nueva. */
        mark(kind, id) {
            if (!sets[kind] || !id || sets[kind].has(id)) return false;
            sets[kind].add(id);
            save();
            check();
            return true;
        },
        check,
        /** Resumen para la interfaz. */
        summary() {
            return {
                concepts: sets.concept.size,
                schools: schoolsExplored().size,
                authors: new Set([...sets.author, ...seenConcepts().map(c => c.author)]).size,
                unlocked: Object.keys(data.unlocked).length,
                total: ACHIEVEMENTS.length
            };
        },
        /** Lista de logros con estado y avance, para pintar las insignias. */
        achievements() {
            return ACHIEVEMENTS.map(([id, icon, goal, value]) => ({
                id, icon, goal,
                value: Math.min(goal, value()),
                unlocked: Boolean(data.unlocked[id])
            }));
        },
        /** Para pruebas y para «empezar de cero» (no se usa en la interfaz). */
        reset() { Store.set(KEY, { seen: {}, unlocked: {} }); load(); }
    };
})();
