/** Feature · tema claro/oscuro */
const Theme = {
    init() {
        this.apply(Store.getRaw(STORE_KEYS.theme, 'light'));
    },
    apply(theme) {
        document.documentElement.setAttribute('data-theme', theme);
    },
    toggle() {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        Store.setRaw(STORE_KEYS.theme, next);
        this.apply(next);
    }
};
