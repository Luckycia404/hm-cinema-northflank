    function optimizeHeroImage(url) {
        try {
            const parsed = new URL(String(url || ''), window.location.href);
            if (parsed.protocol !== 'https:' || parsed.hostname !== 'pbcdnw.aoneroom.com' || !parsed.pathname.startsWith('/image/')) return String(url || '');
            if (!parsed.searchParams.has('x-oss-process')) parsed.searchParams.set('x-oss-process', 'image/resize,w_1280/format,webp/quality,q_75');
            return parsed.toString();
        } catch (_) { return String(url || ''); }
    }

    let currentSlide = 0;
    let sliderInterval;

    // Rotate the featured pool every six hours. The chosen page and slide
    // order remain stable throughout that window, including on page reloads.
    const _homeRotationSlot = Math.floor(Date.now() / (6 * 60 * 60 * 1000));
    const _heroPage = _homeRotationSlot % 10;
    const _trendingPromise = fetch(`/api/trending?page=${_heroPage}&perPage=36`)
        .then(r => r.json())
        .catch(() => null);
    function _heroHash(value) {
        let h = 2166136261;
        for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
        return h >>> 0;
    }
    function _isAdultHero(movie) {
        const genreValue = Array.isArray(movie.genre) ? movie.genre.join(',') : (movie.genre || movie.genres || '');
        const genres = String(genreValue).split(/[,|/]/).map(value => value.trim().toLowerCase());
        if (movie.isPornographic === true || genres.some(genre => ['adult','erotic','hot','porn','pornographic','hentai','xxx','sexual'].includes(genre))) return true;
        const title = String(movie.title || movie.name || '').toLowerCase();
        const description = String(movie.description || movie.introduction || movie.overview || '').toLowerCase();
        return /\b(porn(?:ography|ographic|star)?|hentai|xxx|erotic|sex(?:ual(?:ly)?| tape| scenes?)?|sexual situations|carnal|rape|rapist|adult film|adult video|sex tape|nude scenes|nudity|milf|horny|seduced|ecchi|harem|lewd|fetish|intercourse|pervert(?:ed)?|breasts?|underwear|f\*?ck(?:ed|ing|s)?|bhabhi)\b/i.test(`${title} ${description}`) || /^sex(?:\s|:|-)/i.test(title) || /\b18\s*\+\b/.test(`${title} ${description}`);
    }

    async function initHeroSlider() {
        try {
            const data = await _trendingPromise;
            
            let movies = [];
            if (data && data.status === 'success' && data.data && data.data.subjectList) {
                movies = data.data.subjectList;
            } else if (data && Array.isArray(data.data)) {
                movies = data.data;
            } else if (Array.isArray(data)) {
                movies = data;
            }
            
            if (!movies || movies.length === 0) {
                console.error('No movies found for slider');
                return;
            }
            
            const safeMovies = movies.filter(movie => !_isAdultHero(movie));
            const topMovies = [...safeMovies].sort((a, b) => {
                const key = movie => String(movie.id || movie.subjectId || movie.title || movie.name || '');
                return _heroHash(`${_homeRotationSlot}:${key(a)}`) - _heroHash(`${_homeRotationSlot}:${key(b)}`);
            }).filter(movie => String(movie.id || movie.subjectId || '') !== '6593797016072372288').slice(0, 4);

            // Keep Avengers: Doomsday pinned in the first hero position while
            // allowing the remaining featured slides to continue rotating.
            const doomsdayHero = {
                id: '6593797016072372288',
                title: 'Doomsday Avengers',
                thumbnail: 'https://pbcdnw.aoneroom.com/image/2026/12/18/f9fd4f79cb94fe467da430363c4a6ca0.jpg',
                releaseDate: '2026-12-04',
                year: '2026',
                subjectType: 1
            };
            topMovies.unshift(doomsdayHero);

            // Preload the first hero background image before injecting HTML
            if (topMovies[0]) {
                const firstImg = optimizeHeroImage(topMovies[0].thumbnail || topMovies[0].cover?.url || topMovies[0].stills?.url || topMovies[0].poster || '');
                if (firstImg) {
                    const preloader = new Image();
                    preloader.fetchPriority = 'high';
                    preloader.decoding = 'async';
                    preloader.src = firstImg;
                }
            }
            
            const slider = document.getElementById('heroSlider');
            const dotsContainer = document.getElementById('sliderDots');
            
            slider.innerHTML = topMovies.map((movie, index) => {
                const movieId = movie.id || movie.subjectId || '';
                const title = movie.title || movie.name || 'Unknown Title';
                const thumbnail = optimizeHeroImage(movie.thumbnail || movie.cover?.url || movie.stills?.url || movie.poster || '');
                const rating = movie.rating || '7.5';
                const year = movie.year || (movie.releaseDate ? String(movie.releaseDate).slice(0, 4) : '2024');
                const description = movie.description || movie.introduction || 'Watch the latest trending titles on HM CINEMA in high quality.';
                const subjectType = movie.subjectType || 1;
                const safeTitle = title.replace(/'/g, "\\'");

                return `
                <div class="slide ${index === 0 ? 'active' : ''}" data-slide-background="${thumbnail}" style="background-image: linear-gradient(to right, rgba(0,0,0,0.85) 40%, rgba(0,0,0,0.4) 100%)${index === 0 && thumbnail ? `, url('${thumbnail}')` : ''}">
                    <div class="container">
                        <div class="slide-inner">
                            <div class="slide-content">
                                <span class="trending-badge"><i class="fas fa-fire"></i> Trending</span>
                                <h2 class="slide-title">${title}</h2>
                                <p class="slide-description">${description}</p>
                                <div class="slide-meta">
                                    <span><i class="fas fa-star" style="color: #FFD700;"></i> ${rating}</span>
                                    <span><i class="fas fa-calendar"></i> ${year}</span>
                                </div>
                                <div class="slide-actions">
                                    <button class="btn btn-primary watch-now" onclick="location.href='/movie/${movieId}'">
                                        <i class="fas fa-play"></i> Watch Now
                                    </button>
                                    <button class="btn btn-details" onclick="location.href='/movie/${movieId}'">
                                        <i class="fas fa-info-circle"></i> Details
                                    </button>
                                </div>
                            </div>
                            <div class="slide-poster-wrap">
                                <img src="${thumbnail}" alt="${title}" class="slide-poster-img" loading="${index === 0 ? 'eager' : 'lazy'}" fetchpriority="${index === 0 ? 'high' : 'auto'}" onerror="this.parentElement.style.display='none'">
                            </div>
                        </div>
                    </div>
                </div>
            `;}).join('');
            
            dotsContainer.innerHTML = topMovies.map((_, index) => `
                <div class="dot ${index === 0 ? 'active' : ''}" onclick="goToSlide(${index})"></div>
            `).join('');
            
            startSliderTimer();
        } catch (error) {
            console.error('Failed to init slider:', error);
        }
    }

    function startSliderTimer() {
        stopSliderTimer();
        sliderInterval = setInterval(() => moveSlider(1), 5000);
    }

    function stopSliderTimer() {
        if (sliderInterval) clearInterval(sliderInterval);
    }

    function transitionToSlide(index, direction) {
        const slides = document.querySelectorAll('#heroSlider .slide');
        const dots = document.querySelectorAll('#sliderDots .dot');
        if (!slides.length || index === currentSlide || !slides[index]) return;

        const outgoing = slides[currentSlide];
        const incoming = slides[index];
        // Load the next large hero background only when its slide is selected.
        const nextBackground = incoming.dataset.slideBackground;
        if (nextBackground && !incoming.dataset.backgroundLoaded) {
            incoming.style.backgroundImage = `linear-gradient(to right, rgba(0,0,0,0.85) 40%, rgba(0,0,0,0.4) 100%), url('${nextBackground}')`;
            incoming.dataset.backgroundLoaded = 'true';
        }
        const enterClass = direction >= 0 ? 'enter-from-right' : 'enter-from-left';
        const exitClass = direction >= 0 ? 'exit-to-left' : 'exit-to-right';

        slides.forEach(slide => {
            slide.classList.remove('enter-from-right', 'enter-from-left', 'exit-to-left', 'exit-to-right');
            slide.style.zIndex = '';
        });
        incoming.classList.add(enterClass);
        incoming.style.zIndex = '3';
        outgoing.style.zIndex = '2';
        void incoming.offsetWidth;

        outgoing.classList.remove('active');
        outgoing.classList.add(exitClass);
        incoming.classList.remove(enterClass);
        incoming.classList.add('active');

        if (dots[currentSlide]) dots[currentSlide].classList.remove('active');
        currentSlide = index;
        if (dots[currentSlide]) dots[currentSlide].classList.add('active');

        window.setTimeout(() => {
            outgoing.classList.remove(exitClass);
            outgoing.style.zIndex = '';
            incoming.style.zIndex = '';
        }, 780);
    }

    function moveSlider(direction) {
        const slides = document.querySelectorAll('#heroSlider .slide');
        if (!slides.length) return;
        const nextIndex = (currentSlide + direction + slides.length) % slides.length;
        transitionToSlide(nextIndex, direction);
        startSliderTimer();
    }

    function goToSlide(index) {
        const slides = document.querySelectorAll('#heroSlider .slide');
        if (!slides.length || index < 0 || index >= slides.length || index === currentSlide) return;
        const direction = index > currentSlide ? 1 : -1;
        transitionToSlide(index, direction);
        startSliderTimer();
    }

    // This script is loaded after the hero markup; don't wait for unrelated page assets.
    initHeroSlider();
