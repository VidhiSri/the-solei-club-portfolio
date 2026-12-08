/*
 * The Solei Club: shared project, postcard and testimonial data.
 *
 * Edit names, places, categories, photos and postcard lines here.
 * - "category" is the kind of place (Hotel, Private villa, ...); optional "note" holds extra detail
 *   (e.g. the neighbourhood or brand) and is shown quietly on the project page postcard.
 * - Postcard numbers follow the order of this list (first project = No. 001).
 * - "images" are photo numbers in /assets (klaudia-<number>.jpg); the first one is the cover photo.
 * - Optional "cover": a different photo number for the project's card on /portfolio (used when the
 *   portfolio hero already shows images[0], so the same photo never appears twice on that page).
 * - The homepage reads this file directly in the browser.
 * - The portfolio page (portfolio.html) and project pages (portfolio/<slug>.html) are plain static HTML made from this file.
 *   After changing anything here, run `node tools/build-project-pages.js` once and commit the result.
 */
const projects = [
  {
    slug: "hacienda-by-wabi",
    name: "Hacienda by Wabi",
    location: "Tulum, Mexico",
    category: "Private villa",
    images: [2, 3, 4, 5, 6],
    postcard: { from: "Tulum", line: "Warm stone, jungle light and the slowest afternoons." },
  },
  {
    slug: "sunn-salt-villa",
    name: "Sun’n Salt Villa",
    location: "Corfu, Greece",
    category: "Private villa",
    images: [41, 38, 39, 35, 36, 37, 42],
    postcard: { from: "Corfu", line: "A little story from the Ionian Sea." },
  },
  {
    slug: "palacio-ludovice",
    name: "Palácio Ludovice",
    location: "Lisbon, Portugal",
    category: "Wine Experience Hotel",
    images: [18, 17, 19, 14, 15, 16],
    cover: 16,
    postcard: { from: "Lisbon", line: "Old palace walls, a glass of wine and golden Lisbon light." },
  },
  {
    slug: "hotel-indigo-krakow",
    name: "Hotel Indigo Krakow",
    location: "Krakow, Poland",
    category: "Hotel",
    note: "Wawel Castle",
    images: [9, 8, 10, 11, 12],
    postcard: { from: "Krakow", line: "Morning walks in the shadow of Wawel Castle." },
  },
  {
    slug: "hotel-indigo-venice",
    name: "Hotel Indigo Venice",
    location: "Venice, Italy",
    category: "Hotel",
    note: "Sant’Elena by IHG",
    images: [20, 21, 22],
    postcard: { from: "Venice", line: "The quiet side of the lagoon, far from the crowds." },
  },
  {
    slug: "fraser-suites-hamburg",
    name: "Fraser Suites",
    location: "Hamburg, Germany",
    category: "Hotel",
    images: [24, 23, 25, 26, 27],
    postcard: { from: "Hamburg", line: "Grand old rooms and a city that feels like home." },
  },
  {
    slug: "hotel-pullman-budapest",
    name: "Hotel Pullman",
    location: "Budapest, Hungary",
    category: "Hotel",
    images: [31, 30, 32, 33, 34],
    postcard: { from: "Budapest", line: "Slow breakfasts, cosy corners and evenings by the Danube." },
  },
  {
    slug: "clipper-boardinghouse-hamburg",
    name: "Clipper Boardinghouse",
    location: "Hamburg, Germany",
    category: "Hotel",
    images: [44, 46, 47, 48, 49],
    postcard: { from: "Hamburg", line: "A home by the water, for stays that last a little longer." },
  },
];

/*
 * Hero photo(s) behind "The portfolio." on /portfolio (photo numbers in /assets, like "images" above).
 * Interim until a landscape original arrives: three photos of the Palácio Ludovice restaurant and bar sit
 * edge to edge (no seams) so they read as one wide interior, the middle one widest. With a single photo
 * (e.g. a landscape original: portfolioHero = [{ image: 60, alt: "..." }]) it fills the full width.
 * Each photo is never drawn wider than its file allows, so larger originals fill more by themselves.
 * Keep these out of the Palácio card on /portfolio (see "cover" above).
 * After changing this, run `node tools/build-project-pages.js` once.
 */
const portfolioHero = [
  { image: 17, alt: "Marble tables and rattan chairs in the restaurant at Palácio Ludovice, Lisbon, beneath its tall arched entrance" },
  { image: 18, alt: "The restaurant at Palácio Ludovice, Lisbon: velvet banquettes beneath warmly lit bookshelves" },
  { image: 19, alt: "A glass of white wine on a marble bar in front of the wine wall at Palácio Ludovice" },
];

