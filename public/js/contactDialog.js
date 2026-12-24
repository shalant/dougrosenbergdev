// Opens/closes the shared <dialog id="contactDialog"> that ContactDialog.astro
// mounts once inside Header.astro (present on every page Header renders on).
// Delegated on document, same pattern as DrNav, so any current or future
// element carrying data-contact-trigger works without a matching per-element
// listener - including the webdesign hero's own "get in touch" button.
window.DrContactDialog = (function () {
    let initialized = false;
    let pressedOutside = false;

    function outside(dialog, e) {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    }

    function init() {
        if (initialized) return;
        initialized = true;

        document.addEventListener('click', (e) => {
            const trigger = e.target.closest('[data-contact-trigger]');
            if (trigger) {
                if (typeof gtag === 'function') gtag('event', 'contact_dialog_open');
                document.getElementById('contactDialog')?.showModal();
                return;
            }
            if (e.target.closest('#closeContactDialog')) {
                document.getElementById('contactDialog')?.close();
                return;
            }
            // Click outside the panel. For a modal <dialog> the backdrop is the dialog itself, so
            // a click that lands on it (not on a child) and whose coordinates fall outside the
            // panel's box is a backdrop click. It must also have started outside (see below),
            // so dragging a text selection out of a field and releasing on the backdrop stays open.
            const dialog = document.getElementById('contactDialog');
            if (dialog && dialog.open && e.target === dialog && outside(dialog, e) && pressedOutside) {
                dialog.close();
            }
        });

        document.addEventListener('pointerdown', (e) => {
            const dialog = document.getElementById('contactDialog');
            pressedOutside = !!dialog && e.target === dialog && outside(dialog, e);
        });
    }

    return { init };
})();
