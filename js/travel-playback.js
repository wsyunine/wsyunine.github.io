(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.BlogTravelPlayback = factory();
    }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    /**
     * Slice full travel dataset up to `stepIndex` (inclusive) for `viewMode` ('world' | 'china').
     * Overseas visits still count in `stats` during China-view playback per spec,
     * while `visibleCities` filters to domestic entries in China view.
     */
    function sliceTravelState(data, stepIndex, viewMode = 'world') {
        const timeline = Array.isArray(data?.timeline) ? data.timeline : [];
        const cities = Array.isArray(data?.cities) ? data.cities : [];
        const cityLookup = new Map(cities.map((c) => [c.city, c]));

        const isFull = stepIndex === null || stepIndex === undefined || stepIndex >= timeline.length - 1;
        const clampedIdx = timeline.length === 0
            ? -1
            : isFull
                ? timeline.length - 1
                : Math.max(0, Number(stepIndex));

        const activeEvents = clampedIdx >= 0 ? timeline.slice(0, clampedIdx + 1) : [];

        const provinceCounts = {};
        const countryCounts = {};
        const cityVisitCounts = {};

        for (const ev of activeEvents) {
            if (!ev || !ev.city) continue;
            cityVisitCounts[ev.city] = (cityVisitCounts[ev.city] || 0) + 1;
            countryCounts[ev.country] = (countryCounts[ev.country] || 0) + 1;
            if (ev.country === '中国' && ev.provinceFull) {
                provinceCounts[ev.provinceFull] = (provinceCounts[ev.provinceFull] || 0) + 1;
            }
        }

        const visibleCities = [];
        for (const [cityName, count] of Object.entries(cityVisitCounts)) {
            const full = cityLookup.get(cityName);
            if (!full) continue;
            if (viewMode === 'china' && full.country !== '中国') continue;
            visibleCities.push({
                ...full,
                activeVisits: count,
                symbolSize: Math.min(26, Math.max(8, (viewMode === 'world' && full.country === '中国' ? 6 : 9) + count * 2.4 + (full.linkedPosts?.length || 0) * 1.8)),
            });
        }

        return {
            stats: {
                countries: Object.keys(countryCounts).length,
                provinces: Object.keys(provinceCounts).length,
                cities: Object.keys(cityVisitCounts).length,
                visits: activeEvents.length,
            },
            provinceCounts,
            countryCounts,
            visibleCities,
            activeEvent: clampedIdx >= 0 ? timeline[clampedIdx] : null,
            stepIndex: clampedIdx,
            isFull,
        };
    }

    return { sliceTravelState };
});
