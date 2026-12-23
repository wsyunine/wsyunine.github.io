(() => {
    const overlay = document.getElementById('spotlight-overlay');
    const input = document.getElementById('spotlight-input');
    const resultsEl = document.getElementById('spotlight-results');
    const countEl = document.getElementById('spotlight-count');
    const escBtn = overlay ? overlay.querySelector('.spotlight-esc-btn') : null;
    if (!overlay || !input || !resultsEl || !window.BlogSearchCore) return;

    let searchIndex = null;
    let loading = false;
    let selectedIdx = 0;
    let currentItems = [];
    let lastFocused = null;

    const getSearchUrl = () => {
        const root = document.body.getAttribute('data-config-root') || '/';
        const path = document.body.getAttribute('data-search-path') || 'search.json';
        return root + path.replace(/^\//, '');
    };

    async function ensureIndex() {
        if (searchIndex || loading) return;
        loading = true;
        try {
            const res = await fetch(getSearchUrl());
            searchIndex = await res.json();
        } catch (err) {
            console.error('[spotlight] Failed to load search index', err);
            searchIndex = [];
        } finally {
            loading = false;
        }
        render(input.value);
    }

    function updateSelection() {
        const links = resultsEl.querySelectorAll('.spotlight-item');
        links.forEach((el, i) => {
            el.classList.toggle('is-selected', i === selectedIdx);
            if (i === selectedIdx) {
                el.scrollIntoView({ block: 'nearest' });
            }
        });
    }

    function render(rawQuery) {
        const query = String(rawQuery || '').trim();
        if (!query) {
            currentItems = [];
            selectedIdx = 0;
            resultsEl.innerHTML = '<div class="spotlight-empty">输入关键词搜索文章标题、分类、标签或正文…</div>';
            if (countEl) countEl.textContent = searchIndex ? `共 ${searchIndex.length} 篇文章` : '';
            return;
        }
        if (!searchIndex) {
            resultsEl.innerHTML = '<div class="spotlight-empty">正在加载搜索索引…</div>';
            return;
        }

        currentItems = window.BlogSearchCore.searchPosts(searchIndex, query, 15);
        selectedIdx = 0;

        if (!currentItems.length) {
            resultsEl.innerHTML = '<div class="spotlight-empty">没有找到匹配的文章</div>';
            if (countEl) countEl.textContent = '0 条结果';
            return;
        }

        if (countEl) countEl.textContent = `找到 ${currentItems.length} 条结果`;
        resultsEl.innerHTML = currentItems
            .map((item, i) => {
                const cat = item.categories && item.categories[0]
                    ? `<span class="spotlight-item-cat">${window.BlogSearchCore.escapeHtml(item.categories[0])}</span>`
                    : '';
                const safeHref = window.BlogSearchCore.escapeHtml(item.url);
                return `<a class="spotlight-item${i === 0 ? ' is-selected' : ''}" href="${safeHref}" data-idx="${i}">
                    <div class="spotlight-item-top">
                        <span class="spotlight-item-title">${item.titleHtml}</span>
                        ${cat}
                    </div>
                    ${item.snippetHtml ? `<div class="spotlight-item-snippet">${item.snippetHtml}</div>` : ''}
                </a>`;
            })
            .join('');

        resultsEl.querySelectorAll('.spotlight-item').forEach((el) => {
            el.addEventListener('mouseenter', () => {
                selectedIdx = Number(el.getAttribute('data-idx') || 0);
                updateSelection();
            });
        });
    }

    function open() {
        lastFocused = document.activeElement;
        overlay.classList.add('is-open');
        overlay.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        render(input.value);
        ensureIndex();
        setTimeout(() => {
            input.focus();
            input.select();
        }, 20);
    }

    function close() {
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = '';
        if (lastFocused && typeof lastFocused.focus === 'function') {
            lastFocused.focus();
        }
    }

    window.BlogSpotlight = { open, close };

    input.addEventListener('input', () => render(input.value));

    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (currentItems.length) {
                selectedIdx = (selectedIdx + 1) % currentItems.length;
                updateSelection();
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (currentItems.length) {
                selectedIdx = (selectedIdx - 1 + currentItems.length) % currentItems.length;
                updateSelection();
            }
        } else if (e.key === 'Enter') {
            if (currentItems[selectedIdx]) {
                e.preventDefault();
                window.location.href = currentItems[selectedIdx].url;
            }
        }
    });

    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) close();
    });

    if (escBtn) escBtn.addEventListener('click', close);

    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (overlay.classList.contains('is-open')) close();
            else open();
        } else if (e.key === 'Escape' && overlay.classList.contains('is-open')) {
            e.preventDefault();
            close();
        }
    });
})();
