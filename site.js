const photo = (number) => `/assets/klaudia-${number}.jpg`;

const destinations = [
  { name: "Warsaw", caption: "City strolls", detail: "A little local guide to slow mornings, tucked-away cafés, and the streets worth wandering.", image: 54 },
  { name: "Rome", caption: "Iconic landmarks", detail: "Beautiful corners, memorable meals, and a few favorite ways to experience the Eternal City.", image: 55 },
  { name: "Zakynthos", caption: "Island days", detail: "Clear-water coves, sunlit stops, and the island moments you’ll want to linger over.", image: 56 },
  { name: "Lisbon", caption: "Rooftops & tiles", detail: "A collection of hillside views, tiled streets, and places to pause for one more pastel de nata.", image: 57 },
];

function projectCard(project, index) {
  return `<article class="project-card" data-reveal>
    <button class="project-open" type="button" data-project="${index}" aria-label="View ${project.name} photo gallery">
      <img src="${photo(project.images[0])}" alt="${project.name} in ${project.location}" loading="lazy" />
    </button>
    <div class="project-caption"><div><h3>${project.name}</h3><p>${project.location} · ${project.category}</p></div></div>
  </article>`;
}

/* S3: "Selected stories." cards with a postcard that appears on hover / focus / "Open postcard" tap. */
function storyCard(slug) {
  const index = projects.findIndex((project) => project.slug === slug);
  if (index < 0) return "";
  const project = projects[index];
  const number = postcardNumber(index);
  return `<article class="story-card" data-reveal>
    <a class="story-link" href="${projectUrl(project)}">
      <div class="story-media">
        <img src="${photo(project.images[0])}" alt="${project.name}, ${project.location}" loading="lazy" />
        <div class="postcard" id="postcard-${project.slug}" aria-hidden="true">
          <p class="postcard-no">Postcard No. ${number}</p>
          ${postmarkSvg(project.postcard.from, number)}
          <p class="postcard-greeting">Greetings from ${project.postcard.from}.</p>
          <p class="postcard-line">${project.postcard.line}</p>
          <p class="postcard-open">Open postcard <span aria-hidden="true">→</span></p>
        </div>
      </div>
      <div class="story-caption"><h3>${project.name}</h3><p>${project.location}</p></div>
    </a>
    <button class="story-toggle" type="button" aria-expanded="false" aria-controls="postcard-${project.slug}"><span class="story-toggle-label">Open postcard</span><span class="story-toggle-close" aria-hidden="true">×</span></button>
  </article>`;
}
const featuredStories = document.querySelector("#featured-stories");
if (featuredStories) {
  featuredStories.innerHTML = featuredProjectSlugs.map(storyCard).join("");
  /* The postcard is hidden from screen readers only while it is invisible: it is exposed whenever
     the card is focused or opened with the "Open postcard" button (same states that show it in CSS). */
  const syncPostcard = (card) => {
    const shown = card.classList.contains("is-postcard-open") || card.querySelector(".story-link") === document.activeElement;
    card.querySelector(".postcard").setAttribute("aria-hidden", String(!shown));
  };
  featuredStories.addEventListener("focusin", (event) => syncPostcard(event.target.closest(".story-card")));
  featuredStories.addEventListener("focusout", (event) => {
    const card = event.target.closest(".story-card");
    requestAnimationFrame(() => syncPostcard(card));
  });
  featuredStories.addEventListener("click", (event) => {
    const toggle = event.target.closest(".story-toggle");
    if (!toggle) return;
    const card = toggle.closest(".story-card");
    const open = !card.classList.contains("is-postcard-open");
    featuredStories.querySelectorAll(".story-card.is-postcard-open").forEach((other) => {
      other.classList.remove("is-postcard-open");
      other.querySelector(".story-toggle").setAttribute("aria-expanded", "false");
      other.querySelector(".story-toggle-label").textContent = "Open postcard";
      syncPostcard(other);
    });
    card.classList.toggle("is-postcard-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".story-toggle-label").textContent = open ? "Close postcard" : "Open postcard";
    syncPostcard(card);
  });
}
const allProjects = document.querySelector("#all-projects");
if (allProjects) allProjects.innerHTML = projects.map(projectCard).join("");

const guideSlides = document.querySelector("#travel-guides");
const guidePagination = document.querySelector("#guide-pagination");
let guideIndex = 0;
function renderGuides() {
  const visibleGuides = [-1, 0, 1].map((offset) => (guideIndex + offset + destinations.length) % destinations.length);
  guideSlides.innerHTML = visibleGuides.map((index, position) => {
    const destination = destinations[index];
    const active = position === 1;
    return `<article class="travel-card${active ? " is-active" : " is-neighbor"}" aria-roledescription="slide" aria-label="${index + 1} of ${destinations.length}">
      <button class="guide-card-select" type="button" data-guide-index="${index}" aria-label="Show ${destination.name} pocket guide" aria-pressed="${active}">
        <div class="guide-image-wrap"><img src="${photo(destination.image)}" alt="${destination.name} — ${destination.caption}" ${active ? "fetchpriority=high" : "loading=lazy"} /></div>
        <div class="guide-copy"><p class="eyebrow">Pocket Guide ${String(index + 1).padStart(2, "0")}</p><h3>${destination.name}</h3><p class="guide-caption">${destination.caption}</p><p class="guide-detail">${destination.detail}</p></div>
      </button>
      ${active ? '<a class="text-link guide-link" href="https://www.instagram.com/klaudiasgram/" target="_blank" rel="noreferrer">Explore on Instagram <span aria-hidden="true">↗</span></a>' : ""}
    </article>`;
  }).join("");
  guidePagination.innerHTML = destinations.map((destination, index) => `<button class="guide-dot${index === guideIndex ? " is-active" : ""}" type="button" aria-label="Show ${destination.name} pocket guide" aria-current="${index === guideIndex ? "true" : "false"}" data-guide-index="${index}"></button>`).join("");
  document.querySelector("#guide-count").textContent = `${String(guideIndex + 1).padStart(2, "0")} / ${String(destinations.length).padStart(2, "0")} · ${destinations.length} guides`;
}
function changeGuide(step) {
  guideIndex = (guideIndex + step + destinations.length) % destinations.length;
  renderGuides();
}
if (guideSlides && guidePagination) {
  renderGuides();
  document.querySelector("#guide-previous").addEventListener("click", () => changeGuide(-1));
  document.querySelector("#guide-next").addEventListener("click", () => changeGuide(1));
  const guideCarousel = document.querySelector(".guide-carousel");
  let guidePointerStart = null;
  let suppressGuideClick = false;
  let lastGuideWheel = 0;
  guideCarousel.addEventListener("pointerdown", (event) => {
    guidePointerStart = { x: event.clientX, y: event.clientY };
  });
  guideCarousel.addEventListener("pointerup", (event) => {
    if (!guidePointerStart) return;
    const dx = event.clientX - guidePointerStart.x;
    const dy = event.clientY - guidePointerStart.y;
    guidePointerStart = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    suppressGuideClick = true;
    changeGuide(dx < 0 ? 1 : -1);
    window.setTimeout(() => { suppressGuideClick = false; }, 350);
  });
  guideCarousel.addEventListener("pointercancel", () => { guidePointerStart = null; });
  guideCarousel.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaX) < 24 || Math.abs(event.deltaX) < Math.abs(event.deltaY) * 1.15) return;
    event.preventDefault();
    const now = Date.now();
    if (now - lastGuideWheel < 500) return;
    lastGuideWheel = now;
    changeGuide(event.deltaX > 0 ? 1 : -1);
  }, { passive: false });
  guideCarousel.addEventListener("keydown", (event) => {
    if (event.target.closest("input, textarea, select")) return;
    if (event.key === "ArrowLeft") { event.preventDefault(); changeGuide(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); changeGuide(1); }
  });
  guideSlides.addEventListener("click", (event) => {
    if (suppressGuideClick) { event.preventDefault(); return; }
    const button = event.target.closest("[data-guide-index]");
    if (!button) return;
    guideIndex = Number(button.dataset.guideIndex);
    renderGuides();
  });
  guidePagination.addEventListener("click", (event) => {
    const button = event.target.closest("[data-guide-index]");
    if (!button) return;
    guideIndex = Number(button.dataset.guideIndex);
    renderGuides();
  });
}
const yearElement = document.querySelector("#year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

let quoteIndex = 0;
function showQuote() {
  const quote = testimonials[quoteIndex];
  const quoteElement = document.querySelector("#testimonial-quote");
  quoteElement.textContent = `“${quote.quote}”`;
  quoteElement.classList.remove("quote-enter");
  void quoteElement.offsetWidth;
  quoteElement.classList.add("quote-enter");
  document.querySelector("#testimonial-by").textContent = quote.by;
  document.querySelector("#testimonial-place").textContent = quote.place;
  document.querySelector("#quote-count").textContent = `0${quoteIndex + 1} / 0${testimonials.length}`;
}
if (document.querySelector("#testimonial-quote")) {
  showQuote();
  document.querySelector("#previous-quote").addEventListener("click", () => {
    quoteIndex = (quoteIndex + testimonials.length - 1) % testimonials.length;
    showQuote();
  });
  document.querySelector("#next-quote").addEventListener("click", () => {
    quoteIndex = (quoteIndex + 1) % testimonials.length;
    showQuote();
  });
}

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");
const mobileNavQuery = window.matchMedia("(max-width: 1024px)");
function setMenu(open) {
  if (!menuToggle || !mainNav) return;
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  mainNav.classList.toggle("is-open", open);
}
function closeMenu() { setMenu(false); }
if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => setMenu(menuToggle.getAttribute("aria-expanded") !== "true"));
  mainNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || menuToggle.getAttribute("aria-expanded") !== "true") return;
    closeMenu();
    menuToggle.focus();
  });
  document.addEventListener("click", (event) => {
    if (menuToggle.getAttribute("aria-expanded") === "true" && !event.target.closest(".site-header")) closeMenu();
  });
  const onBreakpointChange = () => { if (!mobileNavQuery.matches) closeMenu(); };
  if (mobileNavQuery.addEventListener) mobileNavQuery.addEventListener("change", onBreakpointChange);
  else window.addEventListener("resize", onBreakpointChange);
}

