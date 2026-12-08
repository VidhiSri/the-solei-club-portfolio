#!/usr/bin/env node
/*
 * Writes the static project pages portfolio/<slug>.html from /data.js.
 * Convenience tool only: the site needs no build step, and nothing in deployment runs this.
 * Usage (from the repo root):  node tools/build-project-pages.js
 * Header and footer markup are copied from portfolio.html so every page stays identical.
 */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const { projects, testimonials, postcardNumber, projectUrl, postmarkSvg } = require(path.join(root, "data.js"));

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
const maxWidth = ({ width, height }, ratio = width / height) => Math.round(1.1 * Math.min(width, height * ratio));

// Shared chrome from portfolio.html: everything before <main> and from </main> on.
const template = fs.readFileSync(path.join(root, "portfolio.html"), "utf8");
const head = template.slice(0, template.indexOf("    <main id=\"main\">"));
const foot = template.slice(template.indexOf("    </main>") + "    </main>\n".length);
const indexHtml = fs.readFileSync(path.join(root, "index.html"), "utf8");
const galleryDialog = indexHtml.match(/ *<dialog class="gallery-dialog"[\s\S]*?<\/dialog>\n/)[0];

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

  let html = head
    .replace(/<title>[^<]*<\/title>/, `<title>${esc(title)} — The Solei Club</title>`)
    .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`)
    .replace('<link rel="stylesheet" href="/styles.css" />', `<link rel="preload" as="image" href="${photo(project.images[0])}" />\n    <link rel="stylesheet" href="/styles.css" />`)
    .replace('<body class="page-portfolio">', '<body class="page-project">')
    .replace('href="/portfolio" aria-current="page"', 'href="/portfolio" aria-current="true"');

  const gallery = project.images.map((image, i) => {
    const { width, height } = size(image);
    const landscape = width > height;
    const cap = maxWidth({ width, height }, landscape ? 3 / 2 : 4 / 5);
    return `            <figure class="gallery-item${landscape ? " is-landscape" : ""}" style="--max-w:${cap}px">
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
              <span class="postcard-stamp"><img src="${photo(stamp)}" alt="" loading="lazy" decoding="async" /></span>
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
          <span class="next-project-photo"><img src="${photo(next.images[0])}" alt="" loading="lazy" decoding="async" /></span>
        </a>
        <a class="back-link" href="/portfolio"><span aria-hidden="true">←</span> Back to portfolio</a>
      </nav>
    </main>
`;
  html += foot.replace("  </body>", `\n${galleryDialog}  </body>`);
  return html;
}

fs.mkdirSync(path.join(root, "portfolio"), { recursive: true });
projects.forEach((project, index) => {
  const file = path.join(root, "portfolio", `${project.slug}.html`);
  fs.writeFileSync(file, page(project, index));
  console.log(`wrote ${path.relative(root, file)}`);
});
