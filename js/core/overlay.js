/**
 * Core · capas (diálogos) con historial del navegador
 *
 * Cada capa abierta (detalle de concepto o paradoja, juego, test) tiene una URL propia
 * (#/concepto/<id>, #/paradoja/<id>, #/jugar, #/test, #/test/<corriente>):
 *   - el botón «atrás» del móvil cierra la capa en lugar de salir de la web;
 *   - los enlaces se pueden compartir y abren la capa directamente.
 *
 * Solo hay una capa activa a la vez. Cerrarla con ✕, Esc o pulsando fuera deshace la
 * entrada del historial con history.back(), que es asíncrono: cualquier cambio de URL
 * que llegue mientras tanto (abrir otra capa, elegir un autor…) espera a que termine
 * (`whenSettled`); si no, el «atrás» caería en la entrada equivocada y reabriría la capa.
 */
const Overlay = (() => {
    const PATTERN = /^#\/(concepto|paradoja|jugar|test)(\/[\w-]+)?$/;
    let active = null;           // { dialog, pushed, silent }
    let backPending = false;     // se pidió history.back() y aún no ha llegado popstate
    let afterBack = [];          // cambios de URL en espera de ese popstate
    let safety = null;

    /** Marca que viene un «atrás»; si el navegador no lo confirmara, no se bloquea nada. */
    function expectBack() {
        backPending = true;
        clearTimeout(safety);
        safety = setTimeout(settle, 1000);
    }

    function settle() {
        backPending = false;
        clearTimeout(safety);
        const pending = afterBack;
        afterBack = [];
        pending.forEach(fn => fn());
    }

    function goBack() {
        expectBack();
        history.back();
    }

    /** Deshace la entrada del historial de una capa que se ha cerrado. */
    function finish(entry) {
        if (entry.silent) return;                       // cerrada por «atrás» o al cambiar de capa
        if (entry.pushed) goBack();
        else history.replaceState(null, '', location.pathname + location.search);
    }

    /**
     * El evento «close» del diálogo es asíncrono. Si algo cambia la URL entre el cierre
     * (Esc, ✕) y ese evento, primero se resuelve el cierre pendiente.
     */
    function resolvePending() {
        if (active && !active.dialog.open) {
            const entry = active;
            active = null;
            finish(entry);
        }
    }

    /** Ejecuta `fn` ya, o en cuanto termine el «atrás» en curso. */
    function whenSettled(fn) {
        resolvePending();
        if (backPending) afterBack.push(fn);
        else fn();
    }

    function show(dialog) {
        if (dialog.open) return;
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
    }

    function onDialogClose(e) {
        const dialog = e.target;
        if (dialog.open || !active || active.dialog !== dialog) return;   // ya resuelto o reabierto
        const entry = active;
        active = null;
        finish(entry);
    }

    window.addEventListener('popstate', () => {
        if (active && !active.dialog.open) {
            // Cerrada y con su «close» aún en cola: la navegación del usuario ya manda
            active.silent = true;
            active = null;
        } else if (active && !PATTERN.test(location.hash)) {
            active.silent = true;
            active.dialog.close();
        }
        settle();
    });

    return {
        matches: hash => PATTERN.test(hash),
        get active() { return active && active.dialog.open ? active.dialog : null; },
        whenSettled,

        /**
         * Abre `dialog` con la URL `hash`.
         * fromUrl: la capa se abre desde un enlace directo (no hay entrada propia que deshacer).
         */
        open(dialog, hash, { fromUrl = false } = {}) {
            if (!dialog.dataset.overlayBound) {
                dialog.addEventListener('close', onDialogClose);
                dialog.dataset.overlayBound = '1';
            }
            resolvePending();
            if (active && active.dialog === dialog) {          // misma capa: solo cambia la URL
                history.replaceState({ overlay: true }, '', hash);
                return;
            }
            let pushed = !fromUrl;
            if (active) {                                       // cambio de capa: se reutiliza la entrada
                pushed = active.pushed;
                active.silent = true;
                const previous = active.dialog;
                active = null;
                previous.close();
                history.replaceState({ overlay: true }, '', hash);
            } else if (fromUrl) {
                history.replaceState({ overlay: true }, '', hash);
            } else {
                whenSettled(() => history.pushState({ overlay: true }, '', hash));
            }
            active = { dialog, pushed, silent: false };
            show(dialog);
        },

        /**
         * Sustituye el contenido (.dialog-body) de un diálogo sin tocar lo demás que haya
         * dentro (p. ej. un aviso de logro que se está mostrando).
         */
        render(dialog, html) {
            dialog.querySelector(':scope > .dialog-body')?.remove();
            dialog.insertAdjacentHTML('afterbegin', html);
            return dialog.firstElementChild;
        },

        /** Actualiza la URL de la capa activa (p. ej. al pasar al concepto siguiente). */
        update(hash) {
            if (active && active.dialog.open) history.replaceState({ overlay: true }, '', hash);
        },

        /** Cierra la capa activa y ejecuta `fn` cuando el historial ya está restaurado. */
        closeThen(fn) {
            resolvePending();
            if (active) {
                const entry = active;
                active = null;
                entry.dialog.close();                        // su «close» llegará ya resuelto
                finish(entry);
            }
            whenSettled(() => fn?.());
        }
    };
})();
