/**
 * Feature · «¿Quién lo dijo?» (juego de citas con repetición espaciada)
 *
 * - Solo usa citas textuales (type 'q'), nunca ideas resumidas.
 * - Repetición espaciada tipo Leitner: cada cita está en una caja 1–5; acertar la sube
 *   (vuelve a los 1, 3, 7 o 16 días) y fallar la devuelve a la caja 1 (vuelve hoy).
 *   Una cita en la caja 5 cuenta como «dominada».
 * - Opciones verosímiles: un autor de la misma tradición, otro de la misma época y otro
 *   de otra época; nunca se ofrece un autor que aparezca nombrado en la propia cita.
 * - Teclado: 1–4 responden, Enter pasa a la siguiente.
 * Se guarda solo en este navegador.
 */
const Quiz = (() => {
    const KEY = 'philosophy-quiz';
    const ROUND = 10;
    const INTERVAL_DAYS = [0, 0, 1, 3, 7, 16];   // por caja (1–5)
    const MASTER_BOX = 5;
    const quoteText = c => (c.es.quote + ' ' + c.pt.quote).toLowerCase();
    /** ¿Aparece el nombre del autor en el texto? (p. ej. «Diógenes respondió: …») */
    const namedIn = (p, text) => p.name.es.replace(/\s*\([^)]*\)/g, '').toLowerCase()
        .split(/\s+/).some(w => w.length > 3 && text.includes(w));
    // Citas textuales que no delatan a su autor
    const pool = CONCEPTS.filter(c => c.type === 'q' && !namedIn(Atlas.philosophers.get(c.author), quoteText(c)));

    const poolAuthors = new Set(pool.map(c => c.author)).size;

    let store = { cards: {}, answered: 0, correct: 0, best: 0, streak: 0 };
    let round = null;            // { items, index, score, missed, options, chosen }
    let dialog, live, handlers = {};

    const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
    const shuffle = list => {
        const a = [...list];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    };
    const nameOf = p => I18n.pick(p.name);

    function load() {
        const saved = Store.get(KEY, null);
        if (saved && typeof saved === 'object') store = { ...store, ...saved, cards: saved.cards || {} };
        // descartar citas que ya no existen
        Object.keys(store.cards).forEach(id => { if (!pool.some(c => c.id === id)) delete store.cards[id]; });
    }
    const save = () => Store.set(KEY, store);

    /** Pendientes primero (de caja más baja), luego nuevas y, si faltan, el resto. */
    function pickRound() {
        const d = today();
        const card = c => store.cards[c.id];
        const due = pool.filter(c => card(c) && card(c).due <= d).sort((a, b) => card(a).box - card(b).box);
        const fresh = shuffle(pool.filter(c => !card(c)));
        const later = shuffle(pool.filter(c => card(c) && card(c).due > d)).sort((a, b) => card(a).box - card(b).box);
        const picked = due.slice(0, 6);
        for (const c of [...fresh, ...due.slice(6), ...later]) {
            if (picked.length >= ROUND) break;
            if (!picked.includes(c)) picked.push(c);
        }
        return shuffle(picked);
    }

    /** Autor correcto + 3 verosímiles (misma tradición, misma época, otra época). */
    function optionsFor(concept) {
        const author = Atlas.philosophers.get(concept.author);
        const text = quoteText(concept);
        const candidates = PHILOSOPHERS.filter(p => p.id !== author.id && Atlas.conceptCount.author(p.id) > 0 && !namedIn(p, text));
        const groups = [
            shuffle(candidates.filter(p => p.lane === author.lane)),
            shuffle(candidates.filter(p => p.era === author.era && p.lane !== author.lane)),
            shuffle(candidates.filter(p => p.era !== author.era))
        ];
        const picks = [];
        for (let pass = 0; picks.length < 3 && pass < 3; pass++) {
            for (const group of groups) {
                const next = group.find(p => !picks.includes(p));
                if (next && picks.length < 3) picks.push(next);
            }
        }
        return shuffle([author, ...picks]);
    }

    function stats() {
        const cards = Object.values(store.cards);
        return {
            answered: store.answered,
            correct: store.correct,
            best: store.best,
            mastered: cards.filter(c => c.box >= MASTER_BOX).length,
            seen: cards.length,
            total: pool.length,
            authors: poolAuthors,
            due: cards.filter(c => c.due <= today()).length
        };
    }

    // ---------- pantallas ----------
    const top = extra => `<div class="dialog-top"><h2 class="play-title" id="quiz-title">${esc(t('quiz_title'))}</h2>${extra || ''}
        <button class="dialog-x" data-close aria-label="${esc(t('btn_close'))}">✕</button></div>`;

    function statsLine() {
        const s = stats();
        return `<div class="play-stat-row">
            <div><strong>${s.correct}</strong><span>${esc(t('quiz_stat_correct'))}</span></div>
            <div><strong>${s.mastered}/${s.total}</strong><span>${esc(t('quiz_stat_mastered'))}</span></div>
            <div><strong>${s.best}</strong><span>${esc(t('quiz_stat_best'))}</span></div>
        </div>`;
    }

    function introHtml() {
        return `${top()}
            <p class="lead">${esc(t('quiz_intro'))}</p>
            ${statsLine()}
            <p class="muted">${esc(t('quiz_note'))}</p>
            <div class="dialog-actions"><button class="btn-primary" data-quiz="start">${esc(t('quiz_start'))}</button></div>`;
    }

    function questionHtml() {
        const concept = round.items[round.index];
        const x = Atlas.text(concept);
        const answered = round.chosen !== null;
        const correctId = concept.author;
        const options = round.options.map((p, i) => {
            let cls = 'quiz-option', mark = '';
            if (answered) {
                if (p.id === correctId) { cls += ' is-correct'; mark = '<span class="mark" aria-hidden="true">✓</span>'; }
                else if (p.id === round.chosen) { cls += ' is-wrong'; mark = '<span class="mark" aria-hidden="true">✗</span>'; }
            }
            return `<button class="${cls}" data-answer="${p.id}" ${answered ? 'disabled' : ''}>
                <span class="key" aria-hidden="true">${i + 1}</span><span class="opt-name">${esc(nameOf(p))}</span>${mark}</button>`;
        }).join('');
        const author = Atlas.philosophers.get(correctId);
        const ok = round.chosen === correctId;
        const feedback = answered ? `
            <div class="quiz-feedback ${ok ? 'ok' : 'ko'}">
                <p><strong>${esc(ok ? t('quiz_correct') : t('quiz_wrong', { author: nameOf(author) }))}</strong></p>
                <p>${esc(x.title)} · <span class="muted">${esc(Atlas.dates(author))}</span></p>
                <p class="muted">${esc(t('lbl_source'))}: ${esc(concept.source)}</p>
            </div>
            <div class="dialog-actions"><button class="btn-primary" data-quiz="next">${esc(round.index + 1 < round.items.length ? t('quiz_next') : t('quiz_finish'))}</button></div>` : '';
        return `${top(`<span class="nav-pos">${esc(t('quiz_progress', { n: round.index + 1, total: round.items.length }))}</span>`)}
            <div class="play-bar" aria-hidden="true"><span style="width:${(round.index / round.items.length) * 100}%"></span></div>
            <p class="quiz-ask" id="quiz-ask">${esc(t('quiz_who'))}</p>
            <blockquote class="dialog-quote quiz-quote" id="quiz-quote">${esc(x.quote)}</blockquote>
            <div class="quiz-options" role="group" aria-labelledby="quiz-ask" aria-describedby="quiz-quote">${options}</div>
            ${feedback}
            ${answered ? '' : `<p class="muted quiz-keys">${esc(t('quiz_keys'))}</p>`}`;
    }

    function summaryHtml() {
        const missed = round.missed.map(c => `<button class="chip concept-chip" data-concept="${c.id}">${esc(Atlas.text(c).title)}</button>`).join('');
        return `${top()}
            <div class="quiz-summary">
                <p class="big-score">${round.score}<span>/${round.items.length}</span></p>
                <p class="lead">${esc(t(round.score === round.items.length ? 'quiz_perfect' : round.score >= round.items.length / 2 ? 'quiz_good' : 'quiz_keep'))}</p>
            </div>
            ${statsLine()}
            ${missed ? `<div class="relation"><h4>${esc(t('quiz_review'))}</h4><div class="chips">${missed}</div></div>` : ''}
            <div class="dialog-actions">
                <button class="btn-primary" data-quiz="start">${esc(t('quiz_again'))}</button>
                <button class="btn-secondary" data-close>${esc(t('btn_close'))}</button>
            </div>`;
    }

    function paint(focusSelector) {
        const html = !round ? introHtml() : round.index >= round.items.length ? summaryHtml() : questionHtml();
        const body = Overlay.render(dialog, `<div class="dialog-body play-body">${html}</div>`);
        const target = focusSelector && body.querySelector(focusSelector);
        (target || body.querySelector('.btn-primary, .quiz-option'))?.focus({ preventScroll: true });
    }

    // ---------- lógica ----------
    function start() {
        const items = pickRound();
        round = { items, index: 0, score: 0, missed: [], options: optionsFor(items[0]), chosen: null };
        paint('.quiz-option');
    }

    function answer(authorId) {
        if (!round || round.chosen !== null) return;
        const concept = round.items[round.index];
        const ok = authorId === concept.author;
        round.chosen = authorId;
        const card = store.cards[concept.id] || { box: 1, due: today() };
        card.box = ok ? Math.min(MASTER_BOX, card.box + 1) : 1;
        card.due = today() + INTERVAL_DAYS[card.box];
        store.cards[concept.id] = card;
        store.answered++;
        if (ok) {
            store.correct++;
            store.streak++;
            store.best = Math.max(store.best, store.streak);
            round.score++;
        } else {
            store.streak = 0;
            round.missed.push(concept);
        }
        save();
        paint('[data-quiz="next"]');
        // Región de anuncio fuera del contenido que se repinta: así el lector de pantalla
        // dice el resultado aunque el foco salte al botón «Siguiente»
        const author = nameOf(Atlas.philosophers.get(concept.author));
        live.textContent = ok ? `${t('quiz_correct')} ${author}.` : t('quiz_wrong', { author });
        handlers.onAnswer?.(ok, concept);
    }

    function next() {
        round.index++;
        round.chosen = null;
        if (round.index < round.items.length) {
            round.options = optionsFor(round.items[round.index]);
            paint('.quiz-option');
        } else {
            paint('[data-quiz="start"]');
            handlers.onRoundEnd?.(round.score, round.items.length);
        }
    }

    return {
        /** handlers: { onAnswer(ok, concept), onRoundEnd(score, total), onConcept(id, ids) } */
        init(options = {}) {
            handlers = options;
            load();
            dialog = document.getElementById('quiz-dialog');
            live = document.createElement('p');
            live.className = 'visually-hidden';
            live.setAttribute('role', 'status');
            dialog.appendChild(live);
            dialog.addEventListener('click', e => {
                if (e.target === dialog || e.target.closest('[data-close]')) return dialog.close();
                const action = e.target.closest('[data-quiz]')?.dataset.quiz;
                if (action === 'start') return start();
                if (action === 'next') return next();
                const option = e.target.closest('[data-answer]');
                if (option) return answer(option.dataset.answer);
                const concept = e.target.closest('[data-concept]');
                if (concept) handlers.onConcept?.(concept.dataset.concept, round ? round.missed.map(c => c.id) : []);
            });
            dialog.addEventListener('keydown', e => {
                if (!round || round.index >= round.items.length) return;
                if (round.chosen === null && /^[1-4]$/.test(e.key)) {
                    const p = round.options[Number(e.key) - 1];
                    if (p) { e.preventDefault(); answer(p.id); }
                } else if (round.chosen !== null && e.key === 'Enter' && !e.target.closest('button')) {
                    e.preventDefault();
                    next();
                }
            });
            dialog.addEventListener('close', () => { round = null; live.textContent = ''; });
        },
        open({ fromUrl = false } = {}) {
            round = null;
            paint();
            Overlay.open(dialog, '#/jugar', { fromUrl });
        },
        stats,
        rerender() { if (dialog?.open) paint(); },
        /** Solo para pruebas: preguntas posibles y su autor. */
        _debug: { pool, optionsFor }
    };
})();
