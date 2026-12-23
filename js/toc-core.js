(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.BlogTocCore = factory();
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    function slugifyHeading(text, usedIds) {
        const base = String(text || '')
            .trim()
            .toLowerCase()
            .replace(/[\s]+/g, '-')
            .replace(/[^\u4e00-\u9fffa-z0-9-_]/g, '') || 'section';
        let id = base;
        let idx = 2;
        while (usedIds.has(id)) {
            id = `${base}-${idx++}`;
        }
        usedIds.add(id);
        return id;
    }

    function cleanHeadingText(rawText) {
        return String(rawText || '')
            .replace(/^#\s*/, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    /**
     * Pure heading extractor supporting:
     * - Pandoc headings: `<h2 id="序">序</h2>` (no `.headerlink`)
     * - Hexo/Marked headings: `<h2 id="foo"><a class="headerlink" href="#foo"></a>Foo</h2>`
     * - Headings without id: auto-assigns deterministic unique id via slugifyHeading
     *
     * Each item in `headingsList` may be a DOM Element or a lightweight object:
     * `{ tagName, id, textContent, headerLinkHref?, setId?(id) }`
     */
    function extractHeadings(headingsList, maxDepth = 3) {
        const limit = Math.max(1, Math.min(6, Number(maxDepth) || 3));
        const usedIds = new Set();
        const items = [];

        for (const el of headingsList || []) {
            if (!el) continue;
            const tag = String(el.tagName || '').toUpperCase();
            const m = tag.match(/^H([1-6])$/);
            if (!m) continue;
            const level = Number(m[1]);
            if (level > limit) continue;

            // Remove leading/inline headerlink text if present
            let rawText = '';
            let headerHref = el.headerLinkHref || '';
            if (typeof el.querySelector === 'function') {
                const clone = el.cloneNode(true);
                const hl = clone.querySelector('.headerlink');
                if (hl) {
                    headerHref = headerHref || hl.getAttribute('href') || '';
                    hl.remove();
                }
                rawText = clone.textContent || '';
            } else {
                rawText = el.textContent || '';
            }

            const text = cleanHeadingText(rawText);
            if (!text) continue;

            let id = String(el.id || '').trim();
            if (!id && headerHref && headerHref.startsWith('#')) {
                id = decodeURIComponent(headerHref.slice(1));
            }
            if (!id) {
                id = slugifyHeading(text, usedIds);
                if (typeof el.setId === 'function') el.setId(id);
                else if (typeof el.setAttribute === 'function') el.setAttribute('id', id);
                else el.id = id;
            } else {
                usedIds.add(id);
            }

            items.push({
                id,
                href: `#${id}`,
                text,
                level,
            });
        }

        return items;
    }

    return { extractHeadings, slugifyHeading };
});