/* The three projects shown under "Selected stories." on the homepage. */
const featuredProjectSlugs = ["hacienda-by-wabi", "sunn-salt-villa", "palacio-ludovice"];

/*
 * Pocket guides (S7 homepage preview, S8 The Solei Atlas /pocket-guides + guide pages /pocket-guides/<slug>).
 * The Atlas map, the guide cards and the guide pages all come from this list (in this order; prev/next follow it).
 * - "image" is a photo number in /assets like above (the guide's cover); "lat"/"lng" place its map pin;
 *   optional "zoom" sets how close the guide page's map starts (default 12 = city; 10 suits an island).
 * - "detail" is the short intro under the guide's name.
 * - "imagePosition" (optional) is the cover's focal point wherever it is cropped (CSS object-position, default "50% 0"
 *   = keep the top, where the "Pocket Guide" lettering sits); hover zooms grow from the same point so nothing at the edge is cut.
 * - "projects" lists matching hotel projects by slug; they appear as cards in "Where to stay" at the end of the guide.
 *   While the list is empty that section says "Hotel stories from {city} coming soon" with a link to the portfolio.
 * - "sectionTitles" (optional) renames a chapter for this guide, e.g. { gems: "Hidden gems" } for a city without beaches.
 * - Chapters ("recommendations", "restaurants", "gems", "sights") are lists of places:
 *     { name: "Café name", type: "Café", area: "Alfama", note: "One or two lines in Klaudia’s words.", googleMapsUrl: "https://maps.app.goo.gl/..." }
 *   ("type", "area", "note" and "googleMapsUrl" are optional). An empty list shows an elegant "coming soon" note.
 * - "savedPlaces" are the pins on the guide's "Saved places" map:
 *     { name: "Place name", type: "Restaurant", lat: 38.7101, lng: -9.1366, googleMapsUrl: "https://maps.app.goo.gl/..." }
 *   While the list is empty the map shows the city pin and "Saved places coming soon".
 * After changing anything here, run `node tools/build-guide-pages.js` once and commit the result.
 */
const pocketGuides = [
  {
    slug: "warsaw", name: "Warsaw", country: "Poland", caption: "City strolls",
    detail: "A little local guide to slow mornings, tucked-away cafés, and the streets worth wandering.",
    image: 54, alt: "Klaudia crossing a Warsaw street with the Palace of Culture and Science behind her",
    lat: 52.2297, lng: 21.0122,
    sectionTitles: { gems: "Hidden gems" },
    projects: [],
    recommendations: [], restaurants: [], gems: [], sights: [], savedPlaces: [],
  },
  {
    slug: "rome", name: "Rome", country: "Italy", caption: "Iconic landmarks",
    detail: "Beautiful corners, memorable meals, and a few favourite ways to experience the Eternal City.",
    image: 55, imagePosition: "50% 0", alt: "Klaudia tasting fresh fruit at a market stall in Rome",
    lat: 41.9028, lng: 12.4964,
    sectionTitles: { gems: "Hidden gems" },
    projects: [],
    recommendations: [], restaurants: [], gems: [], sights: [], savedPlaces: [],
  },
  {
    slug: "zakynthos", name: "Zakynthos", country: "Greece", caption: "Island days",
    detail: "Clear-water coves, sunlit stops, and the island moments you’ll want to linger over.",
    image: 56, alt: "Klaudia looking out over the turquoise water of a Zakynthos cove",
    lat: 37.7870, lng: 20.8999, zoom: 10,
    projects: [],
    recommendations: [], restaurants: [], gems: [], sights: [], savedPlaces: [],
  },
  {
    slug: "lisbon", name: "Lisbon", country: "Portugal", caption: "Rooftops & tiles",
    detail: "A collection of hillside views, tiled streets, and places to pause for one more pastel de nata.",
    image: 57, alt: "Klaudia on the riverside beach in front of Belém Tower, Lisbon",
    lat: 38.7223, lng: -9.1393,
    projects: ["palacio-ludovice"],
    recommendations: [], restaurants: [], gems: [], sights: [], savedPlaces: [],
  },
];

/*
 * The chapters of every guide page, in order. "title" is the default heading ("sectionTitles" on a guide overrides it);
 * "soon" is the quiet note shown while a chapter is still empty ({city} becomes the guide's name).
 */
const guideSections = [
  { key: "recommendations", title: "Personal recommendations", soon: "Klaudia’s own favourites in {city}: the places she returns to, and the ones she tells friends about first." },
  { key: "restaurants", title: "Restaurants & cafés", soon: "Long breakfasts, slow lunches and the tables worth booking ahead, gathered one meal at a time." },
  { key: "gems", title: "Beaches & hidden gems", soon: "Quiet corners, secret viewpoints and the spots most visitors walk straight past." },
  { key: "sights", title: "Activities & sights", soon: "The classics done beautifully, plus a few experiences that make {city} feel like yours." },
];

