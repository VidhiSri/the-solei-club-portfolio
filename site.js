const photo = (number) => `/assets/klaudia-${number}.jpg`;
/* width="…" height="…" attributes for a photo (natural size from data.js), so the page does not shift as it loads. */
const photoDims = (number) => (photoSizes[number] ? `width="${photoSizes[number][0]}" height="${photoSizes[number][1]}" ` : "");

/* S3: "Selected stories." cards with a postcard that appears on hover / focus / "Open postcard" tap. */
function storyCard(slug) {
  const index = projects.findIndex((project) => project.slug === slug);
  if (index < 0) return "";
  const project = projects[index];
  const number = postcardNumber(index);
  return `<article class="story-card" data-reveal>
    <a class="story-link" href="${projectUrl(project)}">
      <div class="story-media">
        <img src="${photo(project.images[0])}" alt="${project.name}, ${project.location}" ${photoDims(project.images[0])}loading="lazy" decoding="async" />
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

/* S7: pocket guides carousel. The centre slide is the current guide; its neighbours peek in at the sides.
   Every slide links to its guide page; arrows, dots, ←/→ keys and horizontal swipe/scroll move the carousel.
   Phones (≤600px, styles.css): one full-width card with only the next card's edge peeking in; tapping that edge moves on. */
const singleGuideLayout = window.matchMedia("(max-width: 600px)");
const guideSlides = document.querySelector("#travel-guides");
const guidePagination = document.querySelector("#guide-pagination");
const featuredGuides = featuredGuideSlugs.map((slug) => pocketGuides.find((guide) => guide.slug === slug)).filter(Boolean);
let guideIndex = 0;
function renderGuides() {
  const total = featuredGuides.length;
  const visibleGuides = [-1, 0, 1].map((offset) => (guideIndex + offset + total) % total);
  guideSlides.innerHTML = visibleGuides.map((index, position) => {
    const guide = featuredGuides[index];
    const active = position === 1;
    return `<article class="travel-card${active ? " is-active" : " is-neighbor"}" aria-roledescription="slide" aria-label="${index + 1} of ${total}: ${guide.name}">
      <a class="guide-card-link" href="${guideUrl(guide)}" draggable="false"${active ? "" : ' tabindex="-1"'}>
        <div class="guide-image-wrap"><img src="${photo(guide.image)}" alt="${guide.alt}" ${photoDims(guide.image)}style="${coverStyle(guide)}" draggable="false" ${active ? "" : 'loading="lazy" '}decoding="async" /></div>
        <div class="guide-copy"><p class="eyebrow">${guide.country}</p><h3>${guide.name}</h3><p class="guide-caption">${guide.caption}</p><p class="guide-detail">${guide.detail}</p><span class="guide-open">Open the guide <span aria-hidden="true">→</span></span></div>
      </a>
    </article>`;
  }).join("");
  // Dots are updated in place (not re-rendered) so keyboard focus stays on the dot that was pressed.
  if (!guidePagination.children.length) {
    guidePagination.innerHTML = featuredGuides.map((guide, index) => `<button class="guide-dot" type="button" aria-label="Show the ${guide.name} pocket guide" data-guide-index="${index}"></button>`).join("");
  }
  [...guidePagination.children].forEach((dot, index) => {
    dot.classList.toggle("is-active", index === guideIndex);
    dot.setAttribute("aria-current", String(index === guideIndex));
  });
  document.querySelector("#guide-count").textContent = `${String(guideIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  document.querySelector("#guide-status").textContent = `${featuredGuides[guideIndex].name}, guide ${guideIndex + 1} of ${total}`;
}
function changeGuide(step) {
  guideIndex = (guideIndex + step + featuredGuides.length) % featuredGuides.length;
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
    if (singleGuideLayout.matches && event.target.closest(".is-neighbor")) { event.preventDefault(); changeGuide(1); }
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

/* S10: testimonials slider. All quotes sit in one grid cell, so the slider is always as tall as the longest
   quote and never jumps; only the current one is visible. Longer quotes get slightly smaller type.
   Arrows, ←/→ keys (when the slider has focus) and horizontal swipe move between quotes. */
const quoteSlides = document.querySelector("#testimonial-slides");
if (quoteSlides) {
  const total = testimonials.length;
  const pad = (number) => String(number).padStart(2, "0");
  const quoteSize = (text) => (text.length > 290 ? "is-long" : text.length > 250 ? "is-medium" : "is-short");
  quoteSlides.innerHTML = testimonials.map((item, index) => `<figure class="testimonial-slide ${quoteSize(item.quote)}" aria-roledescription="slide" aria-label="${index + 1} of ${total}">
      <blockquote>${item.quote}</blockquote>
      <figcaption><span class="testimonial-by">${item.by}</span><span class="testimonial-place">${item.place}</span></figcaption>
    </figure>`).join("");
  const slides = [...quoteSlides.children];
  let quoteIndex = 0;
  const showQuote = (announce) => {
    slides.forEach((slide, index) => {
      const active = index === quoteIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
    document.querySelector("#quote-count").textContent = `${pad(quoteIndex + 1)} / ${pad(total)}`;
    if (announce) document.querySelector("#quote-status").textContent = `Testimonial ${quoteIndex + 1} of ${total}: ${testimonials[quoteIndex].by}`;
  };
  const changeQuote = (step) => {
    quoteIndex = (quoteIndex + step + total) % total;
    showQuote(true);
  };
  showQuote(false);
  document.querySelector("#previous-quote").addEventListener("click", () => changeQuote(-1));
  document.querySelector("#next-quote").addEventListener("click", () => changeQuote(1));
  const quoteSlider = document.querySelector(".testimonial-slider");
  quoteSlider.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") { event.preventDefault(); changeQuote(-1); }
    if (event.key === "ArrowRight") { event.preventDefault(); changeQuote(1); }
  });
  let quotePointerStart = null;
  quoteSlider.addEventListener("pointerdown", (event) => { quotePointerStart = { x: event.clientX, y: event.clientY }; });
  quoteSlider.addEventListener("pointercancel", () => { quotePointerStart = null; });
  quoteSlider.addEventListener("pointerup", (event) => {
    if (!quotePointerStart || event.target.closest("button")) { quotePointerStart = null; return; }
    const dx = event.clientX - quotePointerStart.x;
    const dy = event.clientY - quotePointerStart.y;
    quotePointerStart = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    changeQuote(dx < 0 ? 1 : -1);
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

/* Project page lightbox (the dialog is written into portfolio/<slug>.html by tools/build-project-pages.js). */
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

/* S11: contact form on /services (#contact). Sends via FormSubmit's AJAX endpoint (honeypot _honey, _subject, _template);
   on failure one error message offers the mailto fallback. ?service=<slug> (visual-content, travel-guide, social-media, custom-guide)
   preselects the "Interested service" dropdown. Validation messages are our own (the form has novalidate). */
const contactForm = document.querySelector("#contact-form");
if (contactForm) {
  const serviceSelect = contactForm.querySelector("#contact-service");
  const requestedService = new URLSearchParams(window.location.search).get("service");
  const requestedOption = requestedService && [...serviceSelect.options].find((option) => option.dataset.service === requestedService);
  if (requestedOption) serviceSelect.value = requestedOption.value;

  const note = document.querySelector("#contact-form-note");
  const success = document.querySelector("#contact-success");
  const submitButton = contactForm.querySelector("[type=submit]");
  const defaultNote = note.textContent;
  const requiredFields = [...contactForm.querySelectorAll("[required]")];
  const fieldMessage = (field) => {
    if (field.validity.valueMissing || !field.value.trim()) return field.dataset.errorEmpty;
    if (!field.validity.valid) return field.dataset.errorInvalid || field.dataset.errorEmpty;
    return "";
  };
  const showFieldError = (field) => {
    const message = fieldMessage(field);
    document.querySelector(`#${field.id}-error`).textContent = message;
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
    return !message;
  };
  // Once a field has shown an error, it re-checks as the visitor types, so the message clears as soon as it is fixed.
  requiredFields.forEach((field) => field.addEventListener("input", () => { if (field.hasAttribute("aria-invalid")) showFieldError(field); }));
  requiredFields.forEach((field) => field.addEventListener("blur", () => { if (field.value.trim()) showFieldError(field); }));

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const invalid = requiredFields.filter((field) => !showFieldError(field));
    if (invalid.length) {
      note.textContent = invalid.length === 1 ? "Please check the highlighted field." : `Please check the ${invalid.length} highlighted fields.`;
      note.classList.add("is-error");
      invalid[0].focus();
      return;
    }
    submitButton.disabled = true;
    submitButton.textContent = "Sending…";
    note.classList.remove("is-error");
    note.textContent = "Sending your message…";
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
      note.textContent = defaultNote;
      contactForm.hidden = true;
      success.hidden = false;
      success.focus();
    } catch (error) {
      const mailto = document.createElement("a");
      mailto.href = "mailto:thesoleiclub@gmail.com";
      mailto.textContent = "thesoleiclub@gmail.com";
      note.replaceChildren("Sorry, your message couldn’t be sent just now. Please try again, or email me at ", mailto, ".");
      note.classList.add("is-error");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Send message";
    }
  });
  document.querySelector("#contact-again").addEventListener("click", () => {
    success.hidden = true;
    contactForm.hidden = false;
    contactForm.querySelector("#contact-name").focus();
  });
}

document.querySelectorAll(".section-intro, .about-photo-wrap, .about-copy, .service-item, .testimonial-inner, .contact-band, .instagram-grid a, .site-footer").forEach((element) => element.setAttribute("data-reveal", ""));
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

/* S8: The Solei Atlas map (/pocket-guides) and the "Saved places" map on each guide page.
   Leaflet is self-hosted in /vendor/leaflet (1.9.4); CARTO Positron tiles load from their CDN. If Leaflet is missing, the static list written into the map
   frame by tools/build-guide-pages.js stays in place (and the guide cards below still work). */
const mapElements = document.querySelectorAll(".solei-map");
if (mapElements.length && window.L) {
  const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pinIcon = (label, variant = "") => L.divIcon({
    className: `solei-pin${variant ? ` solei-pin-${variant}` : ""}`,
    html: `<span class="solei-pin-dot"></span>${label ? `<span class="solei-pin-label">${escapeHtml(label)}</span>` : ""}`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -14],
  });
  const baseMap = (element, options) => {
    element.querySelector(".map-fallback")?.remove();
    const map = L.map(element, { scrollWheelZoom: false, zoomControl: false, attributionControl: false, ...options });
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.control.attribution({ position: "bottomleft", prefix: '<a href="https://leafletjs.com" target="_blank" rel="noreferrer">Leaflet</a>' }).addTo(map);
    // Esri World Light Gray Canvas: muted, keyless basemap (attribution required).
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", {
      attribution: 'Tiles &copy; <a href="https://www.esri.com" target="_blank" rel="noreferrer">Esri</a> &mdash; Esri, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 16,
    }).addTo(map);
    // Scroll-wheel zoom only after the map is clicked (so the page scroll is never trapped); off again on leaving it.
    const frame = element.closest(".atlas-map-frame");
    map.on("click focus", () => { map.scrollWheelZoom.enable(); frame?.classList.add("is-zoom-ready"); });
    map.on("mouseout", () => { map.scrollWheelZoom.disable(); frame?.classList.remove("is-zoom-ready"); });
    element.classList.add("is-ready");
    return map;
  };

  mapElements.forEach((element) => {
    if (element.dataset.map === "atlas") {
      const map = baseMap(element, { minZoom: 2, maxZoom: 12 });
      // A pin opens its guide straight away (click, tap or Enter); hover / keyboard focus shows a name + caption tooltip.
      const markers = pocketGuides.map((guide) => {
        const marker = L.marker([guide.lat, guide.lng], { icon: pinIcon(guide.name), alt: `${guide.name} pocket guide`, riseOnHover: true })
          .bindTooltip(`<span class="map-tooltip-name">${escapeHtml(guide.name)}</span><span class="map-tooltip-caption">${escapeHtml(guide.caption)}</span><span class="map-tooltip-open">Open the guide <span aria-hidden="true">→</span></span>`, { className: "solei-tooltip", direction: "top", offset: [0, -16], opacity: 1 })
          .on("click", () => { window.location.href = guideUrl(guide); })
          .on("keypress", (event) => { if (event.originalEvent.key === "Enter") window.location.href = guideUrl(guide); })
          // The icon element only exists once the map has a view, so it is labelled as a link when it is added.
          .on("add", () => {
            const pin = marker.getElement();
            pin.setAttribute("role", "link");
            pin.setAttribute("aria-label", `Open the ${guide.name} pocket guide: ${guide.caption}`);
          });
        return marker.addTo(map);
      });
      map.fitBounds(L.featureGroup(markers).getBounds(), { padding: element.clientWidth < 600 ? [44, 44] : [90, 90], maxZoom: 6 });
      return;
    }
    const guide = pocketGuides.find((item) => item.slug === element.dataset.guide);
    if (!guide) return;
    const saved = guide.savedPlaces || [];
    const map = baseMap(element, { minZoom: 3 });
    L.marker([guide.lat, guide.lng], { icon: pinIcon(guide.name), title: guide.name, alt: guide.name, keyboard: false, interactive: false }).addTo(map);
    const pins = saved.map((place) => L.marker([place.lat, place.lng], { icon: pinIcon("", "small"), title: place.name, alt: place.name })
      .bindPopup(`<span class="map-popup map-popup-place"><span class="map-popup-copy">${place.type ? `<span class="map-popup-country">${escapeHtml(place.type)}</span>` : ""}<span class="map-popup-name">${escapeHtml(place.name)}</span><a class="map-popup-open" href="${escapeHtml(place.googleMapsUrl || googleMapsSearchUrl(`${place.name}, ${guide.name}`))}" target="_blank" rel="noreferrer">Google Maps <span aria-hidden="true">↗</span></a></span></span>`, { className: "solei-popup", maxWidth: 260 })
      .addTo(map));
    if (pins.length) map.fitBounds(L.featureGroup(pins).getBounds().extend([guide.lat, guide.lng]), { padding: [48, 48], maxZoom: 15 });
    else map.setView([guide.lat, guide.lng], guide.zoom || 12);
  });
}
