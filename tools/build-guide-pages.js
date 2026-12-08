#!/usr/bin/env node
/*
 * Writes the static guide pages pocket-guides/<slug>.html from /data.js, and the generated parts of
 * pocket-guides.html (map fallback + guide cards, between the <!-- build:... --> markers).
 * Convenience tool only: the site needs no build step, and nothing in deployment runs this.
 * Usage (from the repo root):  node tools/build-guide-pages.js
 * Header, footer and the Leaflet links are copied from pocket-guides.html so every page stays identical.
 * The interactive maps are drawn in the browser by site.js (Leaflet); the markup written here is the fallback.
 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const { projects, pocketGuides, guideSections, guideUrl, coverStyle, projectUrl, googleMapsSearchUrl, siteUrl } = require(path.join(root, "data.js"));

const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const photo = (number) => `/assets/klaudia-${number}.jpg`;

/* Natural pixel size of a JPEG (baseline or progressive) or PNG, whatever its file extension says. */
function imageSize(file) {
  const data = fs.readFileSync(file);
  if (data.readUInt32BE(0) === 0x89504e47) return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  let i = 2;
  while (i < data.length) {
    const marker = data[i + 1];
    const length = data.readUInt16BE(i + 2);
    if ([0xc0, 0xc1, 0xc2].includes(marker)) return { width: data.readUInt16BE(i + 7), height: data.readUInt16BE(i + 5) };
    i += 2 + length;
  }
  throw new Error(`No size found in ${file}`);
}
const size = (number) => imageSize(path.join(root, "assets", `klaudia-${number}.jpg`));
/* Widest a photo may be drawn (CSS px) at a given crop ratio without enlarging it more than 1.1x. */
const maxWidth = ({ width, height }, ratio = width / height) => Math.round(1.1 * Math.min(width, height * ratio));
const coords = ({ lat, lng }) => `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? "N" : "S"} · ${Math.abs(lng).toFixed(2)}° ${lng >= 0 ? "E" : "W"}`;
const mapsQuery = (guide) => googleMapsSearchUrl(`${guide.name}, ${guide.country}`);

/* Page-specific Open Graph tags (og:title / og:description / og:url / og:image) in the head copied from pocket-guides.html. */
const withOpenGraph = (html, { title, description, url, image }) => html
  .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`)
  .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(description)}" />`)
  .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${siteUrl}${url}" />`)
  .replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${siteUrl}${image}" />`);
const dims = (number) => { const { width, height } = size(number); return `width="${width}" height="${height}"`; };
const templateFile = path.join(root, "pocket-guides.html");
const template = fs.readFileSync(templateFile, "utf8");
const head = template.slice(0, template.indexOf("    <main id=\"main\">"));
const foot = template.slice(template.indexOf("    </main>") + "    </main>\n".length);

/* Shown inside a map frame until Leaflet takes over (or for good, if the map library can't load).
   The guide whose page this is (currentSlug) is plain text: a page never links to itself. */
function mapFallback(guides, note, currentSlug) {
  const items = guides.map((guide) => {
    const inner = `<span class="map-fallback-name">${esc(guide.name)}</span><span class="map-fallback-coords">${coords(guide)}</span>`;
    return guide.slug === currentSlug
      ? `                <li><span class="map-fallback-item" aria-current="page">${inner}</span></li>`
      : `                <li><a class="map-fallback-item" href="${guideUrl(guide)}">${inner}</a></li>`;
  }).join("\n");
  return `            <div class="map-fallback">
              <ol class="map-fallback-list">
${items}
              </ol>
              <p class="map-fallback-note">${note}</p>
            </div>`;
}

