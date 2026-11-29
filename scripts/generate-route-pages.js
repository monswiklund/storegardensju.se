// Generates dist/<route>/index.html per route so GitHub Pages serves
// HTTP 200 with correct title/description/canonical instead of the
// 404.html SPA redirect (404 status blocks Google indexing entirely).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { seoMeta, canonicalUrl, activeJsonLd, productSeoMeta, annCeramicsSeoMeta, eventSeoMeta } from "../src/config/seoMeta.js";
import { escapeAttr, escapeHtml, escapeXml, jsonForScript, socialImageUrl } from "../src/config/prerenderEscape.js";
import { cdnAsset } from "../src/config/cdnAssets.js";
import CMS_CONTENT from "../src/data/cmsContent.generated.js";

const html = readFileSync("dist/index.html", "utf8");
const PAGE_SLUG_BY_PATH = {
  "/": "home",
  "/event": "event",
  "/event/brollop": "wedding",
  "/gruppdagar": "group-days",
  "/kurser": "courses",
  "/kurser/yoga": "yoga",
  "/kurser/konst": "art",
  "/galleri": "gallery",
  "/butik": "shop",
  "/om-oss": "about",
  "/kontakt": "contact",
  "/ann": "portfolio-ann",
};

// Share images come from the same CMS export as the page text (none in a local build).
const withCmsImage = (meta) => ({
  ...meta,
  image: socialImageUrl(CMS_CONTENT?.pages?.[PAGE_SLUG_BY_PATH[meta.path]]) || meta.image,
});

// Crawlable link graph. Googlebot discovers routes from these anchors; a
// sitemap alone leaves pages stuck in "Discovered - currently not indexed"
// because the SPA shell contains no links until JS has run.
const NAV_ROUTES = [
  { path: "/", label: "Start" },
  { path: "/event", label: "Eventlokal i Lidköping" },
  { path: "/event/brollop", label: "Bröllopslokal i Lidköping" },
  { path: "/gruppdagar", label: "Gruppdagar" },
  // Anchor text is a ranking signal, so each hub is linked by what it targets.
  { path: "/kurser", label: "Kurser i Lidköping" },
  { path: "/kurser/yoga", label: "Yoga på loftet" },
  { path: "/kurser/konst", label: "Målarkurs" },
  { path: "/evenemang", label: "Evenemang på gården" },
  { path: "/galleri", label: "Bildgalleri" },
  { path: "/butik", label: "Butik" },
  { path: "/om-oss", label: "Om oss" },
  { path: "/ann", label: "Konst av Ann Wiklund" },
  { path: "/kontakt", label: "Kontakt och hitta hit" },
];

const ROOT_PLACEHOLDER = '<div id="root"></div>';

// How long the shell stays invisible before fading in. Long enough that a
// normal mount (~200-400ms on the built bundle) never paints it, short enough
// that a slow connection still gets content instead of a blank page.
const SHELL_REVEAL_DELAY = "600ms";

