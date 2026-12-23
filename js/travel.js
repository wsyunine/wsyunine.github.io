(() => {
    const stage = document.getElementById('travel-stage');
    const canvas = document.getElementById('travel-map-canvas');
    if (!stage || !canvas || typeof echarts === 'undefined' || !window.BlogTravelPlayback) return;

    const travelUrl = stage.dataset.travelJson || '/travel.json';
    const worldUrl = stage.dataset.worldJson || '/data/world.json';
    const chinaUrl = stage.dataset.chinaJson || '/data/china.json';

    const loadingEl = document.getElementById('travel-loading');
    const hintEl = document.getElementById('travel-hint');
    const switchWrap = stage.querySelector('.travel-view-switch');
    const switchBtns = Array.from(stage.querySelectorAll('.travel-switch-btn'));

    const detailCard = document.getElementById('travel-detail-card');
    const detailClose = document.getElementById('detail-close-btn');
    const detailRegion = document.getElementById('detail-region');
    const detailCity = document.getElementById('detail-city');
    const detailMeta = document.getElementById('detail-meta');
    const detailCarousel = document.getElementById('detail-carousel');
    const detailPhoto = document.getElementById('detail-photo');
    const carouselPrev = document.getElementById('carousel-prev');
    const carouselNext = document.getElementById('carousel-next');
    const carouselDots = document.getElementById('carousel-dots');
    const detailVisits = document.getElementById('detail-visits');
    const detailPostsSection = document.getElementById('detail-posts-section');
    const detailPosts = document.getElementById('detail-posts');

    const playBtn = document.getElementById('timeline-play-btn');
    const resetBtn = document.getElementById('timeline-reset-btn');
    const slider = document.getElementById('timeline-slider');
    const ticksEl = document.getElementById('timeline-ticks');
    const currentLabel = document.getElementById('timeline-current');

    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let chart = null;
    let travelData = null;
    let viewMode = 'world';
    let currentStep = null; // null = full dataset
    let playTimer = null;
    let activeCityName = null;
    let carouselPhotos = [];
    let carouselIdx = 0;

    function getThemeColors() {
        const dark = document.body.getAttribute('data-current-color-scheme') === 'dark';
        if (dark) {
            return {
                dark: true,
                landBase: '#111b36',
                landBorder: 'rgba(100, 149, 237, 0.34)',
                landHover: '#1d2d57',
                bevelDark: '#040814',
                bevelMid: '#0b1938',
                glowColor: 'rgba(56, 189, 248, 0.55)',
                litPalette: ['#0891b2', '#0ea5e9', '#6366f1', '#8b5cf6'],
                cityCore: '#7dd3fc',
                cityGlow: '#38bdf8',
                labelColor: '#f1f5f9',
                tooltipBg: 'rgba(15, 23, 42, 0.88)',
                tooltipBorder: 'rgba(148, 163, 184, 0.25)',
                tooltipText: '#f8fafc',
            };
        }
        return {
            dark: false,
            landBase: '#f1f5fb',
            landBorder: 'rgba(100, 116, 139, 0.28)',
            landHover: '#e2e9f7',
            bevelDark: 'rgba(15, 23, 42, 0.14)',
            bevelMid: 'rgba(59, 130, 246, 0.20)',
            glowColor: 'rgba(99, 102, 241, 0.32)',
            litPalette: ['#7dd3fc', '#38bdf8', '#6366f1', '#7c3aed'],
            cityCore: '#0284c7',
            cityGlow: '#6366f1',
            labelColor: '#0f172a',
            tooltipBg: 'rgba(255, 255, 255, 0.92)',
            tooltipBorder: 'rgba(15, 23, 42, 0.12)',
            tooltipText: '#0f172a',
        };
    }

    function pickLitColor(count, c) {
        if (!count || count <= 0) return c.landBase;
        if (count === 1) return c.litPalette[1];
        if (count === 2) return c.litPalette[2];
        return c.litPalette[3];
    }

    function pickHoverColor(count, c) {
        if (!count || count <= 0) return c.landHover;
        if (c.dark) {
            if (count === 1) return '#38bdf8';
            if (count === 2) return '#818cf8';
            return '#a78bfa';
        }
        if (count === 1) return '#0ea5e9';
        if (count === 2) return '#4f46e5';
        return '#6d28d9';
    }

    function animateCounter(el, target) {
        if (!el) return;
        const start = Number(el.dataset.current || 0);
        el.dataset.target = String(target);
        if (reducedMotion || start === target) {
            el.textContent = String(target);
            el.dataset.current = String(target);
            return;
        }
        const t0 = performance.now();
        const dur = 480;
        const step = (now) => {
            const p = Math.min(1, (now - t0) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            const val = Math.round(start + (target - start) * eased);
            el.textContent = String(val);
            if (p < 1) requestAnimationFrame(step);
            else el.dataset.current = String(target);
        };
        requestAnimationFrame(step);
    }

    function updateStats(stats) {
        animateCounter(document.getElementById('stat-countries'), stats.countries);
        animateCounter(document.getElementById('stat-provinces'), stats.provinces);
        animateCounter(document.getElementById('stat-cities'), stats.cities);
    }

    function buildRegionsList(counts, c) {
        const regions = [
            {
                name: '',
                silent: true,
                itemStyle: {
                    areaColor: c.dark ? 'rgba(125, 211, 252, 0.35)' : 'rgba(99, 102, 241, 0.35)',
                    borderColor: c.dark ? 'rgba(125, 211, 252, 0.6)' : 'rgba(99, 102, 241, 0.5)',
                    borderWidth: 1.0,
                },
                emphasis: { disabled: true },
            },
        ];
        for (const [name, count] of Object.entries(counts || {})) {
            if (!count) continue;
            const color = pickLitColor(count, c);
            const hoverColor = pickHoverColor(count, c);
            regions.push({
                name,
                itemStyle: {
                    areaColor: color,
                    borderColor: c.dark ? '#bae6fd' : '#6366f1',
                    borderWidth: 1.1,
                    shadowColor: c.glowColor,
                    shadowBlur: c.dark ? 16 : 9,
                },
                emphasis: {
                    itemStyle: {
                        areaColor: hoverColor,
                        borderColor: '#ffffff',
                        borderWidth: 1.5,
                        shadowColor: c.glowColor,
                        shadowBlur: c.dark ? 24 : 14,
                    },
                },
            });
        }
        return regions;
    }

    function buildWorldOption(state) {
        const c = getThemeColors();
        const cityData = state.visibleCities.map((city) => ({
            name: city.city,
            value: [city.coord[0], city.coord[1], city.activeVisits],
            symbolSize: city.symbolSize,
            cityObj: city,
        }));

        return {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'item',
                backgroundColor: c.tooltipBg,
                borderColor: c.tooltipBorder,
                borderWidth: 1,
                textStyle: { color: c.tooltipText, fontSize: 13 },
                formatter(params) {
                    if (params.seriesType === 'effectScatter' || params.seriesType === 'scatter') {
                        const obj = params.data.cityObj;
                        const posts = obj.linkedPosts?.length || 0;
                        return `<strong>${obj.city}</strong> · ${obj.country}<br/>到访 ${obj.activeVisits} 次${posts ? ` · 关联 ${posts} 篇博文` : ''}`;
                    }
                    const cnt = state.countryCounts[params.name] || 0;
                    if (params.name === '中国') {
                        return `<strong>中国</strong><br/>${cnt ? `到访 ${cnt} 次 · ` : ''}点击平滑进入中国地图`;
                    }
                    return cnt ? `<strong>${params.name}</strong><br/>到访 ${cnt} 次` : params.name;
                },
            },
            geo: {
                map: 'world',
                roam: true,
                zoom: 1.18,
                center: [18, 22],
                scaleLimit: { min: 1, max: 8 },
                tooltip: { show: true },
                itemStyle: {
                    areaColor: c.landBase,
                    borderColor: c.landBorder,
                    borderWidth: 0.7,
                },
                emphasis: {
                    label: { show: false },
                    itemStyle: {
                        areaColor: c.landHover,
                        borderColor: c.cityGlow,
                        borderWidth: 1.1,
                    },
                },
                regions: buildRegionsList(state.countryCounts, c),
            },
            series: [
                {
                    name: 'cities',
                    type: reducedMotion ? 'scatter' : 'effectScatter',
                    coordinateSystem: 'geo',
                    zlevel: 3,
                    rippleEffect: { brushType: 'stroke', scale: 4.2, period: 3.4 },
                    label: {
                        show: false,
                        position: 'right',
                        formatter: '{b}',
                        color: c.labelColor,
                        fontSize: 12,
                        fontWeight: 600,
                    },
                    emphasis: {
                        scale: 1.25,
                        label: { show: true },
                    },
                    itemStyle: {
                        color: c.cityCore,
                        shadowBlur: 14,
                        shadowColor: c.cityGlow,
                    },
                    data: cityData,
                },
            ],
        };
    }

    function buildChinaOption(state) {
        const c = getThemeColors();
        const cityData = state.visibleCities.map((city) => ({
            name: city.city,
            value: [city.coord[0], city.coord[1], city.activeVisits],
            symbolSize: city.symbolSize,
            cityObj: city,
        }));

        const baseGeo = {
            map: 'china',
            zoom: 1.22,
            center: [104.5, 35.8],
            scaleLimit: { min: 0.8, max: 10 },
        };

        return {
            backgroundColor: 'transparent',
            tooltip: {
                trigger: 'item',
                backgroundColor: c.tooltipBg,
                borderColor: c.tooltipBorder,
                borderWidth: 1,
                textStyle: { color: c.tooltipText, fontSize: 13 },
                formatter(params) {
                    if (params.seriesType === 'effectScatter' || params.seriesType === 'scatter') {
                        const obj = params.data.cityObj;
                        const posts = obj.linkedPosts?.length || 0;
                        return `<strong>${obj.city}</strong> · ${obj.province || '中国'}<br/>到访 ${obj.activeVisits} 次${posts ? ` · 关联 ${posts} 篇博文` : ''}`;
                    }
                    const cnt = state.provinceCounts[params.name] || 0;
                    return cnt ? `<strong>${params.name}</strong><br/>累计到访 ${cnt} 次` : params.name;
                },
            },
            // 3-layer stacked floating plate for crisp 2.5D thickness!
            // Use `china-base` (without 100000_JD inset box) on shadow/bevel layers so the inset draws once.
            geo: [
                {
                    ...baseGeo,
                    map: 'china-base',
                    id: 'china-shadow',
                    roam: false,
                    silent: true,
                    layoutCenter: ['50%', '54.2%'],
                    layoutSize: '96%',
                    itemStyle: {
                        areaColor: c.bevelDark,
                        borderColor: c.bevelDark,
                        borderWidth: 1,
                        shadowColor: c.dark ? 'rgba(0,0,0,0.75)' : 'rgba(15,23,42,0.18)',
                        shadowBlur: 32,
                        shadowOffsetY: 16,
                    },
                },
                {
                    ...baseGeo,
                    map: 'china-base',
                    id: 'china-bevel',
                    roam: false,
                    silent: true,
                    layoutCenter: ['50%', '52.1%'],
                    layoutSize: '96%',
                    itemStyle: {
                        areaColor: c.bevelMid,
                        borderColor: c.dark ? 'rgba(56, 189, 248, 0.25)' : 'rgba(99, 102, 241, 0.24)',
                        borderWidth: 0.9,
                    },
                },
                {
                    ...baseGeo,
                    id: 'china-top',
                    roam: true,
                    tooltip: { show: true },
                    layoutCenter: ['50%', '50%'],
                    layoutSize: '96%',
                    itemStyle: {
                        areaColor: c.landBase,
                        borderColor: c.landBorder,
                        borderWidth: 0.9,
                    },
                    emphasis: {
                        label: {
                            show: true,
                            color: c.labelColor,
                            fontSize: 11,
                        },
                        itemStyle: {
                            areaColor: c.landHover,
                            borderColor: c.cityGlow,
                            borderWidth: 1.2,
                        },
                    },
                    regions: buildRegionsList(state.provinceCounts, c),
                },
            ],
            series: [
                {
                    name: 'cities',
                    type: reducedMotion ? 'scatter' : 'effectScatter',
                    coordinateSystem: 'geo',
                    geoIndex: 2,
                    zlevel: 4,
                    rippleEffect: { brushType: 'stroke', scale: 4.5, period: 3.0 },
                    label: {
                        show: true,
                        position: 'right',
                        formatter: '{b}',
                        color: c.labelColor,
                        fontSize: 12,
                        fontWeight: 600,
                        textBorderColor: c.dark ? '#0b132b' : '#ffffff',
                        textBorderWidth: 2,
                    },
                    emphasis: { scale: 1.3 },
                    itemStyle: {
                        color: c.cityCore,
                        shadowBlur: 18,
                        shadowColor: c.cityGlow,
                    },
                    data: cityData,
                },
            ],
        };
    }

    function render(replace = false) {
        if (!chart || !travelData) return;
        const state = window.BlogTravelPlayback.sliceTravelState(travelData, currentStep, viewMode);
        updateStats(state.stats);
        if (switchWrap) switchWrap.dataset.mode = viewMode;
        switchBtns.forEach((btn) => {
            const active = btn.dataset.view === viewMode;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', String(active));
        });
        if (hintEl) {
            hintEl.textContent = viewMode === 'world'
                ? '点击「中国」平滑下钻 · 点击发光城市查看详情'
                : '浮雕板块支持缩放拖拽 · 点击发光城市查看照片与博文';
        }
        if (currentLabel) {
            if (currentStep === null || state.isFull) {
                currentLabel.textContent = `全部足迹 (${state.stats.visits})`;
            } else if (state.activeEvent) {
                currentLabel.textContent = `${state.activeEvent.date} · ${state.activeEvent.city}`;
            }
        }
        if (slider) {
            const maxIdx = Math.max(0, (travelData.timeline?.length || 1) - 1);
            slider.max = String(maxIdx);
            slider.value = String(currentStep === null ? maxIdx : Math.min(maxIdx, currentStep));
        }

        const opt = viewMode === 'world' ? buildWorldOption(state) : buildChinaOption(state);
        chart.setOption(opt, { notMerge: replace || true, lazyUpdate: false });
    }

    function switchView(targetMode, withDrillAnimation = false) {
        if (viewMode === targetMode && !withDrillAnimation) return;
        if (withDrillAnimation && targetMode === 'china' && viewMode === 'world' && chart && !reducedMotion) {
            chart.setOption({
                geo: {
                    center: [104.5, 35.5],
                    zoom: 3.4,
                    animationDurationUpdate: 480,
                },
            });
            setTimeout(() => {
                viewMode = 'china';
                chart.clear();
                render(true);
            }, 340);
            return;
        }
        viewMode = targetMode;
        if (chart) chart.clear();
        render(true);
    }

    function updateCarouselUI() {
        if (!carouselPhotos.length) {
            detailCarousel.hidden = true;
            return;
        }
        detailCarousel.hidden = false;
        detailPhoto.src = carouselPhotos[carouselIdx];
        detailPhoto.alt = `${activeCityName || ''} 照片 ${carouselIdx + 1}`;
        const multi = carouselPhotos.length > 1;
        carouselPrev.style.display = multi ? 'inline-flex' : 'none';
        carouselNext.style.display = multi ? 'inline-flex' : 'none';
        carouselDots.innerHTML = multi
            ? carouselPhotos.map((_, i) => `<button type="button" class="carousel-dot${i === carouselIdx ? ' is-active' : ''}" data-idx="${i}" aria-label="第 ${i + 1} 张"></button>`).join('')
            : '';
        carouselDots.querySelectorAll('.carousel-dot').forEach((dot) => {
            dot.addEventListener('click', () => {
                carouselIdx = Number(dot.dataset.idx || 0);
                updateCarouselUI();
            });
        });
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function openCityDetail(cityObj) {
        if (!cityObj || !detailCard) return;
        activeCityName = cityObj.city;
        detailRegion.textContent = cityObj.country === '中国'
            ? (cityObj.province ? `中国 · ${cityObj.province}` : '中国')
            : cityObj.country;
        detailCity.textContent = cityObj.city;
        detailMeta.textContent = `到访 ${cityObj.visitCount} 次 · 首次 ${cityObj.firstDate || '—'}`;

        // Gather all photos across visits
        carouselPhotos = [];
        for (const v of cityObj.visits || []) {
            for (const p of v.photos || []) {
                if (p && !carouselPhotos.includes(p)) carouselPhotos.push(p);
            }
        }
        carouselIdx = 0;
        updateCarouselUI();

        detailVisits.innerHTML = (cityObj.visits || [])
            .slice()
            .reverse()
            .map((v) => `<div class="detail-visit-item">
                <div class="detail-visit-date">${escapeHtml(v.date || '未知日期')}</div>
                <div class="detail-visit-note">${escapeHtml(v.note || '到此一游。')}</div>
            </div>`)
            .join('');

        const posts = cityObj.linkedPosts || [];
        if (posts.length) {
            detailPostsSection.hidden = false;
            detailPosts.innerHTML = posts.map((p) => `<a class="detail-post-card" href="${escapeHtml(p.url)}">
                ${p.cover ? `<img src="${escapeHtml(p.cover)}" alt="" loading="lazy">` : ''}
                <div class="detail-post-info">
                    <div class="detail-post-title">${escapeHtml(p.title)}</div>
                    <div class="detail-post-date">${escapeHtml(p.date || '')}</div>
                </div>
            </a>`).join('');
        } else {
            detailPostsSection.hidden = true;
            detailPosts.innerHTML = '';
        }

        detailCard.classList.add('is-open');
        detailCard.setAttribute('aria-hidden', 'false');
    }

    function closeCityDetail() {
        activeCityName = null;
        if (detailCard) {
            detailCard.classList.remove('is-open');
            detailCard.setAttribute('aria-hidden', 'true');
        }
        if (window.location.hash) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
        }
    }

    function stopPlayback() {
        if (playTimer) {
            clearInterval(playTimer);
            playTimer = null;
        }
        if (playBtn) {
            playBtn.classList.remove('is-playing');
            const lbl = playBtn.querySelector('.play-label');
            if (lbl) lbl.textContent = '播放';
        }
    }

    function startPlayback() {
        if (!travelData || !travelData.timeline?.length) return;
        if (reducedMotion) {
            currentStep = travelData.timeline.length - 1;
            render(false);
            return;
        }
        const total = travelData.timeline.length;
        if (currentStep === null || currentStep >= total - 1) {
            currentStep = 0;
        }
        render(false);
        playBtn.classList.add('is-playing');
        const lbl = playBtn.querySelector('.play-label');
        if (lbl) lbl.textContent = '暂停';

        playTimer = setInterval(() => {
            if (currentStep >= total - 1) {
                stopPlayback();
                currentStep = null;
                render(false);
                return;
            }
            currentStep += 1;
            render(false);
        }, 900);
    }

    function applyHashDeepLink() {
        if (!travelData || !window.location.hash) return;
        const targetName = decodeURIComponent(window.location.hash.slice(1)).trim();
        if (!targetName) return;
        const matched = (travelData.cities || []).find((c) => c.city === targetName);
        if (!matched) return;
        const neededMode = matched.country === '中国' ? 'china' : 'world';
        stopPlayback();
        currentStep = null;
        viewMode = neededMode;
        render(true);
        openCityDetail(matched);
    }

    function buildTimelineTicks() {
        if (!ticksEl || !travelData?.timeline?.length) return;
        const years = [];
        for (const ev of travelData.timeline) {
            const y = String(ev.date || '').slice(0, 4);
            if (y && !years.includes(y)) years.push(y);
        }
        ticksEl.innerHTML = years.map((y) => `<span>${escapeHtml(y)}</span>`).join('');
    }

    async function init() {
        try {
            const [data, worldGeo, chinaGeo] = await Promise.all([
                fetch(travelUrl).then((r) => r.json()),
                fetch(worldUrl).then((r) => r.json()),
                fetch(chinaUrl).then((r) => r.json()),
            ]);
            travelData = data;
            const chinaBaseGeo = {
                type: 'FeatureCollection',
                features: (chinaGeo.features || []).filter(
                    (f) => String(f.properties?.adcode || '') !== '100000_JD' && f.properties?.name
                ),
            };
            echarts.registerMap('world', worldGeo);
            echarts.registerMap('china', chinaGeo);
            echarts.registerMap('china-base', chinaBaseGeo);

            chart = echarts.init(canvas, null, { renderer: 'canvas' });

            // Keep 3D stacked floating China plates locked together on pan/zoom!
            chart.on('georoam', () => {
                if (viewMode !== 'china') return;
                const opt = chart.getOption();
                const topGeo = opt && opt.geo && opt.geo[2];
                if (!topGeo) return;
                const zoom = topGeo.zoom;
                const center = topGeo.center;
                chart.setOption({
                    geo: [
                        { zoom, center },
                        { zoom, center },
                        {},
                    ],
                });
            });

            chart.on('click', (params) => {
                if (params.seriesType === 'effectScatter' || params.seriesType === 'scatter') {
                    const obj = params.data && params.data.cityObj;
                    if (obj) {
                        history.replaceState(null, '', '#' + encodeURIComponent(obj.city));
                        openCityDetail(obj);
                    }
                    return;
                }
                if (params.componentType === 'geo' && viewMode === 'world' && params.name === '中国') {
                    switchView('china', true);
                }
            });

            buildTimelineTicks();
            render(true);
            applyHashDeepLink();

            if (loadingEl) loadingEl.classList.add('is-hidden');
        } catch (err) {
            console.error('[travel] Initialization failed', err);
            if (loadingEl) loadingEl.innerHTML = '<span>地图数据加载失败，请稍后刷新</span>';
        }
    }

    // Bind controls
    switchBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.view;
            if (target === 'world' || target === 'china') {
                switchView(target, target === 'china' && viewMode === 'world');
            }
        });
    });

    if (detailClose) detailClose.addEventListener('click', closeCityDetail);
    if (carouselPrev) {
        carouselPrev.addEventListener('click', () => {
            if (!carouselPhotos.length) return;
            carouselIdx = (carouselIdx - 1 + carouselPhotos.length) % carouselPhotos.length;
            updateCarouselUI();
        });
    }
    if (carouselNext) {
        carouselNext.addEventListener('click', () => {
            if (!carouselPhotos.length) return;
            carouselIdx = (carouselIdx + 1) % carouselPhotos.length;
            updateCarouselUI();
        });
    }

    if (playBtn) {
        playBtn.addEventListener('click', () => {
            if (playTimer) stopPlayback();
            else startPlayback();
        });
    }
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            stopPlayback();
            currentStep = null;
            render(false);
        });
    }
    if (slider) {
        slider.addEventListener('input', () => {
            stopPlayback();
            currentStep = Number(slider.value);
            render(false);
        });
    }

    window.addEventListener('hashchange', applyHashDeepLink);
    window.addEventListener('resize', () => {
        if (chart) chart.resize();
    });
    window.addEventListener('blog:theme-change', () => {
        if (chart && travelData) render(true);
    });

    init();
})();
