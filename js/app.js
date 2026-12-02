/**
 * Filosofía Cotidiana · punto de entrada
 *
 * Orquesta los componentes; no contiene lógica reutilizable propia.
 *   data/        taxonomía, autores (con maestros), conceptos y paradojas (es + pt)
 *   core/        utils (Store, esc) · i18n · atlas (índices y linaje) · CollectionView
 *   features/    Theme · Favorites · Journal · Explorer · Lineage · Dialogs
 */

const App = {
    concepts: null,          // CollectionView de conceptos
    paradoxes: null,         // CollectionView de paradojas
    current: null,           // concepto destacado
    favoritesOnly: false,
    streak: 0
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
        <article class="paradox-card" data-key="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(x.title)}">
            <h3>${esc(x.title)}</h3>
            <p class="paradox-preview">${esc(preview)}</p>
            <span class="paradox-category-label">${esc(I18n.pick(topic.name))}</span>
        </article>`;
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
    ['explorar', 'conceptos', 'paradojas', 'bitacora', 'sobre'].forEach(id => $(id) && observer.observe($(id)));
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
        onReading: () => { renderReadingList(); renderStats(); }
    });

    Dialogs.init({
        onFavorite: concept => toggleFavorite(concept.id),
        onReflect: reflectOn,
        onAuthor: id => Explorer.showAuthor(id),
        onSchool: id => Explorer.showSchool(id)
    });

    $('reading-list').addEventListener('click', e => {
        const mark = e.target.closest('[data-reading]');
        if (mark) { ReadingList.cycle(mark.dataset.reading); renderReadingList(); renderStats(); Explorer.rerender(); }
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
        Dialogs.rerender();
    });

    watchSections();
    watchScroll();
    updateStreak();
    App.concepts.init();
    App.paradoxes.init();
    setFeatured(conceptOfTheDay());
    renderReadingList();
    renderJournal();
    renderStats();
}

document.addEventListener('DOMContentLoaded', init);