const gallery = document.querySelector("#gallery");
if (gallery) {
  let currentProject = null;
  let imageIndex = 0;
  function updateGallery() {
    const image = currentProject.images[imageIndex];
    document.querySelector("#gallery-title").textContent = currentProject.name;
    document.querySelector("#gallery-location").textContent = currentProject.location;
    const galleryImage = document.querySelector("#gallery-image");
    galleryImage.src = photo(image);
    galleryImage.alt = `${currentProject.name}, photograph ${imageIndex + 1} of ${currentProject.images.length}`;
    document.querySelector("#gallery-count").textContent = `${imageIndex + 1} / ${currentProject.images.length}`;
}
function changeGallery(step) {
  if (!currentProject) return;
  imageIndex = (imageIndex + step + currentProject.images.length) % currentProject.images.length;
  updateGallery();
}
document.addEventListener("click", (event) => {
  const trigger = event.target.closest("[data-project]");
  if (!trigger) return;
  currentProject = projects[Number(trigger.dataset.project)];
  imageIndex = Number(trigger.dataset.image || 0);
  updateGallery();
  gallery.showModal();
});
document.querySelector("#gallery-close").addEventListener("click", () => gallery.close());
document.querySelector("#gallery-previous").addEventListener("click", () => changeGallery(-1));
document.querySelector("#gallery-next").addEventListener("click", () => changeGallery(1));
gallery.addEventListener("click", (event) => {
  if (event.target === gallery) gallery.close();
});
gallery.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") changeGallery(-1);
  if (event.key === "ArrowRight") changeGallery(1);
});
}

