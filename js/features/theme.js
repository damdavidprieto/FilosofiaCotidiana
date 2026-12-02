/**
 * Feature · tema (claro/oscuro) y paleta de color
 *
 * La paleta y el tema son independientes: cada paleta tiene versión clara y oscura
 * (tokens en css/style.css, bloque «V6 · paletas»). Ambos se guardan en este navegador.
 */
const Theme = {
    PALETTES: ['pergamino', 'marmol', 'tinta', 'salvia'],
    DEFAULT_PALETTE: 'pergamino',
    KEY_PALETTE: 'philosophy-palette',

    init() {
        this.apply(Store.getRaw(STORE_KEYS.theme, 'light'));
        const saved = Store.getRaw(this.KEY_PALETTE, this.DEFAULT_PALETTE);
        this.setPalette(this.PALETTES.includes(saved) ? saved : this.DEFAULT_PALETTE, { save: false });

        // Cerrar el menú de paletas al pulsar fuera o con Esc
        document.addEventListener('click', e => {
            if (!e.target.closest('.palette-picker')) this.closeMenu();
        });
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') this.closeMenu();
        });
    },
    apply(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        this._syncMeta();
    },
    toggle() {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        Store.setRaw(STORE_KEYS.theme, next);
        this.apply(next);
    },
    setPalette(name, { save = true } = {}) {
        if (!this.PALETTES.includes(name)) return;
        document.documentElement.setAttribute('data-palette', name);
        document.querySelectorAll('.palette-option').forEach(btn => {
            btn.setAttribute('aria-checked', btn.dataset.palette === name);
        });
        if (save) Store.setRaw(this.KEY_PALETTE, name);
        this._syncMeta();
    },
    toggleMenu() {
        const menu = document.querySelector('.palette-menu');
        const btn = document.querySelector('.palette-btn');
        if (!menu) return;
        menu.hidden = !menu.hidden;
        btn.setAttribute('aria-expanded', !menu.hidden);
        if (!menu.hidden) menu.querySelector('[aria-checked="true"]')?.focus();
    },
    closeMenu() {
        const menu = document.querySelector('.palette-menu');
        if (menu && !menu.hidden) {
            menu.hidden = true;
            document.querySelector('.palette-btn')?.setAttribute('aria-expanded', 'false');
        }
    },
    /** La barra del navegador móvil toma el color de fondo de la paleta activa. */
    _syncMeta() {
        if (this._metaPending) return;
        this._metaPending = true;
        requestAnimationFrame(() => {
            this._metaPending = false;
            this._writeMeta();
        });
    },
    _writeMeta() {
        const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg-primary').trim();
        if (!bg) return;
        let meta = document.querySelector('meta[name="theme-color"]');
        if (!meta) {
            meta = document.createElement('meta');
            meta.name = 'theme-color';
            document.head.appendChild(meta);
        }
        meta.content = bg;
    }
};
