// Pointer-following motion: the soft light on [data-spotlight] cards and the
// hero's pointer parallax (the Bauhaus layers and the portrait shift by different
// amounts as the cursor moves, so the hero reads as layers at different depths; the
// CSS decides the distances). Desktop pointers only, and nothing with reduced motion. Loaded once from BaseLayout.astro, which calls
// DrMotion.init() from its own inline <script>.
window.DrMotion = (function () {
    function spotlight() {
        document.addEventListener('pointermove', (e) => {
            const card = e.target.closest && e.target.closest('[data-spotlight]');
            if (!card) return;
            const rect = card.getBoundingClientRect();
            card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
            card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
        });
    }

    // Sets --px and --py on the hero, each -1 to 1 from the hero's centre. The layers' CSS
    // multiplies them by its own distance. Replaced a 3D tilt of the portrait (2026-12-23),
    // which bent the photo; this only translates.
    function depth() {
        const hero = document.querySelector('.hero-section');
        if (!hero) return;
        let frame = 0;

        hero.addEventListener('pointermove', (e) => {
            if (frame) return;
            frame = requestAnimationFrame(() => {
                frame = 0;
                const rect = hero.getBoundingClientRect();
                const clamp = (v) => Math.max(-1, Math.min(1, v));
                hero.style.setProperty('--px', clamp((e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)).toFixed(3));
                hero.style.setProperty('--py', clamp((e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2)).toFixed(3));
            });
        });

        hero.addEventListener('pointerleave', () => {
            cancelAnimationFrame(frame);
            frame = 0;
            hero.style.setProperty('--px', '0');
            hero.style.setProperty('--py', '0');
        });
    }

    function init() {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        spotlight();
        depth();
    }

    return { init };
})();
