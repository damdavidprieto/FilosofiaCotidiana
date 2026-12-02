/**
 * Feature · lista de lectura personal
 *
 * Cada obra de js/data/works.js puede marcarse como «quiero leer» o «leída».
 * Se guarda solo en este navegador (como la bitácora). El identificador de una obra es
 * «autor:título-en-español-normalizado», estable aunque cambie el orden de la lista.
 */
const ReadingList = (() => {
    const KEY = 'philosophy-reading';
    const STATES = [null, 'want', 'read'];
    let marks = {};

    const slug = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const idOf = (authorId, work) => `${authorId}:${slug(work.title.es)}`;

    /** Índice id → { authorId, work } para pintar la lista. */
    const index = new Map();
    Object.entries(WORKS).forEach(([authorId, info]) => info.works.forEach(work => index.set(idOf(authorId, work), { authorId, work })));

    function save() {
        Store.set(KEY, marks);
    }

    return {
        idOf,
        init() {
            marks = Store.get(KEY, {}) || {};
            Object.keys(marks).forEach(id => { if (!index.has(id) || !STATES.includes(marks[id])) delete marks[id]; });
        },
        state: id => marks[id] || null,
        /** Avanza: sin marcar → quiero leer → leída → sin marcar. Devuelve el nuevo estado. */
        cycle(id) {
            const next = STATES[(STATES.indexOf(this.state(id)) + 1) % STATES.length];
            if (next) marks[id] = next; else delete marks[id];
            save();
            return next;
        },
        count: status => Object.values(marks).filter(v => !status || v === status).length,
        /** Entradas marcadas, por estado y en orden cronológico del autor. */
        entries(status) {
            return Object.entries(marks)
                .filter(([, v]) => v === status)
                .map(([id]) => ({ id, ...index.get(id) }))
                .sort((a, b) => Atlas.philosophers.get(a.authorId).born - Atlas.philosophers.get(b.authorId).born);
        },
        /** Botón de estado para una obra (lo usan la ficha de autor y la propia lista). */
        button(id, title) {
            const s = this.state(id);
            const label = t(s === 'want' ? 'rl_want' : s === 'read' ? 'rl_read' : 'rl_add');
            return `<button class="rl-btn${s ? ' rl-' + s : ''}" data-reading="${esc(id)}" aria-label="${esc(label + ': ' + title)}">${esc(label)}</button>`;
        }
    };
})();