// Rendered into #root, which createRoot() replaces on mount - so this is
// pre-hydration content, not hidden text. Copy must match what the React
// page actually renders.
const buildShell = (meta) => {
  const content = meta.staticContent;
  const heading = content?.h1 || meta.title;
  const paragraphs = (content?.paragraphs || [meta.description])
    .map((text) => `<p>${escapeHtml(text)}</p>`)
    .join("");
  const links = NAV_ROUTES.filter((route) => route.path !== meta.path)
    .map((route) => {
      const href = route.path === "/" ? "/" : `${route.path}/`;
      return `<li><a href="${href}">${escapeHtml(route.label)}</a></li>`;
    })
    .join("");

  // Optional Q&A block. On the course hubs this mirrors the FAQ the React page renders
  // and the FAQPage JSON-LD declares, so all three agree even for a crawler
  // that never executes the bundle.
  const faq = Array.isArray(content?.faq) ? content.faq : [];
  const faqBlock =
    faq.length > 0
      ? [
          "<section><h2>Vanliga frågor</h2><dl>",
          faq
            .map(
              ({ question, answer }) =>
                `<dt>${escapeHtml(question)}</dt><dd>${escapeHtml(answer)}</dd>`
            )
            .join(""),
          "</dl></section>",
        ].join("")
      : "";

  return [
    // Inline so the block is styled without waiting for the stylesheet.
    // opacity starts at 0 and only fades in after SHELL_REVEAL_DELAY, so a
    // normal-speed mount replaces it before anything is painted - no flash of
    // bare text. animation-fill-mode: forwards ends at opacity 1, so the text
    // is fully visible to Googlebot's renderer and is not hidden content.
    "<style>" +
      "@keyframes prerenderShellIn{from{opacity:0}to{opacity:1}}" +
      ".prerender-shell{max-width:40rem;margin:0 auto;padding:18vh 1.5rem 3rem;" +
      "font-family:'Lato',Helvetica,Arial,sans-serif;line-height:1.65;color:#333;" +
      "text-align:center;opacity:0;" +
      `animation:prerenderShellIn .4s ease ${SHELL_REVEAL_DELAY} forwards}` +
      ".prerender-shell h1{font-family:'Playfair Display',Georgia,serif;color:#000;" +
      "font-weight:600;font-size:clamp(1.6rem,4vw,2.4rem);margin-bottom:1rem}" +
      ".prerender-shell p{margin-bottom:1rem}" +
      ".prerender-shell h2{font-family:'Playfair Display',Georgia,serif;color:#000;" +
      "font-weight:600;font-size:1.2rem;margin:2rem 0 1rem}" +
      ".prerender-shell dt{font-weight:700;margin-top:1rem}" +
      ".prerender-shell dd{margin:.25rem 0 0}" +
      ".prerender-shell nav ul{list-style:none;padding:0;margin-top:2rem;display:flex;" +
      "flex-wrap:wrap;gap:.5rem 1.25rem;justify-content:center}" +
      ".prerender-shell nav a{color:hsl(160,35%,42%);text-decoration:none}" +
      "</style>",
    '<div class="prerender-shell">',
    `<h1>${escapeHtml(heading)}</h1>`,
    paragraphs,
    faqBlock,
    '<nav aria-label="Sidor på Storegården 7"><ul>',
    links,
    "</ul></nav>",
    "</div>",
  ].join("");
};

const injectShell = (source, meta) => {
  if (!source.includes(ROOT_PLACEHOLDER)) {
    throw new Error(
      `Missing ${ROOT_PLACEHOLDER} in dist/index.html - cannot inject crawlable content`
    );
  }

  return source.replace(
    ROOT_PLACEHOLDER,
    () => `<div id="root">${buildShell(meta)}</div>`
  );
};

// Function replacers: a "$1" or "$&" inside CMS copy must stay literal text.
const replaceMeta = (source, selector, content) =>
  source.replace(
    new RegExp(`(<meta\\s+${selector}\\s+content=")[^"]*(")`),
    (_, open, close) => `${open}${escapeAttr(content)}${close}`
  );

// Every published shop product gets its own 200 page, title and sitemap entry; one published
// after this build still opens through the 404.html redirect until the next build.
const productPages = (CMS_CONTENT?.shopProducts || []).map((product) =>
  productSeoMeta({
    slug: product.slug,
    title: product.title,
    description: product.description,
    image: product.image?.sizes?.card?.url || product.image?.url || null,
  })
);

// Every published event (upcoming or past) gets its own page at /evenemang/<slug>/; one published
// after this build opens through the 404.html redirect until the next build.
const eventPages = (CMS_CONTENT?.events || []).filter((event) => event.slug).map((event) => {
  const photo = event.media?.[0];
  return eventSeoMeta({
    slug: event.slug,
    title: event.title,
    description: event.description,
    image: photo?.sizes?.medium?.url || photo?.url || event.images?.[0]?.url || null,
    startAt: event.startAt,
    endAt: event.endAt,
    status: event.status,
  });
});