function atlasMapHtml() {
  return `          <div class="atlas-map-frame">
            <div class="solei-map atlas-map" id="atlas-map" data-map="atlas" role="region" aria-label="Map of the pocket guide destinations. Select a pin to open its guide.">
${mapFallback(pocketGuides, "The interactive map is resting for a moment. Every guide is listed here and below.")}
            </div>
            <p class="map-hint"><span>Select a pin to open its guide</span><span class="map-hint-zoom">Click the map to zoom with your scroll wheel</span></p>
          </div>`;
}

function guideGridHtml() {
  // All cards share one width: the widest at which every (square-cropped) cover stays sharp.
  const cardMax = Math.min(...pocketGuides.map((guide) => maxWidth(size(guide.image), 1)));
  const cards = pocketGuides.map((guide) => {
    const { width, height } = size(guide.image);
    return `            <article class="atlas-guide-card">
              <a class="story-link" href="${guideUrl(guide)}">
                <div class="story-media"><img src="${photo(guide.image)}" alt="${esc(guide.alt)}" width="${width}" height="${height}" style="${coverStyle(guide)}" loading="lazy" decoding="async" /></div>
                <div class="story-caption"><p class="eyebrow">${esc(guide.country)}</p><h3>${esc(guide.name)}</h3><p>${esc(guide.caption)}</p><span class="guide-open">Open the guide <span aria-hidden="true">→</span></span></div>
              </a>
            </article>`;
  }).join("\n");
  return `          <div class="atlas-guide-grid" style="--card-max:${cardMax}px">
${cards}
          </div>`;
}

function fillRegion(html, name, content) {
  const pattern = new RegExp(`( *<!-- build:${name}\\b[^>]*-->\\n)[\\s\\S]*?( *<!-- /build -->)`);
  if (!pattern.test(html)) throw new Error(`Marker build:${name} not found in pocket-guides.html`);
  return html.replace(pattern, (match, open, close) => `${open}${content}\n${close}`);
}

function placeHtml(place) {
  const meta = [place.type, place.area].filter(Boolean).map(esc).join(" · ");
  return `                <li class="guide-place">
                  <h4>${esc(place.name)}</h4>${meta ? `
                  <p class="guide-place-meta">${meta}</p>` : ""}${place.note ? `
                  <p class="guide-place-note">${esc(place.note)}</p>` : ""}
                  <a class="guide-place-link" href="${esc(place.googleMapsUrl || googleMapsSearchUrl(place.name))}" target="_blank" rel="noreferrer">Google Maps <span aria-hidden="true">↗</span><span class="visually-hidden"> (opens in a new tab)</span></a>
                </li>`;
}

function sectionHtml(guide, section, index) {
  const title = (guide.sectionTitles && guide.sectionTitles[section.key]) || section.title;
  const places = guide[section.key] || [];
  const id = `chapter-${section.key}`;
  const body = places.length
    ? `              <ul class="guide-places">
${places.map(placeHtml).join("\n")}
              </ul>`
    : `              <div class="coming-soon">
                <p class="coming-soon-label">Coming soon</p>
                <p class="coming-soon-line">${esc(section.soon.replace(/\{city\}/g, guide.name))}</p>
              </div>`;
  return `          <section class="guide-chapter" aria-labelledby="${id}">
            <div class="guide-chapter-head">
              <p class="eyebrow">Chapter ${String(index + 1).padStart(2, "0")}</p>
              <h3 id="${id}">${esc(title)}</h3>
            </div>
            <div class="guide-chapter-body">
${body}
            </div>
          </section>`;
}

