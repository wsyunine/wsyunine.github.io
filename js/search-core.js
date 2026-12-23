(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.BlogSearchCore = factory();
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function stripMarkdownNoise(text) {
        return String(text ?? '')
            .replace(/```[\s\S]*?```/g, ' ')
            .replace(/`([^`]+)`/g, '$1')
            .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
            .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
            .replace(/^#{1,6}\s+/gm, '')
            .replace(/^\s*>\s?/gm, '')
            .replace(/[*_~]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function highlightPlain(rawText, query) {
        const text = String(rawText ?? '');
        const q = String(query ?? '');
        if (!q) return escapeHtml(text);

        const lowerText = text.toLowerCase();
        const lowerQ = q.toLowerCase();
        let out = '';
        let pos = 0;
        let idx = lowerText.indexOf(lowerQ, pos);
        while (idx !== -1) {
            out += escapeHtml(text.slice(pos, idx));
            out += '<mark>' + escapeHtml(text.slice(idx, idx + q.length)) + '</mark>';
            pos = idx + q.length;
            idx = lowerText.indexOf(lowerQ, pos);
        }
        out += escapeHtml(text.slice(pos));
        return out;
    }

    function makeSnippet(rawContent, query) {
        const clean = stripMarkdownNoise(rawContent);
        if (!clean) return '';
        const lowerClean = clean.toLowerCase();
        const lowerQ = query.toLowerCase();
        const idx = lowerClean.indexOf(lowerQ);
        if (idx === -1) {
            const head = clean.slice(0, 96);
            return escapeHtml(head) + (clean.length > 96 ? '…' : '');
        }
        const start = Math.max(0, idx - 32);
        const end = Math.min(clean.length, idx + query.length + 64);
        const slice = clean.slice(start, end);
        return (start > 0 ? '…' : '') + highlightPlain(slice, query) + (end < clean.length ? '…' : '');
    }

    function searchPosts(index, rawQuery, limit = 12) {
        const query = String(rawQuery ?? '').trim();
        if (!query || !Array.isArray(index)) return [];
        const qLower = query.toLowerCase();

        const scored = [];
        for (const item of index) {
            if (!item || typeof item !== 'object') continue;
            const title = String(item.title ?? '');
            const content = String(item.content ?? '');
            const categories = Array.isArray(item.categories) ? item.categories : [];
            const tags = Array.isArray(item.tags) ? item.tags : [];

            const titleIdx = title.toLowerCase().indexOf(qLower);
            const catMatch = categories.some((c) => String(c).toLowerCase().includes(qLower));
            const tagMatch = tags.some((t) => String(t).toLowerCase().includes(qLower));
            const bodyIdx = content.toLowerCase().indexOf(qLower);

            if (titleIdx === -1 && !catMatch && !tagMatch && bodyIdx === -1) continue;

            let score = 0;
            if (titleIdx === 0) score += 100;
            else if (titleIdx !== -1) score += 60;
            if (tagMatch) score += 20;
            if (catMatch) score += 15;
            if (bodyIdx !== -1) score += 10;

            scored.push({
                score,
                title,
                titleHtml: highlightPlain(title, query),
                snippetHtml: makeSnippet(content, query),
                url: String(item.url ?? '#'),
                categories: categories.map((c) => String(c)),
                tags: tags.map((t) => String(t)),
            });
        }

        scored.sort((a, b) => b.score - a.score);
        return scored.slice(0, limit).map(({ score, ...rest }) => rest);
    }

    return { escapeHtml, highlightPlain, searchPosts };
});