const contactDialog = document.querySelector("#contact-dialog");
if (contactDialog) {
  document.querySelectorAll("[data-contact-open]").forEach((button) => {
    button.addEventListener("click", () => contactDialog.showModal());
  });
  document.querySelector(".contact-close").addEventListener("click", () => contactDialog.close());
  contactDialog.addEventListener("click", (event) => {
    if (event.target === contactDialog) contactDialog.close();
  });
  const contactForm = document.querySelector("#contact-form");
  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const note = document.querySelector("#contact-form-note");
    const fallback = document.querySelector("#contact-form-fallback");
    const submitButton = contactForm.querySelector("[type=submit]");
    const submitLabel = "Send a message";
    submitButton.disabled = true;
    submitButton.textContent = "Sending…";
    note.textContent = "Sending your message securely…";
    fallback.hidden = true;
    try {
      const response = await fetch(contactForm.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(contactForm).entries())),
      });
      const result = await response.json();
      if (!response.ok || !(result.success === true || result.success === "true")) {
        throw new Error(result.message || "The message could not be sent.");
      }
      contactForm.reset();
      note.textContent = "Thank you — your message has been sent. Klaudia will be in touch soon.";
    } catch (error) {
      note.textContent = "We couldn’t send your message just now. Please try again or use the email link below.";
      fallback.hidden = false;
    } finally {
      submitButton.disabled = false;
      submitButton.innerHTML = `${submitLabel} <span aria-hidden="true">↗</span>`;
    }
  });
}

document.querySelectorAll(".section-intro, .about-photo-wrap, .about-copy, .services-photo-wrap, .service-item, .testimonial-inner, .contact-band, .instagram-grid a, .site-footer").forEach((element) => element.setAttribute("data-reveal", ""));
if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.classList.add("has-scroll-reveal");
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
  function observeRevealElements() {
    document.querySelectorAll("[data-reveal]:not([data-reveal-observed])").forEach((element) => {
      element.dataset.revealObserved = "true";
      revealObserver.observe(element);
    });
  }
  observeRevealElements();
}
