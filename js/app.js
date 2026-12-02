/**
 * Filosofía Cotidiana · punto de entrada
 *
 * Orquesta los componentes; no contiene lógica reutilizable propia.
 *   data/        taxonomía, autores (con maestros), conceptos y paradojas (es + pt)
 *   core/        utils (Store, esc) · i18n · atlas (índices y linaje) · CollectionView · Overlay
 *   features/    Theme · Favorites · Journal · ReadingList · Explorer · Lineage · Dialogs
 *                Progress (logros) · Quiz («¿Quién lo dijo?») · SchoolTest (test de corrientes)
 */

const App = {
    concepts: null,          // CollectionView de conceptos
    paradoxes: null,         // CollectionView de paradojas
    current: null,           // concepto destacado
    favoritesOnly: false,
    streak: 0,
    achievementsOpen: false  // lista de logros desplegada
};

const $ = id => document.getElementById(id);
const conceptById = new Map(Atlas.concepts.map(c => [c.id, c]));
const paradoxById = new Map(Atlas.paradoxes.map(p => [p.id, p]));
const authorName = id => I18n.pick(Atlas.philosophers.get(id).name);
const schoolName = id => I18n.pick(Atlas.schools.get(id).name);

/** Compara títulos ignorando mayúsculas, acentos y artículo inicial. */
const normalizeTitle = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(el|la|los|las)\s+/, '').trim();

/** Convierte un favorito guardado por versiones anteriores (título en español) en un id actual. */
function legacyConceptId(ref) {
    if (conceptById.has(ref)) return ref;
    const wanted = normalizeTitle(String(ref));
    return Atlas.concepts.find(c => normalizeTitle(c.es.title) === wanted)?.id;
}

// ============= TARJETAS =============
function conceptCard(x, c) {
    const author = Atlas.philosophers.get(c.author);
    const isQuote = c.type === 'q';
    return `
        <article class="concept-card era-${author.era}" data-key="${esc(c.id)}">
            <div class="card-top">
                <span class="category-badge">${esc(schoolName(c.school))}</span>
                <span class="kind-badge ${isQuote ? 'q' : 'i'}">${esc(t(isQuote ? 'lbl_quote' : 'lbl_idea'))}</span>
            </div>
            <h3 class="concept-title">${esc(x.title)}</h3>
            <p class="philosopher">${esc(authorName(c.author))} <span class="muted">(${esc(Atlas.dates(author))})</span></p>
            ${isQuote ? `<p class="quote">“${esc(x.quote)}”</p>` : `<p class="idea">${esc(x.quote)}</p>`}
            <p class="source">${esc(c.source)}</p>
            <div class="application"><p>${esc(x.application)}</p></div>
            <div class="card-actions">
                <button class="btn-icon" data-action="favorite" title="${esc(t('btn_favorite_title'))}" aria-label="${esc(t('btn_favorite_title') + ': ' + x.title)}" aria-pressed="${Favorites.has(c.id)}">${Favorites.has(c.id) ? '♥' : '♡'}</button>
                <button class="btn-icon" data-action="detail" title="${esc(t('btn_read_more'))}" aria-label="${esc(t('btn_read_more') + ': ' + x.title)}">📖</button>
            </div>
        </article>`;
}

function paradoxCard(x, p) {
    const preview = x.explanation.length > 130 ? x.explanation.slice(0, 130) + '…' : x.explanation;
    const topic = PARADOX_TOPICS.find(tp => tp.id === p.topic);
    return `
        <div class="paradox-card" data-key="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(x.title)}">
            <h3>${esc(x.title)}</h3>
            <p class="paradox-preview">${esc(preview)}</p>
            <span class="paradox-category-label">${esc(I18n.pick(topic.name))}</span>
        </div>`;
}

// ============= CONCEPTO DESTACADO =============
function setFeatured(concept) {
    App.current = concept;
    App.isDaily = concept === conceptOfTheDay();
    renderFeatured();
    renderJournalPrompt();
}