// Ann's ceramics page joins the sitemap and the crawl links once a piece is published; before
// that it would be an empty page, and it opens through the 404.html redirect only.
const ceramics = CMS_CONTENT?.ceramics || [];
const ceramicsPages = ceramics.length === 0 ? [] : [{
  ...annCeramicsSeoMeta,
  image: ceramics[0].image?.sizes?.medium?.url || ceramics[0].image?.url || annCeramicsSeoMeta.image,
}];
if (ceramicsPages.length > 0) {
  NAV_ROUTES.splice(NAV_ROUTES.findIndex((route) => route.path === "/ann") + 1, 0, { path: "/ann/keramik", label: "Keramik av Ann Wiklund" });
}

const publicPages = [...Object.values(seoMeta).map(withCmsImage), ...productPages, ...eventPages, ...ceramicsPages];

for (const meta of publicPages) {
  if (meta.path === "/") continue;

  let routeHtml = html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(meta.title)}</title>`)
    .replace(
      /(<meta\s+name="description"\s+content=")[^"]*(")/,
      (_, open, close) => `${open}${escapeAttr(meta.description)}${close}`
    )
    .replace(
      /(<link rel="canonical" href=")[^"]*(")/,
      (_, open, close) => `${open}${canonicalUrl(meta.path)}${close}`
    )
    .replace(
      /(<meta property="og:url" content=")[^"]*(")/,
      (_, open, close) => `${open}${canonicalUrl(meta.path)}${close}`
    );

  routeHtml = replaceMeta(
    routeHtml,
    'property="og:title"',
    meta.ogTitle || meta.title
  );
  routeHtml = replaceMeta(
    routeHtml,
    'property="og:description"',
    meta.ogDescription || meta.description
  );
  routeHtml = replaceMeta(
    routeHtml,
    'name="twitter:title"',
    meta.ogTitle || meta.title
  );
  routeHtml = replaceMeta(
    routeHtml,
    'name="twitter:description"',
    meta.ogDescription || meta.description
  );

  if (meta.image) {
    routeHtml = replaceMeta(routeHtml, 'property="og:image"', meta.image);
    routeHtml = replaceMeta(routeHtml, 'name="twitter:image"', meta.image);
  }

  const jsonLd = activeJsonLd(meta);
  if (jsonLd.length > 0) {
    routeHtml = routeHtml.replace(
      "</head>",
      () => `    <script type="application/ld+json" data-seo-jsonld="route">${jsonForScript(jsonLd)}</script>\n  </head>`
    );
  }

  if (meta.robots) {
    routeHtml = routeHtml.replace(
      "</head>",
      () => `    <meta name="robots" content="${escapeAttr(meta.robots)}" />\n  </head>`
    );
  }

  if (routeHtml === html) {
    throw new Error(`No meta replaced for ${meta.path} - check regexes`);
  }

  routeHtml = injectShell(routeHtml, meta);

  mkdirSync(`dist${meta.path}`, { recursive: true });
  writeFileSync(`dist${meta.path}/index.html`, routeHtml);
  console.log(`generated dist${meta.path}/index.html`);
}

// The admin and the shop flow are real React routes too, but have no public SEO
// metadata. Give GitHub Pages a static entry point without adding them to the
// crawlable site graph or injecting the public prerender shell. Stripe sends the
// buyer back to /success and /cancel with a full page load, so these must exist.
const APP_ONLY_ROUTES = [
  { path: "/admin", title: "Administration – Storegården 7" },
  { path: "/varukorg", title: "Varukorg – Storegården 7" },
  { path: "/checkout", title: "Kassa – Storegården 7" },
  { path: "/success", title: "Tack för din beställning – Storegården 7" },
  { path: "/cancel", title: "Betalningen avbröts – Storegården 7" },
];

for (const { path, title } of APP_ONLY_ROUTES) {
  const appHtml = html
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
    .replace(
      "</head>",
      '    <meta name="robots" content="noindex, nofollow" />\n  </head>'
    );

  mkdirSync(`dist${path}`, { recursive: true });
  writeFileSync(`dist${path}/index.html`, appHtml);
  console.log(`generated dist${path}/index.html`);
}

// Legacy URLs that moved. GitHub Pages serves static files only - it cannot
// 301 - so the old path keeps returning 200 with a redirect page: canonical and
// og:url point at the new URL, a meta refresh moves real visitors, and the body
// carries a plain link for anyone (or anything) that ignores the refresh.
// Deliberately not noindex: Google treats meta-refresh + canonical as a soft
// redirect and consolidates the old URL's signals into the new one, which
// noindex would block.
const LEGACY_REDIRECTS = [
  { from: "/konst", to: "/kurser/konst" },
  { from: "/mohippa", to: "/gruppdagar" },
];

for (const { from, to } of LEGACY_REDIRECTS) {
  const target = canonicalUrl(to);
  const redirectHtml = [
    "<!doctype html>",
    '<html lang="sv">',
    "  <head>",
    '    <meta charset="utf-8" />',
    '    <meta name="viewport" content="width=device-width, initial-scale=1" />',
    `    <meta http-equiv="refresh" content="0; url=${target}" />`,
    `    <link rel="canonical" href="${target}" />`,
    `    <title>Sidan har flyttat till ${escapeHtml(to)}/</title>`,
    "  </head>",
    "  <body>",
    `    <p>Sidan har flyttat. <a href="${target}">Fortsätt till ${escapeHtml(to)}/</a></p>`,
    `    <script>window.location.replace(${JSON.stringify(`${to}/`)});</script>`,
    "  </body>",
    "</html>",
    "",
  ].join("\n");

  mkdirSync(`dist${from}`, { recursive: true });
  writeFileSync(`dist${from}/index.html`, redirectHtml);
  console.log(`generated dist${from}/index.html (redirect -> ${to}/)`);
}

// The home page keeps dist/index.html's own meta but needs the same crawlable
// shell - it is the entry point Google reaches first.
const homeMeta = withCmsImage(seoMeta.home);
let homeHtml = html;
if (homeMeta.image) {
  homeHtml = replaceMeta(homeHtml, 'property="og:image"', homeMeta.image);
  homeHtml = replaceMeta(homeHtml, 'name="twitter:image"', homeMeta.image);
}
// The brand logo is the home page's LCP element: fetch it before the bundle has run. The original,
// not the 4:3 card crop, because the mark is 1112x399 and the crop would cut it.
const logoUrl = CMS_CONTENT?.pages?.site?.images?.["brand.logo"]?.url || cdnAsset("/images/logoTransp_cropped.png");
homeHtml = homeHtml.replace(
  "</head>",
  () => `    <link rel="preload" as="image" fetchpriority="high" href="${escapeAttr(logoUrl)}" />\n  </head>`
);
writeFileSync("dist/index.html", injectShell(homeHtml, homeMeta));
console.log("injected crawlable shell into dist/index.html");

// Generated from the same metadata as the pages, so the sitemap cannot list a
// route or image the build did not produce. No lastmod: a hand-set date that
// does not follow content changes is worse than none.
// A noindex page in the sitemap sends crawlers mixed signals.
const sitemapEntries = publicPages.filter((meta) => !/noindex/.test(meta.robots ?? "")).map((meta) => {
  const image = meta.image
    ? `\n    <image:image><image:loc>${escapeXml(meta.image)}</image:loc></image:image>`
    : "";
  return `  <url>\n    <loc>${escapeXml(canonicalUrl(meta.path))}</loc>${image}\n  </url>`;
});
writeFileSync(
  "dist/sitemap.xml",
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...sitemapEntries,
    "</urlset>",
    "",
  ].join("\n")
);
console.log(`generated dist/sitemap.xml (${sitemapEntries.length} routes)`);
