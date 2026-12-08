#!/usr/bin/env node
/*
 * Writes the static project pages portfolio/<slug>.html from /data.js, and the generated parts
 * of portfolio.html (hero photos + project gallery, between the <!-- build:... --> markers).
 * Convenience tool only: the site needs no build step, and nothing in deployment runs this.
 * Usage (from the repo root):  node tools/build-project-pages.js
 * Header and footer markup are copied from portfolio.html so every page stays identical.
 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const { projects, portfolioHero, testimonials, postcardNumber, projectUrl, postmarkSvg, siteUrl } = require(path.join(root, "data.js"));

const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const photo = (number) => `/assets/klaudia-${number}.jpg`;

function jpegSize(file) {
  const data = fs.readFileSync(file);
  let i = 2;
  while (i < data.length) {
    const marker = data[i + 1];
    const length = data.readUInt16BE(i + 2);
    if ([0xc0, 0xc1, 0xc2].includes(marker)) return { width: data.readUInt16BE(i + 7), height: data.readUInt16BE(i + 5) };
    i += 2 + length;
  }
  throw new Error(`No size found in ${file}`);
}
const size = (number) => jpegSize(path.join(root, "assets", `klaudia-${number}.jpg`));
/*
 * Sharpness cap: the widest a photo may be drawn (CSS px) without being enlarged more than 1.1x
 * on a 1x screen, given the crop ratio (width / height) it is shown at.
 * Larger originals simply raise the cap, so dropping in better files needs no CSS change.
 */
/* Page-specific Open Graph tags (og:title / og:description / og:url / og:image) in a head copied from a template page. */
const withOpenGraph = (html, { title, description, url, image }) => html
  .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`)
  .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(description)}" />`)
  .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${siteUrl}${url}" />`)
  .replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${siteUrl}${image}" />`);
const dims = (number) => { const { width, height } = size(number); return `width="${width}" height="${height}"`; };
const maxWidth = ({ width, height }, ratio = width / height) => Math.round(1.1 * Math.min(width, height * ratio));

// Shared chrome from portfolio.html: everything before <main> and from </main> on.
const template = fs.readFileSync(path.join(root, "portfolio.html"), "utf8");
const head = template.slice(0, template.indexOf("    <main id=\"main\">"));
const foot = template.slice(template.indexOf("    </main>") + "    </main>\n".length);
// Lightbox used by the project page galleries (opened by site.js via [data-project] buttons).
const galleryDialog = `    <dialog class="gallery-dialog" id="gallery" aria-label="Project photo gallery"><button class="gallery-close" id="gallery-close" aria-label="Close gallery">×</button><h2 id="gallery-title"></h2><p id="gallery-location"></p><img id="gallery-image" alt="" /><div class="gallery-controls"><button id="gallery-previous" aria-label="Previous photograph">←</button><span id="gallery-count"></span><button id="gallery-next" aria-label="Next photograph">→</button></div></dialog>
`;

