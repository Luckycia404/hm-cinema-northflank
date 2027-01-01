'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const landing = require('../seo-landing');

test('free movies landing page has canonical metadata and useful content', () => {
    const page = landing.PAGES['/free-movies-online'];
    assert.ok(page);
    assert.match(page.title, /Free Movie Sites/);
    const html = landing.render('/free-movies-online', {
        movies: [{ title: 'Example Film', releaseDate: '2026-01-01', genre: 'Action', poster: 'https://example.com/poster.jpg', url: '/movie/123/example-film' }],
        series: [],
    });
    assert.match(html, /<h1>Free Movies Online<\/h1>/);
    assert.match(html, /rel="canonical" href="https:\/\/hm-cinema\.me\/free-movies-online"/);
    assert.match(html, /Example Film/);
    assert.match(html, /Is HM CINEMA a free movie site\?/);
    assert.match(html, /application\/ld\+json/);
    const meta = html.match(/<meta name=\"description\" content=\"([^\"]+)\"/);
    assert.ok(meta && meta[1].length <= 160, 'landing meta description should be at most 160 characters');
});

test('catalogue poster images are resized and converted to WebP on the supported CDN', () => {
    const seo = require('../seo');
    const source = 'https://pbcdnw.aoneroom.com/image/2026/12/18/poster.jpg';
    const optimized = seo.optimizeCatalogueImage(source, 640);
    assert.match(optimized, /x-oss-process=image%2Fresize%2Cw_640%2Fformat%2Cwebp%2Fquality%2Cq_75/);
    assert.equal(seo.optimizeCatalogueImage('https://example.com/poster.jpg', 640), 'https://example.com/poster.jpg');
});

test('server-rendered movie pages include unique facts, cast and genre links', () => {
    const seo = require('../seo');
    const template = '<html><head><title>Loading</title><meta name="description" content="default"><meta property="og:title" content="default"><meta property="og:description" content="default"><meta property="og:type" content="website"><meta property="og:url" content="https://hm-cinema.me/"><link rel="canonical" href="https://hm-cinema.me/"></head><body><!-- SEO_SERVER_HERO --></body></html>';
    const html = seo.renderSeoHtml({
        template,
        subject: { subjectId: '123', subjectType: 1, title: 'Example Film', description: 'A story about an unusual journey.', releaseDate: '2026-01-01', duration: 7200, countryName: 'Ghana', genre: 'Action, Drama', cover: { url: 'https://example.com/poster.jpg' } },
        stars: [{ name: 'Actor One' }, { name: 'Actor Two' }],
        isTv: false,
        canonicalUrl: 'https://hm-cinema.me/movie/123/example-film',
    });
    assert.match(html, /<h1 class="movie-title-main">Example Film<\/h1>/);
    assert.match(html, /Runtime: 2h 0m/);
    assert.match(html, /Actor One, Actor Two/);
    assert.match(html, /href="\/action-movies-online"/);
});

test('long movie and series titles are shortened without dropping the title', () => {
    const seo = require('../seo');
    for (const title of ['One Piece [netflix]', 'The Summer I Turned Pretty']) {
        const value = seo._internal.buildPageTitle({ title, releaseYear: 2023 }, true);
        assert.ok(value.length <= 60, `${value} should fit the search title limit`);
        assert.ok(value.includes(title));
    }
});
