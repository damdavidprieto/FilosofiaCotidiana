/**
 * Feature · test «¿Qué corriente filosófica va contigo?»
 *
 * 12 preguntas (js/data/school-test.js). Cada respuesta suma puntos a una o dos corrientes;
 * el resultado de cada corriente se normaliza por su máximo posible, así ninguna sale
 * favorecida por aparecer en más respuestas. Se muestran la corriente principal y dos
 * afinidades, con conceptos para empezar.
 *
 * URL: #/test (preguntas) y #/test/<corriente> (resultado, se puede compartir: quien lo
 * abre ve el perfil y la invitación a hacer el test). El último resultado se guarda solo
 * en este navegador.
 */
const SchoolTest = (() => {
    const KEY = 'philosophy-test';
    const { questions, profiles } = SCHOOL_TEST;
    const schoolIds = Object.keys(profiles);

    // Máximo alcanzable por corriente (mejor opción de cada pregunta)
    const maxPoints = Object.fromEntries(schoolIds.map(s => [s,
        questions.reduce((sum, q) => sum + Math.max(0, ...q.options.map(o => o.points[s] || 0)), 0)]));

    let dialog, handlers = {};
    let state = null;            // { order: [[idx…]…], answers: [], index } | { result } | { shared }
    let saved = Store.get(KEY, null);
    if (!saved || !profiles[saved.top]) saved = null;

    const schoolName = id => I18n.pick(Atlas.schools.get(id).name);
    const shuffle = list => {
        const a = [...list];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    };

    /** Puntuación normalizada (0–100) por corriente, de mayor a menor. */
    function score(answers) {
        const raw = Object.fromEntries(schoolIds.map(s => [s, 0]));
        answers.forEach((optionIndex, q) => {
            const option = questions[q].options[optionIndex];
            if (!option) return;
            for (const [s, pts] of Object.entries(option.points)) raw[s] += pts;
        });
        return schoolIds
            .map(s => ({ id: s, pct: Math.round((raw[s] / maxPoints[s]) * 100), raw: raw[s] }))
            .sort((a, b) => b.pct - a.pct || b.raw - a.raw || schoolIds.indexOf(a.id) - schoolIds.indexOf(b.id));
    }

    // ---------- pantallas ----------
    const top = extra => `<div class="dialog-top"><h2 class="play-title" id="test-title">${esc(t('test_title'))}</h2>${extra || ''}
        <button class="dialog-x" data-close aria-label="${esc(t('btn_close'))}">✕</button></div>`;

    function introHtml() {
        const last = saved ? `<p class="test-last">${esc(t('test_last', { school: schoolName(saved.top) }))}
            <button class="link-btn" data-test="last">${esc(t('test_see_last'))}</button></p>` : '';
        return `${top()}
            <p class="lead">${esc(t('test_intro'))}</p>
            <p class="muted">${esc(t('test_meta', { n: questions.length }))}</p>
            ${last}
            <div class="dialog-actions"><button class="btn-primary" data-test="start">${esc(t(saved ? 'test_again' : 'test_start'))}</button></div>`;
    }

    function questionHtml() {
        const q = questions[state.index];
        const chosen = state.answers[state.index];
        const options = state.order[state.index].map((optionIndex, i) => {
            const o = q.options[optionIndex];
            const selected = chosen === optionIndex;
            return `<button class="test-option${selected ? ' selected' : ''}" data-option="${optionIndex}" aria-pressed="${selected}">
                <span class="key" aria-hidden="true">${'ABCD'[i]}</span><span>${esc(I18n.pick(o.text))}</span></button>`;
        }).join('');
        return `${top(`<span class="nav-pos">${esc(t('quiz_progress', { n: state.index + 1, total: questions.length }))}</span>`)}
            <div class="play-bar" aria-hidden="true"><span style="width:${(state.index / questions.length) * 100}%"></span></div>
            <p class="test-question" id="test-q">${esc(I18n.pick(q.text))}</p>
            <div class="test-options" role="group" aria-labelledby="test-q">${options}</div>
            <div class="dialog-actions test-nav">
                <button class="btn-secondary" data-test="back" ${state.index === 0 ? 'disabled' : ''}>${esc(t('btn_previous'))}</button>
            </div>`;
    }

    function conceptChips(school) {
        return profiles[school].concepts
            .map(id => Atlas.concepts.find(c => c.id === id)).filter(Boolean)
            .map(c => `<button class="chip concept-chip" data-concept="${c.id}">${esc(Atlas.text(c).title)}</button>`).join('');
    }

    function resultHtml(ranking, { shared = false } = {}) {
        const [first, ...rest] = ranking;
        const school = Atlas.schools.get(first.id);
        const affinities = shared ? '' : `
            <div class="test-affinities">
                <h3>${esc(t('test_affinities'))}</h3>
                ${[first, ...rest.slice(0, 2)].map(r => `
                    <div class="affinity">
                        <span class="affinity-name">${esc(schoolName(r.id))}</span>
                        <span class="affinity-bar" aria-hidden="true"><span style="width:${r.pct}%"></span></span>
                        <span class="affinity-pct">${r.pct}%</span>
                    </div>`).join('')}
            </div>`;
        const actions = shared
            ? `<button class="btn-primary" data-test="start">${esc(t('test_take'))}</button>`
            : `<button class="btn-primary" data-test="share">${esc(t('test_share'))}</button>
               <button class="btn-secondary" data-test="start">${esc(t('test_repeat'))}</button>`;
        return `${top()}
            <div class="test-result">
                <p class="eyebrow-small">${esc(t(shared ? 'test_shared_label' : 'test_result_label'))}</p>
                <p class="result-school">${esc(schoolName(first.id))}</p>
                <p class="muted">${esc(I18n.pick(school.period))}</p>
                <p class="lead">${esc(I18n.pick(profiles[first.id].text))}</p>
            </div>
            ${affinities}
            <div class="relation"><h3>${esc(t('test_start_with'))}</h3><div class="chips">${conceptChips(first.id)}</div></div>
            <p><button class="link-btn" data-school="${first.id}">${esc(t('test_see_school', { school: schoolName(first.id) }))} →</button></p>
            <div class="dialog-actions">${actions}</div>
            <p class="share-status muted" role="status" aria-live="polite"></p>
            <p class="test-disclaimer muted">${esc(t('test_disclaimer'))}</p>`;
    }

    function paint(focusSelector) {
        let html;
        if (!state) html = introHtml();
        else if (state.result) html = resultHtml(state.result);
        else if (state.shared) html = resultHtml([{ id: state.shared, pct: 0 }], { shared: true });
        else html = questionHtml();
        const body = Overlay.render(dialog, `<div class="dialog-body play-body">${html}</div>`);
        const target = focusSelector && body.querySelector(focusSelector);
        (target || body.querySelector('.btn-primary, .test-option'))?.focus({ preventScroll: true });
    }

    // ---------- lógica ----------
    function start() {
        state = { order: questions.map(q => shuffle(q.options.map((_, i) => i))), answers: [], index: 0 };
        Overlay.update('#/test');
        paint('.test-option');
    }

    function choose(optionIndex) {
        state.answers[state.index] = optionIndex;
        if (state.index < questions.length - 1) {
            state.index++;
            paint(state.answers[state.index] !== undefined ? '.test-option.selected' : '.test-option');
            return;
        }
        const ranking = score(state.answers);
        saved = { top: ranking[0].id, scores: Object.fromEntries(ranking.map(r => [r.id, r.pct])), date: new Date().toISOString() };
        Store.set(KEY, saved);
        state = { result: ranking };
        Overlay.update(`#/test/${ranking[0].id}`);
        paint('[data-test="share"]');
        handlers.onComplete?.(ranking[0].id);
    }

    function savedRanking() {
        return Object.entries(saved.scores)
            .filter(([id]) => profiles[id])
            .map(([id, pct]) => ({ id, pct }))
            .sort((a, b) => (a.id === saved.top ? -1 : b.id === saved.top ? 1 : b.pct - a.pct));
    }

    async function share() {
        const school = state.result[0].id;
        const url = location.origin + location.pathname + `#/test/${school}`;
        const text = t('test_share_text', { school: schoolName(school) });
        const status = dialog.querySelector('.share-status');
        try {
            if (navigator.share) {
                await navigator.share({ title: t('test_title'), text, url });
                return;
            }
            await navigator.clipboard.writeText(`${text} ${url}`);
            status.textContent = t('test_copied');
        } catch (e) {
            if (e && e.name === 'AbortError') return;               // la persona canceló
            status.textContent = t('test_copy_failed', { url });
        }
    }

    return {
        /** handlers: { onComplete(school), onConcept(id, ids), onSchool(id) } */
        init(options = {}) {
            handlers = options;
            dialog = document.getElementById('test-dialog');
            dialog.addEventListener('click', e => {
                if (e.target === dialog || e.target.closest('[data-close]')) return dialog.close();
                const action = e.target.closest('[data-test]');
                if (action && !action.disabled) {
                    const name = action.dataset.test;
                    if (name === 'start') return start();
                    if (name === 'share') return share();
                    if (name === 'last') { state = { result: savedRanking() }; Overlay.update(`#/test/${saved.top}`); return paint(); }
                    if (name === 'back' && state.index > 0) { state.index--; return paint('.test-option.selected'); }
                }
                const option = e.target.closest('[data-option]');
                if (option) return choose(Number(option.dataset.option));
                const concept = e.target.closest('[data-concept]');
                if (concept) return handlers.onConcept?.(concept.dataset.concept, [...concept.parentNode.children].map(b => b.dataset.concept));
                const school = e.target.closest('[data-school]');
                if (school) Overlay.closeThen(() => handlers.onSchool?.(school.dataset.school));
            });
            dialog.addEventListener('keydown', e => {
                if (!state || state.result || state.shared) return;
                const i = 'abcd'.indexOf(e.key.toLowerCase());
                if (i !== -1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); choose(state.order[state.index][i]); }
            });
            dialog.addEventListener('close', () => { state = null; });
        },
        /** school: resultado compartido o propio (#/test/<corriente>). */
        open({ school = null, fromUrl = false } = {}) {
            if (school && !profiles[school]) school = null;
            if (school && saved && saved.top === school) state = { result: savedRanking() };
            else if (school) state = { shared: school };
            else state = null;
            paint();
            Overlay.open(dialog, school ? `#/test/${school}` : '#/test', { fromUrl });
        },
        get done() { return saved ? 1 : 0; },
        get lastSchool() { return saved?.top || null; },
        rerender() { if (dialog?.open) paint(); },
        /** Para pruebas */
        _debug: { score, maxPoints }
    };
})();
