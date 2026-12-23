(() => {
    // Rainbow banner (preserved from Cupertino 1.x)
    const navEl = document.getElementById('theme-nav');
    if (navEl && document.body.attributes['data-rainbow-banner']) {
        let shown = false;
        const shownMode = document.body.attributes['data-rainbow-banner-shown']?.value;
        switch (shownMode) {
            case 'always':
                shown = true;
                break;
            case 'auto':
                shown = new Date().getMonth() + 1 === parseInt(document.body.attributes['data-rainbow-banner-month']?.value || '6', 10);
                break;
            default:
                break;
        }
        if (shown) {
            const banner = document.createElement('div');
            banner.style.setProperty('--gradient', `linear-gradient(90deg, ${document.body.attributes['data-rainbow-banner-colors'].value})`);
            banner.classList.add('rainbow-banner');
            navEl.after(banner);
        }
    }

    // Back-to-top button
    const backBtn = document.getElementById('back-to-top');
    if (backBtn) {
        const toggleBackBtn = () => {
            const visible = window.scrollY > Math.max(window.innerHeight * 0.7, 420);
            backBtn.classList.toggle('is-visible', visible);
        };
        toggleBackBtn();
        window.addEventListener('scroll', toggleBackBtn, { passive: true });
        backBtn.addEventListener('click', () => {
            if (window.__blogLenis && typeof window.__blogLenis.scrollTo === 'function') {
                window.__blogLenis.scrollTo(0, { duration: 0.9 });
            } else {
                const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
            }
        });
    }

    // Sync footer iOS segmented control with window.BlogTheme
    const toggleEl = document.getElementById('theme-color-scheme-toggle');
    if (toggleEl && window.BlogTheme) {
        const ORDER = ['light', 'auto', 'dark'];
        const inputs = Array.from(toggleEl.querySelectorAll('input[type="radio"]'));
        const thumb = toggleEl.querySelector('.segment-thumb');

        const syncUI = (mode) => {
            const idx = Math.max(0, ORDER.indexOf(mode));
            if (thumb) {
                thumb.style.transform = `translateX(${idx * 100}%)`;
            }
            for (const input of inputs) {
                input.checked = input.value === mode;
            }
        };

        syncUI(window.BlogTheme.get());

        for (const input of inputs) {
            input.addEventListener('change', (ev) => {
                if (ev.target.checked) {
                    window.BlogTheme.set(ev.target.value);
                }
            });
        }

        window.addEventListener('blog:theme-change', (ev) => {
            if (ev.detail && ev.detail.mode) {
                syncUI(ev.detail.mode);
            }
        });
    }
})();
