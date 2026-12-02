/**
 * Feature · diálogos de detalle (concepto y paradoja)
 *
 * Usan el elemento nativo <dialog>: foco atrapado, cierre con Esc y accesible por
 * teclado. Se cierran al pulsar fuera del cuadro o en [data-close].
 *
 * Navegación dentro de la lista desde la que se abrió (resultados filtrados, conceptos
 * de un autor…): botones ‹ ›, flechas del teclado y deslizar en pantallas táctiles.
 *
 * Cada detalle tiene URL propia (#/concepto/<id>, #/paradoja/<id>) gestionada por
 * Overlay: «atrás» lo cierra y el enlace se puede compartir. Incluye un enlace para
 * reportar errores de contenido como incidencia de GitHub ya rellenada.
 */
const Dialogs = (() => {
    const pickName = p => I18n.pick(p.name);
    const SWIPE_MIN = 60;
    const ISSUES_URL = 'https://github.com/damdavidprieto/FilosofiaCotidiana/issues/new';
    const ROUTE = { concept: 'concepto', paradox: 'paradoja' };
    const hashFor = (kind, item) => `#/${ROUTE[kind]}/${item.id}`;
    let els = {}, handlers = {};
    // Estado por tipo: { item, list, index }
    const open = { concept: null, paradox: null };

    const closeX = () => `<button class="dialog-x" data-close aria-label="${esc(t('btn_close'))}">✕</button>`;

    function navBar(kind) {
        const s = open[kind];
        if (!s || s.list.length < 2) return '';
        return `<nav class="dialog-nav" aria-label="${esc(t('lbl_browse'))}">
            <button class="nav-step" data-step="-1" aria-label="${esc(t('btn_prev_item'))}" ${s.index <= 0 ? 'disabled' : ''}>‹</button>
            <span class="nav-pos">${s.index + 1} / ${s.list.length}</span>
            <button class="nav-step" data-step="1" aria-label="${esc(t('btn_next_item'))}" ${s.index >= s.list.length - 1 ? 'disabled' : ''}>›</button>
            <span class="swipe-hint">${esc(t('swipe_hint'))}</span>
        </nav>`;
    }

    function conceptHtml(c) {
        const x = Atlas.text(c);
        const author = Atlas.philosophers.get(c.author);
        const school = Atlas.schools.get(c.school);
        const isQuote = c.type === 'q';
        const note = c.note ? I18n.pick(c.note) : null;
        const fav = Favorites.has(c.id);
        return `
            <header class="era-${author.era}">
                <p class="kind-line"><span class="kind-badge ${isQuote ? 'q' : 'i'}">${esc(t(isQuote ? 'lbl_quote' : 'lbl_idea'))}</span>
                   <span class="muted">${esc(t('lbl_level'))}: ${esc(t('level_' + c.level))}</span></p>
                <h2 id="concept-dialog-title">${esc(x.title)}</h2>
                <p class="author-line"><button class="chip" data-author="${author.id}">${esc(pickName(author))}</button>
                   <span class="muted">${esc(Atlas.dates(author))}</span>
                   <button class="chip" data-school="${school.id}">${esc(I18n.pick(school.name))}</button></p>
            </header>
            ${isQuote ? `<blockquote class="dialog-quote">${esc(x.quote)}</blockquote>` : `<p class="dialog-idea">${esc(x.quote)}</p>`}
            <p class="source-line"><strong>${esc(t('lbl_source'))}:</strong> ${esc(c.source)}<br>
               <span class="muted">${esc(t(isQuote ? 'quote_translated' : 'idea_not_quote'))}</span></p>
            ${note ? `<aside class="note"><strong>${esc(t('lbl_note'))}.</strong> ${esc(note)}</aside>` : ''}
            <section><h3>${esc(t('lbl_application'))}</h3><p>${esc(x.application)}</p></section>
            <section><h3>${esc(t('lbl_prompt'))}</h3><p>${esc(x.prompt)}</p></section>
            <p class="tags">${c.tags.map(tag => `<span class="tag">#${esc(tag)}</span>`).join(' ')}</p>
            <footer class="dialog-actions">
                <button class="btn-secondary" data-favorite aria-pressed="${fav}">${fav ? '♥' : '♡'} ${esc(t('btn_favorite_title'))}</button>
                <button class="btn-primary" data-reflect>${esc(t('btn_reflect'))}</button>
            </footer>`;
    }

    function paradoxHtml(p) {
        const x = Atlas.text(p);
        const author = p.authorId ? Atlas.philosophers.get(p.authorId) : null;
        const note = p.note ? I18n.pick(p.note) : null;
        return `
            <header><p class="kind-line"><span class="muted">${esc(I18n.pick(PARADOX_TOPICS.find(tp => tp.id === p.topic).name))}</span></p>
                <h2 id="paradox-dialog-title">${esc(x.title)}</h2></header>
            <section><h3>${esc(t('paradox_dilemma'))}</h3><p class="lead">${esc(x.explanation)}</p></section>
            <section><h3>${esc(t('paradox_reflection'))}</h3><p>${esc(x.reflection)}</p></section>
            <section><h3>${esc(t('paradox_application'))}</h3><p>${esc(x.application)}</p></section>
            <p class="source-line"><strong>${esc(t('paradox_origin'))}:</strong> ${esc(p.source)}
               ${author ? `<br><button class="chip" data-author="${author.id}">${esc(pickName(author))}</button>` : ''}</p>
            ${note ? `<aside class="note"><strong>${esc(t('lbl_note'))}.</strong> ${esc(note)}</aside>` : ''}`;
    }

    /** Incidencia de GitHub ya rellenada con los datos del elemento (en el idioma actual). */
    function reportUrl(kind, item) {
        const x = Atlas.text(item);
        const link = location.origin + location.pathname + hashFor(kind, item);
        const text = kind === 'concept' ? x.quote : x.explanation;
        const body = [
            `**${t(kind === 'concept' ? 'report_concept' : 'report_paradox')}:** ${x.title} (\`${item.id}\`)`,
            `**${t('lbl_source')}:** ${item.source}`,
            `**${t('report_text')}:** ${text.length > 400 ? text.slice(0, 400) + '…' : text}`,
            `**${t('report_link')}:** ${link}`,
            '',
            `### ${t('report_what')}`,
            '',
            `### ${t('report_fix')}`,
            ''
        ].join('\n');
        const title = `[${t('report_prefix')}] ${x.title}`;
        return `${ISSUES_URL}?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`;
    }

    const reportLink = (kind, item) => `<p class="report-line"><a class="report-link" href="${reportUrl(kind, item)}" target="_blank" rel="noopener">
        ${esc(t('report_error'))} ↗</a> <span class="muted">${esc(t('report_hint'))}</span></p>`;

    const renderers = {
        concept: c => conceptHtml(c) + reportLink('concept', c),
        paradox: p => paradoxHtml(p) + reportLink('paradox', p)
    };

    function paint(kind, direction = 0) {
        const s = open[kind];
        Overlay.render(els[kind], `<div class="dialog-body${direction ? (direction > 0 ? ' from-right' : ' from-left') : ''}">
            <div class="dialog-top">${navBar(kind)}${closeX()}</div>${renderers[kind](s.item)}</div>`);
    }

    function step(kind, delta) {
        const s = open[kind];
        if (!s) return;
        const next = s.index + delta;
        if (next < 0 || next >= s.list.length) return;
        s.index = next;
        s.item = s.list[next];
        paint(kind, delta);
        Overlay.update(hashFor(kind, s.item));
        handlers.onView?.(kind, s.item);
        els[kind].querySelector('.dialog-body').scrollTop = 0;
        els[kind].querySelector(`[data-step="${delta > 0 ? 1 : -1}"]:not([disabled])`)?.focus({ preventScroll: true });
    }

    function show(kind, item, list, { fromUrl = false } = {}) {
        if (!item) return;
        const all = list && list.length ? list : [item];
        const found = all.findIndex(x => x.id === item.id);
        open[kind] = found === -1 ? { item, list: [item], index: 0 } : { item, list: all, index: found };
        paint(kind);
        Overlay.open(els[kind], hashFor(kind, item), { fromUrl });
        handlers.onView?.(kind, item);
    }

    function bind(kind) {
        const dialog = els[kind];
        dialog.addEventListener('click', e => {
            if (e.target === dialog || e.target.closest('[data-close]')) return dialog.close();
            const stepBtn = e.target.closest('[data-step]');
            if (stepBtn) return step(kind, Number(stepBtn.dataset.step));
            const s = open[kind];
            if (!s) return;
            const author = e.target.closest('[data-author]'), school = e.target.closest('[data-school]');
            if (author) Overlay.closeThen(() => handlers.onAuthor(author.dataset.author));
            else if (school) Overlay.closeThen(() => handlers.onSchool(school.dataset.school));
            else if (e.target.closest('[data-reflect]')) { const item = s.item; Overlay.closeThen(() => handlers.onReflect(item)); }
            else if (e.target.closest('[data-favorite]')) { handlers.onFavorite(s.item); paint(kind); }
        });
        dialog.addEventListener('keydown', e => {
            if (e.target.matches('input, textarea, select')) return;
            if (e.key === 'ArrowRight') { e.preventDefault(); step(kind, 1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); step(kind, -1); }
        });
        let start = null;
        dialog.addEventListener('touchstart', e => {
            const p = e.touches[0];
            start = { x: p.clientX, y: p.clientY };
        }, { passive: true });
        dialog.addEventListener('touchend', e => {
            if (!start) return;
            const p = e.changedTouches[0];
            const dx = p.clientX - start.x, dy = p.clientY - start.y;
            start = null;
            if (Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.5) step(kind, dx < 0 ? 1 : -1);
        }, { passive: true });
        dialog.addEventListener('close', () => { open[kind] = null; });
    }

    return {
        /** handlers: { onFavorite(concept), onReflect(concept), onAuthor(id), onSchool(id), onView(kind, item) } */
        init(options) {
            handlers = options;
            els = { concept: document.getElementById('concept-dialog'), paradox: document.getElementById('paradox-dialog') };
            bind('concept');
            bind('paradox');
        },
        /** `list`: lista por la que navegar (opcional). */
        openConcept: (concept, list, options) => show('concept', concept, list, options),
        openParadox: (paradox, list, options) => show('paradox', paradox, list, options),
        /** Repinta lo que esté abierto (cambio de idioma, favorito). */
        rerender() {
            ['concept', 'paradox'].forEach(kind => { if (open[kind] && els[kind].open) paint(kind); });
        }
    };
})();
