(() => {
    let searchIndex = null;
    const searchForm = document.getElementById('search-form');
    const searchBox = document.getElementById('searchbox');
    const searchResults = document.getElementById('search-results');
    if (!searchForm || !searchBox || !searchResults || !window.BlogSearchCore) return;

    searchBox.select();

    const getSearchUrl = () => {
        const root = document.body.getAttribute('data-config-root') || '/';
        const path = document.body.getAttribute('data-search-path') || 'search.json';
        return root + path.replace(/^\//, '');
    };

    const doSearch = (keyword) => {
        const results = window.BlogSearchCore.searchPosts(searchIndex || [], keyword, 50);
        searchResults.innerHTML = '';

        if (!results.length) {
            const el = document.createElement('div');
            el.className = 'no-results';
            el.textContent = keyword.trim() ? '未找到匹配的文章。' : '请输入关键词搜索。';
            searchResults.appendChild(el);
            return;
        }

        const upper = document.body.getAttribute('data-uppercase-categories') === 'true';
        for (const item of results) {
            const el = document.createElement('article');
            el.className = 'post-list-item';
            const catsHtml = item.categories && item.categories.length
                ? `<div class="categories${upper ? ' text-uppercase' : ''}">${item.categories.map((c) => `<span>${window.BlogSearchCore.escapeHtml(c)}</span>`).join('')}</div>`
                : '';
            el.innerHTML = `<a href="${window.BlogSearchCore.escapeHtml(item.url)}">
                <div class="content">
                    ${catsHtml}
                    <div class="title">${item.titleHtml}</div>
                    ${item.snippetHtml ? `<div class="excerpt" style="margin-top:8px;color:var(--grey);font-size:14px;">${item.snippetHtml}</div>` : ''}
                </div>
            </a>`;
            searchResults.appendChild(el);
        }
    };

    const run = () => {
        if (searchIndex) {
            doSearch(searchBox.value);
            return;
        }
        fetch(getSearchUrl())
            .then((res) => res.json())
            .then((data) => {
                searchIndex = data;
                doSearch(searchBox.value);
            })
            .catch(() => {
                searchIndex = [];
                doSearch(searchBox.value);
            });
    };

    searchForm.addEventListener('submit', (ev) => {
        ev.preventDefault();
        run();
    });
    searchBox.addEventListener('input', () => {
        if (searchIndex) doSearch(searchBox.value);
    });
})();