function page(project, index) {
  const number = postcardNumber(index);
  const next = projects[(index + 1) % projects.length];
  const nextNumber = postcardNumber((index + 1) % projects.length);
  const city = project.location.split(",")[0];
  const title = project.name.includes(city) ? project.name : `${project.name}, ${city}`;
  const greeting = `Greetings from ${project.postcard.from}.`;
  const description = `${greeting} ${project.postcard.line} ${project.name} in ${project.location}: a photo story by Klaudia for The Solei Club.`;
  const testimonial = testimonials.find((item) => item.project === project.slug);
  const count = project.images.length;
  const hero = size(project.images[0]);
  const stamp = project.images[count - 1];

  let html = withOpenGraph(head, { title: `${title} — The Solei Club`, description, url: projectUrl(project), image: photo(project.images[0]) })
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)} — The Solei Club</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`)
    .replace('<link rel="stylesheet" href="/styles.css" />', `<link rel="preload" as="image" href="${photo(project.images[0])}" />\n    <link rel="stylesheet" href="/styles.css" />`)
    .replace('<body class="page-portfolio">', '<body class="page-project">')
    .replace('href="/portfolio" aria-current="page"', 'href="/portfolio" aria-current="true"');

  // Two-column layout: portraits pair up (the second, "is-right", sits lower); a landscape spans both columns, and a
  // portrait left without a partner (before a landscape or at the end) is centred on its own ("is-solo").
  const sizes = project.images.map(size);
  const isLandscape = (i) => sizes[i].width > sizes[i].height;
  const layout = [];
  let pending = null;
  sizes.forEach((_, i) => {
    if (isLandscape(i)) {
      if (pending !== null) layout[pending] = " is-solo";
      pending = null;
      layout[i] = " is-landscape";
    } else if (pending === null) {
      pending = i;
      layout[i] = "";
    } else {
      layout[i] = " is-right";
      pending = null;
    }
  });
  if (pending !== null) layout[pending] = " is-solo";

  const gallery = project.images.map((image, i) => {
    const { width, height } = sizes[i];
    const landscape = isLandscape(i);
    const cap = maxWidth({ width, height }, landscape ? 3 / 2 : 4 / 5);
    return `            <figure class="gallery-item${layout[i]}" style="--max-w:${cap}px">
              <button class="gallery-open" type="button" data-project="${index}" data-image="${i}" aria-label="Enlarge photograph ${i + 1} of ${count}">
                <img src="${photo(image)}" alt="${esc(project.name)}, ${esc(project.location)}: photograph ${i + 1} of ${count}" width="${width}" height="${height}" loading="lazy" decoding="async" />
              </button>
              <figcaption>${String(i + 1).padStart(2, "0")}</figcaption>
            </figure>`;
  }).join("\n");

  const testimonialHtml = testimonial ? `
      <section class="section project-testimonial" aria-labelledby="kind-words-title">
        <div class="container testimonial-inner">
          <p class="eyebrow" id="kind-words-title">Kind words from ${esc(project.name)}</p>
          <span class="quote-mark" aria-hidden="true">“</span>
          <blockquote>“${esc(testimonial.quote)}”</blockquote>
          <p class="testimonial-by">${esc(testimonial.by)}</p>
          <p class="testimonial-place">${esc(testimonial.place)}</p>
        </div>
      </section>
` : "";

  html += `    <main id="main">
      <section class="project-hero" aria-labelledby="project-title" style="--hero-max-w:${maxWidth(hero)}px">
        <div class="project-hero-text">
          <a class="back-link" href="/portfolio"><span aria-hidden="true">←</span> Back to portfolio</a>
          <div class="project-hero-heading">
            <p class="eyebrow">${esc(project.category)}</p>
            <h1 class="project-title" id="project-title">${esc(project.name)}</h1>
            <p class="project-place">${esc(project.location)}</p>
          </div>
          <p class="project-hero-meta"><span>Postcard No. ${number}</span><span>${count} photographs</span></p>
        </div>
        <div class="project-hero-photo">
          <img src="${photo(project.images[0])}" alt="${esc(project.name)}, ${esc(project.location)}" width="${hero.width}" height="${hero.height}" fetchpriority="high" />
        </div>
      </section>

      <section class="project-postcard-section" aria-label="Postcard from ${esc(project.postcard.from)}">
        <div class="postcard-large" data-reveal>
          <div class="postcard-message">
            <p class="postcard-no">Postcard No. ${number}</p>
            <p class="postcard-greeting">${esc(greeting)}</p>
            <p class="postcard-line">${esc(project.postcard.line)}</p>
            <p class="postcard-sign">Klaudia</p>
          </div>
          <div class="postcard-address" aria-hidden="true">
            <div class="postcard-corner">
              ${postmarkSvg(project.postcard.from, number)}
              <span class="postcard-stamp"><img src="${photo(stamp)}" alt="" ${dims(stamp)} loading="lazy" decoding="async" /></span>
            </div>
            <ul class="postcard-lines">
              <li>${esc(project.name)}</li>
              <li>${esc(project.location)}</li>
              <li>${esc(project.category)}</li>${project.note ? `
              <li>${esc(project.note)}</li>` : ""}
            </ul>
          </div>
        </div>
      </section>

      <section class="section project-gallery-section" aria-labelledby="gallery-heading">
        <div class="container project-gallery-container">
          <div class="project-gallery-intro" data-reveal>
            <p class="eyebrow">The photographs</p>
            <h2 class="section-title" id="gallery-heading">Inside <em>${esc(project.name)}.</em></h2>
            <p class="project-gallery-hint">${count} photographs · select one to enlarge</p>
          </div>
          <div class="project-gallery">