function page(guide, index) {
  const total = pocketGuides.length;
  const previous = pocketGuides[(index - 1 + total) % total];
  const next = pocketGuides[(index + 1) % total];
  const hero = size(guide.image);
  const description = `${guide.name} pocket guide by Klaudia for The Solei Club: ${guide.detail}`;
  const saved = guide.savedPlaces || [];
  const matches = (guide.projects || []).map((slug) => projects.find((project) => project.slug === slug)).filter(Boolean);

  let html = withOpenGraph(head, { title: `${guide.name} Pocket Guide — The Solei Club`, description, url: guideUrl(guide), image: photo(guide.image) })
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(guide.name)} Pocket Guide — The Solei Club</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`)
    .replace('<link rel="stylesheet" href="/styles.css" />', `<link rel="preload" as="image" href="${photo(guide.image)}" />\n    <link rel="stylesheet" href="/styles.css" />`)
    .replace('<body class="page-pocket-guides">', '<body class="page-guide">')
    .replace('href="/pocket-guides" aria-current="page"', 'href="/pocket-guides" aria-current="true"');

  // "Where to stay" is on every guide: matching portfolio stays, or a quiet "coming soon" with a way into the portfolio.
  const staysBody = matches.length ? `
          <div class="guide-stays-grid" style="--card-max:${Math.min(...matches.map((project) => maxWidth(size(project.cover ?? project.images[0]), 4 / 5)))}px">
${matches.map((project) => {
    const cover = project.cover ?? project.images[0];
    const { width, height } = size(cover);
    return `            <article class="portfolio-card">
              <a class="story-link" href="${projectUrl(project)}">
                <div class="story-media"><img src="${photo(cover)}" alt="${esc(project.name)}, ${esc(project.location)}" width="${width}" height="${height}" loading="lazy" decoding="async" /></div>
                <div class="story-caption"><h3>${esc(project.name)}</h3><p>${esc(project.location)}</p></div>
              </a>
            </article>`;
  }).join("\n")}
          </div>` : `
          <div class="guide-stays-soon">
            <p class="guide-stays-soon-line">Hotel stories from ${esc(guide.name)} coming soon.</p>
            <a class="back-link guide-stays-soon-link" href="/portfolio">Browse the portfolio <span aria-hidden="true">→</span></a>
          </div>`;
  const projectCards = `
      <section class="section guide-stays-section" aria-labelledby="stays-title">
        <div class="container">
          <div class="guide-stays-intro">
            <p class="eyebrow">Where to stay</p>
            <h2 class="section-title" id="stays-title">Stays from <em>the portfolio.</em></h2>
          </div>${staysBody}
        </div>
      </section>

      <aside class="guide-hotels-note" aria-label="For hotels">
        <p class="eyebrow">For hotels</p>
        <p class="guide-hotels-note-line">This guide is an example of the custom-branded guest guides Klaudia creates for hotels.</p>
        <a class="button button-outline" href="/services?service=custom-guide#contact">Enquire about a custom guide <span aria-hidden="true">→</span></a>
      </aside>
`;

  const savedList = saved.length ? `
              <ul class="saved-places-list">
${saved.map((place) => `                <li><a href="${esc(place.googleMapsUrl || googleMapsSearchUrl(`${place.name}, ${guide.name}`))}" target="_blank" rel="noreferrer">${esc(place.name)}${place.type ? ` <span>${esc(place.type)}</span>` : ""}<span class="visually-hidden"> (opens Google Maps in a new tab)</span></a></li>`).join("\n")}
              </ul>` : `
              <div class="coming-soon">
                <p class="coming-soon-label">Saved places coming soon</p>
                <p class="coming-soon-line">Klaudia is pinning her favourite ${esc(guide.name)} addresses to this map. Until then, explore the city on Google Maps.</p>
              </div>`;

  html += `    <main id="main">
      <section class="project-hero guide-hero" aria-labelledby="guide-title" style="--hero-max-w:${maxWidth(hero)}px">
        <div class="project-hero-text">
          <a class="back-link" href="/pocket-guides"><span aria-hidden="true">←</span> Back to the Atlas</a>
          <div class="project-hero-heading">
            <p class="eyebrow">Pocket guide · ${esc(guide.country)}</p>
            <h1 class="project-title" id="guide-title">${esc(guide.name)}</h1>
            <p class="project-place">${esc(guide.caption)}</p>
            <p class="guide-intro">${esc(guide.detail)}</p>
          </div>
          <p class="project-hero-meta"><span>${coords(guide)}</span><span>${guideSections.length} chapters</span></p>
        </div>
        <div class="project-hero-photo">
          <img src="${photo(guide.image)}" alt="${esc(guide.alt)}" width="${hero.width}" height="${hero.height}" style="${coverStyle(guide)}" fetchpriority="high" />
        </div>
      </section>

      <section class="section guide-chapters-section" aria-labelledby="chapters-title">
        <div class="container guide-chapters">
          <div class="guide-chapters-intro">
            <p class="eyebrow">Inside the guide</p>
            <h2 class="section-title" id="chapters-title">Klaudia’s <em>${esc(guide.name)}.</em></h2>
          </div>