function renderFeatured() {
    const c = App.current;
    if (!c) return;
    const x = Atlas.text(c);
    $('featured-label').textContent = t(App.isDaily ? 'featured_label' : 'featured_label_random');
    $('featured-today').hidden = App.isDaily;
    $('featured-section').className = `featured-section era-${Atlas.philosophers.get(c.author).era}`;
    $('featured-title').textContent = x.title;
    $('featured-quote').textContent = c.type === 'q' ? `“${x.quote}”` : x.quote;
    $('featured-quote').classList.toggle('is-idea', c.type !== 'q');
    $('featured-philosopher').textContent = `${authorName(c.author)} (${Atlas.dates(Atlas.philosophers.get(c.author))})`;
    $('featured-school').textContent = schoolName(c.school);
    $('featured-application').textContent = x.application;
    renderFeaturedFavorite();
}

function renderFeaturedFavorite() {
    const btn = $('favorite-btn');
    if (!btn || !App.current) return;
    const fav = Favorites.has(App.current.id);
    btn.textContent = t(fav ? 'btn_favorite_active' : 'btn_favorite');
    btn.classList.toggle('active', fav);
}

const randomConcept = () => Atlas.concepts[Math.floor(Math.random() * Atlas.concepts.length)];

/** El mismo concepto durante todo el día (para todos los visitantes). */
function conceptOfTheDay(date = new Date()) {
    const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
    let hash = 0;
    for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
    return Atlas.concepts[hash % Atlas.concepts.length];
}

function toggleFavorite(id) {
    Favorites.toggle(id);
    renderStats();
    renderFeaturedFavorite();
    App.concepts.rerender();
    Dialogs.rerender();
}

// ============= BITÁCORA =============
function renderJournalPrompt() {
    const prompt = App.current ? Atlas.text(App.current).prompt : null;
    $('journal-prompt').textContent = prompt ? t('journal_prompt_label', { prompt }) : t('journal_prompt');
}

function renderJournal() {
    Journal.renderHistory($('journal-entries-list'), ref => {
        const concept = conceptById.get(ref) || conceptById.get(legacyConceptId(ref));
        return concept ? Atlas.text(concept).title : ref;
    });
}

function saveJournalEntry() {
    const input = $('journal-entry');
    if (!Journal.add(input.value, App.current?.id)) {
        alert(t('alert_write_reflection'));
        return;
    }
    input.value = '';
    renderJournal();
    renderStats();
    Progress.check();
    renderAchievements();
    alert(t('alert_reflection_saved'));
}

function reflectOn(concept) {
    setFeatured(concept);
    const section = $('bitacora');
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => $('journal-entry').focus({ preventScroll: true }), 400);
}

// ============= RECORDATORIO DIARIO (.ics) =============
/**
 * Genera un evento diario para el calendario del dispositivo. No necesita permisos ni
 * servidor: el calendario (iOS, Android, escritorio) se encarga del aviso.
 */
function downloadReminder() {
    const [hh, mm] = ($('reminder-time').value || '08:30').split(':');
    const start = new Date();
    start.setDate(start.getDate() + 1);
    const pad = n => String(n).padStart(2, '0');
    const day = `${start.getFullYear()}${pad(start.getMonth() + 1)}${pad(start.getDate())}`;
    const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const url = location.origin + location.pathname;
    const escIcs = v => v.replace(/[\\,;]/g, m => '\\' + m);
    const ics = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Filosofia Cotidiana//ES', 'CALSCALE:GREGORIAN',
        'BEGIN:VEVENT',
        `UID:concepto-del-dia-${day}@filosofia-cotidiana`,
        `DTSTAMP:${now}`,
        `DTSTART:${day}T${hh}${mm}00`,
        'DURATION:PT5M',
        'RRULE:FREQ=DAILY',
        `SUMMARY:${escIcs(t('reminder_event'))}`,
        `DESCRIPTION:${escIcs(t('reminder_event_desc'))} ${url}`,
        `URL:${url}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${escIcs(t('reminder_event'))}`, 'END:VALARM',
        'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    link.download = 'filosofia-cotidiana-recordatorio.ics';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 1000);
}