${gallery}
          </div>
        </div>
      </section>
${testimonialHtml}
      <nav class="project-pagination" aria-label="More projects">
        <a class="next-project" href="${projectUrl(next)}">
          <span class="next-project-copy">
            <span class="eyebrow"><span class="nowrap">Next project</span> · <span class="nowrap">Postcard No. ${nextNumber}</span></span>
            <span class="next-project-name">${esc(next.name)} <span class="next-project-arrow" aria-hidden="true">→</span></span>
            <span class="next-project-place">${esc(next.location)}</span>
          </span>
          <span class="next-project-photo"><img src="${photo(next.images[0])}" alt="" ${dims(next.images[0])} loading="lazy" decoding="async" /></span>
        </a>
        <a class="back-link" href="/portfolio"><span aria-hidden="true">←</span> Back to portfolio</a>
      </nav>
    </main>
`;
  html += foot.replace("  </body>", `\n${galleryDialog}  </body>`);
  return html;
}

/* portfolio.html: fills the regions between "<!-- build:name ... -->" and "<!-- /build -->". */
function fillRegion(html, name, content) {
  const pattern = new RegExp(`( *<!-- build:${name}\\b[^>]*-->\\n)[\\s\\S]*?( *<!-- /build -->)`);
  if (!pattern.test(html)) throw new Error(`Marker build:${name} not found in portfolio.html`);
  return html.replace(pattern, (match, open, close) => `${open}${content}\n${close}`);
}

function portfolioHeroHtml() {
  const sizes = portfolioHero.map(({ image }) => size(image));
  // Never taller than the shortest photo allows (1.1x); each panel never wider than its photo allows.
  const maxHeight = Math.round(1.1 * Math.min(...sizes.map((s) => s.height)));
  const panels = portfolioHero.map(({ image, alt }, i) => {
    const { width, height } = sizes[i];
    const feature = portfolioHero.length === 1 || i === Math.floor(portfolioHero.length / 2);
    return `          <div class="portfolio-hero-photo${feature ? " is-feature" : ""}" style="--max-w:${Math.round(1.1 * width)}px">
            <img src="${photo(image)}" alt="${esc(alt)}" width="${width}" height="${height}"${feature ? ' fetchpriority="high"' : ""} decoding="async" />
          </div>`;
  }).join("\n");
  return `        <div class="portfolio-hero-photos" style="--hero-max-h:${maxHeight}px">
${panels}
        </div>`;
}

function portfolioGridHtml() {
  // All cards share one width: the widest that every cover photo can show sharply at 4:5.
  const cover = (project) => project.cover ?? project.images[0];
  const cardMax = Math.min(...projects.map((project) => maxWidth(size(cover(project)), 4 / 5)));
  const cards = projects.map((project) => {
    const { width, height } = size(cover(project));
    return `            <article class="portfolio-card">
              <a class="story-link" href="${projectUrl(project)}">
                <div class="story-media"><img src="${photo(cover(project))}" alt="${esc(project.name)}, ${esc(project.location)}" width="${width}" height="${height}" loading="lazy" decoding="async" /></div>
                <div class="story-caption"><h3>${esc(project.name)}</h3><p>${esc(project.location)}</p></div>
              </a>
            </article>`;
  }).join("\n");
  return `          <div class="portfolio-grid" style="--card-max:${cardMax}px">
${cards}
          </div>`;
}

let portfolioHtml = fillRegion(template, "portfolio-hero", portfolioHeroHtml());
portfolioHtml = fillRegion(portfolioHtml, "portfolio-grid", portfolioGridHtml());
fs.writeFileSync(path.join(root, "portfolio.html"), portfolioHtml);
console.log("wrote portfolio.html");

fs.mkdirSync(path.join(root, "portfolio"), { recursive: true });
projects.forEach((project, index) => {
  const file = path.join(root, "portfolio", `${project.slug}.html`);
  fs.writeFileSync(file, page(project, index));
  console.log(`wrote ${path.relative(root, file)}`);
});
