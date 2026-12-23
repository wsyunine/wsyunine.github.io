(() => {
    const ORDER = ['light', 'dark', 'auto'];
    const rootPath = () => (document.body && document.body.getAttribute('data-config-root')) || '/';
    const mql = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : { matches: false, addEventListener: () => {} };

    function readCookie(key, fallback) {
        const parts = document.cookie ? document.cookie.split('; ') : [];
        for (const row of parts) {
            if (row.startsWith(key + '=')) return row.slice(key.length + 1);
        }
        return fallback;
    }

    function writeCookie(key, value) {
        document.cookie = `${key}=${value}; path=${rootPath()}; max-age=31536000; SameSite=Lax`;
    }

    function computeEffective(mode) {
        if (mode === 'auto') return mql.matches ? 'dark' : 'light';
        return mode === 'dark' ? 'dark' : 'light';
    }

    function normalizeMode(value) {
        return ORDER.includes(value) ? value : 'auto';
    }

    function apply(mode, emit = true) {
        const normalized = normalizeMode(mode);
        const effective = computeEffective(normalized);
        if (document.body) {
            document.body.setAttribute('data-color-scheme', normalized);
            document.body.setAttribute('data-current-color-scheme', effective);
        }
        if (emit) {
            window.dispatchEvent(new CustomEvent('blog:theme-change', {
                detail: { mode: normalized, effective },
            }));
        }
        return normalized;
    }

    const BlogTheme = {
        get() {
            const raw = readCookie('color-scheme', '');
            if (ORDER.includes(raw)) return raw;
            const attr = document.body ? document.body.getAttribute('data-color-scheme') : 'auto';
            return normalizeMode(attr);
        },
        getEffective() {
            return computeEffective(this.get());
        },
        set(mode) {
            const normalized = normalizeMode(mode);
            writeCookie('color-scheme', normalized);
            return apply(normalized, true);
        },
        cycle() {
            const curr = this.get();
            const next = ORDER[(ORDER.indexOf(curr) + 1) % ORDER.length];
            return this.set(next);
        },
    };

    window.BlogTheme = BlogTheme;

    // Apply immediately once DOM body is available
    const init = () => apply(BlogTheme.get(), true);
    if (document.body) {
        init();
    } else {
        document.addEventListener('DOMContentLoaded', init);
    }

    mql.addEventListener('change', () => {
        if (BlogTheme.get() === 'auto') {
            apply('auto', true);
        }
    });
})();