${guideSections.map((section, i) => sectionHtml(guide, section, i)).join("\n")}
        </div>
      </section>

      <section class="section guide-map-section" aria-labelledby="saved-title">
        <div class="container guide-map-layout">
          <div class="guide-map-copy">
            <p class="eyebrow">The map</p>
            <h2 class="section-title" id="saved-title">Saved <em>places.</em></h2>${savedList}
            <a class="button button-outline guide-maps-button" href="${mapsQuery(guide)}" target="_blank" rel="noreferrer">Open in Google Maps <span aria-hidden="true">↗</span><span class="visually-hidden"> (opens in a new tab)</span></a>
          </div>
          <div class="atlas-map-frame">
            <div class="solei-map guide-map" id="guide-map" data-map="guide" data-guide="${guide.slug}" role="region" aria-label="Map of ${esc(guide.name)}${saved.length ? " with Klaudia’s saved places" : ""}">
${mapFallback([guide], `Saved places in ${esc(guide.name)} are coming soon.`, guide.slug)}
            </div>
            <p class="map-hint"><span>${coords(guide)}</span><span class="map-hint-zoom">Click the map to zoom with your scroll wheel</span></p>
          </div>
        </div>
      </section>
${projectCards}
      <nav class="guide-pagination-nav" aria-label="More pocket guides">
        <div class="guide-pagination-links">
          <a class="guide-step guide-step-prev" href="${guideUrl(previous)}">
            <span class="guide-step-photo"><img src="${photo(previous.image)}" ${dims(previous.image)} style="${coverStyle(previous)}" alt="" loading="lazy" decoding="async" /></span>
            <span class="guide-step-copy"><span class="eyebrow">Previous guide</span><span class="guide-step-name"><span class="guide-step-arrow" aria-hidden="true">←</span> ${esc(previous.name)}</span><span class="guide-step-caption">${esc(previous.caption)}</span></span>
          </a>
          <a class="guide-step guide-step-next" href="${guideUrl(next)}">
            <span class="guide-step-copy"><span class="eyebrow">Next guide</span><span class="guide-step-name">${esc(next.name)} <span class="guide-step-arrow" aria-hidden="true">→</span></span><span class="guide-step-caption">${esc(next.caption)}</span></span>
            <span class="guide-step-photo"><img src="${photo(next.image)}" ${dims(next.image)} style="${coverStyle(next)}" alt="" loading="lazy" decoding="async" /></span>
          </a>
        </div>
        <a class="back-link" href="/pocket-guides"><span aria-hidden="true">←</span> Back to the Atlas</a>
      </nav>
    </main>
`;
  return html + foot;
}

let atlas = fillRegion(template, "atlas-map", atlasMapHtml());
atlas = fillRegion(atlas, "guide-grid", guideGridHtml());
fs.writeFileSync(templateFile, atlas);
console.log("wrote pocket-guides.html");

fs.mkdirSync(path.join(root, "pocket-guides"), { recursive: true });
pocketGuides.forEach((guide, index) => {
  const file = path.join(root, "pocket-guides", `${guide.slug}.html`);
  fs.writeFileSync(file, page(guide, index));
  console.log(`wrote ${path.relative(root, file)}`);
});