// ============= LISTA DE LECTURA =============
function renderReadingList() {
    const box = $('reading-list');
    const group = status => {
        const items = ReadingList.entries(status);
        if (!items.length) return '';
        return `<h4>${esc(t(status === 'want' ? 'reading_want' : 'reading_read'))} (${items.length})</h4><ul class="works">${items.map(({ id, authorId, work }) => {
            const title = I18n.pick(work.title);
            return `<li><span class="work-year">${esc(work.year)}</span>
                <span class="work-title">${esc(title)} <button class="link-btn" data-show-author="${authorId}">${esc(authorName(authorId))}</button></span>
                <span class="work-actions">${ReadingList.button(id, title)}</span></li>`;
        }).join('')}</ul>`;
    };
    const html = group('want') + group('read');
    box.innerHTML = html || `<p class="muted">${esc(t('reading_empty'))}</p>`;
}

// ============= PROGRESO, JUEGO Y LOGROS =============
const schoolsWithConcepts = () => SCHOOLS.filter(s => Atlas.conceptCount.school(s.id) > 0).length;

function renderExploreProgress() {
    const { schools, authors } = Progress.summary();
    const box = $('explore-progress');
    box.hidden = !schools && !authors;
    if (box.hidden) return;
    const S = schoolsWithConcepts(), A = PHILOSOPHERS.length;
    $('explore-progress-text').textContent = t('explore_progress', { s: schools, S, a: authors, A });
    $('explore-progress-bar').style.width = `${Math.round(((schools / S) + (authors / A)) / 2 * 100)}%`;
}

function renderPlayCards() {
    const q = Quiz.stats();
    $('quiz-card-stats').textContent = q.answered
        ? t('quiz_card_stats', { correct: q.correct, mastered: q.mastered, total: q.total }) + (q.due ? ` · ${t('quiz_card_due', { n: q.due })}` : '')
        : t('quiz_card_new', { total: q.total, authors: q.authors });
    const last = SchoolTest.lastSchool;
    $('test-card-stats').textContent = last ? t('test_card_result', { school: schoolName(last) }) : '';
    $('test-card-stats').hidden = !last;
    $('test-card-btn').textContent = t(last ? 'test_card_btn_done' : 'test_card_btn');
}

/** Insignias: primero las conseguidas y luego las más avanzadas. Plegadas, se ven 6. */
const ACHIEVEMENTS_FOLDED = 6;
function renderAchievements() {
    const list = Progress.achievements()
        .map((a, i) => ({ ...a, i }))
        .sort((a, b) => (b.unlocked - a.unlocked) || (b.value / b.goal - a.value / a.goal) || a.i - b.i);
    const unlocked = list.filter(a => a.unlocked).length;
    $('ach-count').textContent = t('ach_count', { n: unlocked, total: list.length });
    $('ach-grid').innerHTML = list.map((a, i) => `
        <li class="ach ${a.unlocked ? 'unlocked' : 'locked'}"${!App.achievementsOpen && i >= ACHIEVEMENTS_FOLDED ? ' hidden' : ''}>
            <span class="ach-icon" aria-hidden="true">${a.icon}</span>
            <span class="ach-info">
                <strong>${esc(t('ach_' + a.id))}</strong>
                <span class="ach-desc">${esc(t('ach_' + a.id + '_desc'))}</span>
                ${a.unlocked
                    ? `<span class="visually-hidden">${esc(t('ach_unlocked'))}</span>`
                    : `<span class="ach-meter" aria-hidden="true"><span style="width:${(a.value / a.goal) * 100}%"></span></span>
                       <span class="ach-progress"><span class="visually-hidden">${esc(t('ach_locked'))}: </span>${a.value} / ${a.goal}</span>`}
            </span>
        </li>`).join('');
    const more = $('ach-more');
    more.textContent = App.achievementsOpen ? t('ach_less') : t('ach_more', { n: list.length });
    more.setAttribute('aria-expanded', App.achievementsOpen);
}

