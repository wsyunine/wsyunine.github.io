(() => {
    const navEl = document.getElementById('theme-nav');
    if (!navEl) return;

    const linksWrap = navEl.querySelector('.nav-links');
    const pill = navEl.querySelector('.nav-active-pill');
    const moreWrap = navEl.querySelector('.nav-more-wrap');
    const moreBtn = navEl.querySelector('.nav-more-btn');
    const mobileToggle = navEl.querySelector('.nav-mobile-toggle');
    const mobileOverlay = document.getElementById('nav-mobile-overlay');
    const themeBtn = document.getElementById('nav-theme-btn');
    const mobileThemeBtn = document.getElementById('nav-mobile-theme-btn');
    const searchBtn = document.getElementById('nav-search-btn');
    const mobileSearchBtn = document.getElementById('nav-mobile-search-btn');

    const normalizePath = (p) => {
        if (!p) return '/';
        let out = p.replace(/index\.html$/, '');
        if (!out.startsWith('/')) out = '/' + out;
        if (out.length > 1 && out.endsWith('/')) out = out.slice(0, -1);
        return out || '/';
    };

    const currentPath = normalizePath(window.location.pathname);

    function isActiveUrl(href) {
        const target = normalizePath(href);
        if (target === '/') {
            return currentPath === '/' || currentPath.startsWith('/page/');
        }
        return currentPath === target || currentPath.startsWith(target + '/');
    }

    // Highlight active link + position sliding glass pill
    let activeEl = null;
    navEl.querySelectorAll('.nav-link').forEach((a) => {
        if (isActiveUrl(a.getAttribute('href'))) {
            a.classList.add('is-active');
            activeEl = a;
        }
    });

    navEl.querySelectorAll('.nav-more-item').forEach((a) => {
        if (isActiveUrl(a.getAttribute('href'))) {
            a.classList.add('is-active');
            if (!activeEl && moreBtn) {
                moreBtn.classList.add('is-active');
                activeEl = moreBtn;
            }
        }
    });

    if (mobileOverlay) {
        mobileOverlay.querySelectorAll('a[href]').forEach((a) => {
            if (isActiveUrl(a.getAttribute('href'))) {
                a.classList.add('is-active');
            }
        });
    }

    function positionPill(target) {
        if (!pill || !linksWrap || !target) return;
        const wrapRect = linksWrap.getBoundingClientRect();
        const rect = target.getBoundingClientRect();
        if (rect.width === 0) return;
        pill.style.width = `${rect.width}px`;
        pill.style.transform = `translateX(${rect.left - wrapRect.left}px)`;
        pill.classList.add('is-ready');
    }

    const refreshPill = () => positionPill(activeEl);
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(refreshPill);
    }
    requestAnimationFrame(refreshPill);
    window.addEventListener('resize', refreshPill);

    // Subtle hover preview for sliding pill
    if (linksWrap) {
        linksWrap.querySelectorAll('.nav-link, .nav-more-btn').forEach((item) => {
            item.addEventListener('mouseenter', () => positionPill(item));
        });
        linksWrap.addEventListener('mouseleave', () => {
            if (activeEl) positionPill(activeEl);
            else if (pill) pill.classList.remove('is-ready');
        });
    }

    // Scroll state: shrink capsule slightly
    const onScroll = () => {
        navEl.classList.toggle('scrolled', window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    // More dropdown
    if (moreWrap && moreBtn) {
        const closeMore = () => {
            moreWrap.classList.remove('is-open');
            moreBtn.setAttribute('aria-expanded', 'false');
        };
        moreBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = moreWrap.classList.toggle('is-open');
            moreBtn.setAttribute('aria-expanded', String(open));
        });
        document.addEventListener('click', (e) => {
            if (!moreWrap.contains(e.target)) closeMore();
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeMore();
        });
    }

    // Mobile full-screen glass panel
    function setMobileOpen(open) {
        navEl.classList.toggle('mobile-open', open);
        if (mobileOverlay) {
            mobileOverlay.classList.toggle('is-open', open);
            mobileOverlay.setAttribute('aria-hidden', String(!open));
        }
        if (mobileToggle) {
            mobileToggle.setAttribute('aria-expanded', String(open));
        }
        document.body.style.overflow = open ? 'hidden' : '';
    }

    if (mobileToggle && mobileOverlay) {
        mobileToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            setMobileOpen(!mobileOverlay.classList.contains('is-open'));
        });
        mobileOverlay.querySelectorAll('a').forEach((a) => {
            a.addEventListener('click', () => setMobileOpen(false));
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 600 && mobileOverlay.classList.contains('is-open')) {
                setMobileOpen(false);
            }
        });
    }

    // Theme cycle buttons
    const handleCycle = () => {
        if (window.BlogTheme) window.BlogTheme.cycle();
    };
    const updateThemeLabel = (mode) => {
        const labels = { light: '浅色模式', dark: '深色模式', auto: '跟随系统' };
        const txt = labels[mode] || '切换主题';
        if (themeBtn) themeBtn.setAttribute('title', `当前：${txt}（点击切换）`);
        if (mobileThemeBtn) {
            const span = mobileThemeBtn.querySelector('.nav-mobile-theme-label');
            if (span) span.textContent = txt;
        }
    };
    if (themeBtn) themeBtn.addEventListener('click', handleCycle);
    if (mobileThemeBtn) mobileThemeBtn.addEventListener('click', handleCycle);
    if (window.BlogTheme) updateThemeLabel(window.BlogTheme.get());
    window.addEventListener('blog:theme-change', (ev) => {
        if (ev.detail && ev.detail.mode) updateThemeLabel(ev.detail.mode);
    });

    // Search buttons trigger Spotlight modal
    const openSearch = () => {
        setMobileOpen(false);
        if (window.BlogSpotlight && typeof window.BlogSpotlight.open === 'function') {
            window.BlogSpotlight.open();
        } else {
            window.location.href = (document.body.getAttribute('data-config-root') || '/') + 'search/';
        }
    };
    if (searchBtn) searchBtn.addEventListener('click', openSearch);
    if (mobileSearchBtn) mobileSearchBtn.addEventListener('click', openSearch);
})();