/* The three guides in the homepage carousel, in order (the first one starts in the centre). */
const featuredGuideSlugs = ["lisbon", "rome", "zakynthos"];

/* "project" links a review to its project page (use the project's slug). */
const testimonials = [
  { project: "hacienda-by-wabi", quote: "Working with Klaudia was effortless and inspiring. She understood the feeling we wanted to evoke and translated it into visuals that were both artistic and emotionally rich. The photos and videos made our listing stand out in a sea of sameness.", by: "Hacienda by Wabi", place: "Tulum, Mexico" },
  { project: "sunn-salt-villa", quote: "Klaudia didn’t just photograph our villa — she captured its essence. Her eye for detail and the relaxed, sun-soaked mood she created made our space feel truly alive. The content she delivered helped us connect with exactly the kind of guests we dreamed of welcoming.", by: "Sun’n Salt Villa", place: "Corfu, Greece" },
  { project: "hotel-pullman-budapest", quote: "Working with Klaudia was super easy, her creative vision in terms of lifestyle photos was perfectly aligning with our brand. She took the time to thoughtfully showcase every part of the guest journey from slow breakfasts to the inviting atmosphere of our bar, the cozy details in each room and quiet staycation moments.", by: "Hotel Pullman", place: "Budapest, Hungary" },
];

/* Natural pixel size [width, height] of each /assets/klaudia-<number>.jpg, so images drawn by site.js carry
   width/height attributes (no layout shift). Update the entry if a photo file is replaced. */
const photoSizes = { 0: [1536, 1024], 1: [559, 496], 2: [450, 800], 3: [600, 800], 4: [600, 800], 5: [600, 800], 6: [600, 800], 8: [600, 800], 9: [600, 800], 10: [600, 800], 11: [1200, 1600], 12: [600, 800], 14: [534, 799], 15: [799, 534], 16: [534, 799], 17: [534, 799], 18: [1069, 1600], 19: [534, 799], 20: [534, 799], 21: [534, 799], 22: [534, 799], 23: [600, 800], 24: [450, 800], 25: [450, 800], 26: [1200, 1600], 27: [534, 799], 30: [900, 1600], 31: [900, 1600], 32: [600, 800], 33: [600, 800], 34: [900, 1600], 35: [890, 1599], 36: [900, 1600], 37: [899, 1599], 38: [899, 1599], 39: [600, 800], 41: [600, 800], 42: [600, 800], 44: [600, 800], 46: [600, 800], 47: [900, 1600], 48: [450, 800], 49: [600, 800], 50: [534, 799], 54: [619, 610], 55: [534, 609], 56: [615, 616], 57: [607, 609] };

/* Public address used for Open Graph links (og:url, og:image). Change once the custom domain is live. */
const siteUrl = "https://the-solei-club.pages.dev";

/* Helpers shared by the site script and the page generator. */
const postcardNumber = (index) => String(index + 1).padStart(3, "0");
const projectUrl = (project) => `/portfolio/${project.slug}`;
const guideUrl = (guide) => `/pocket-guides/${guide.slug}`;
/* Inline style that keeps a guide cover's focal point in view, at rest and while a hover zoom grows from it. */
const coverStyle = (guide) => { const position = guide.imagePosition || "50% 0"; return `object-position:${position};transform-origin:${position}`; };
const googleMapsSearchUrl = (query) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
const postmarkSvg = (from, number) => `<svg class="postmark" viewBox="0 0 100 64" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="1"><path d="M2 22c6-4 12 4 18 0s12-4 18 0"/><path d="M2 32c6-4 12 4 18 0s12-4 18 0"/><path d="M2 42c6-4 12 4 18 0s12-4 18 0"/><circle cx="68" cy="32" r="28"/><circle cx="68" cy="32" r="22.5" stroke-dasharray="1.5 2.5"/></g><text x="68" y="31" text-anchor="middle">${from.toUpperCase()}</text><text class="postmark-no" x="68" y="42" text-anchor="middle">No. ${number}</text></svg>`;

if (typeof module !== "undefined") module.exports = { siteUrl, photoSizes, projects, portfolioHero, featuredProjectSlugs, pocketGuides, guideSections, featuredGuideSlugs, testimonials, postcardNumber, projectUrl, guideUrl, coverStyle, googleMapsSearchUrl, postmarkSvg };
