/**
 * Feature · explorador por corriente, época y autor (+ mapa de linaje)
 *
 * Mantiene los filtros activos (corriente, época, autor) y la ficha de lo último
 * seleccionado (autor con obras y linaje, corriente con sus autores, época con sus
 * corrientes). Los filtros los consume la vista de conceptos mediante
 * Explorer.predicate(), y se reflejan en:
 *   [data-role="active-filters"]  chips de filtros activos (sección de conceptos)
 *   [data-role="filter-selects"]  selectores corriente / época / autor (sección de conceptos)
 *   la URL: #/corriente/<id>, #/epoca/<id>, #/autor/<id>, #/linaje/<id>
 *     (enlaces compartibles y botón «atrás» del navegador)
 *
 * Marcado: <section data-view="explore"> con [data-action="explore-tab"][data-tab],
 * [data-role="hint"], [data-role="panel"] y [data-role="context"].
 */
const Explorer = (() => {
    const state = {
        tab: 'schools',
        focus: null,                       // { type: 'school'|'era'|'author', id }
        filters: { school: null, era: null, author: null },
        authorQuery: '',
        lineageView: window.innerWidth <= 768 ? 'tree' : 'map'
    };
    let root, panel, context, hint, chipsEl, selectsEl, lineage;
    let onChange, openParadox, openConcept, onReading, onFocus;

    const ROUTES = { school: 'corriente', era: 'epoca', author: 'autor' };
    const ROUTE_TYPES = { corriente: 'school', epoca: 'era', autor: 'author', linaje: 'author' };
    const MAX_CHIPS = 12;
    const PUBLIC_DOMAIN_DEATH_YEAR = 1955;   // 70 años tras la muerte, aprox.

    const pickName = p => I18n.pick(p.name);
    const visited = (kind, id) => (typeof Progress !== 'undefined' ? Progress.has(kind, id) : false);
    const chrono = (a, b) => a.born - b.born;
    const countLabel = n => (n === 1 ? t('n_concepts_one') : t('n_concepts', { n }));
    const plain = s => s.replace(/\s*\([^)]*\)/g, '').replace(/[«»"]/g, '').trim();

    const chip = (type, id, label, extra = '') =>
        `<button class="chip" data-pick="${type}" data-id="${esc(id)}">${esc(label)}${extra}</button>`;
    const authorChip = (id, withDates = false) => {
        const p = Atlas.philosophers.get(id);
        return chip('author', id, pickName(p), withDates ? ` <span class="chip-meta">${esc(Atlas.dates(p))}</span>` : '');
    };
    const schoolChip = id => chip('school', id, I18n.pick(Atlas.schools.get(id).name));
    const eraChip = id => `<button class="chip era-chip era-${id}" data-pick="era" data-id="${id}">${esc(I18n.pick(Atlas.eras.get(id).name))}</button>`;
    const conceptChips = list => {
        const shown = list.slice(0, MAX_CHIPS).map(c => `<button class="chip concept-chip" data-concept="${c.id}">${esc(Atlas.text(c).title)}</button>`).join('');
        return `<div class="chips">${shown}${list.length > MAX_CHIPS ? `<span class="muted">+${list.length - MAX_CHIPS}</span>` : ''}</div>`;
    };
    const section = (label, body) => `<div class="relation"><h4>${esc(label)}</h4>${body}</div>`;

    // ---------- paneles ----------
    function schoolsPanel() {
        return LANES.map(lane => {
            const cards = SCHOOLS.filter(s => s.lane === lane.id).map(s => `
                <button class="explore-card${state.filters.school === s.id ? ' active' : ''}${visited('school', s.id) ? ' visited' : ''}" data-pick="school" data-id="${s.id}">
                    <strong>${esc(I18n.pick(s.name))}</strong>
                    <span class="muted">${esc(I18n.pick(s.period))}</span>
                    <span class="badge">${esc(countLabel(Atlas.conceptCount.school(s.id)))}</span>
                </button>`).join('');
            return `<h3 class="group-title">${esc(I18n.pick(lane.name))}</h3><div class="card-grid">${cards}</div>`;
        }).join('');
    }

    function erasPanel() {
        return `<div class="card-grid eras">` + ERAS.map(e => `
            <button class="explore-card era era-${e.id}${state.filters.era === e.id ? ' active' : ''}" data-pick="era" data-id="${e.id}">
                <strong>${esc(I18n.pick(e.name))}</strong>
                <span class="muted">${esc(I18n.pick(e.range))}</span>
                <span>${esc(I18n.pick(e.desc))}</span>
                <span class="badge">${esc(countLabel(Atlas.conceptCount.era(e.id)))} · ${esc(t('n_authors', { n: PHILOSOPHERS.filter(p => p.era === e.id).length }))}</span>
            </button>`).join('') + `</div>`;
    }

    /** Autores agrupados por época y en orden cronológico. */
    function authorList() {
        const q = state.authorQuery.toLowerCase();
        const groups = ERAS.map(e => {
            const list = PHILOSOPHERS.filter(p => p.era === e.id && (!q || pickName(p).toLowerCase().includes(q))).sort(chrono);
            if (!list.length) return '';
            const items = list.map(p => {
                const n = Atlas.conceptCount.author(p.id);
                return `<button class="author-item${state.filters.author === p.id ? ' active' : ''}${visited('author', p.id) ? ' visited' : ''}" data-pick="author" data-id="${p.id}">
                    <strong>${esc(pickName(p))}</strong>
                    <span class="muted">${esc(Atlas.dates(p))}</span>
                    ${n ? `<span class="badge">${n}</span>` : ''}</button>`;
            }).join('');
            const open = q || list.some(p => p.id === state.filters.author);
            return `<details class="era-group era-${e.id}"${open ? ' open' : ''}>
                <summary class="group-title era-title">${esc(I18n.pick(e.name))}
                    <span class="muted">${esc(I18n.pick(e.range))} · ${esc(t('n_authors', { n: list.length }))}</span></summary>
                <div class="author-grid">${items}</div></details>`;
        }).join('');
        return groups || `<p class="empty-state">—</p>`;
    }

    function authorsPanel() {
        return `<input type="search" class="search-input" data-role="author-search" placeholder="${esc(t('search_authors'))}" value="${esc(state.authorQuery)}" aria-label="${esc(t('search_authors'))}">
            <div class="author-list" data-role="author-list">${authorList()}</div>`;
    }

    function lineagePanel() {
        const toggle = ['tree', 'map'].map(v => `<button class="seg-btn${state.lineageView === v ? ' active' : ''}" data-lineage-view="${v}" aria-pressed="${state.lineageView === v}">${esc(t('view_' + v))}</button>`).join('');
        const view = state.lineageView === 'tree'
            ? `<div class="lineage-tree">${Lineage.tree(state.focus?.type === 'author' ? state.focus.id : null)}</div>
               <p class="legend muted">${esc(t('tree_note'))}</p>`
            : `<div class="lineage-scroll" data-role="lineage"></div>
               <p class="legend"><span class="key teacher"></span>${esc(t('legend_teacher'))}
                 <span class="key influence"></span>${esc(t('legend_influence'))}
                 <span class="muted">· ${esc(t('lineage_note'))}</span></p>`;
        return `<div class="segmented" role="group">${toggle}</div>${view}`;
    }

    // ---------- fichas ----------
    function seeButton(type, id, n) {
        if (!n) return `<p class="muted">${esc(t('no_concepts_yet'))}</p>`;
        const label = n === 1 ? t('btn_see_concept_one') : t('btn_see_concepts', { n });
        return `<button class="btn-primary" data-see="${type}" data-id="${id}">${esc(label)}</button>`;
    }

    function worksBlock(p) {
        const info = WORKS[p.id];
        if (!info) return '';
        const name = plain(pickName(p));
        const search = title => `https://www.google.com/search?tbm=bks&q=${encodeURIComponent(`${plain(title)} ${name}`)}`;
        const items = info.works.map(w => {
            const title = I18n.pick(w.title);
            return `<li><span class="work-year">${esc(w.year)}</span>
                <span class="work-title">${esc(title)}</span>
                <span class="work-actions">${ReadingList.button(ReadingList.idOf(p.id, w), title)}
                <a class="work-link" href="${search(title)}" target="_blank" rel="noopener" aria-label="${esc(t('btn_search_book') + ': ' + title)}">${esc(t('btn_search_book'))} ↗</a></span></li>`;
        }).join('');
        const statusText = { fragments: t('works_fragments'), compiled: t('works_compiled'), none: t('works_none') }[info.status];
        const note = info.note ? I18n.pick(info.note) : statusText;
        const wiki = `https://${I18n.lang}.wikipedia.org/w/index.php?search=${encodeURIComponent(name)}`;
        const publicDomain = p.died !== null ? p.died <= PUBLIC_DOMAIN_DEATH_YEAR : p.born < 1500;
        const gutenberg = `https://www.gutenberg.org/ebooks/search/?query=${encodeURIComponent(name)}`;
        return section(t('lbl_works'), `
            ${items ? `<ul class="works">${items}</ul>` : ''}
            ${note ? `<p class="muted works-note">${esc(note)}</p>` : ''}
            <p class="ext-links">
                <a href="${wiki}" target="_blank" rel="noopener">Wikipedia ↗</a>
                ${publicDomain && info.status !== 'none' ? `<a href="${gutenberg}" target="_blank" rel="noopener">${esc(t('link_gutenberg'))} ↗</a>` : ''}
            </p>`);
    }

    function authorContext(p) {
        const chain = Atlas.teacherChain(p.id);
        const students = Atlas.studentsOf(p.id), influenced = Atlas.influencedOf(p.id);
        const paradoxes = PARADOXES.filter(x => x.authorId === p.id);
        const concepts = CONCEPTS.filter(c => c.author === p.id);
        const rel = (label, ids) => (ids.length ? section(label, `<div class="chips">${ids.map(id => authorChip(id)).join('')}</div>`) : '');
        // Si la cadena de maestros ya muestra al único maestro directo, no se repite
        const teachersShown = chain.length > 1 && p.teachers.length === 1;
        const relations = (teachersShown ? '' : rel(t('lbl_teachers'), p.teachers)) + rel(t('lbl_students'), students)
            + rel(t('lbl_influences'), p.influences) + rel(t('lbl_influenced'), influenced);
        return `<header><h3>${esc(pickName(p))}</h3>
                <p class="context-meta">${esc(Atlas.dates(p))} ${eraChip(p.era)} ${p.schools.map(schoolChip).join(' ')}</p></header>
            <p>${esc(I18n.pick(p.bio))}</p>
            ${concepts.length ? section(t('lbl_concepts_of'), conceptChips(concepts)) : ''}
            ${worksBlock(p)}
            ${chain.length > 1 ? section(t('lbl_teacher_chain'), `<ol class="chain">${chain.map(id =>
                `<li${id === p.id ? ' class="current"' : ''}>${id === p.id ? esc(pickName(p)) : authorChip(id)}</li>`).join('')}</ol>`) : ''}
            ${relations || `<p class="muted">${esc(t('lbl_none'))}</p>`}
            ${paradoxes.length ? section(t('lbl_paradoxes_of'), `<div class="chips">${paradoxes.map(x =>
                `<button class="chip" data-paradox="${x.id}">${esc(Atlas.text(x).title)}</button>`).join('')}</div>`) : ''}
            <div class="context-actions">${seeButton('author', p.id, concepts.length)}
                <button class="btn-secondary" data-lineage="${p.id}">${esc(t('btn_see_lineage'))}</button></div>`;
    }

    function schoolContext(s) {
        const authors = PHILOSOPHERS.filter(p => p.schools.includes(s.id)).sort(chrono);
        const concepts = CONCEPTS.filter(c => c.school === s.id);
        return `<header><h3>${esc(I18n.pick(s.name))}</h3><p class="context-meta">${esc(I18n.pick(s.period))}</p></header>
            <p>${esc(I18n.pick(s.desc))}</p>
            ${section(t('lbl_key_authors'), `<div class="chips">${authors.map(p => authorChip(p.id, true)).join('')}</div>`)}
            ${concepts.length ? section(t('lbl_concepts_of'), conceptChips(concepts)) : ''}
            <div class="context-actions">${seeButton('school', s.id, concepts.length)}</div>`;
    }

    function eraContext(e) {
        const authors = PHILOSOPHERS.filter(p => p.era === e.id).sort(chrono);
        const schools = SCHOOLS.filter(s => CONCEPTS.some(c => c.school === s.id && Atlas.eraOfConcept(c) === e.id));
        return `<header><h3>${esc(I18n.pick(e.name))}</h3><p class="context-meta">${esc(I18n.pick(e.range))}</p></header>
            <p>${esc(I18n.pick(e.desc))}</p>
            ${section(t('lbl_schools'), `<div class="chips">${schools.map(s => schoolChip(s.id)).join('')}</div>`)}
            ${section(t('lbl_key_authors'), `<div class="chips">${authors.map(p => authorChip(p.id)).join('')}</div>`)}
            <div class="context-actions">${seeButton('era', e.id, Atlas.conceptCount.era(e.id))}</div>`;
    }

    function renderContext() {
        const f = state.focus;
        let html = '';
        if (f?.type === 'author') html = authorContext(Atlas.philosophers.get(f.id));
        if (f?.type === 'school') html = schoolContext(Atlas.schools.get(f.id));
        if (f?.type === 'era') html = eraContext(Atlas.eras.get(f.id));
        context.innerHTML = html ? `<article class="context-card">
            <button class="context-close" data-close-context aria-label="${esc(t('btn_close'))}">✕</button>${html}</article>` : '';
        // En el mapa, la ficha va debajo para no desplazar el mapa; en el resto, encima del listado.
        const isMap = state.tab === 'lineage' && state.lineageView === 'map';
        if (isMap) panel.after(context); else panel.before(context);
    }

    // ---------- filtros visibles en la sección de conceptos ----------
    function renderChips() {
        if (!chipsEl) return;
        const f = state.filters;
        const items = [];
        if (f.school) items.push(['school', I18n.pick(Atlas.schools.get(f.school).name)]);
        if (f.era) items.push(['era', I18n.pick(Atlas.eras.get(f.era).name)]);
        if (f.author) items.push(['author', pickName(Atlas.philosophers.get(f.author))]);
        chipsEl.hidden = items.length === 0;
        chipsEl.innerHTML = items.length
            ? `<span class="muted">${esc(t('filtering_by'))}</span>` +
              items.map(([type, label]) => `<button class="chip removable" data-remove="${type}" aria-label="${esc(t('clear_filters') + ': ' + label)}">${esc(label)} ✕</button>`).join('') +
              `<button class="link-btn" data-remove="all">${esc(t('clear_filters'))}</button>`
            : '';
    }

    function renderSelects() {
        if (!selectsEl) return;
        const f = state.filters;
        const opt = (value, label, current) => `<option value="${esc(value)}"${value === current ? ' selected' : ''}>${esc(label)}</option>`;
        const schools = LANES.map(l => `<optgroup label="${esc(I18n.pick(l.name))}">${
            SCHOOLS.filter(s => s.lane === l.id).map(s => opt(s.id, I18n.pick(s.name), f.school)).join('')}</optgroup>`).join('');
        const eras = ERAS.map(e => opt(e.id, I18n.pick(e.name), f.era)).join('');
        const authors = ERAS.map(e => `<optgroup label="${esc(I18n.pick(e.name))}">${
            PHILOSOPHERS.filter(p => p.era === e.id && Atlas.conceptCount.author(p.id)).sort(chrono)
                .map(p => opt(p.id, pickName(p), f.author)).join('')}</optgroup>`).join('');
        const select = (type, label, all, options) => `<label class="filter-select"><span>${esc(label)}</span>
            <select data-filter="${type}">${opt('', all, f[type] || '')}${options}</select></label>`;
        selectsEl.innerHTML = select('school', t('tab_schools'), t('sel_all_schools'), schools)
            + select('era', t('tab_eras'), t('sel_all_eras'), eras)
            + select('author', t('tab_authors'), t('sel_all_authors'), authors);
    }

    // ---------- render general ----------
    function renderPanel() {
        const render = { schools: schoolsPanel, eras: erasPanel, authors: authorsPanel, lineage: lineagePanel }[state.tab];
        panel.innerHTML = render();
        hint.textContent = t('hint_' + state.tab);
        root.querySelectorAll('[data-action="explore-tab"]').forEach(btn => {
            const on = btn.dataset.tab === state.tab;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-selected', on);
        });
        lineage = null;
        if (state.tab === 'lineage' && state.lineageView === 'map') {
            lineage = Lineage.mount(panel.querySelector('[data-role="lineage"]'), id => select('author', id));
            if (state.focus?.type === 'author') lineage.select(state.focus.id, { scroll: true });
        }
    }

    function renderAll() {
        renderPanel();
        renderContext();
        renderChips();
        renderSelects();
    }

    /** En la pestaña del mapa no se vuelve a dibujar el SVG (se perdería el desplazamiento). */
    function refresh() {
        if (state.tab === 'lineage' && lineage) {
            renderContext();
            renderChips();
            renderSelects();
            lineage.select(state.focus?.type === 'author' ? state.focus.id : null);
        } else {
            renderAll();
        }
    }

    // ---------- URL ----------
    function routeHash() {
        if (!state.focus) return '';
        const base = state.tab === 'lineage' && state.focus.type === 'author' ? 'linaje' : ROUTES[state.focus.type];
        return `#/${base}/${state.focus.id}`;
    }

    /** Tras cerrar una capa, espera a que el navegador termine de volver atrás. */
    function pushRoute() {
        Overlay.whenSettled(() => {
            const hash = routeHash();
            if (hash === location.hash || (!hash && !location.hash.startsWith('#/'))) return;
            history.pushState(null, '', hash || location.pathname + location.search);
        });
    }

    function parseRoute() {
        const m = location.hash.match(/^#\/(corriente|epoca|autor|linaje)\/([\w-]+)$/);
        if (!m) return null;
        const type = ROUTE_TYPES[m[1]];
        const exists = { school: Atlas.schools, era: Atlas.eras, author: Atlas.philosophers }[type].has(m[2]);
        return exists ? { type, id: m[2], lineage: m[1] === 'linaje' } : null;
    }

    /** Aplica la URL actual (carga inicial o botón «atrás»). Devuelve true si había ruta. */
    /** ¿La URL describe exactamente el estado actual? (p. ej. al volver de una capa) */
    function routeMatchesState(route) {
        const f = state.filters;
        if (!route) return !f.school && !f.era && !f.author;
        const expectedTab = route.lineage ? 'lineage' : null;
        return f[route.type] === route.id && state.focus?.type === route.type && state.focus?.id === route.id
            && (!expectedTab || state.tab === expectedTab);
    }

    function applyRoute() {
        if (Overlay.matches(location.hash)) return false;   // capas (#/concepto/…): no tocan los filtros
        const route = parseRoute();
        if ((route || !location.hash) && routeMatchesState(route)) return Boolean(route);
        if (route) {
            state.tab = route.lineage ? 'lineage' : { school: 'schools', era: 'eras', author: 'authors' }[route.type];
            setFilter(route.type, route.id, true);
        } else if (!location.hash) {
            Object.keys(state.filters).forEach(k => { state.filters[k] = null; });
            state.focus = null;
        } else {
            return false;        // anclas normales (#conceptos…): no tocan el estado
        }
        renderAll();
        onChange?.();
        return Boolean(route);
    }

    // ---------- selección ----------
    function setFilter(type, id, force) {
        const f = state.filters;
        const same = !force && f[type] === id;
        if (type === 'author') {
            f.author = same ? null : id;
            if (f.author) { f.school = null; f.era = null; }
        } else {
            f[type] = same ? null : id;
            if (f[type]) f.author = null;
        }
        state.focus = f[type] ? { type, id } : null;
    }

    function revealContext() {
        const card = context.firstElementChild;
        if (!card) return;
        const top = card.getBoundingClientRect().top;
        if (top < 60 || top > window.innerHeight * 0.6) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function select(type, id, force = false, { reveal = true } = {}) {
        setFilter(type, id, force);
        if (state.focus) onFocus?.(state.focus.type, state.focus.id, state.tab === 'lineage');
        refresh();
        pushRoute();
        onChange?.();
        if (reveal && !(state.tab === 'lineage' && state.lineageView === 'map')) revealContext();
    }

    function remove(type) {
        if (type === 'all') Object.keys(state.filters).forEach(k => { state.filters[k] = null; });
        else state.filters[type] = null;
        if (type === 'all' || state.focus?.type === type) state.focus = null;
        refresh();
        pushRoute();
        onChange?.();
    }

    function scrollToConcepts() {
        document.querySelector('[data-view="concepts"]')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    return {
        init(options) {
            ({ onChange, openParadox, openConcept, onReading, onFocus } = options);
            root = document.querySelector('[data-view="explore"]');
            if (!root) return;
            panel = root.querySelector('[data-role="panel"]');
            context = root.querySelector('[data-role="context"]');
            hint = root.querySelector('[data-role="hint"]');
            chipsEl = document.querySelector('[data-role="active-filters"]');
            selectsEl = document.querySelector('[data-role="filter-selects"]');

            root.addEventListener('click', function (e) {
                const tab = e.target.closest('[data-action="explore-tab"]');
                if (tab) { state.tab = tab.dataset.tab; renderPanel(); renderContext(); pushRoute(); return; }
                const pick = e.target.closest('[data-pick]');
                if (pick) return select(pick.dataset.pick, pick.dataset.id);
                if (e.target.closest('[data-see]')) return scrollToConcepts();
                if (e.target.closest('[data-close-context]')) return remove(state.focus?.type || 'all');
                const lin = e.target.closest('[data-lineage]');
                if (lin) { state.tab = 'lineage'; select('author', lin.dataset.lineage, true); root.scrollIntoView({ behavior: 'smooth' }); return; }
                const view = e.target.closest('[data-lineage-view]');
                if (view) { state.lineageView = view.dataset.lineageView; renderPanel(); renderContext(); return; }
                const reading = e.target.closest('[data-reading]');
                if (reading) {
                    ReadingList.cycle(reading.dataset.reading);
                    reading.outerHTML = ReadingList.button(reading.dataset.reading, reading.closest('li')?.querySelector('.work-title')?.textContent || '');
                    onReading?.();
                    return;
                }
                const concept = e.target.closest('[data-concept]');
                if (concept) {
                    const ids = [...concept.closest('.chips').querySelectorAll('[data-concept]')].map(b => b.dataset.concept);
                    const inContext = CONCEPTS.filter(this.predicate());
                    return openConcept?.(concept.dataset.concept, inContext.length ? inContext : ids);
                }
                const par = e.target.closest('[data-paradox]');
                if (par) openParadox?.(par.dataset.paradox);
            }.bind(this));
            root.addEventListener('input', e => {
                if (!e.target.matches('[data-role="author-search"]')) return;
                state.authorQuery = e.target.value.trim();
                panel.querySelector('[data-role="author-list"]').innerHTML = authorList();
            });
            chipsEl?.addEventListener('click', e => {
                const btn = e.target.closest('[data-remove]');
                if (btn) remove(btn.dataset.remove);
            });
            selectsEl?.addEventListener('change', e => {
                const sel = e.target.closest('[data-filter]');
                if (!sel) return;
                if (sel.value) select(sel.dataset.filter, sel.value, true, { reveal: false });
                else remove(sel.dataset.filter);
            });
            window.addEventListener('popstate', applyRoute);

            renderAll();
            if (applyRoute()) {
                // Enlace directo: llevar a la ficha cuando la página haya terminado de maquetarse
                const go = () => (context.firstElementChild || root).scrollIntoView({ block: 'start' });
                if (document.readyState === 'complete') setTimeout(go, 50); else window.addEventListener('load', () => setTimeout(go, 50), { once: true });
            }
        },
        rerender: () => root && renderAll(),
        /** Filtro para la vista de conceptos. */
        predicate() {
            const f = state.filters;
            return c => (!f.school || c.school === f.school)
                && (!f.era || Atlas.eraOfConcept(c) === f.era)
                && (!f.author || c.author === f.author);
        },
        /** Abre un autor desde fuera (tarjetas, diálogo) y lleva a su ficha. */
        showAuthor(id) {
            if (state.tab !== 'lineage') state.tab = 'authors';
            select('author', id, true, { reveal: false });
            (context.firstElementChild || root).scrollIntoView({ behavior: 'smooth', block: 'start' });
        },
        showSchool(id) {
            state.tab = 'schools';
            select('school', id, true, { reveal: false });
            (context.firstElementChild || root).scrollIntoView({ behavior: 'smooth', block: 'start' });
        },
        get hasFilters() { return Object.values(state.filters).some(Boolean); }
    };
})();