function renderProgress() {
    renderExploreProgress();
    renderPlayCards();
    renderAchievements();
}

/** Registra una visita (concepto, paradoja, corriente, autor, linaje) y refresca los contadores. */
function markSeen(kind, id) {
    if (Progress.mark(kind, id)) {
        renderExploreProgress();
        renderAchievements();
    }
}

/** Abre un concepto dentro de una lista de ids (para pasar al siguiente). */
function openConceptIn(id, ids = []) {
    const list = ids.map(x => conceptById.get(x)).filter(Boolean);
    Dialogs.openConcept(conceptById.get(id), list);
}

/**
 * Capas con URL propia (#/concepto/<id>, #/paradoja/<id>, #/jugar, #/test[/<corriente>]):
 * al cargar un enlace compartido o al volver a ella con «adelante».
 */
function openOverlayFromUrl() {
    const match = location.hash.match(/^#\/(concepto|paradoja|jugar|test)(?:\/([\w-]+))?$/);
    if (!match) return false;
    const [, kind, id] = match;
    const options = { fromUrl: true };
    if (kind === 'concepto' && conceptById.has(id)) Dialogs.openConcept(conceptById.get(id), Atlas.concepts, options);
    else if (kind === 'paradoja' && paradoxById.has(id)) Dialogs.openParadox(paradoxById.get(id), Atlas.paradoxes, options);
    else if (kind === 'jugar' && !id) Quiz.open(options);
    else if (kind === 'test') SchoolTest.open({ ...options, school: id || null });
    else { history.replaceState(null, '', location.pathname + location.search); return false; }   // enlace roto
    return true;
}

// ============= ESTADÍSTICAS Y RACHA =============
function updateStreak() {
    const today = new Date().toDateString();
    const lastVisit = Store.getRaw(STORE_KEYS.lastVisit);
    App.streak = parseInt(Store.getRaw(STORE_KEYS.streak, '0'), 10) || 0;

    if (lastVisit && new Date(lastVisit).toDateString() === today && App.streak > 0) return;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const visitedYesterday = lastVisit && new Date(lastVisit).toDateString() === yesterday.toDateString();

    App.streak = visitedYesterday ? App.streak + 1 : 1;
    Store.setRaw(STORE_KEYS.lastVisit, new Date().toISOString());
    Store.setRaw(STORE_KEYS.streak, App.streak);
}

function renderStats() {
    $('explore-counts').textContent = t('explore_counts', {
        c: Atlas.concepts.length,
        a: PHILOSOPHERS.length,
        s: SCHOOLS.filter(s => Atlas.conceptCount.school(s.id) > 0).length
    });
    $('streak-count').textContent = `${App.streak} ${t(App.streak === 1 ? 'stat_day' : 'stat_days')}`;
    $('favorites-count').textContent = Favorites.count;
    $('reflections-count').textContent = Journal.count;
    $('read-count').textContent = ReadingList.count('read');
    const btn = $('favorites-only-btn');
    btn.classList.toggle('active', App.favoritesOnly);
    btn.setAttribute('aria-pressed', App.favoritesOnly);
    btn.textContent = `${t('favorites_only')} (${Favorites.count})`;
}

// ============= NAVEGACIÓN =============
/** Marca en las barras de navegación la sección visible. */
function watchScroll() {
    const btn = document.querySelector('.back-to-top');
    const update = () => btn.classList.toggle('visible', window.scrollY > 900);
    window.addEventListener('scroll', update, { passive: true });
    update();
}

function watchSections() {
    if (!('IntersectionObserver' in window)) return;
    const links = [...document.querySelectorAll('.site-nav a, .bottom-nav a')];
    const observer = new IntersectionObserver(entries => {
        entries.filter(e => e.isIntersecting).forEach(e => {
            links.forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id));
        });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['explorar', 'conceptos', 'jugar', 'paradojas', 'bitacora', 'sobre'].forEach(id => $(id) && observer.observe($(id)));
}

// ============= ARRANQUE =============
const ACTIONS = {
    'toggle-theme': () => Theme.toggle(),
    'toggle-palettes': () => Theme.toggleMenu(),
    'set-palette': el => { Theme.setPalette(el.dataset.palette); Theme.closeMenu(); },
    'set-lang': el => I18n.set(el.dataset.lang),
    'featured-next': () => {
        let next = randomConcept();
        while (Atlas.concepts.length > 1 && next === App.current) next = randomConcept();
        setFeatured(next);
    },
    'featured-today': () => setFeatured(conceptOfTheDay()),
    'open-quiz': () => Quiz.open(),
    'open-test': () => SchoolTest.open({ school: SchoolTest.lastSchool }),
    'toggle-achievements': () => { App.achievementsOpen = !App.achievementsOpen; renderAchievements(); },
    'download-reminder': downloadReminder,
    'featured-favorite': () => App.current && toggleFavorite(App.current.id),
    'featured-detail': () => App.current && Dialogs.openConcept(App.current, Atlas.concepts),
    'save-journal': saveJournalEntry,
    'toggle-history': () => { $('journal-history').hidden = !$('journal-history').hidden; },
    'toggle-favorites-only': () => {
        App.favoritesOnly = !App.favoritesOnly;
        renderStats();
        App.concepts.refresh();
    },
    'scroll-top': () => window.scrollTo({ top: 0, behavior: 'smooth' })
};

function init() {
    Theme.init();
    Favorites.init(legacyConceptId);
    Journal.init();
    ReadingList.init();
    I18n.apply();
    updateStreak();
    Progress.init({
        sources: {
            streak: () => App.streak,
            reflections: () => Journal.count,
            booksRead: () => ReadingList.count('read'),
            quizCorrect: () => Quiz.stats().correct,
            quizMastered: () => Quiz.stats().mastered,
            testDone: () => SchoolTest.done
        },
        onUnlock: renderAchievements
    });

    App.concepts = createCollectionView({
        name: 'concepts',
        items: Atlas.concepts,
        localize: Atlas.text,
        searchText: (x, c) => [x.title, x.quote, x.application, c.source, c.tags.join(' '),
            authorName(c.author), schoolName(c.school), Atlas.philosophers.get(c.author).name.es].join(' '),
        predicate: () => {
            const explorer = Explorer.predicate();
            return c => explorer(c) && (!App.favoritesOnly || Favorites.has(c.id));
        },
        emptyText: () => t(App.favoritesOnly && !Favorites.count ? 'no_favorites_yet' : 'no_concepts_found'),
        renderCard: conceptCard,
        onAction(action, concept) {
            if (action === 'favorite') toggleFavorite(concept.id);
            else Dialogs.openConcept(concept, App.concepts.list());
        }
    });

    App.paradoxes = createCollectionView({
        name: 'paradoxes',
        items: Atlas.paradoxes,
        localize: Atlas.text,
        searchText: (x, p) => [x.title, x.explanation, x.reflection, p.source].join(' '),
        facet: {
            get: p => p.topic,
            label: id => I18n.pick(PARADOX_TOPICS.find(tp => tp.id === id).name),
            allKey: 'filter_all_paradoxes'
        },
        pillClass: 'paradox-category-pill',
        emptyText: () => t('no_paradoxes_found'),
        renderCard: paradoxCard,
        onAction: (action, paradox) => Dialogs.openParadox(paradox, App.paradoxes.list())
    });

    Explorer.init({
        onChange: () => App.concepts.refresh(),
        openParadox: id => Dialogs.openParadox(paradoxById.get(id)),
        openConcept: (id, list = []) => Dialogs.openConcept(conceptById.get(id),
            list.map(x => (typeof x === 'string' ? conceptById.get(x) : x)).filter(Boolean)),
        onReading: () => { renderReadingList(); renderStats(); Progress.check(); renderAchievements(); },
        onFocus: (type, id, inLineage) => {
            markSeen(type, id);
            if (inLineage && type === 'author') markSeen('lineage', id);
        }
    });

    Dialogs.init({
        onFavorite: concept => toggleFavorite(concept.id),
        onReflect: reflectOn,
        onAuthor: id => Explorer.showAuthor(id),
        onSchool: id => Explorer.showSchool(id),
        onView: (kind, item) => markSeen(kind, item.id)
    });

    Quiz.init({
        onAnswer: () => { Progress.check(); renderPlayCards(); renderAchievements(); },
        onConcept: openConceptIn
    });

    SchoolTest.init({
        onComplete: () => { Progress.check(); renderPlayCards(); },
        onConcept: openConceptIn,
        onSchool: id => Explorer.showSchool(id)
    });

    // «Adelante» hasta una capa que ya se había cerrado: volver a abrirla
    window.addEventListener('popstate', () => { if (!Overlay.active) openOverlayFromUrl(); });

    $('reading-list').addEventListener('click', e => {
        const mark = e.target.closest('[data-reading]');
        if (mark) {
            ReadingList.cycle(mark.dataset.reading);
            renderReadingList(); renderStats(); Explorer.rerender();
            Progress.check(); renderAchievements();
        }
        const author = e.target.closest('[data-show-author]');
        if (author) Explorer.showAuthor(author.dataset.showAuthor);
    });

    document.addEventListener('click', e => {
        const el = e.target.closest('[data-action]');
        const handler = el && ACTIONS[el.dataset.action];
        if (handler) handler(el);
    });

    I18n.onChange(() => {
        App.concepts.rerender();
        App.paradoxes.rerender();
        Explorer.rerender();
        renderFeatured();
        renderJournalPrompt();
        renderJournal();
        renderReadingList();
        renderStats();
        renderProgress();
        Dialogs.rerender();
        Quiz.rerender();
        SchoolTest.rerender();
    });

    watchSections();
    watchScroll();
    App.concepts.init();
    App.paradoxes.init();
    setFeatured(conceptOfTheDay());
    renderReadingList();
    renderJournal();
    renderStats();
    renderProgress();
    openOverlayFromUrl();
}

/**
 * Las secciones lejanas se pintan después del primer fotograma (ver .cv-defer en el CSS):
 * en cuanto el navegador queda libre o antes de cualquier interacción, para que los saltos
 * a #secciones usen tamaños reales.
 */
function releaseDeferredRendering() {
    const root = document.documentElement;
    const events = ['pointerdown', 'keydown', 'touchstart', 'wheel'];
    const release = () => {
        root.classList.remove('cv-defer');
        events.forEach(type => window.removeEventListener(type, release, true));
    };
    events.forEach(type => window.addEventListener(type, release, { capture: true, passive: true }));
    const idle = window.requestIdleCallback || (fn => setTimeout(fn, 200));
    requestAnimationFrame(() => setTimeout(() => idle(release, { timeout: 1500 }), 0));
    return release;
}

/** Enlace directo a una sección (#bitacora…): el contenido estaba oculto al cargar. */
function scrollToSectionFromUrl(release) {
    const id = location.hash.slice(1);
    if (!/^[a-z]+$/.test(id)) return;
    const target = document.getElementById(id);
    if (!target || !target.closest('main')) return;
    release();
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
}

document.addEventListener('DOMContentLoaded', () => {
    try {
        init();
    } finally {
        // Todo el contenido aparece de una vez: sin saltos mientras se rellenaba
        document.documentElement.classList.remove('js-pending');
        const release = releaseDeferredRendering();
        scrollToSectionFromUrl(release);
    }
});
