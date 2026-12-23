(() => {
    // 1. Mini-map lazy reveal animation via IntersectionObserver
    const miniCard = document.getElementById('sidebar-minimap-card');
    if (miniCard && window.innerWidth >= 1280 && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) {
                    miniCard.classList.add('is-inview');
                }
            }
        }, { threshold: 0.2 });
        io.observe(miniCard);
    } else if (miniCard && window.innerWidth >= 1280) {
        miniCard.classList.add('is-inview');
    }

    // 2. Pandoc-safe TOC extraction & scrollspy + reading progress ring
    const postEl = document.querySelector('article.post');
    const contentEl = postEl ? postEl.querySelector('.content') : null;
    if (!postEl || !contentEl || !window.BlogTocCore) return;

    const tocEnabled = document.body.getAttribute('data-toc') === 'true';
    const maxDepth = parseInt(document.body.getAttribute('data-toc-max-depth') || '3', 10);

    const headingNodes = Array.from(contentEl.querySelectorAll('h1, h2, h3, h4, h5, h6'));
    const items = tocEnabled ? window.BlogTocCore.extractHeadings(headingNodes, maxDepth) : [];

    // Populate sidebar TOC (>=1280px)
    const sidebarCard = document.getElementById('sidebar-toc-card');
    const sidebarList = document.getElementById('sidebar-toc-list');
    let sidebarLinks = [];
    if (sidebarCard && sidebarList && items.length > 0) {
        sidebarCard.hidden = false;
        sidebarList.innerHTML = '';
        for (const item of items) {
            const a = document.createElement('a');
            a.className = `sidebar-toc-link level-${item.level}`;
            a.href = item.href;
            a.textContent = item.text;
            a.dataset.targetId = item.id;
            sidebarList.appendChild(a);
            sidebarLinks.push(a);
        }
    }

    // Populate inline TOC (<1280px fallback)
    const inlineWrap = postEl.querySelector('.post-toc-inline');
    if (inlineWrap && items.length > 0) {
        const tocDiv = document.createElement('div');
        tocDiv.className = 'toc';
        for (const item of items) {
            const p = document.createElement('p');
            const a = document.createElement('a');
            a.href = item.href;
            a.textContent = item.text;
            p.appendChild(a);
            tocDiv.appendChild(p);
        }
        inlineWrap.appendChild(tocDiv);
        const div = document.createElement('div');
        div.className = 'divider';
        inlineWrap.appendChild(div);
    }

    // Reading progress ring & active heading scrollspy
    const ringCircle = document.getElementById('reading-progress-circle');
    const ringText = document.getElementById('reading-progress-text');
    const circumference = 2 * Math.PI * 20;

    function updateScrollState() {
        const rect = contentEl.getBoundingClientRect();
        const total = Math.max(1, contentEl.offsetHeight - window.innerHeight * 0.65);
        const passed = Math.max(0, Math.min(total, -rect.top + window.innerHeight * 0.15));
        const pct = Math.round((passed / total) * 100);

        if (ringCircle) {
            ringCircle.style.strokeDashoffset = String(circumference * (1 - pct / 100));
        }
        if (ringText) {
            ringText.textContent = `${pct}%`;
        }

        if (sidebarLinks.length) {
            let activeId = items[0].id;
            for (const item of items) {
                const target = document.getElementById(item.id);
                if (target && target.getBoundingClientRect().top <= 140) {
                    activeId = item.id;
                }
            }
            for (const link of sidebarLinks) {
                link.classList.toggle('is-active', link.dataset.targetId === activeId);
            }
        }
    }

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', updateScrollState, { passive: true });
})();
