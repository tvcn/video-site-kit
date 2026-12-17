// TVCN interactive core (logic only; relies on data chunk loaded before boot).
function tr(value) {
  if (value && typeof value === "object") return value[state.lang] || value.zh || "";
  return value == null ? "" : String(value);
}
function dg(zh, en) {
  return state.lang === "zh" ? zh : en;
}
function t(key) { return COPY[state.lang] && COPY[state.lang][key] ? COPY[state.lang][key] : key; }
function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
function cookie(name) {
  const m = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}
function local(name) {
  try { return localStorage.getItem(name); } catch (e) { return null; }
}
function savePref(name, value) {
  try { localStorage.setItem("tvcn." + name, value); } catch (e) {}
  if (location.protocol === "http:" || location.protocol === "https:") {
    document.cookie = name + "=" + encodeURIComponent(value) + "; Path=/; Domain=.tvcn.org; SameSite=Lax";
  }
}
function parseRoute() {
  const search = new URLSearchParams(location.search);
  const raw = search.get("r") || "/";
  const parts = raw.split("?");
  const segments = parts[0].split("/").filter(Boolean);
  const inner = new URLSearchParams(parts[1] || "");
  return {
    name: segments[0] || "home",
    id: segments[1] || null,
    query: inner.get("q") || search.get("q") || "",
    site: inner.get("site") || search.get("site") || "all",
    depth: inner.get("depth") || search.get("depth") || "all"
  };
}
const READING_KEY = "tvcn.v3.reading";
function defaultReading() {
  return { schema: 3, visited: {}, checks: {}, favorites: [], progress: { paths: {}, sites: {}, scroll: {} } };
}
function normalizeReading(raw) {
  const base = defaultReading();
  const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out = base;
  out.schema = 3;
  if (src.visited && typeof src.visited === "object" && !Array.isArray(src.visited)) out.visited = src.visited;
  if (src.checks && typeof src.checks === "object" && !Array.isArray(src.checks)) out.checks = src.checks;
  if (Array.isArray(src.favorites)) out.favorites = src.favorites;
  if (Array.isArray(src.favorites) === false && src.favorites && typeof src.favorites === "object") out.favorites = Object.keys(src.favorites).filter((k) => src.favorites[k]);
  let progress = src.progress;
  if (progress && typeof progress === "object" && !Array.isArray(progress) && !progress.paths && !progress.sites && !progress.scroll && src.siteProgress && typeof src.siteProgress === "object") {
    progress = { paths: progress, sites: src.siteProgress, scroll: {} };
  }
  if (progress && typeof progress === "object" && !Array.isArray(progress)) {
    if (progress.paths && typeof progress.paths === "object" && !Array.isArray(progress.paths)) out.progress.paths = progress.paths;
    if (progress.sites && typeof progress.sites === "object" && !Array.isArray(progress.sites)) out.progress.sites = progress.sites;
    if (progress.scroll && typeof progress.scroll === "object" && !Array.isArray(progress.scroll)) out.progress.scroll = progress.scroll;
  }
  return out;
}
function loadReading() {
  try { return normalizeReading(JSON.parse(localStorage.getItem(READING_KEY) || "null")); } catch (e) { return defaultReading(); }
}
function saveReading(store) {
  try { store.schema = 3; localStorage.setItem(READING_KEY, JSON.stringify(store)); } catch (e) {}
}
const initialReading = loadReading();
function saveProgress() {
  const store = loadReading();
  store.progress.paths = state.progress;
  store.progress.sites = state.siteProgress;
  saveReading(store);
}
function saveSiteProgress() { saveProgress(); }
const state = {
  lang: document.documentElement.lang === "en" ? "en" : "zh",
  theme: document.documentElement.dataset.themePref || "auto",
  route: parseRoute(),
  query: "",
  articleFilter: { site: "all", depth: "all", query: "" },
  progress: initialReading.progress.paths,
  siteProgress: initialReading.progress.sites,
  match: { role: "", format: "", constraint: "" }
};
state.query = state.route.query;
if (state.route.name === "articles") {
  state.articleFilter = { site: state.route.site, depth: state.route.depth, query: state.route.query };
}

function applyTheme() {
  const dark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = state.theme === "auto" ? (dark ? "dark" : "light") : state.theme;
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themePref = state.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", resolved === "dark" ? "#0d100f" : "#f4f1eb");
  const btn = document.getElementById("themeBtn");
  if (btn) {
    const icon = state.theme === "auto" ? ICONS.auto : state.theme === "dark" ? ICONS.moon : ICONS.sun;
    btn.innerHTML = icon;
    btn.setAttribute("aria-label", t("themeToggle") + " · " + t("theme" + state.theme.charAt(0).toUpperCase() + state.theme.slice(1)));
    btn.setAttribute("title", t("themeAuto") + " / " + t("themeLight") + " / " + t("themeDark"));
  }
}
function applyI18n() {
  document.documentElement.lang = state.lang === "en" ? "en" : "zh-CN";
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
  const langBtn = document.getElementById("langBtn");
  if (langBtn) {
    langBtn.innerHTML = `<span class="${state.lang === "zh" ? "on" : ""}">中</span><span> / </span><span class="${state.lang === "en" ? "on" : ""}">EN</span>`;
    langBtn.setAttribute("aria-label", "切换语言 / Switch language · 中 / EN");
  }
  const menuBtn = document.getElementById("menuBtn");
  if (menuBtn) {
    menuBtn.innerHTML = ICONS.menu;
    menuBtn.setAttribute("aria-label", t("menu"));
  }
  document.querySelectorAll("[data-icon]").forEach((el) => {
    const name = el.dataset.icon;
    if (ICONS[name]) el.innerHTML = ICONS[name];
  });
}
function updateSiteNav() {
  let current = "main";
  const host = location.hostname.replace(/^www\./i, "");
  const match = SITES.find((site) => site.domain === host);
  if (match) current = match.id;
  if (state.route && state.route.name === "site" && state.route.id) current = state.route.id;
  document.querySelectorAll("[data-site-nav]").forEach((link) => {
    if (link.dataset.siteNav === current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}
function updateTabs() {
  updateSiteNav();
}

function setTheme(mode) {
  state.theme = mode;
  savePref("theme", mode);
  applyTheme();
  render();
}
function cycleTheme() {
  const order = ["auto", "light", "dark"];
  setTheme(order[(order.indexOf(state.theme) + 1) % order.length]);
}
function syncLangQuery(lang) {
  try {
    const params = new URLSearchParams(location.search);
    if (lang === "en") params.set("lang", "en");
    else params.delete("lang");
    const query = params.toString();
    history.replaceState(null, "", location.pathname + (query ? "?" + query : ""));
  } catch (e) {}
}
function setLang(lang) {
  state.lang = lang;
  savePref("lang", lang);
  syncLangQuery(lang);
  applyI18n();
  renderMenu();
  render();
}
function toggleLang() { setLang(state.lang === "zh" ? "en" : "zh"); }

function iconArrow() { return ICONS.arrow; }
function sectionHead(kicker, title, href, linkLabel) {
  return `<div class="section-head"><div><p class="eyebrow">${esc(kicker)}</p><h2 class="section-title">${esc(title)}</h2></div>${href ? `<a class="section-link" href="${href}">${esc(linkLabel)} ${iconArrow()}</a>` : ""}</div>`;
}
function pathCard(path) {
  const target = path.urlZh ? (state.lang === "en" ? path.urlEn : path.urlZh) : (path.url || ("?r=path/" + path.id));
  return `<a class="path-card" href="${esc(target)}">
    <span class="path-num mono">${esc(path.num)}</span>
    <span><span class="path-title">${esc(tr(path.title))}</span><span class="path-desc">${esc(tr(path.desc))}</span><span class="path-meta">${esc(tr(path.meta))}</span></span>
    <span class="path-arrow">${iconArrow()}</span>
  </a>`;
}
function siteCard(site) {
  return `<a class="card site-card" href="?r=site/${esc(site.id)}" style="--tone:${site.tone}">
    <div class="site-top"><span class="site-dot"></span><span class="site-num mono">${esc(site.num)}</span></div>
    <h3>${esc(tr(site.name))}</h3>
    <p>${esc(tr(site.desc))}</p>
    <div class="site-domain mono">${esc(site.domain)} · ${esc(t("siteStatus"))}</div>
  </a>`;
}
function latestRow(item) {
  return `<a class="latest-row" href="${item.href}">
    <span class="latest-date mono">${esc(item.date)}</span>
    <span class="latest-kind">${esc(tr(item.kind))}</span>
    <span class="latest-title">${esc(tr(item.title))}</span>
    <span>${ICONS.arrow}</span>
  </a>`;
}
function heroArt() {
  return `<div class="hero-art" aria-hidden="true">
    <div class="hero-frame">
      <img class="hero-still" src="assets/media/derived/ai-cover-brand-set-800.webp" srcset="assets/media/derived/ai-cover-brand-set-400.webp 400w, assets/media/derived/ai-cover-brand-set-800.webp 800w" sizes="(max-width: 720px) 92vw, 44vw" alt="" width="800" height="450" loading="eager" fetchpriority="high" decoding="async">
      <span class="frame-label mono">FRAME 01 / 410</span>
      <span class="frame-copy mono"><span>35mm · 1/48 · 3200K</span><span>TVCN / 2026</span></span>
    </div>
    <span class="hero-art-index mono">TVCN · 2026</span>
    <span class="hero-art-caption"><span data-i18n="heroArtCaption">从想法到交付，先走一条能完成的路。</span><span class="mono">${esc(t("heroArtTag"))}</span></span>
  </div>`;
}
function matchView() {
  const roles = MATCH_ROLES;
  const formats = FORMATS;
  const selectedRole = state.match && state.match.role ? state.match.role : "";
  const selectedFormat = state.match && state.match.format ? state.match.format : "";
  const selectedConstraint = state.match && state.match.constraint ? state.match.constraint : "";
  const matched = matchRoutes(selectedRole, selectedFormat, selectedConstraint);
  return `<div class="wrap">
    <div class="page-head"><p class="eyebrow">${dg("需求诊断", "MATCH BY NEED")}</p><h1>${dg("你要做什么片子？", "What film do you want to make?")}</h1><p>${dg("选角色、片型和约束，得到一张 6 阶段制作路线：每阶段读什么、交什么文件、过哪道门。", "Pick a role, format and constraint to get a six-stage route: what to read, what to produce, and which gate to pass.")}</p></div>
    <section class="section">
      <h2>${dg("1 · 你是谁", "1 · Who you are")}</h2>
      <div class="chip-row">${roles.map(r => `<button class="chip ${selectedRole === r.id ? "active" : ""}" data-match-role="${r.id}">${esc(tr(r.name))}</button>`).join("")}</div>
      <h2 style="margin-top:22px">${dg("2 · 做什么片子", "2 · Which format")}</h2>
      <div class="chip-row">${formats.map(f => `<button class="chip ${selectedFormat === f.id ? "active" : ""}" data-match-format="${f.id}">${esc(tr(f.name))}</button>`).join("")}</div>
      <h2 style="margin-top:22px">${dg("3 · 你的条件", "3 · Your constraints")}</h2>
      <div class="chip-row">${MATCH_CONSTRAINTS.map(c => `<button class="chip ${selectedConstraint === c.id ? "active" : ""}" data-match-constraint="${c.id}">${esc(tr(c.name))}</button>`).join("")}</div>
    </section>
    <section class="section">
      <h2>${dg("你的制作路线", "Your route")}</h2>
      ${matched.length ? `<div class="grid-2">${matched.map(matchCard).join("")}</div>` : `<p class="muted">${dg("还没有完全匹配的路线，先选一个角色或片型，或按下面的通用主干开始。", "No exact route yet. Pick a role or format, or start from the general backbone below.")}</p>`}
    </section>
    <section class="section">
      <h2>${dg("通用 6 阶段主干", "General six-stage backbone")}</h2>
      <div class="grid-3">${STAGE_REF.map(s => `<div class="card"><div class="card-kicker">${esc(s.id.toUpperCase())}</div><h3>${esc(tr(s.title))}</h3><p>${esc(tr(s.artifact))}</p></div>`).join("")}</div>
    </section>
  </div>`;
}
function matchCard(route) {
  const built = route.built;
  const link = built ? (route.kind === "path" ? `?r=path/${route.target}` : route.kind === "article" ? `?r=article/${route.target}` : `?r=format/${route.target}`) : "#";
  return `<div class="card">
    <div class="card-kicker">${route.role} · ${esc(tr(route.formatName))}</div>
    <h3>${esc(tr(route.title))}</h3>
    <p>${esc(tr(route.desc))}</p>
    <p class="muted">${dg("6 阶段 · 每阶段交一件文件 · 交付前过字幕/授权/AI 披露/平台规格/母版回执", "6 stages · one artifact each · subtitle/rights/AI-disclosure/spec/master gates before delivery")}</p>
    ${built ? `<a class="btn btn-ghost" href="${link}">${dg("打开路线", "Open route")} ${ICONS.arrow}</a>` : `<span class="muted">${dg("路线建设中：先看片型页与方法卡", "Route in progress: see the format page and method cards")}</span>`}
  </div>`;
}
function matchRoutes(role, format, constraint) {
  const out = [];
  const seen = new Set();
  const push = (id, kind, target, built, title, desc, formatName) => {
    if (seen.has(id)) return; seen.add(id); out.push({ id, kind, target, built, role, title, desc, formatName });
  };
  for (const r of MATCH_ROUTE_INDEX) {
    const roleOk = !role || r.roles.includes(role);
    const fmtOk = !format || r.format === format;
    const conOk = !constraint || r.constraints.includes(constraint);
    if (roleOk && fmtOk && conOk) push(r.id, r.kind, r.target, r.built, r.title, r.desc, r.formatName);
  }
  if (!role && !format && !constraint) return out.slice(0, 6);
  return out.slice(0, 9);
}
function homeView() {
  return `<div class="wrap">
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">${esc(t("heroEyebrow"))}</p>
        <h1>${esc(t("heroTitle1"))}<br><span class="accent">${esc(t("heroTitle2"))}</span></h1>
        <p class="hero-lead">${esc(t("heroLead"))}</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="?r=match">${dg("按需求找方案", "Find my route")} ${ICONS.arrow}</a>
          <a class="btn btn-ghost" href="?r=path/first-film">${esc(t("ctaStart"))} ${ICONS.arrow}</a>
          <a class="btn btn-ghost" href="?r=sites">${esc(t("ctaSites"))}</a>
        </div>
        <div class="stats">
          <div class="stat"><strong>${appPaths().length}</strong><span>${esc(t("statPaths"))}</span></div>
          <div class="stat"><strong>8</strong><span>${esc(t("statSites"))}</span></div>
          <div class="stat"><strong>${appStat("pairs", ARTICLES.length)}</strong><span>${esc(t("statPairs"))}</span></div>
          <div class="stat"><strong>${FORMATS.length}</strong><span>${esc(t("statFormats"))}</span></div>
        </div>
      </div>
      ${heroArt()}
    </section>
    <section class="section">
      ${sectionHead(t("startKicker"), t("startTitle"), "?r=paths", t("startLink"))}
      <div class="grid-3">
        <a class="card" href="?r=path/first-film"><div class="card-kicker">01 / FIRST FILM</div><h3>${esc(t("start1Title"))}</h3><p>${esc(t("start1Desc"))}</p><div class="card-arrow">${esc(t("startPath"))} ${ICONS.arrow}</div></a>
        <a class="card" href="?r=methods"><div class="card-kicker">02 / METHOD</div><h3>${esc(t("start2Title"))}</h3><p>${esc(t("start2Desc"))}</p><div class="card-arrow">${esc(t("navMethods"))} ${ICONS.arrow}</div></a>
        <a class="card" href="?r=tools"><div class="card-kicker">03 / TOOL</div><h3>${esc(t("start3Title"))}</h3><p>${esc(t("start3Desc"))}</p><div class="card-arrow">${esc(t("navTools"))} ${ICONS.arrow}</div></a>
      </div>
    </section>
    <section class="section">
      ${sectionHead(t("pathsKicker"), t("pathsTitle"), "?r=paths", t("pathsLink"))}
      <div class="path-grid">${appPaths().map(pathCard).join("")}</div>
    </section>
    <section class="section">
      ${sectionHead(t("sitesKicker"), t("sitesTitle"), "?r=sites", t("sitesLink"))}
      <div class="grid-4">${SITES.map(siteCard).join("")}</div>
    </section>
    ${casesSection(4)}
    <section class="section">
      ${sectionHead(t("latestKicker"), t("latestTitle"), "?r=articles", t("latestLink"))}
      <div class="latest-list">${LATEST.map(latestRow).join("")}</div>
    </section>
  </div>`;
}
function imgSrc(image) {
  return state.lang === "en" && image && image.srcEn ? image.srcEn : (image ? image.src : "");
}
function methodCard(item) {
  const image = ARTICLE_IMAGES[item.id];
  return `<a class="card article-card" href="${item.href}">
    ${image ? `<div class="article-thumb"><img src="${esc(imgSrc(image))}" alt="${esc(tr(image.alt))}" loading="lazy" decoding="async"></div>` : ""}
    <div class="card-kicker">METHOD / ${esc(item.num)}</div>
    <h3>${esc(tr(item.title))}</h3>
    <p>${esc(tr(item.summary))}</p>
    <div class="card-arrow">${esc(t("readMore"))} ${ICONS.arrow}</div>
  </a>`;
}
function methodsView() {
  return `<div class="wrap">
    <div class="page-head"><p class="eyebrow">40 METHOD CARDS</p><h1>${dg("先说你在哪卡住", "Name where you are stuck")}</h1><p>${dg("方法卡不讲理论，只给一个可观察的现象、一次最小测试和一条能复用的修法。", "Each card names an observable symptom, one minimal test, and one reusable fix.")}</p></div>
    <div class="grid-3">${METHODS.map(methodCard).join("")}</div>
  </div>`;
}
function pathsView() {
  return `<div class="wrap">
    <div class="page-head"><p class="eyebrow">${esc(t("pathsKicker"))}</p><h1>${esc(t("pathsTitle"))}</h1><p>${esc(t("heroLead"))}</p></div>
    <div class="path-list">${appPaths().map(pathCard).join("")}</div>
  </div>`;
}
function pathView(id) {
  const path = PATHS.find((item) => item.id === id) || PATHS[0];
  const brief = PATH_BRIEFS[path.id];
  const total = path.nodes.length;
  const done = Object.keys(state.progress[path.id] || {}).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="?r=">${esc(t("tabHome"))}</a><span>/</span><a href="?r=paths">${esc(t("navPaths"))}</a><span>/</span><span>${esc(tr(path.title))}</span></div>
    <div class="path-hero">
      <div><p class="eyebrow">${esc(t("pathsKicker"))} · ${esc(path.num)}</p><h1>${esc(tr(path.title))}</h1><p>${esc(tr(path.desc))}</p></div>
      <div class="path-progress"><strong>${total ? done + " / " + total : "—"}</strong><span>${esc(tr(path.meta))}</span><div class="progress-track"><span style="--w:${pct}%"></span></div></div>
    </div>
    ${brief ? `<section class="path-brief">
      <div class="grid-3">
        <div class="check-box"><p class="eyebrow">01 / WHO</p><h2>${dg("这条路适合谁", "Who this path is for")}</h2><p>${esc(tr(brief.fit))}</p></div>
        <div class="check-box"><p class="eyebrow">02 / END STATE</p><h2>${dg("走完你手上有什么", "What you have at the end")}</h2><p>${esc(tr(brief.result))}</p></div>
        <div class="check-box"><p class="eyebrow">03 / RULES</p><h2>${dg("三条规矩", "Three rules")}</h2><ol>${brief.rules[state.lang].map((item) => `<li>${esc(item)}</li>`).join("")}</ol></div>
      </div>
      <div class="check-box path-avoid"><h2>${dg("最容易走偏的地方", "Where this path usually goes wrong")}</h2><p>${esc(tr(brief.avoid))}</p></div>
    </section>` : ""}
    ${total ? `<div class="node-list">${path.nodes.map((node) => {
      const checked = Boolean((state.progress[path.id] || {})[node.id]);
      return `<div class="node-card">
        <label class="node-main"><input class="node-check" id="node-check-${esc(path.id)}-${esc(node.id)}" type="checkbox" ${checked ? "checked" : ""} aria-label="${esc(tr(node.title))}" onchange="toggleNode('${path.id}','${node.id}',this.checked)">
        <span><span class="node-title">${esc(tr(node.title))}</span><span class="node-task">${esc(tr(node.task))}</span><span class="node-checkline">✓ ${esc(tr(node.check))}</span>${node.artifact ? `<span class="node-artifact">${esc(tr(node.artifact))}${node.minutes ? ` · ${node.minutes} min` : ""}</span>` : ""}</span></label>
        ${node.href ? `<a class="node-link" href="${node.href}">${esc(t("readMore"))} ${ICONS.arrow}</a>` : `<span class="node-link"></span>`}
      </div>`;
    }).join("")}</div>` : `<div class="check-box" style="margin-top:28px"><h2>${esc(t("pathSeed"))}</h2><p class="muted">${esc(t("progressNoNodes"))}</p><a class="btn btn-ghost" href="?r=path/first-film" style="margin-top:14px">${esc(t("ctaStart"))} ${ICONS.arrow}</a></div>`}
  </div>`;
}
function articleFigure(article) {
  const image = ARTICLE_IMAGES[article.id];
  if (!image) return "";
  return `<figure class="article-media">
    <img src="${esc(imgSrc(image))}" alt="${esc(tr(image.alt))}" loading="lazy" decoding="async">
    <figcaption><span>${esc(tr(image.caption))}</span><span class="mono">${esc(tr(image.credit))}</span></figcaption>
  </figure>`;
}
function articleDiagram(article) {
  const diagram = ARTICLE_DIAGRAMS[article.id];
  if (!diagram) return "";
  return `<figure class="diagram">
    <div class="diagram-head"><div><div class="diagram-kicker">DIAGRAM / ${esc(diagram.tag)}</div><h3 class="diagram-title">${esc(tr(diagram.title))}</h3></div><span class="mono">TVCN</span></div>
    <div class="diagram-body">${state.lang === "en" && diagram.svgEn ? (typeof diagram.svgEn === "function" ? diagram.svgEn() : diagram.svgEn) : (typeof diagram.svg === "function" ? diagram.svg() : diagram.svg)}</div>
    <div class="diagram-hint">${dg("图较宽，可左右滑动看完整图解。", "The diagram is wide. Swipe sideways to see all of it.")}</div>
    <figcaption>${esc(tr(diagram.caption))}</figcaption>
  </figure>`;
}

function p3Related(article) {
  const ids = (P3_DATA.links || {})[article.id];
  if (!ids) return article.related || [];
  return ids.map((id) => ARTICLES.find((item) => item.id === id)).filter(Boolean).map((item) => ({
    href: "?r=article/" + item.id,
    label: item.title,
  }));
}
function p3Credits(article) {
  const credit = (P3_DATA.credits || {})[article.id];
  if (!credit) return "";
  return `<aside class="article-credit">
    <div class="article-credit-head"><p class="eyebrow">${dg("作者与测试说明", "Author and test note")}</p><span class="mono">${esc(credit.verified)}</span></div>
    <div class="article-credit-grid">
      <div><b>${dg("作者", "Byline")}</b><p>${esc(tr(credit.byline))}</p></div>
      <div><b>${dg("复核环境", "Review setup")}</b><p>${esc(tr(credit.context || credit.tested))}</p></div>
      <div><b>${dg("已知失败", "Known failures")}</b><p>${esc(tr(credit.failures || credit.limits))}</p></div>
      <div><b>${dg("限制", "Limits")}</b><p>${esc(tr(credit.limits))}</p></div>
    </div>
  </aside>`;
}
function p3Sources(article) {
  const ids = (P3_DATA.sources || {})[article.id];
  if (!ids || !ids.length) {
    const tech = ["shoot", "post", "ai", "animation", "formats", "tools"].includes(article.site);
    const note = tech
      ? dg("经验来源：TVCN 现场手册与公开规格核对；本文未做实验室实测，也没有外部数据引用。", "Experience source: TVCN field notes and public-spec checks; no lab measurement or external data citation on this page.")
      : dg("经验来源：TVCN 现场手册与项目复盘；本文未做实验室实测，也没有外部数据引用。", "Experience source: TVCN field notes and project reviews; no lab measurement or external data citation on this page.");
    return `<aside class="article-sources experience-source"><div class="article-credit-head"><p class="eyebrow">${dg("来源 / Sources", "Sources")}</p><span class="mono">${dg("经验来源", "Experience")}</span></div><p class="source-types">${note}</p></aside>`;
  }
  const library = P3_DATA.library || {};
  const items = ids.map((id) => {
    const src = library[id];
    if (!src) return `<li><span class="mono">${esc(id)}</span></li>`;
    return `<li><a href="${esc(src.url)}" target="_blank" rel="noopener"><span class="mono">${esc(id)}</span> ${esc(tr({ zh: src.zh, en: src.en }))}</a></li>`;
  }).join("");
  const intro = article.site === "context"
    ? dg("经验来源：编辑部的条文对照与项目复盘；实测来源：无实验室实测；参考来源：以下法律、平台与机构文本。", "Experience: editorial statute comparison and project reviews; tested: no lab measurement; references: the laws, platform rules and institutional texts below.")
    : article.site === "tools"
      ? dg("经验来源：编辑部现场手册与购买检查表；实测来源：短测与公开规格核对，不是实验室跑分；参考来源：以下厂商与标准链接。", "Experience: field notes and buying checklists; tested: short tests against public specs, not lab scores; references: manufacturer and standards links below.")
      : dg("经验来源：TVCN 现场手册与项目复盘；实测来源：页面标注的复核环境与可复现练习；参考来源：以下公开链接。", "Experience: TVCN field notes and project reviews; tested: the review setup and reproducible exercises noted on the page; references: public links below.");
  return `<aside class="article-sources"><div class="article-credit-head"><p class="eyebrow">${dg("来源 / Sources", "Sources")}</p><span class="mono">${dg("延伸阅读，不是逐句脚注", "Further reading, not footnotes")}</span></div><p class="source-types">${intro}</p><ul>${items}</ul></aside>`;
}
function articleView(id) {
  const article = ARTICLES.find((item) => item.id === id) || ARTICLES[0];
  const deep = DEEP_DIVES[article.id];
  const site = article.site === "main"
    ? { id: "main", num: "00", name: { zh: "主站", en: "Main" } }
    : (SITES.find((item) => item.id === article.site) || SITES[0]);
  const siteHref = article.site === "main" ? "?r=paths" : `?r=site/${esc(site.id)}`;
  const summary = tr(article.summary);
  const fieldNote = /现场手册|Field note/.test((article.meta && article.meta.zh) || "");
  const credits = (P3_DATA.credits || {})[article.id];
  const related = p3Related(article);
  const sections = article.sections.map((section, index) => {
    let body = tr(section.body);
    if (fieldNote && /^(怎么做|Do this)$/.test(tr(section.title))) {
      const lead = `<p>${summary}`;
      if (body.startsWith(lead)) body = `<p>${body.slice(lead.length)}`.replace("<p></p>", "");
    }
    return `<section><h2>${esc(tr(section.title))}</h2>${body}</section>${index === 0 ? articleDiagram(article) : ""}`;
  }).join("");
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="?r=">${esc(t("tabHome"))}</a><span>/</span><a href="${siteHref}">${esc(tr(site.name))}</a><span>/</span><span>${esc(tr(article.title))}</span></div>
    <header class="article-hero"><p class="eyebrow">${esc(tr(article.kicker))}</p><h1>${esc(tr(article.title))}</h1>${fieldNote ? "" : `<p>${esc(summary)}</p>`}<div class="article-meta"><span>${esc(tr(article.meta))}</span><span>${credits ? esc(tr(credits.byline)) : "TVCN / " + esc(site.num)}</span><span>${dg("编辑 2026-11", "Edited 2026-11")}</span>${deep ? `<span class="deep-badge">DEEP / ${deep.minutes} MIN</span>` : ""}</div></header>
    ${articleFigure(article)}
    ${mediaBlock("tool-" + article.id)}
    <article class="article-body">${sections}</article>
    ${deep ? `<section class="deep-dive">
      <header class="deep-dive-head">
        <p class="eyebrow">DEEP DIVE / ${String(deep.minutes).padStart(2, "0")} MIN</p>
        <h2>${dg("继续往下：给已经在拍的人", "Go deeper: for people already shooting")}</h2>
        <p>${esc(tr(deep.lead))}</p>
        <span class="deep-dive-note">${dg("比现场手册多走一步", "One step past the field note")}</span>
      </header>
      <article class="article-body">${deep.sections.map((section) => `<section><h2>${esc(tr(section.title))}</h2>${tr(section.body)}</section>`).join("")}</article>
    </section>` : ""}
    <div class="check-box"><h2>${dg(`${(article.checks[state.lang] || article.checks.zh).length} 条验收`, `${(article.checks[state.lang] || article.checks.zh).length} checks`)}</h2><ul>${(article.checks[state.lang] || article.checks.zh).map((item) => `<li>${esc(item)}</li>`).join("")}</ul></div>
    ${credits ? p3Credits(article) : ""}
    ${p3Sources(article)}
    <div class="related">${related.map((item) => `<a href="${item.href}">${esc(tr(item.label))} ${ICONS.arrow}</a>`).join("")}</div>
    ${articleNav(article)}
  </div>`;
}
function normalizeSearch(value) {
  return String(value || "").normalize("NFKC").toLowerCase()
    .replace(/[\s\u3000]+/g, "")
    .replace(/[，。！？、；：,.!?;:'"“”‘’（）()\[\]【】《》<>/\\|·—–_\-+*=~`@#$%^&]/g, "");
}
function searchTokens(value) {
  return String(value || "").normalize("NFKC").toLowerCase()
    .split(/[\s,，。！？、；：:;!?！？/|·（）()\[\]{}"'“”‘’<>《》—–_\-]+/)
    .map(normalizeSearch)
    .filter((token) => token.length >= 2);
}
function querySearchTerms(query) {
  let text = String(query || "").normalize("NFKC").toLowerCase();
  const extras = [];
  for (const [keys, expansion] of SEARCH_SYNONYMS) {
    for (const key of keys) {
      const plain = String(key).normalize("NFKC").toLowerCase();
      if (text.includes(plain)) {
        text = text.split(plain).join(" ");
        extras.push(expansion);
        break;
      }
    }
  }
  const tokens = searchTokens(text + " " + extras.join(" "));
  return [...new Set(tokens)];
}
function editDistanceAtMost(a, b, max) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > max) return false;
  const rows = [];
  for (let i = 0; i <= a.length; i += 1) {
    rows[i] = [i];
    for (let j = 0; j <= b.length; j += 1) {
      if (i === 0) { rows[i][j] = j; continue; }
      if (j === 0) continue;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length] <= max;
}
function searchItemHit(item, term) {
  if (/^[a-z0-9]{2,3}$/.test(term)) return item._tokens.includes(term);
  if (item._hay.includes(term)) return true;
  if (term.length < 3) return false;
  const max = term.length <= 4 ? 1 : term.length <= 9 ? 1 : 2;
  return item._tokens.some((token) => Math.abs(token.length - term.length) <= 1 && editDistanceAtMost(token, term, max));
}
let SEARCH_CACHE = null, SEARCH_CACHE_LANG = "", SEARCH_CACHE_CAT = false;
function searchIndex() {
  if (SEARCH_CACHE && SEARCH_CACHE_LANG === state.lang && SEARCH_CACHE_CAT === Boolean(window.__TVCN_CATALOG__)) return SEARCH_CACHE;
  const items = [
    ...PATHS.map((path) => ({ type: "path", title: path.title, summary: path.desc, href: "?r=path/" + path.id, tags: tr(path.meta) })),
    ...SITES.map((site) => ({ type: "site", title: site.name, summary: site.desc, href: "?r=site/" + site.id, tags: site.domain })),
    ...appArticles().map((article) => ({ type: "article", id: article.id, title: article.title, summary: article.summary, href: article.urls ? (state.lang === "en" ? article.urls.en : article.urls.zh) : ("?r=article/" + article.id), tags: [tr(article.kicker), article.site, article.type || "article", article.deep ? "deep 深读" : "", article.id, article.slug || "", SEARCH_ALIASES[article.id] || ""].join(" ") })),
    ...FORMATS.map((format) => ({ type: "format", id: format.id, title: format.name, summary: format.when, href: "?r=format/" + format.id, tags: [tr(format.structure), tr(format.platform), format.id].join(" ") })),
    ...TOOLS.map((tool) => ({ type: "tool", id: tool.id, title: tool.name, summary: tool.use, href: "?r=tools", tags: [tr(tool.category), tr(tool.pick), tool.id, SEARCH_ALIASES[tool.id] || ""].join(" ") })),
    ...CASES.map((item) => ({ type: "case", id: item.id, title: item.title, summary: item.intro, href: "?r=case/" + item.id, tags: [tr(item.type), tr(item.platform), item.id].join(" ") })),
    ...HOWTOS.map((item) => ({ type: "guide", id: item.id, title: item.title, summary: item.intro, href: "?r=howto/" + item.id, tags: [tr(item.platform), item.id, SEARCH_ALIASES[item.id] || ""].join(" ") })),
    ...HISTORY.map((item) => ({ type: "history", title: item.title, summary: item.impact, href: item.href || "?r=site/context", tags: item.year })),
    ...LITERACY.map((item) => ({ type: "literacy", title: item.title, summary: item.question, href: "?r=site/context", tags: item.method })),
    ...GLOSSARY.map((item) => ({ type: "term", title: item.term, summary: item.def, href: item.href, tags: [item.site, "术语", "glossary", item.term.en].join(" ") })),
    ...TEMPLATES.map((item) => ({ type: "template", id: "template-" + item.id, title: { zh: item.name.zh + "模板", en: item.name.en + " template" }, summary: item.use, href: "?r=templates", tags: ["模板", "template", "下载", "download", item.id, item.format, item.filename].join(" ") })),
    ...Object.entries(TRUST_PAGES).map(([id, page]) => ({ type: "trust", id: "trust-" + id, title: page.name, summary: page.lead, href: "?r=trust/" + id, tags: ["信任", "trust", "编辑", "来源", "更正", "隐私", "许可", "条款", "免责声明", "terms", "disclaimer", id].join(" ") })),
    ...STRUCTURE_DEMOS.map((item) => ({ type: "structure", id: "structure-" + item.id, title: item.title, summary: item.use, href: "?r=structures", tags: ["结构演示", "结构", "演示", "structure", "demo", item.id, tr(item.format)].join(" ") })),
    { type: "page", title: { zh: "结构演示库", en: "Structure demos" }, summary: { zh: "21 条片型与通用结构的四帧演示，每帧写明这一拍要做什么；全部标注为示意，不是实拍。", en: "Four-frame demos for 21 formats and story structures. Each frame says what the beat must do; all are labeled illustrations, not live action." }, href: "?r=structures", tags: "结构演示 结构 演示 structure demo 四帧" },
    { type: "page", title: { zh: "术语表", en: "Glossary" }, summary: { zh: "按分站分组的关键词，一句人话，再链到文章。", en: "Key terms by subsite, one plain sentence, then a link to the article." }, href: "?r=glossary", tags: "术语 glossary" },
    { type: "page", title: { zh: "关于与许可", en: "About and license" }, summary: { zh: "内容怎么来、图片怎么标注、文字与代码的许可、怎么提更正。", en: "How content is made, how images are labeled, the text and code licenses, and how to send a correction." }, href: "?r=about", tags: "关于 about 许可 license CC BY-SA MIT" }
  ];
  items.forEach((item) => {
    const raw = [tr(item.title), tr(item.summary), item.tags, typeLabel(item.type)].join(" ");
    item._hay = normalizeSearch(raw);
    item._tokens = searchTokens(raw);
  });
  SEARCH_CACHE = items;
  SEARCH_CACHE_LANG = state.lang;
  SEARCH_CACHE_CAT = Boolean(window.__TVCN_CATALOG__);
  return items;
}
function typeLabel(type) {
  return {
    path: t("navPaths"), site: t("navSites"), tool: t("navTools"), article: t("articleLabel"),
    format: t("statFormats"), case: t("navCases"), guide: t("guideBy"),
    history: state.lang === "zh" ? "影像史" : "History", literacy: state.lang === "zh" ? "素养" : "Literacy",
    term: state.lang === "zh" ? "术语" : "Term", page: state.lang === "zh" ? "页面" : "Page",
    template: state.lang === "zh" ? "模板" : "Template", trust: state.lang === "zh" ? "信任" : "Trust",
    structure: state.lang === "zh" ? "结构" : "Structure"
  }[type] || type;
}
function searchMatches() {
  const terms = querySearchTerms(state.query);
  if (!terms.length) return [];
  const queryHay = normalizeSearch(state.query);
  const intent = SEARCH_INTENTS[queryHay];
  return searchIndex()
    .filter((item) => terms.every((term) => searchItemHit(item, term)))
    .map((item, index) => {
      const exactPhrase = queryHay && item._hay.includes(queryHay) ? 80 : 0;
      const termScore = terms.reduce((score, term) => {
        if (item._tokens.includes(term)) return score + 12;
        if (item._hay.includes(term)) return score + 6;
        return score + 3;
      }, 0);
      const intentScore = intent && item.id === intent ? 70 : 0;
      return { item, index, score: exactPhrase + termScore + intentScore + (item.type === "article" || item.type === "guide" ? 2 : 0) };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .filter((row, index, rows) => rows.findIndex((other) => other.item.href === row.item.href) === index)
    .map((row) => row.item);
}
function searchResultsHTML(items = searchMatches()) {
  const query = state.query.trim();
  if (!query) {
    const chips = state.lang === "zh" ? ["三幕", "片型", "调色", "数字人", "存储"] : ["three acts", "format", "color", "digital human", "storage"];
    return `<p class="search-hint">${esc(t("searchHint"))}</p><div class="chips">${chips.map((word) => `<button class="chip" type="button" onclick="setSearch('${esc(word)}')">${esc(word)}</button>`).join("")}</div>`;
  }
  if (!items.length) {
    const hot = appArticles().slice(0, 6).map((article) => {
      const href = article.urls ? (state.lang === "en" ? article.urls.en : article.urls.zh) : ("?r=article/" + article.id);
      return `<a href="${esc(href)}">${esc(tr(article.title))}</a>`;
    }).join("");
    const chips = (state.lang === "zh" ? ["三幕", "片型", "调色", "数字人", "存储"] : ["three acts", "format", "color", "digital human", "storage"]).map((word) => `<button class="chip" type="button" onclick="setSearch('${esc(word)}')">${esc(word)}</button>`).join("");
    return `<div class="empty"><p class="search-hint">${esc(t("searchEmpty"))}</p><div class="chips">${chips}</div><div class="search-recovery"><p>${dg("或从这些入口重新开始", "Or restart from these")}</p><div class="search-empty-suggest">${hot}<a href="?r=paths">${esc(t("navPaths"))}</a><a href="?r=articles">${esc(t("articlesTitle"))}</a><a href="?r=search">${esc(t("searchTitle"))}</a></div></div></div>`;
  }
  return `<p class="search-count">${items.length} ${esc(t("searchAll"))}</p><div class="search-results">${items.map((item) => `<a class="search-result" href="${item.href}"><span class="result-type">${esc(typeLabel(item.type))}</span><span><span class="result-title">${esc(tr(item.title))}</span><span class="result-summary">${esc(tr(item.summary))}</span></span>${ICONS.arrow}</a>`).join("")}</div>`;
}
function updateSearchResults() {
  const items = searchMatches();
  const results = document.getElementById("searchResults");
  if (results) results.innerHTML = searchResultsHTML(items);
  const status = document.getElementById("searchStatus");
  if (status) {
    const query = state.query.trim();
    status.textContent = query ? t("searchResultCount").replace("{n}", String(items.length)) : "";
  }
}
function searchView() {
  return `<div class="wrap"><div class="page-head"><p class="eyebrow">SEARCH</p><h1>${esc(t("searchTitle"))}</h1><p>${esc(t("searchLead"))}</p></div>
    <div class="search-shell"><label class="search-box">${ICONS.search}<input id="searchInput" type="search" value="${esc(state.query)}" placeholder="${esc(t("searchPlaceholder"))}" oninput="onSearchInput(this.value)" aria-label="${esc(t("searchTitle"))}" autocomplete="off" spellcheck="false"></label><div id="searchStatus" class="sr-only" role="status" aria-live="polite"></div><div id="searchResults">${searchResultsHTML(searchMatches())}</div></div>
  </div>`;
}
function toolCard(tool) {
  const fallback = TOOL_FALLBACKS[tool.id];
  const test = TOOL_SELF_TESTS[tool.id];
  return `<article class="tool-card">
    <div class="tool-head"><span class="tool-num">${esc(tool.num)}</span><span class="tool-cat">${esc(tr(tool.category))}</span></div>
    <h3>${esc(tr(tool.name))}</h3>
    <p class="tool-use">${esc(tr(tool.use))}</p>
    <div class="tool-pick"><span>${esc(t("toolPick"))}</span> ${esc(tr(tool.pick))}</div>
    ${fallback ? `<div class="tool-fallback"><span>${dg("没有它", "Without it")}</span> ${esc(tr(fallback))}</div>` : ""}
    ${test ? `<details class="tool-test"><summary>${dg("60 秒自测", "60 SEC TEST")}</summary><p class="tool-test-task">${esc(tr(test.task))}</p><p class="tool-test-result"><b>${dg("过", "PASS")}</b>${esc(tr(test.pass))}</p><p class="tool-test-result fail"><b>${dg("不过", "FAIL")}</b>${esc(tr(test.fail))}</p></details>` : ""}
  </article>`;
}
function toolDirectory(limit) {
  return `<div class="tool-grid">${(limit ? TOOLS.slice(0, limit) : TOOLS).map(toolCard).join("")}</div>`;
}
function howtoCard(item) {
  const image = HOWTO_IMAGES[item.id];
  return `<a class="howto-card" href="?r=howto/${esc(item.id)}">
    ${image ? `<div class="howto-thumb"><img src="${esc(imgSrc(image))}" alt="${esc(tr(image.alt))}" loading="lazy" decoding="async"></div>` : ""}
    <div class="howto-meta"><span>${esc(t("guideBy"))} / ${esc(tr(item.platform))}</span><span>${item.minutes} ${esc(t("howtoMinutes"))}</span></div>
    <h3>${esc(tr(item.title))}</h3>
    <p>${esc(tr(item.intro))}</p>
  </a>`;
}
function howtoGrid(limit) {
  return `<div class="howto-grid">${(limit ? HOWTOS.slice(0, limit) : HOWTOS).map(howtoCard).join("")}</div>`;
}
function calculatorHtml() {
  return `<div class="calculator" id="calc-01">
    <div class="calc-panel"><p class="eyebrow">CALC 01</p><h2>${esc(t("fovTitle"))}</h2><p>${esc(t("fovLead"))}</p>
      <div class="field"><label for="sensorWidth">${esc(t("sensor"))}</label><select id="sensorWidth" onchange="updateFov()"><option value="36">Full frame / 全画幅 · 36mm</option><option value="23.5">APS-C · 23.5mm</option><option value="17.3">M4/3 · 17.3mm</option></select></div>
      <div class="field"><label for="focalLength">${esc(t("focal"))}</label><input id="focalLength" type="number" min="1" max="1200" value="50" oninput="updateFov()"></div>
      <div class="formula">${esc(t("fovNote"))}</div>
    </div>
    <div class="calc-result" role="status" aria-live="polite"><span class="mono">${esc(t("fovResult"))}</span><strong id="fovOut">39.6°</strong><span id="fovEquiv">Full frame · 50mm</span></div>
  </div>`;
}
function storageCalculatorHtml() {
  return `<div class="calculator" id="calc-02" style="margin-top:14px">
    <div class="calc-panel"><p class="eyebrow">CALC 02</p><h2>${esc(t("storageTitle"))}</h2><p>${esc(t("storageLead"))}</p>
      <div class="field"><label for="storageHours">${esc(t("storageHours"))}</label><input id="storageHours" type="number" min="0.1" step="0.5" value="2" oninput="updateStorage()"></div>
      <div class="field"><label for="storageBitrate">${esc(t("storageBitrate"))}</label><input id="storageBitrate" type="number" min="1" step="1" value="100" oninput="updateStorage()"></div>
      <div class="field"><label for="storageCopies">${esc(t("storageCopies"))}</label><input id="storageCopies" type="number" min="1" max="5" step="1" value="2" oninput="updateStorage()"></div>
      <div class="formula">${esc(t("storageNote"))}</div>
    </div>
    <div class="calc-result" role="status" aria-live="polite"><span class="mono">${esc(t("storageResult"))}</span><strong id="storageOut">180 GB</strong><span id="storageEquiv">2 copies · 100 Mbps</span></div>
  </div>`;
}
function extraCalculatorsHtml() {
  return `<div class="calculator" id="calc-03" style="margin-top:14px">
    <div class="calc-panel"><p class="eyebrow">CALC 03</p><h2>${dg("曝光值", "Exposure value")}</h2><p>${dg("把快门、光圈、ISO 合成一个 EV，先判断现场到底差几档。", "Combine shutter, aperture, and ISO into one EV before guessing how far off you are.")}</p>
      <div class="field"><label for="expShutter">${dg("快门分母", "Shutter denominator")}</label><input id="expShutter" type="number" min="1" step="1" value="48" oninput="updateExposure()"></div>
      <div class="field"><label for="expAperture">${dg("光圈", "Aperture")}</label><select id="expAperture" onchange="updateExposure()"><option value="1.4">f/1.4</option><option value="2">f/2</option><option value="2.8" selected>f/2.8</option><option value="4">f/4</option><option value="5.6">f/5.6</option><option value="8">f/8</option><option value="11">f/11</option></select></div>
      <div class="field"><label for="expIso">${dg("ISO", "ISO")}</label><select id="expIso" onchange="updateExposure()"><option value="100">100</option><option value="200">200</option><option value="400" selected>400</option><option value="800">800</option><option value="1600">1600</option></select></div>
      <div class="formula">EV = log₂(N² / t) − log₂(ISO / 100)</div>
    </div>
    <div class="calc-result" role="status" aria-live="polite"><span class="mono">${dg("当前曝光值", "Current exposure")}</span><strong id="expOut">8.6</strong><span id="expEquiv">f/2.8 · 1/48 · ISO 400</span></div>
  </div>
  <div class="calculator" id="calc-04" style="margin-top:14px">
    <div class="calc-panel"><p class="eyebrow">CALC 04</p><h2>${dg("ND 减光档", "ND stops")}</h2><p>${dg("先定场景亮度，再算你要在镜头前压几档。", "Set the scene brightness first, then count the stops you must cut.")}</p>
      <div class="field"><label for="ndScene">${dg("场景", "Scene")}</label><select id="ndScene" onchange="updateNd()"><option value="15">${dg("晴天硬光 / EV100 15", "Hard sun / EV100 15")}</option><option value="13">${dg("薄云 / EV100 13", "Thin cloud / EV100 13")}</option><option value="11">${dg("阴天 / EV100 11", "Overcast / EV100 11")}</option><option value="7">${dg("室内窗边 / EV100 7", "Indoor window / EV100 7")}</option></select></div>
      <div class="field"><label for="ndAperture">${dg("想要的光圈", "Target aperture")}</label><select id="ndAperture" onchange="updateNd()"><option value="1.4">f/1.4</option><option value="2">f/2</option><option value="2.8" selected>f/2.8</option><option value="4">f/4</option><option value="5.6">f/5.6</option></select></div>
      <div class="field"><label for="ndShutter">${dg("快门分母", "Shutter denominator")}</label><input id="ndShutter" type="number" min="2" step="1" value="48" oninput="updateNd()"></div>
      <div class="field"><label for="ndIso">${dg("ISO", "ISO")}</label><select id="ndIso" onchange="updateNd()"><option value="100" selected>100</option><option value="200">200</option><option value="400">400</option><option value="800">800</option></select></div>
      <div class="formula">${dg("所需 ND = 场景 EV − 当前 EV + log₂(ISO / 100)", "ND needed = scene EV − current EV + log₂(ISO / 100)")}</div>
    </div>
    <div class="calc-result" role="status" aria-live="polite"><span class="mono">${dg("需要压暗", "Cut by")}</span><strong id="ndOut">6.5 档</strong><span id="ndEquiv">ND64 · f/2.8 · 1/48</span></div>
  </div>
  <div class="calculator" id="calc-05" style="margin-top:14px">
    <div class="calc-panel"><p class="eyebrow">CALC 05</p><h2>${dg("文件体积", "File size")}</h2><p>${dg("按分钟和码率估算素材体积，别等卡满了才算。", "Estimate media size from minutes and bitrate before the card fills up.")}</p>
      <div class="field"><label for="sizeMinutes">${dg("时长（分钟）", "Duration (minutes)")}</label><input id="sizeMinutes" type="number" min="0.1" step="0.1" value="10" oninput="updateFileSize()"></div>
      <div class="field"><label for="sizeBitrate">${dg("码率（Mbps）", "Bitrate (Mbps)")}</label><input id="sizeBitrate" type="number" min="1" step="1" value="100" oninput="updateFileSize()"></div>
      <div class="formula">GB = 分钟 × 60 × Mbps ÷ 8 ÷ 1000</div>
    </div>
    <div class="calc-result" role="status" aria-live="polite"><span class="mono">${dg("预计体积", "Estimated size")}</span><strong id="sizeOut">7.5 GB</strong><span id="sizeEquiv">10 min · 100 Mbps</span></div>
  </div>
  <div class="calculator" id="calc-06" style="margin-top:14px">
    <div class="calc-panel"><p class="eyebrow">CALC 06</p><h2>${dg("字幕阅读速度", "Subtitle reading speed")}</h2><p>${dg("用每秒字符数判断观众来不来得及读完，不靠感觉。", "Use characters per second to know whether they can finish reading, without guessing.")}</p>
      <div class="field"><label for="cpsChars">${dg("字数 / 字符", "Characters")}</label><input id="cpsChars" type="number" min="1" step="1" value="42" oninput="updateCps()"></div>
      <div class="field"><label for="cpsSeconds">${dg("停留时间（秒）", "On screen (seconds)")}</label><input id="cpsSeconds" type="number" min="0.2" step="0.1" value="6" oninput="updateCps()"></div>
      <div class="formula">${dg("中文建议 ≤ 9 CPS；超过 12 就该删字或加时长。", "Chinese comfortably reads at ≤ 9 CPS; above 12, cut words or hold longer.")}</div>
    </div>
    <div class="calc-result" role="status" aria-live="polite"><span class="mono">${dg("阅读速度", "Reading speed")}</span><strong id="cpsOut">7.0 CPS</strong><span id="cpsEquiv">${dg("可读", "Comfortable")}</span></div>
  </div>
  <div class="calculator" id="calc-07" style="margin-top:14px">
    <div class="calc-panel"><p class="eyebrow">CALC 07</p><h2>${dg("画幅比裁切", "Aspect crop")}</h2><p>${dg("先算目标画幅在源画面里能留下多少像素，再决定怎么构图。", "See how many pixels survive the target aspect before you frame the shot.")}</p>
      <div class="field"><label for="aspectW">${dg("源宽度", "Source width")}</label><input id="aspectW" type="number" min="1" step="1" value="1920" oninput="updateAspect()"></div>
      <div class="field"><label for="aspectH">${dg("源高度", "Source height")}</label><input id="aspectH" type="number" min="1" step="1" value="1080" oninput="updateAspect()"></div>
      <div class="field"><label for="aspectTarget">${dg("目标画幅", "Target aspect")}</label><select id="aspectTarget" onchange="updateAspect()"><option value="9:16" selected>9:16</option><option value="4:5">4:5</option><option value="1:1">1:1</option><option value="4:3">4:3</option><option value="16:9">16:9</option></select></div>
      <div class="formula">${dg("按目标比例在源画面内取最大矩形，不放大。", "Fit the largest target rectangle inside the source, with no upscaling.")}</div>
    </div>
    <div class="calc-result" role="status" aria-live="polite"><span class="mono">${dg("有效画面", "Usable frame")}</span><strong class="calc-small" id="aspectOut">608 × 1080</strong><span id="aspectEquiv">${dg("裁掉 68.3% 宽度", "68.3% of width cropped")}</span></div>
  </div>
  <div class="calculator" id="calc-08" style="margin-top:14px">
    <div class="calc-panel"><p class="eyebrow">CALC 08</p><h2>${dg("预算四分", "Four-way budget")}</h2><p>${dg("把制作费拆成人、器材、场地、后期四块，后期吃剩下的。", "Split the budget into people, gear, location, and post; post takes the remainder.")}</p>
      <div class="field"><label for="budgetTotal">${dg("总预算（元）", "Total budget (CNY)")}</label><input id="budgetTotal" type="number" min="0" step="1000" value="100000" oninput="updateBudget()"></div>
      <div class="field"><label for="budgetPeople">${dg("人员 %", "People %")}</label><input id="budgetPeople" type="number" min="0" max="100" step="1" value="35" oninput="updateBudget()"></div>
      <div class="field"><label for="budgetGear">${dg("器材 %", "Gear %")}</label><input id="budgetGear" type="number" min="0" max="100" step="1" value="25" oninput="updateBudget()"></div>
      <div class="field"><label for="budgetPlace">${dg("场地 %", "Location %")}</label><input id="budgetPlace" type="number" min="0" max="100" step="1" value="15" oninput="updateBudget()"></div>
      <div class="formula">${dg("后期 = 100% − 人员 − 器材 − 场地；低于 0 就先把前三项压回去。", "Post = 100% − people − gear − location; below zero means cutting the first three.")}</div>
    </div>
    <div class="calc-result" role="status" aria-live="polite"><span class="mono">${dg("后期预算", "Post budget")}</span><strong class="calc-small" id="budgetOut">¥25,000</strong><span id="budgetEquiv">${dg("人 ¥35,000 · 器材 ¥25,000 · 场地 ¥15,000", "People ¥35,000 · Gear ¥25,000 · Location ¥15,000")}</span></div>
  </div>`;
}
function howtosView() {
  return `<div class="wrap"><div class="page-head"><p class="eyebrow">${esc(t("howtoKicker"))}</p><h1>${esc(t("howtoTitle"))}</h1><p>${esc(t("howtoLead"))}</p></div>${howtoGrid()}</div>`;
}
function howtoFigure(item) {
  const image = HOWTO_IMAGES[item.id];
  if (!image) return "";
  return `<figure class="article-media">
    <img src="${esc(imgSrc(image))}" alt="${esc(tr(image.alt))}" loading="lazy" decoding="async">
    <figcaption><span>${esc(tr(image.caption))}</span><span class="mono">${esc(t("guideBy"))}</span></figcaption>
  </figure>`;
}
function howtoView(id) {
  const item = HOWTOS.find((guide) => guide.id === id) || HOWTOS[0];
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="?r=">${esc(t("tabHome"))}</a><span>/</span><a href="?r=tools">${esc(t("navTools"))}</a><span>/</span><span>${esc(tr(item.title))}</span></div>
    <header class="article-hero"><p class="eyebrow">${esc(t("guideBy"))} / ${esc(tr(item.platform))} · ${item.minutes} ${esc(t("howtoMinutes"))}</p><h1>${esc(tr(item.title))}</h1><p>${esc(tr(item.intro))}</p></header>
    ${howtoFigure(item)}
    <section class="article-body"><h2>${esc(t("howtoSteps"))}</h2><ol class="steps-list">${item.steps.map((step) => `<li>${esc(tr(step))}</li>`).join("")}</ol></section>
    <div class="check-box"><h2>${esc(t("checksTitle"))}</h2><ul>${item.checks.map((check) => `<li>${esc(tr(check))}</li>`).join("")}</ul></div>
    <div class="related"><a href="?r=tools">${esc(t("howtoBack"))} ${ICONS.arrow}</a></div>
  </div>`;
}
function scrollToCalc(id) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}
function calcIndexHtml() {
  const items = [
    ["calc-01", dg("视角", "FOV")],
    ["calc-02", dg("容量", "Storage")],
    ["calc-03", dg("曝光", "EV")],
    ["calc-04", dg("ND", "ND")],
    ["calc-05", dg("体积", "File size")],
    ["calc-06", dg("字幕", "CPS")],
    ["calc-07", dg("画幅", "Aspect")],
    ["calc-08", dg("预算", "Budget")]
  ];
  return `<div class="calc-index">${items.map(([id, label]) => `<button type="button" onclick="scrollToCalc('${id}')">${esc(label)}</button>`).join("")}</div>`;
}
function toolsView() {
  return `<div class="wrap"><div class="page-head"><p class="eyebrow">TOOLS</p><h1>${esc(t("toolsTitle"))}</h1><p>${esc(t("toolsLead"))}</p></div>
    <section class="section">
      <div class="section-head"><div><p class="eyebrow">AUDIO / 08</p><h2 class="section-title">${dg("关键工具：8 条语音演示", "Key tools: 8 audio demos")}</h2></div></div>
      <p class="section-sub">${dg("每条 16–26 秒，中英双语，讲一个检查点和最常见的失败。点开文字稿可边听边核对。", "Each 16–26 seconds, in Chinese and English: one checkpoint and the most common failure. Open the transcript to follow along.")}</p>
      ${toolMediaGrid()}
    </section>
    <section class="section" style="border-top:0;padding-top:0">
      <div class="section-head"><div><p class="eyebrow">CALCULATORS / 08</p><h2 class="section-title">${dg("把感觉换成数字", "Turn feel into numbers")}</h2></div></div>
      ${calcIndexHtml()}
      ${calculatorHtml()}${storageCalculatorHtml()}${extraCalculatorsHtml()}
    </section>
    <section class="section">
      ${sectionHead(t("toolsLibraryKicker"), t("toolsLibraryTitle"), "?r=site/tools", t("toolsAll"))}
      <p class="section-sub">${esc(t("toolsLibraryLead"))}</p>
      ${toolDirectory()}
    </section>
    <section class="section">
      ${sectionHead(t("howtoKicker"), t("howtoTitle"), "?r=howtos", t("allGuides"))}
      <p class="section-sub">${esc(t("howtoLead"))}</p>
      ${howtoGrid()}
    </section>
  </div>`;
}
function formatCard(format) {
  return `<a class="format-card" href="?r=format/${esc(format.id)}">
    <div class="format-head"><span class="format-num">${esc(format.num)}</span><span class="format-meta">${esc(tr(format.length))} · ${esc(tr(format.platform))}</span></div>
    <h3>${esc(tr(format.name))}</h3>
    <div class="format-structure">${esc(tr(format.structure))}</div>
    <div class="format-when">${esc(tr(format.when))}</div>
  </a>`;
}
function formatsView() {
  const rows = FORMATS.map((format) => {
    const item = FORMAT_COMPARISON[format.id] || {};
    return `<tr>
      <td>${esc(format.num)}</td>
      <td class="fc-name"><a href="?r=format/${esc(format.id)}">${esc(tr(format.name))}</a></td>
      <td class="fc-soft">${esc(tr(format.length))}</td>
      <td class="fc-soft">${esc(tr(format.platform))}</td>
      <td>${esc(tr(item.crew || { zh: "—", en: "—" }))}</td>
      <td>${esc(tr(item.difficulty || { zh: "—", en: "—" }))}</td>
      <td class="fc-soft">${esc(tr(item.time || { zh: "—", en: "—" }))}</td>
      <td class="fc-deliver">${esc(tr(item.deliver || { zh: "—", en: "—" }))}</td>
    </tr>`;
  }).join("");
  return `<div class="wrap"><div class="page-head"><p class="eyebrow">${esc(t("formatsKicker"))}</p><h1>${esc(t("formatsTitle"))}</h1><p>${esc(t("formatsLead"))}</p><div class="trust-links"><a class="btn btn-ghost" href="?r=structures">${dg("21 条结构演示", "21 structure demos")} ${ICONS.arrow}</a><a class="btn btn-ghost" href="?r=templates">${dg("12 个可下载模板", "12 downloadable templates")} ${ICONS.arrow}</a></div></div><div class="format-grid">${FORMATS.map(formatCard).join("")}</div>
    <section class="format-compare">
      <div class="format-compare-head"><div><p class="eyebrow">COMPARE / 19 FORMATS</p><h2>${dg("19 个片型，一张表看清", "Nineteen formats on one page")}</h2></div><p>${dg("先按人数、工期和难度排除，再选你要拍的那一种。交付一栏写的是最低限度，不是炫技清单。", "Rule out by crew, time, and difficulty before choosing. The delivery column is the minimum, not a wish list.")}</p></div>
      <p class="format-compare-hint">${dg("← 左右滑动看人数、难度和交付 →", "← Swipe to see crew, difficulty, and delivery →")}</p>
      <div class="format-compare-wrap"><table class="format-compare-table">
        <thead><tr><th>#</th><th>${dg("片型", "Format")}</th><th>${dg("时长", "Length")}</th><th>${dg("平台", "Platform")}</th><th>${dg("最少人数", "Crew")}</th><th>${dg("难度", "Difficulty")}</th><th>${dg("典型工期", "Typical time")}</th><th>${dg("交付", "Delivery")}</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
    </section>
    <section class="format-ladder">
      <div class="format-ladder-head"><div><p class="eyebrow">BUDGET LADDER / 13</p><h2>${dg("最低可行，和加钱能买到什么", "The minimum version, and what money adds")}</h2></div><p>${dg("先把最低版本拍完，再决定要不要升级。加钱买到的应该是可见的差别，不是器材清单。", "Finish the minimum version first, then decide whether to upgrade. Money should buy a visible difference, not a gear list.")}</p></div>
      <div class="format-ladder-grid">${FORMATS.map((format) => {
        const ladder = FORMAT_LADDERS[format.id] || {};
        return `<article class="format-ladder-card">
          <p class="format-ladder-name"><span>${esc(format.num)}</span>${esc(tr(format.name))}</p>
          <div class="format-ladder-line"><b>${dg("最低可行", "Minimum")}</b><p>${esc(tr(ladder.min || { zh: "—", en: "—" }))}</p></div>
          <div class="format-ladder-line"><b>${dg("加钱/加时间", "More money / time")}</b><p>${esc(tr(ladder.up || { zh: "—", en: "—" }))}</p></div>
        </article>`;
      }).join("")}</div>
    </section></div>`;
}
const TOOL_MEDIA_ITEMS = [
  { id: "camera-choice", title: { zh: "相机选择：先看约束", en: "Camera choice: constraints first" }, lead: { zh: "镜头群、电源、卡和重量，四项定完再比品牌。", en: "Mount, power, cards, and weight before brand." } },
  { id: "audio-position", title: { zh: "话筒位置：距离与角度", en: "Mic position: distance and angle" }, lead: { zh: "领夹离嘴 15–20 厘米，避开衣领摩擦。", en: "Lav 15–20 cm below the mouth, away from collar rub." } },
  { id: "lighting-one-light", title: { zh: "单灯人像：先有方向", en: "One-light portrait: direction first" }, lead: { zh: "一盏灯加一块黑旗，比三盏灯更容易立住脸。", en: "One lamp and one flag beat three lamps for shaping a face." } },
  { id: "tripod", title: { zh: "三脚架：承重与云台", en: "Tripod: payload and head" }, lead: { zh: "承重留 1.5 倍余量，云台先试起停。", en: "Keep 1.5× payload headroom; test start and stop." } },
  { id: "lav-system", title: { zh: "无线领夹：频段与备份", en: "Wireless lav: frequency and backup" }, lead: { zh: "先扫频，再录一条备用轨道。", en: "Scan frequencies, then record a backup track." } },
  { id: "export-h264", title: { zh: "H.264 导出：码率与兼容", en: "H.264 export: bitrate and compatibility" }, lead: { zh: "给平台留余量，暗部和运动先烂。", en: "Leave bitrate headroom; shadows and motion fail first." } },
  { id: "backup-3-2-1", title: { zh: "3-2-1 备份：当天做完", en: "3-2-1 backup: same day" }, lead: { zh: "三份、两种介质、一份异地，缺一不算。", en: "Three copies, two media, one off-site. Missing one is not a backup." } },
  { id: "budget-map", title: { zh: "预算表：四块与缓冲", en: "Budget map: four blocks and buffer" }, lead: { zh: "制作、器材、场地、后期，再留 10%。", en: "Production, gear, location, post, plus 10%." } }
];
function toolMediaGrid() {
  return `<div class="tool-media-grid">${TOOL_MEDIA_ITEMS.map((item) => `<article class="tool-media-card">
    <h3>${esc(tr(item.title))}</h3>
    <p>${esc(tr(item.lead))}</p>
    ${mediaBlock("tool-" + item.id)}
    <a href="?r=article/${esc(item.id)}">${dg("读完整工具页", "Read the full tool page")}</a>
  </article>`).join("")}</div>`;
}
function mediaBlock(id) {
  const demo = MEDIA_DEMOS[id];
  if (!demo) return "";
  const pack = demo[state.lang] || demo.zh;
  const kind = demo.kind === "format" ? dg("片型语音演示", "Format audio demo") : dg("工具语音演示", "Tool audio demo");
  return `<div class="media-demo" data-media="${esc(id)}">
    <div class="media-head"><span class="media-kicker">${esc(kind)}</span><span class="media-time">${esc(String(pack.seconds))} ${dg("秒", "sec")}</span></div>
    <button class="media-play" type="button" data-media-play="${esc(id)}" data-play-label="${esc(dg("播放语音", "Play audio"))}" data-pause-label="${esc(dg("暂停", "Pause"))}" aria-pressed="false">${dg("播放语音", "Play audio")}</button>
    <audio id="audio-${esc(id)}" preload="none"></audio>
    <details class="media-copy"><summary>${dg("文字稿", "Transcript")}</summary><p>${esc(pack.transcript)}</p><span>${dg("语音演示 · 系统语音合成 · 本地生成", "Audio demo · synthesized locally")}</span></details>
  </div>`;
}
function toggleMedia(id) {
  const demo = MEDIA_DEMOS[id];
  const audio = document.getElementById("audio-" + id);
  const button = document.querySelector(`[data-media-play="${id}"]`);
  if (!demo || !audio || !button) return;
  const pack = demo[state.lang] || demo.zh;
  if (audio.paused) {
    document.querySelectorAll(".media-demo audio").forEach((item) => {
      if (item !== audio) item.pause();
    });
    document.querySelectorAll("[data-media-play]").forEach((item) => {
      if (item !== button) {
        item.textContent = item.dataset.playLabel;
        item.setAttribute("aria-pressed", "false");
      }
    });
    if (!audio.getAttribute("src")) audio.src = pack.audio;
    if (audio.dataset.lang !== state.lang) {
      audio.pause();
      audio.src = pack.audio;
      audio.dataset.lang = state.lang;
      audio.load();
    }
    const reset = () => {
      button.textContent = button.dataset.playLabel;
      button.setAttribute("aria-pressed", "false");
    };
    audio.onended = reset;
    audio.play().then(() => {
      button.textContent = button.dataset.pauseLabel;
      button.setAttribute("aria-pressed", "true");
    }).catch(reset);
  } else {
    audio.pause();
    button.textContent = button.dataset.playLabel;
    button.setAttribute("aria-pressed", "false");
  }
}
function formatView(id) {
  const format = FORMATS.find((item) => item.id === id) || FORMATS[0];
  const brief = FORMAT_BRIEFS[format.id];
  const notes = brief ? brief.notes.map((noteId) => ARTICLES.find((item) => item.id === noteId)).filter(Boolean) : [];
  const article = ARTICLES.find((item) => item.id === (format.href || "").split("/").pop());
  const relatedCases = CASES.filter((item) => CASE_FORMATS[item.id] === format.id);
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="?r=">${esc(t("tabHome"))}</a><span>/</span><a href="?r=formats">${esc(t("formatsLink"))}</a><span>/</span><span>${esc(tr(format.name))}</span></div>
    <div class="page-head"><p class="eyebrow">${esc(t("formatsKicker"))} · ${esc(format.num)}</p><h1>${esc(tr(format.name))}</h1><p>${esc(tr(format.when))}</p></div>
    ${mediaBlock("fmt-" + format.id)}
    <div class="grid-2">
      <div class="check-box"><h2>${esc(t("formatStructure"))}</h2><p>${esc(tr(format.structure))}</p></div>
      <div class="check-box"><h2>${esc(t("formatLength"))} / ${esc(t("formatPlatform"))}</h2><p>${esc(tr(format.length))} · ${esc(tr(format.platform))}</p></div>
    </div>
    ${brief ? `<section class="format-brief">
      <div class="grid-3">
        <div class="check-box"><p class="eyebrow">01 / GOAL</p><h2>${dg("一句话目标", "The one-line goal")}</h2><p>${esc(tr(brief.goal))}</p></div>
        <div class="check-box"><p class="eyebrow">02 / MUST</p><h2>${dg("必须做到", "What must work")}</h2><ol>${brief.must[state.lang].map((item) => `<li>${esc(item)}</li>`).join("")}</ol></div>
        <div class="check-box"><p class="eyebrow">03 / FAIL</p><h2>${dg("常见失败", "Common failures")}</h2><ul>${brief.fail[state.lang].map((item) => `<li>${esc(item)}</li>`).join("")}</ul></div>
      </div>
      <div class="check-box format-deliver"><h2>${dg("交付规格", "Delivery spec")}</h2><p>${esc(tr(brief.deliver))}</p></div>
    </section>` : ""}
    ${(() => {
      const quotes = FORMAT_QUOTES[format.id] || [];
      if (!quotes.length) return "";
      const labels = [dg("精简", "LEAN"), dg("标准", "STANDARD"), dg("完整", "PREMIUM")];
      return `<section class="format-quotes">
      <div class="format-quotes-head"><div><p class="eyebrow">THREE QUOTES / 03</p><h2>${dg("三档报价样例", "Three sample quotes")}</h2></div><p>${dg("以下为本地样例外，不是报价承诺。价格按人民币、普通城市、非明星档期估算；人数和天数写的是最低配置。", "Samples only, not a quote. Prices assume RMB, an ordinary city, and non-celebrity scheduling; crew and days are minimums.")}</p></div>
      <div class="format-quotes-grid">${quotes.map((tier, index) => {
        const [price, people, days, deliver, include] = tier;
        return `<article class="format-quote-card">
          <p class="eyebrow">${esc(labels[index])} / 0${index + 1}</p>
          <p class="format-quote-price">${esc(price)}</p>
          <p class="format-quote-meta">${esc(people)} ${dg("人", "people")} · ${esc(days)} ${dg("天", "days")}</p>
          <div class="format-quote-line"><b>${dg("交付", "DELIVER")}</b><span>${esc(tr(deliver))}</span></div>
          <div class="format-quote-line"><b>${dg("包含", "INCLUDE")}</b><span>${esc(tr(include))}</span></div>
        </article>`;
      }).join("")}</div>
    </section>`;
    })()}
    ${(() => {
      const deepId = FORMAT_DEEP_LINKS[format.id];
      const deep = deepId ? DEEP_DIVES[deepId] : null;
      if (!deep) return "";
      return `<section class="format-deep">
        <div><p class="eyebrow">EXECUTION GUIDE</p><h2>${dg("执行长文：从准备到交片", "Execution guide: prep to delivery")}</h2><p>${dg("不是片型介绍，是一步步怎么做：准备、现场、后期、验收，每个阶段都有可执行的清单。", "Not an overview, but a step-by-step: prep, set, post, and acceptance, with an actionable checklist at each stage.")}</p><span class="format-deep-meta">${esc(String(deep.minutes))} ${dg("分钟阅读", "min read")} · ${esc(String(deep.sections.length))} ${dg("节", "sections")}</span></div>
        <a class="btn btn-primary" href="?r=article/${esc(deepId)}">${dg("读这篇长文", "Read the guide")} ${ICONS.arrow}</a>
      </section>`;
    })()}
    ${notes.length ? `<section class="section"><div class="section-head"><div><p class="eyebrow">${dg("按这个片型继续", "Go deeper on this format")}</p><h2 class="section-title">${dg(`${notes.length} 条能马上用的现场笔记`, `${notes.length} field notes you can use today`)}</h2></div><a class="section-link" href="?r=site/formats">${dg("看全部分站", "Open the site")} ${ICONS.arrow}</a></div><div class="grid-3">${notes.map(articleCard).join("")}</div></section>` : ""}
    <div class="related">${relatedCases.map((item) => `<a href="?r=case/${esc(item.id)}">${dg("案例", "Case")}：${esc(tr(item.title))} ${ICONS.arrow}</a>`).join("")}${article ? `<a href="?r=article/${esc(article.id)}">${esc(tr(article.title))} ${ICONS.arrow}</a>` : ""}<a href="?r=formats">${esc(t("formatsAll"))} ${ICONS.arrow}</a></div>
  </div>`;
}
function caseCard(item) {
  const image = CASE_IMAGES[item.id];
  return `<a class="case-card" href="?r=case/${esc(item.id)}">
    ${image ? `<div class="case-thumb"><img src="${esc(imgSrc(image))}" alt="${esc(tr(image.alt))}" loading="lazy" decoding="async"></div>` : ""}
    <div class="case-meta"><span>${esc(tr(item.type))} · ${esc(tr(item.length))}</span><span>${esc(tr(item.platform))}</span></div>
    <h3>${esc(tr(item.title))}</h3>
    <p>${esc(tr(item.intro))}</p>
    <div class="case-moves">${item.moves[state.lang].map((move) => `<span>${esc(move)}</span>`).join("")}</div>
  </a>`;
}
function skFigure(x, feet, s = 1, flip = 1, face = true) {
  return `<g transform="translate(${x} ${feet}) scale(${flip * s} ${s})">
    <circle class="sk-ink" cx="0" cy="-168" r="25"/>
    ${face ? `<path class="sk-ink" d="M23 -171 q10 4 0 8"/>` : ""}
    <path class="sk-ink" d="M-30 -138 Q0 -152 30 -138 L38 -34 L16 -26 L9 -62 L-9 -62 L-16 -26 L-38 -34 Z"/>
    <path class="sk-ink" d="M-30 -130 L-48 -58 M30 -130 L48 -58"/>
    <path class="sk-ink" d="M-15 -28 L-19 0 M15 -28 L19 0"/>
  </g>`;
}
function skHead(x, y, s = 1, flip = 1, face = true) {
  return `<g transform="translate(${x} ${y}) scale(${flip * s} ${s})">
    <circle class="sk-ink" cx="0" cy="0" r="58"/>
    ${face ? `<path class="sk-ink" d="M54 -6 q20 10 0 18"/>` : ""}
    <path class="sk-ink" d="M-84 92 Q-66 24 0 14 Q66 24 84 92"/>
  </g>`;
}
function skHand(x, y, rot = 0, s = 1) {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <path class="sk-ink" d="M-32 16 Q-38 2 -24 -6 L-10 -12 L-14 -34 Q-15 -42 -6 -43 Q3 -44 4 -36 L4 -12 L14 -38 Q17 -46 25 -44 Q33 -42 31 -34 L26 -8 L38 -24 Q44 -30 49 -22 Q54 -14 46 -6 L30 22 Q10 34 -10 28 Z"/>
    <path class="sk-mid" d="M-14 6 L-10 22 M2 4 L4 24 M16 2 L18 22"/>
  </g>`;
}
function skPhone(x, y, w = 86, h = 166, rot = 0) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <rect class="sk-ink" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="12"/>
    <rect class="sk-mid" x="${-w / 2 + 8}" y="${-h / 2 + 14}" width="${w - 16}" height="${h - 28}" rx="6"/>
    <circle class="sk-mid" cx="0" cy="${-h / 2 + 8}" r="2.5"/>
  </g>`;
}
function skProduct(x, y, w = 68, h = 120) {
  return `<g transform="translate(${x} ${y})">
    <rect class="sk-ink" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="6"/>
    <rect class="sk-ink" x="${-w * .22}" y="${-h / 2 - 18}" width="${w * .44}" height="20" rx="3"/>
    <path class="sk-mid" d="M${-w / 2 + 8} ${-h / 2 + 32} H${w / 2 - 8} M${-w / 2 + 8} ${-h / 2 + 48} H${w / 2 - 8}"/>
  </g>`;
}
function skDoor(x, y, w = 120, h = 230, open = false) {
  const wedge = open ? `<polygon class="sk-soft" points="${x + w},${y + 10} ${x + w + 84},${y + 34} ${x + w + 42},${y + h} ${x + w},${y + h}"/>` : "";
  return `${wedge}<rect class="sk-ink" x="${x}" y="${y}" width="${w}" height="${h}"/>
    <rect class="sk-mid" x="${x + 12}" y="${y + 14}" width="${w - 24}" height="${h - 28}"/>
    <circle class="sk-ink" cx="${x + w - 18}" cy="${y + h * .55}" r="5"/>`;
}
function skWindow(x, y, w = 140, h = 180) {
  return `<rect class="sk-ink" x="${x}" y="${y}" width="${w}" height="${h}"/>
    <path class="sk-mid" d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}"/>
    <polygon class="sk-soft" points="${x + w},${y} ${x + w + 180},${y + 40} ${x + w + 60},${y + h + 40} ${x + w},${y + h}"/>`;
}
function skChair(x, y, s = 1, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${flip * s} ${s})">
    <path class="sk-ink" d="M-30 0 L-36 -92 L34 -92 L30 0 M-28 -52 H28"/>
    <path class="sk-mid" d="M-30 0 L-42 38 M30 0 L42 38 M-28 -92 L-30 0"/>
  </g>`;
}
function skArrow(x1, y1, x2, y2, cls = "sk-accent") {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy * 6;
  const py = ux * 6;
  return `<path class="${cls}" d="M${x1} ${y1} L${x2} ${y2}"/><path class="${cls}" d="M${x2} ${y2} L${x2 - ux * 14 + px} ${y2 - uy * 14 + py} L${x2 - ux * 14 - px} ${y2 - uy * 14 - py} Z"/>`;
}
function skPanel(x, w, inner) {
  return `<g transform="translate(${x} 0)"><rect class="sk-frame" x="7" y="16" width="${w}" height="328"/>${inner}</g>`;
}
function shotSketchSVG(sketch, index, shot) {
  const parts = [];
  let body = "";
  const wash = (points) => `<polygon class="sk-soft" points="${points}"/>`;
  const scene = sketch.scene;
  if (scene === "interviewCenter") {
    body += wash("0,0 210,0 360,360 0,360") + skWindow(34, 70, 146, 196);
    body += `<path class="sk-mid" d="M0 312 H640 M112 300 H528"/>`;
    body += skFigure(320, 342, 1.12);
    body += `<path class="sk-mid" d="M566 16 L414 146"/><rect class="sk-ink" x="394" y="140" width="38" height="18" rx="9"/>`;
  } else if (scene === "interviewSide") {
    body += wash("0,0 160,0 300,360 0,360") + skWindow(24, 66, 126, 190);
    body += `<path class="sk-mid" d="M0 310 H640 M140 296 H560"/>`;
    body += skFigure(430, 350, 1.1, -1);
    body += skHand(346, 272, -58, 1.05) + skHand(470, 286, 28, 1.05);
  } else if (scene === "phoneInsert") {
    body += `<path class="sk-mid" d="M0 302 H640 M70 330 H580"/>`;
    body += skHand(160, 325, -28, 1.3) + skHand(470, 332, 30, 1.3);
    body += skPhone(320, 188, 158, 250, -7);
    body += `<path class="sk-accent" d="M250 74 H390 M250 96 H340"/>`;
  } else if (scene === "interviewQuestion") {
    body += `<path class="sk-mid" d="M0 310 H640 M100 300 H520"/>`;
    body += skFigure(238, 346, 1.06);
    body += `<circle class="sk-mid" cx="470" cy="168" r="66" stroke-dasharray="4 7"/><path class="sk-accent" d="M452 146 q26 -30 50 0 q22 22 -8 42 q-14 9 -14 25"/><circle class="sk-accent" cx="480" cy="236" r="5"/>`;
  } else if (scene === "fumble") {
    body += `<polygon class="sk-soft" points="0,152 640,152 640,360 0,360"/><path class="sk-mid" d="M0 152 H640 M0 212 H640"/>`;
    body += `<g transform="translate(332 238) rotate(-55)"><rect class="sk-ink" x="-24" y="-30" width="48" height="60" rx="8"/></g><path class="sk-accent" d="M350 266 q44 18 84 8"/>`;
    body += skPhone(398, 292, 74, 122, 24);
    body += skHand(206, 300, -24, 1.2) + skHand(468, 244, 28, 1.1);
    body += `<path class="sk-accent" d="M208 196 Q244 168 286 182 M192 224 Q228 196 268 210"/>`;
  } else if (scene === "reaction") {
    body += `<path class="sk-mid" d="M0 285 H640 M0 310 H640 M0 84 V285"/>`;
    body += skFigure(208, 346, 1.0);
    body += skHand(262, 196, -40, .9);
    body += `<path class="sk-mid" d="M0 288 H420 M92 288 L110 246 L340 246 L360 288"/>`;
    body += `<rect class="sk-mid" x="310" y="210" width="90" height="58" rx="4"/>`;
  } else if (scene === "productDemo") {
    body += `<path class="sk-mid" d="M0 276 H640 M60 316 H600"/>`;
    body += skProduct(320, 224, 82, 132);
    body += skHand(198, 312, -34, 1.15) + skHand(450, 314, 34, 1.15);
    body += `<g opacity=".42" transform="translate(124 230) scale(.86)">${skProduct(0, 0, 82, 132)}</g>`;
    body += skArrow(188, 246, 250, 232);
  } else if (scene === "proof") {
    body += `<path class="sk-mid" d="M0 310 H640"/><rect class="sk-mid" x="144" y="270" width="116" height="40"/>`;
    body += skProduct(202, 224, 70, 116);
    body += `<rect class="sk-ink" x="340" y="118" width="236" height="158" rx="6"/><path class="sk-mid" d="M362 148 H550 M362 178 H520 M362 204 H540"/>`;
    body += `<path class="sk-accent" d="M362 238 H530" stroke-width="6"/>`;
    body += skHand(532, 310, -34, 1.05);
  } else if (scene === "handsWork") {
    body += `<path class="sk-mid" d="M0 248 H640 M0 300 H640"/><rect class="sk-mid" x="212" y="264" width="220" height="12"/>`;
    body += skHand(224, 300, -34, 1.44) + skHand(426, 314, 32, 1.44);
    body += `<path class="sk-ink" d="M300 250 L372 292 M300 250 L296 220"/>`;
    body += `<rect class="sk-ink" x="342" y="238" width="76" height="28" rx="3"/>`;
    body += `<path class="sk-accent" d="M266 226 q22 -18 44 -4 M438 250 q-8 24 -34 28"/>`;
  } else if (scene === "follow") {
    body += `<path class="sk-mid" d="M0 26 L380 180 M640 26 L380 180 M0 352 L380 180 M640 352 L380 180 M380 26 V352 M0 290 H640"/>`;
    body += skFigure(272, 352, 1.1, 1, false);
    body += `<rect class="sk-ink" x="246" y="246" width="66" height="82" rx="10"/>`;
    body += `<path class="sk-accent" d="M328 188 H460 M328 214 H430"/>`;
  } else if (scene === "pause") {
    body += `<path class="sk-mid" d="M0 300 H640 M0 72 V300"/>`;
    body += skChair(190, 306, 1.0) + skFigure(196, 336, .96);
    body += skDoor(430, 62, 142, 238, false);
    body += `<path class="sk-accent" d="M548 72 V296" stroke-dasharray="3 7"/>`;
  } else if (scene === "emptyRoom") {
    body += `<path class="sk-mid" d="M0 302 H640 M100 58 V302"/>`;
    body += wash("640,58 440,58 300,302 640,302") + skWindow(470, 60, 126, 174);
    body += skChair(206, 312, 1.05);
    body += `<path class="sk-mid" d="M452 70 Q430 140 448 222 M474 64 Q452 138 470 228"/>`;
  } else if (scene === "character") {
    body += wash("360,0 640,0 640,360 300,360") + `<path class="sk-mid" d="M0 318 H640 M0 72 V318"/>`;
    body += skFigure(320, 340, 1.14);
    body += `<path class="sk-accent" d="M246 250 V122 H292 M394 122 H348 V250" stroke-dasharray="4 6"/>`;
  } else if (scene === "reachDoor") {
    body += skHead(58, 186, 1.05);
    body += skDoor(340, 24, 252, 336, false);
    body += `<path class="sk-mid" d="M124 268 Q250 252 344 232"/>`;
    body += skHand(350, 230, -20, 1.22);
    body += `<path class="sk-accent" d="M392 208 L430 214"/>`;
  } else if (scene === "doorRepeat") {
    const panel = (x, level) => skPanel(x, 194, `<rect class="sk-ink" x="56" y="66" width="98" height="244"/><circle class="sk-ink" cx="136" cy="192" r="6"/><polygon class="sk-soft" points="${154 - level * 26},66 154,66 154,310 ${154 - level * 26},310"/><path class="sk-mid" d="M56 86 V290 M78 86 V290"/>`);
    body += panel(8, 1) + panel(216, 2) + panel(424, 3);
     body += `<path class="sk-accent" d="M202 180 H216 M410 180 H424"/>`;
  } else if (scene === "consequenceClose") {
    body += `<rect class="sk-solid" x="426" y="0" width="214" height="360" opacity=".07"/>`;
    body += skHead(146, 188, 1.24);
    body += skDoor(420, 20, 210, 340, false);
    body += `<path class="sk-mid" d="M164 270 Q292 260 426 246"/>`;
    body += skHand(456, 246, -8, 1.15);
    body += `<path class="sk-accent" d="M426 136 L470 300" stroke-dasharray="3 8"/>`;
  } else if (scene === "actionStreet") {
    body += `<path class="sk-mid" d="M0 232 H640 M0 26 L360 186 M640 26 L360 186 M0 352 L360 186 M640 352 L360 186"/><rect class="sk-mid" x="0" y="70" width="144" height="162"/><rect class="sk-mid" x="496" y="54" width="144" height="178"/>`;
    body += skFigure(330, 356, 1.34);
    body += `<path class="sk-accent" d="M150 252 Q198 238 246 250 M136 288 Q190 270 238 282 M162 322 Q204 308 244 316"/>`;
  } else if (scene === "placeWide") {
    body += `<path class="sk-mid" d="M0 238 H640 M0 304 H640 M0 30 L300 238 M640 30 L340 238"/>`;
    body += `<path class="sk-ink" d="M492 238 L500 112 L516 92 L532 112 L540 238 M506 160 H526 M502 188 H530"/>`;
    body += skFigure(176, 318, .55);
    body += `<path class="sk-accent" d="M84 284 Q180 268 270 284"/>`;
  } else if (scene === "followShop") {
    body += `<path class="sk-mid" d="M0 258 H640 M0 336 H640 M0 82 V258 M640 82 V258"/>`;
    body += `<path class="sk-mid" d="M58 120 H196 M58 154 H196 M444 120 H590 M444 154 H590"/>`;
    body += skFigure(224, 352, 1.0);
    body += skHead(468, 206, .76) + skHand(300, 252, -18, .95);
    body += `<rect class="sk-mid" x="92" y="296" width="116" height="52"/><rect class="sk-mid" x="474" y="280" width="104" height="62"/>`;
  } else if (scene === "waterEmpty") {
    body += wash("0,0 640,0 640,188 0,188") + `<path class="sk-mid" d="M0 190 H640 M0 240 H640 M0 280 H640"/>`;
    body += skFigure(492, 334, .52, -1);
    body += `<path class="sk-accent" d="M72 258 q34 -12 68 0 q34 12 68 0 M96 292 q30 -10 60 0"/>`;
  } else if (scene === "failClose") {
    body += `<polygon class="sk-soft" points="0,240 640,180 640,360 0,360"/>`;
    body += skPhone(318, 182, 166, 264, -8);
    body += `<path class="sk-accent" d="M278 112 L362 230 M362 112 L278 230"/>`;
    body += skHand(308, 344, -12, 1.2) + skHand(468, 320, 26, 1.1);
    body += `<path class="sk-accent" d="M214 274 q-22 -30 4 -58 M188 280 q-18 -24 6 -44"/>`;
  } else if (scene === "productClose") {
    body += wash("0,0 640,0 640,360 0,360");
    body += skProduct(318, 208, 142, 224);
    body += skHand(454, 282, -34, 1.25);
    body += `<path class="sk-accent" d="M402 94 L420 74 M430 90 L436 62 M244 126 L222 108"/>`;
  } else if (scene === "splitResult") {
    body += `<rect class="sk-solid" x="0" y="0" width="320" height="360" opacity=".04"/><rect class="sk-solid" x="320" y="0" width="320" height="360" opacity=".05"/>`;
    body += `<path class="sk-accent" d="M320 0 V360"/>`;
    body += skFigure(158, 344, 1.0) + `<path class="sk-mid" d="M154 236 q28 16 56 0"/>`;
    body += skFigure(470, 344, .96, -1) + skProduct(382, 258, 48, 82);
  } else if (scene === "tap") {
    body += `<rect class="sk-ink" x="184" y="94" width="304" height="204" rx="18"/><path class="sk-mid" d="M214 132 H458 M214 160 H394"/>`;
    body += `<rect class="sk-accent" x="236" y="212" width="130" height="46" rx="10"/><path class="sk-accent" d="M314 235 q-2 22 -20 30"/>`;
    body += skHand(470, 318, -36, 1.3);
  } else if (scene === "questionPerson") {
    body += `<path class="sk-mid" d="M0 310 H640 M100 300 H520"/>`;
    body += skFigure(196, 344, 1.05);
    body += `<path class="sk-accent" d="M402 178 q34 -40 64 -2 q26 30 -12 54 q-18 12 -18 32"/><circle class="sk-accent" cx="446" cy="286" r="6"/><path class="sk-mid" d="M410 322 H560 M410 340 H520"/>`;
  } else if (scene === "threePart") {
    body += `<path class="sk-mid" d="M0 302 H640"/>`;
    body += skPanel(18, 190, `<circle class="sk-accent" cx="95" cy="130" r="34"/><circle class="sk-ink" cx="95" cy="130" r="8"/><path class="sk-mid" d="M50 220 H140 M50 244 H118 M50 268 H132"/>`);
    body += skPanel(226, 190, `<rect class="sk-mid" x="44" y="92" width="52" height="52"/><rect class="sk-accent" x="96" y="134" width="52" height="52"/><path class="sk-mid" d="M44 230 H146 M44 254 H124 M44 278 H138"/>`);
    body += skPanel(434, 190, `<path class="sk-ink" d="M48 112 H142 M48 154 H142 M48 196 H142"/><path class="sk-accent" d="M120 104 L134 118 L158 88"/>`);
    body += skArrow(208, 180, 226, 180, "sk-accent") + skArrow(416, 180, 434, 180, "sk-accent");
  } else if (scene === "overheadExample") {
    body += `<polygon class="sk-soft" points="0,110 640,110 640,360 0,360"/><path class="sk-mid" d="M0 110 H640 M0 230 H640"/>`;
    body += skHand(154, 292, -24, 1.24) + skHand(492, 294, 26, 1.24);
    body += `<rect class="sk-ink" x="254" y="154" width="146" height="98" rx="6"/><circle class="sk-ink" cx="320" cy="300" r="34"/><path class="sk-ink" d="M462 150 h52 v74 h-52 Z"/>`;
    body += `<circle class="sk-grid" cx="166" cy="150" r="44"/><circle class="sk-grid" cx="510" cy="160" r="40"/>`;
    body += `<path class="sk-accent" d="M196 206 L244 222 M300 230 L312 260 M382 230 L438 218"/>`;
  } else if (scene === "checklist") {
    body += `<g transform="translate(316 190) rotate(-4)"><rect class="sk-ink" x="-138" y="-122" width="276" height="244" rx="8"/><rect class="sk-ink" x="-40" y="-140" width="80" height="30" rx="6"/><path class="sk-mid" d="M-98 -70 H98 M-98 -18 H98 M-98 34 H98"/><rect class="sk-mid" x="-108" y="-84" width="22" height="22"/><rect class="sk-mid" x="-108" y="-32" width="22" height="22"/><rect class="sk-mid" x="-108" y="20" width="22" height="22"/><path class="sk-accent" d="M-104 -74 L-94 -64 L-80 -86"/></g>`;
    body += skHand(494, 310, -18, 1.2) + `<path class="sk-ink" d="M500 302 L530 250"/><path class="sk-accent" d="M530 250 l10 -8"/>`;
  } else if (scene === "goal") {
    body += `<path class="sk-mid" d="M0 310 H640 M0 68 V310"/>`;
    body += skFigure(224, 350, 1.0);
    body += `<rect class="sk-ink" x="238" y="246" width="78" height="64" rx="4"/><path class="sk-mid" d="M238 262 H316"/>`;
    body += skDoor(424, 42, 170, 268, true);
    body += skArrow(316, 246, 418, 208);
  } else if (scene === "falseAnswer") {
    body += `<path class="sk-mid" d="M0 310 H640 M0 72 V310"/>`;
    body += skFigure(322, 350, 1.06);
    body += `<rect class="sk-ink" x="274" y="238" width="96" height="76" rx="4"/><path class="sk-mid" d="M274 256 H370"/>`;
    body += skHand(282, 288, -28, 1.0) + skHand(374, 300, 24, 1.0);
    body += `<path class="sk-accent" d="M244 164 H400" stroke-dasharray="4 7"/>`;
  } else if (scene === "clueEdge") {
    body += `<polygon class="sk-soft" points="0,136 640,136 640,360 0,360"/><path class="sk-mid" d="M0 136 H640 M0 214 H640"/>`;
    body += `<circle class="sk-mid" cx="318" cy="232" r="54"/><circle class="sk-mid" cx="318" cy="232" r="36"/>`;
    body += `<rect class="sk-mid" x="0" y="282" width="82" height="56" rx="6"/><path class="sk-mid" d="M14 300 H68 M14 316 H58"/>`;
    body += `<path class="sk-ink" d="M552 162 L590 196 M560 192 L586 184"/><circle class="sk-accent" cx="574" cy="188" r="45" stroke-dasharray="4 6"/>`;
  } else if (scene === "turn") {
    body += wash("250,0 640,0 640,360 210,360");
    body += `<path class="sk-mid" d="M0 318 H640"/>`;
    body += `<rect class="sk-ink" x="258" y="196" width="150" height="86" rx="4"/><path class="sk-ink" d="M258 196 L332 154 L408 196"/>`;
    body += skHand(238, 252, -34, 1.2) + skHand(430, 254, 30, 1.2);
    body += `<path class="sk-accent" d="M322 232 l16 -14 l16 14 v22 h-32 Z"/><circle class="sk-accent" cx="338" cy="224" r="40" stroke-dasharray="4 7"/>`;
  } else if (scene === "startAction") {
    body += `<path class="sk-mid" d="M0 310 H640 M176 48 V310 M0 26 L330 186 M640 26 L330 186"/>`;
    body += `<rect class="sk-mid" x="0" y="48" width="176" height="262"/>`;
    body += skFigure(300, 350, 1.2);
    body += `<path class="sk-accent" d="M182 214 Q222 190 262 200 M168 250 Q210 228 250 238"/>`;
  } else if (scene === "findMarket") {
    body += `<path class="sk-mid" d="M0 86 H640 M0 124 H640 M0 252 H640 M0 330 H640"/>`;
    body += `<path class="sk-mid" d="M36 86 L56 252 M132 86 L136 252 M260 86 L250 252 M420 86 L414 252 M548 86 L566 252"/>`;
    body += skFigure(232, 350, 1.02);
    body += `<rect class="sk-mid" x="300" y="214" width="180" height="46"/><rect class="sk-mid" x="324" y="164" width="44" height="50"/><rect class="sk-mid" x="382" y="172" width="54" height="42"/>`;
    body += skHead(512, 190, .72) + skHand(278, 246, -18, 1.0);
  } else if (scene === "stairsHard") {
    body += `<path class="sk-mid" d="M20 342 H120 V302 H220 V262 H320 V222 H420 V182 H520 V142 H620 M20 342 L620 142 M74 310 L560 112"/>`;
    body += skFigure(406, 222, .94);
    body += `<rect class="sk-mid" x="364" y="188" width="54" height="52" rx="8"/>`;
    body += `<rect class="sk-ink" x="542" y="62" width="80" height="80"/><path class="sk-accent" d="M582 96 V142"/>`;
  } else if (scene === "discovery") {
    body += `<path class="sk-mid" d="M0 310 H640 M0 80 V310"/>`;
    body += skHead(386, 188, 1.2);
    body += `<path class="sk-accent" d="M444 174 L598 146" stroke-dasharray="4 7"/>`;
    body += `<rect class="sk-mid" x="72" y="276" width="124" height="52" rx="6"/><path class="sk-mid" d="M86 292 H182"/>`;
  } else if (scene === "verified") {
    body += `<path class="sk-mid" d="M0 234 H640 M0 28 L320 186 M640 28 L320 186 M0 352 L320 186 M640 352 L320 186"/>`;
    body += skFigure(286, 344, 1.05);
    body += `<rect class="sk-ink" x="24" y="22" width="144" height="78" rx="4"/><path class="sk-mid" d="M40 42 H150 M40 60 H114 M40 78 H140"/>`;
    body += `<path class="sk-accent" d="M206 120 V86 H252 M366 86 H410 V120 M206 292 V326 H252 M410 326 V292 H366" stroke-dasharray="4 6"/>`;
    body += `<path class="sk-mid" d="M554 340 L522 278"/><rect class="sk-ink" x="512" y="272" width="46" height="16" rx="8"/>`;
  } else if (scene === "witness") {
    body += `<path class="sk-mid" d="M0 300 H640 M0 76 V300"/><path class="sk-grid" d="M0 130 H640 M0 210 H640"/>`;
    body += skHead(184, 176, 1.05);
    body += skHead(470, 186, .95, -1, false);
    body += `<path class="sk-mid" d="M290 252 L346 226"/>` + skHand(350, 232, -18, .9);
    body += `<rect class="sk-ink" x="304" y="214" width="44" height="16" rx="8"/>`;
  } else if (scene === "timeline") {
    body += `<path class="sk-mid" d="M0 272 H640 M0 312 H640"/>`;
    const nodes = [122, 320, 520];
    nodes.forEach((x, i) => {
      body += `<rect class="sk-mid" x="${x - 60}" y="54" width="120" height="92"/><path class="sk-mid" d="M${x - 44} 78 H${x + 44} M${x - 44} 100 H${x + 22} M${x - 44} 122 H${x + 36}"/><circle class="${i === 1 ? "sk-accent" : "sk-ink"}" cx="${x}" cy="272" r="8"/><path class="${i === 1 ? "sk-accent" : "sk-mid"}" d="M${x} 176 V264"/>`;
    });
    body += `<path class="sk-mid" d="M76 300 H168 M280 300 H360 M480 300 H564"/>`;
  } else if (scene === "unknown") {
    body += `<rect class="sk-solid" x="0" y="0" width="320" height="360" opacity=".03"/><path class="sk-accent" d="M320 0 V360"/>`;
    body += `<path class="sk-mid" d="M38 84 H252 M38 160 H252 M38 236 H252 M38 298 H252"/><path class="sk-ink" d="M50 78 l10 10 l18 -20 M50 154 l10 10 l18 -20 M50 230 l10 10 l18 -20"/>`;
    body += `<path class="sk-grid" d="M382 100 H584 M382 176 H584 M382 252 H584"/><path class="sk-mid" d="M414 84 q22 -24 44 0 q18 18 -6 30 q-12 6 -12 20 M452 174 q22 -24 44 0 q18 18 -6 30 q-12 6 -12 20 M416 266 q22 -24 44 0 q18 18 -6 30 q-12 6 -12 20"/>`;
  } else if (scene === "motif") {
    body += `<path class="sk-mid" d="M0 26 L320 176 M640 26 L320 176 M0 352 L320 176 M640 352 L320 176 M0 292 H640"/>`;
    body += `<path class="sk-accent" d="M0 206 H640"/><path class="sk-mid" d="M0 158 H640"/>`;
    body += `<rect class="sk-ink" x="266" y="96" width="108" height="190"/>`;
    body += skFigure(320, 342, 1.12);
  } else if (scene === "space") {
    body += `<path class="sk-mid" d="M0 298 H640 M0 64 V298 M640 64 V298"/>`;
    body += skFigure(128, 316, .82) + skFigure(512, 316, .82, -1);
    body += skArrow(178, 92, 462, 92);
    body += `<path class="sk-mid" d="M128 316 H512"/>`;
  } else if (scene === "chorus") {
    body += `<path class="sk-mid" d="M0 256 L640 220 M0 18 L320 178 M640 18 L320 178"/>`;
    body += wash("300,0 444,0 360,360 214,360");
    body += `<g transform="rotate(-4 320 190)">${skFigure(330, 386, 1.5)}</g>`;
    body += `<path class="sk-accent" d="M94 214 Q178 184 250 200 M76 254 Q168 220 244 236 M112 296 Q190 270 256 284"/>`;
  } else if (scene === "return") {
    body += `<path class="sk-mid" d="M0 26 L300 176 M640 26 L300 176 M0 352 L300 176 M640 352 L300 176 M0 292 H640"/>`;
    body += skDoor(40, 52, 150, 240, true);
    body += `<path class="sk-accent" d="M0 206 H640"/>`;
    body += skFigure(550, 344, .9, 1, false);
  } else if (scene === "prep") {
    body += wash("0,0 220,0 380,360 0,360");
    body += `<path class="sk-ink" d="M144 360 Q162 230 262 172 L318 208 L246 360 M362 360 Q386 210 480 170 L540 222 L506 360"/>`;
    body += `<circle class="sk-ink" cx="318" cy="174" r="5"/><circle class="sk-ink" cx="326" cy="214" r="5"/><circle class="sk-ink" cx="334" cy="254" r="5"/>`;
    body += skHand(256, 196, -28, 1.28) + skHand(406, 264, 30, 1.28);
    body += `<rect class="sk-grid" x="522" y="38" width="86" height="310" rx="4"/>`;
  } else if (scene === "entrance") {
    body += wash("250,0 390,0 540,360 100,360");
    body += `<path class="sk-mid" d="M0 26 L320 156 M640 26 L320 156 M0 348 L320 156 M640 348 L320 156 M320 26 V156"/>`;
    body += skFigure(302, 190, .55) + skFigure(346, 190, .55, -1);
    const guests = [[64, 240], [126, 270], [188, 300], [576, 240], [514, 270], [452, 300]];
    guests.forEach(([x, y]) => { body += `<circle class="sk-mid" cx="${x}" cy="${y}" r="16"/><path class="sk-mid" d="M${x - 22} ${y + 44} Q${x} ${y + 16} ${x + 22} ${y + 44}"/>`; });
  } else if (scene === "vows") {
    body += `<circle class="sk-grid" cx="150" cy="92" r="22"/><circle class="sk-grid" cx="228" cy="62" r="10"/><circle class="sk-grid" cx="464" cy="88" r="18"/><circle class="sk-grid" cx="548" cy="148" r="12"/>`;
    body += skHand(240, 224, 34, 2.05) + skHand(402, 232, -34, 2.05);
    body += `<circle class="sk-accent" cx="306" cy="204" r="15"/><circle class="sk-accent" cx="346" cy="211" r="15"/>`;
    body += `<path class="sk-mid" d="M476 286 L444 224"/><rect class="sk-ink" x="432" y="218" width="44" height="16" rx="8"/>`;
  } else if (scene === "quiet") {
    body += `<path class="sk-mid" d="M0 306 H640 M0 70 V306 M474 70 V306"/>`;
    body += wash("474,70 640,70 640,306 474,306") + skWindow(492, 76, 116, 170);
    body += skFigure(248, 306, .82, 1, false) + skFigure(394, 306, .82, -1, false);
    body += `<path class="sk-mid" d="M180 306 H456 M226 244 H414"/>`;
    body += `<path class="sk-accent" d="M474 76 Q454 140 476 220"/>`;
  } else if (scene === "lockedRule") {
    body += `<rect class="sk-ink" x="100" y="40" width="440" height="280"/><path class="sk-grid" d="M100 133 H540 M100 226 H540 M246 40 V320 M393 40 V320"/>`;
    body += skFigure(320, 318, 1.06);
    body += `<path class="sk-accent" d="M292 344 H348 M320 338 V348"/>`;
    body += wash("540,0 640,0 640,360 540,360");
  } else if (scene === "repeatThree") {
    body += skPanel(6, 200, `<rect class="sk-mid" x="20" y="40" width="160" height="280"/><path class="sk-grid" d="M20 133 H180 M20 226 H180 M100 40 V320"/>${skFigure(100, 300, .64)}`);
    body += skPanel(216, 200, `<rect class="sk-mid" x="20" y="40" width="160" height="280"/><path class="sk-grid" d="M20 133 H180 M20 226 H180 M100 40 V320"/>${skFigure(100, 300, .64)}<rect class="sk-accent" x="42" y="264" width="34" height="30"/>`);
    body += skPanel(426, 200, `<rect class="sk-mid" x="20" y="40" width="160" height="280"/>${wash("180,40 180,320 20,320 20,40")}<path class="sk-grid" d="M20 133 H180 M20 226 H180 M100 40 V320"/>${skFigure(100, 300, .64)}<rect class="sk-ink" x="42" y="264" width="34" height="30"/><path class="sk-accent" d="M28 100 q20 -30 44 -6"/>`);
  } else if (scene === "breakFrame") {
    body += `<g transform="rotate(-10 320 180)"><rect class="sk-ink" x="82" y="26" width="476" height="300"/>${skFigure(520, 350, 1.2)}<path class="sk-accent" d="M82 26 H558" stroke-width="6"/></g>`;
    body += `<path class="sk-mid" d="M0 312 H640"/><path class="sk-accent" d="M560 316 L610 288 M560 332 L606 318"/>`;
  } else if (scene === "consequenceEmpty") {
    body += `<path class="sk-mid" d="M0 300 H640 M0 70 V300"/>`;
    body += skDoor(38, 56, 148, 244, true);
    body += `<path class="sk-soft" d="M186 70 L360 116 L540 300 L186 300 Z"/>`;
    body += `<rect class="sk-ink" x="294" y="276" width="72" height="54" rx="4"/><path class="sk-mid" d="M294 292 H366"/>`;
    body += skChair(470, 306, 1.0, -1);
    body += `<path class="sk-accent" d="M232 278 H286 M360 278 H430"/>`;
  }
  const frame = `<rect class="sk-paper" x="0" y="0" width="640" height="360"/><rect class="sk-frame" x="1" y="1" width="638" height="358"/>`;
  const grid = `<path class="sk-grid" d="M213 0 V360 M427 0 V360 M0 120 H640 M0 240 H640"/>`;
  const label = `构图草图 ${shot.n}，${tr(shot.size)}：${tr(sketch.note)}`;
  return `<svg class="case-sketch-svg" viewBox="0 0 640 360" role="img" aria-label="${esc(label)}">${frame}${grid}${body}</svg>`;
}
function caseView(id) {
  const item = CASES.find((entry) => entry.id === id);
  if (!item) return notFoundView();
  const detail = CASE_DETAILS[item.id];
  const image = CASE_IMAGES[item.id];
  const notes = detail ? detail.notes.map((noteId) => ARTICLES.find((article) => article.id === noteId)).filter(Boolean) : [];
  const beats = detail ? detail.beats : [];
  const moves = item.moves[state.lang] || item.moves.zh;
  const mistakes = detail ? (detail.mistakes[state.lang] || detail.mistakes.zh) : [];
  const shotlist = CASE_SHOTLISTS[item.id];
  const checks = shotlist ? (shotlist.checklist[state.lang] || shotlist.checklist.zh) : [];
  const sketches = CASE_SHOT_SKETCHES[item.id] || [];
  const phonePlan = CASE_PHONE_PLANS[item.id];
  const fallbacks = CASE_FALLBACKS[item.id] || [];
  const formatId = CASE_FORMATS[item.id];
  const format = formatId ? FORMATS.find((entry) => entry.id === formatId) : null;
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="?r=">${esc(t("tabHome"))}</a><span>/</span><a href="?r=cases">${esc(t("casesLink"))}</a><span>/</span><span>${esc(tr(item.title))}</span></div>
    <header class="case-detail-hero">
      <div>
        <p class="eyebrow">CASE ${esc(item.num)} / ${esc(tr(item.type))} · ${esc(tr(item.length))}</p>
        <h1>${esc(tr(item.title))}</h1>
        <p>${esc(tr(item.intro))}</p>
        ${detail ? `<p class="case-goal">${esc(tr(detail.goal))}</p>` : ""}
        <div class="article-meta"><span>${esc(tr(item.platform))}</span><span>${esc(tr(item.type))}</span><span>${esc(tr(item.length))}</span></div>
      </div>
      ${image ? `<img src="${esc(imgSrc(image))}" alt="${esc(tr(image.alt))}" loading="eager" decoding="async">` : ""}
    </header>
    ${detail ? `<section class="section case-detail-body">
      <div class="grid-2">
        <div class="check-box">
          <p class="eyebrow">STRUCTURE / ${String(beats.length).padStart(2, "0")}</p>
          <h2>${dg("结构拆开", "Break down the structure")}</h2>
          <div class="case-beats">${beats.map((beat) => `<div class="case-beat"><span class="case-beat-when">${esc(beat.when)}</span><p>${esc(beat[state.lang] || beat.zh)}</p></div>`).join("")}</div>
        </div>
        <div class="check-box">
          <p class="eyebrow">ACTIONS / ${String(moves.length).padStart(2, "0")}</p>
          <h2>${dg("三条可复用动作", "Three reusable moves")}</h2>
          <ol>${moves.map((move) => `<li>${esc(move)}</li>`).join("")}</ol>
          <h3 style="margin-top:22px">${dg("三个常见误读", "Three common misreads")}</h3>
          <ul>${mistakes.map((mistake) => `<li>${esc(mistake)}</li>`).join("")}</ul>
        </div>
      </div>
      ${shotlist && sketches.length ? `<div class="case-sketch-board">
        <div class="case-sketch-head">
          <p class="eyebrow">FRAME SKETCHES / ${String(sketches.length).padStart(2, "0")}</p>
          <h2>${dg("四格构图草图", "Four frame sketches")}</h2>
          <p>${dg("先看人站哪、光从哪边来、前后景怎么分开；草图不是美术稿，是摆机位前的检查单。", "Check where the body sits, where the light comes from, and how foreground and background separate; these are setup notes, not art.")}</p>
        </div>
        <div class="case-sketch-grid">${sketches.map((sketch, index) => {
          const shot = shotlist.shots[index];
          return `<figure class="case-sketch">
            <div class="case-sketch-frame"><span class="case-sketch-n">${esc(shot.n)}</span>${shotSketchSVG(sketch, index, shot)}</div>
            <figcaption><b>${esc(shot.n)} · ${esc(tr(shot.size))}</b><span>${esc(tr(sketch.note))}</span></figcaption>
          </figure>`;
        }).join("")}</div>
      </div>` : ""}
      ${shotlist ? `<div class="grid-2 case-production">
        <div class="check-box">
          <p class="eyebrow">SHOT LIST / ${String(shotlist.shots.length).padStart(2, "0")}</p>
          <h2>${dg("镜头表", "Shot list")}</h2>
          <div class="case-shot-wrap"><table class="case-shot-table">
            <thead><tr><th>#</th><th>${dg("景别", "Size")}</th><th>${dg("拍什么", "What to shoot")}</th><th>${dg("声音", "Sound")}</th></tr></thead>
            <tbody>${shotlist.shots.map((shot) => `<tr><td>${esc(shot.n)}</td><td class="shot-size">${esc(tr(shot.size))}</td><td>${esc(tr(shot.what))}</td><td>${esc(tr(shot.sound))}</td></tr>`).join("")}</tbody>
          </table></div>
        </div>
        <div class="check-box">
          <p class="eyebrow">CHECKLIST / ${String(checks.length).padStart(2, "0")}</p>
          <h2>${dg("拍摄清单", "Shoot checklist")}</h2>
          <ul class="case-checklist">${checks.map((check) => `<li><label><input type="checkbox" aria-label="${esc(check)}"><span>${esc(check)}</span></label></li>`).join("")}</ul>
        </div>
      </div>` : ""}
      ${fallbacks.length ? `<div class="check-box case-fallbacks">
        <p class="eyebrow">PLAN B / ${String(fallbacks.length).padStart(2, "0")}</p>
        <h2>${dg("没有理想条件时", "When the ideal setup is not available")}</h2>
        <ul>${fallbacks.map((entry) => `<li><span class="fb-n">${esc(entry.n)}</span><span class="fb-text"><b>${esc(tr(entry.missing))}</b><span>${esc(tr(entry.fix))}</span></span></li>`).join("")}</ul>
      </div>` : ""}
      ${phonePlan ? `<div class="case-phone-plan">
        <p class="eyebrow">PHONE ONLY / 04</p>
        <h2>${dg("只有手机时", "When the phone is all you have")}</h2>
        <p>${dg("不带灯、不带麦、不带第二机位，也能把这一条拍完：先把四件事定下来，再开机。", "No light, no mic, no second camera: settle these four things and the case still gets made.")}</p>
        <div class="phone-plan-grid">${PHONE_PLAN_FIELDS.map(([key, label]) => `<div class="phone-plan-item"><div class="phone-plan-label">${esc(tr(label))}</div><p>${esc(tr(phonePlan[key]))}</p></div>`).join("")}</div>
      </div>` : ""}
      <div class="check-box case-do">
        <p class="eyebrow">TRY IT TODAY</p>
        <h2>${dg("今天就能试", "Try it today")}</h2>
        <p>${esc(tr(detail.exercise))}</p>
      </div>
    </section>` : ""}
    ${notes.length ? `<section class="section"><div class="section-head"><div><p class="eyebrow">${dg("继续往下拆", "Go deeper")}</p><h2 class="section-title">${dg(`${notes.length} 条相关现场笔记`, `${notes.length} related field notes`)}</h2></div><a class="section-link" href="?r=cases">${esc(t("casesLink"))} ${ICONS.arrow}</a></div><div class="grid-2">${notes.map(articleCard).join("")}</div></section>` : ""}
    <div class="related">${format ? `<a href="?r=format/${esc(format.id)}">${dg("对应片型", "Matching format")}：${esc(tr(format.name))} ${ICONS.arrow}</a>` : ""}<a href="${esc(item.href)}">${dg("原案例笔记", "Original case note")} ${ICONS.arrow}</a><a href="?r=cases">${esc(t("casesLink"))} ${ICONS.arrow}</a></div>
  </div>`;
}
function casesView() {
  return `<div class="wrap"><div class="page-head"><p class="eyebrow">${esc(t("casesKicker"))}</p><h1>${esc(t("casesTitle"))}</h1><p>${esc(t("casesLead"))}</p></div><div class="case-grid">${CASES.map(caseCard).join("")}</div></div>`;
}
function casesSection(limit) {
  return `<section class="section">${sectionHead(t("casesKicker"), t("casesTitle"), "?r=cases", t("casesLink"))}<div class="case-grid">${(limit ? CASES.slice(0, limit) : CASES).map(caseCard).join("")}</div></section>`;
}
function historyTimeline() {
  return `<div class="timeline">${HISTORY.map((item) => `<div class="timeline-item"><div class="timeline-year">${esc(item.year)}</div><div class="timeline-body"><strong>${esc(tr(item.title))}</strong><p>${esc(tr(item.impact))}</p>${item.href ? `<a href="${item.href}">${esc(t("readMore"))} ${ICONS.arrow}</a>` : ""}</div></div>`).join("")}</div>`;
}
function literacyGrid() {
  return `<div class="literacy-grid">${LITERACY.map((item) => `<article class="literacy-card"><div class="literacy-num">${esc(item.num)}</div><h3>${esc(tr(item.title))}</h3><p class="literacy-question">${esc(tr(item.question))}</p><p class="literacy-method">${esc(tr(item.method))}</p></article>`).join("")}</div>`;
}
function progressView() {
  const reading = loadReading();
  const pathDone = PATHS.reduce((total, path) => total + Object.keys(state.progress[path.id] || {}).length, 0);
  const pathTotal = PATHS.reduce((total, path) => total + path.nodes.length, 0);
  const siteDone = SITES.reduce((total, site) => total + Object.keys(state.siteProgress[site.id] || {}).length, 0);
  const siteTotal = SITES.reduce((total, site) => total + (SITE_MAPS[site.id] || []).length, 0);
  const visitedEntries = Object.entries(reading.visited || {})
    .filter(([, item]) => item && typeof item === "object")
    .sort((a, b) => (Number(b[1].at) || 0) - (Number(a[1].at) || 0));
  const checkedEntries = Object.entries(reading.checks || {})
    .map(([path, saved]) => ({ path, count: saved && typeof saved === "object" ? Object.values(saved).filter(Boolean).length : 0 }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path));
  const checksTotal = checkedEntries.reduce((total, item) => total + item.count, 0);
  const scrollMap = (reading.progress && reading.progress.scroll) || {};
  const cleanTitle = (value) => String(value || "").replace(/ · TVCN$/, "");
  const baseName = (path) => String(path || "").split("/").filter(Boolean).pop() || path;
  return `<div class="wrap"><div class="page-head"><p class="eyebrow">MY / PROGRESS</p><h1>${esc(t("progressTitle"))}</h1><p>${esc(t("progressLead"))}</p></div>
    <div class="progress-stats">
      <div class="progress-stat"><b>${pathDone} / ${pathTotal}</b><span>${dg("路径节点", "Path steps")}</span><small>${dg("各条路径上的可勾选步骤；点进任一条继续。", "Checkable steps across the paths; open any path to continue.")}</small></div>
      <div class="progress-stat"><b>${siteDone} / ${siteTotal}</b><span>${dg("分站地图阶段", "Site map stages")}</span><small>${dg("八个分站各三步；每一步都有一个可验证的过关条件。", "Three stages in each of eight sites; every stage has one verifiable pass condition.")}</small></div>
      <div class="progress-stat"><b>${visitedEntries.length}</b><span>${dg("静态页阅读记录", "Static pages visited")}</span><small>${dg("与静态文章页共用 tvcn.v3.reading，本机保存。", "Shared with static article pages in tvcn.v3.reading; stored on this device.")}</small></div>
      <div class="progress-stat"><b>${checksTotal} / ${checkedEntries.length}</b><span>${dg("清单勾选 / 页面", "Checklist ticks / pages")}</span><small>${dg("在静态文章清单里勾过的项目，会同步显示在这里。", "Items ticked in static article checklists show up here too.")}</small></div>
    </div>
    <section class="progress-section" data-reading-static>
      <div class="progress-section-head"><div><p class="eyebrow">READING / ${String(visitedEntries.length).padStart(2, "0")}</p><h2>${dg("静态站阅读与清单", "Static reading and checklists")}</h2></div><span>${dg("最近访问与已勾选清单；点标题回到原文。", "Recent visits and ticked checklists; open a title to return.")}</span></div>
      ${visitedEntries.length || checkedEntries.length ? `<div class="progress-overview">
        ${visitedEntries.slice(0, 8).map(([path, item]) => {
          const scroll = Number(scrollMap[path]);
          const pct = Number.isFinite(scroll) && scroll > 0.02 ? ` · ${dg("读到", "at")} ${Math.min(100, Math.round(scroll * 100))}%` : "";
          return `<a class="progress-path" href="${esc(path)}"><strong>${esc(cleanTitle(item.title) || path)}</strong><span>${esc(dg("最近访问", "Visited"))}${pct}</span></a>`;
        }).join("")}
        ${checkedEntries.slice(0, 8).map((item) => `<a class="progress-path" href="${esc(item.path)}"><strong>${esc(baseName(item.path))}</strong><span>${esc(dg("已勾选", "Ticked"))} ${item.count} ${esc(dg("项", "items"))}</span></a>`).join("")}
      </div>` : `<p class="article-meta">${dg("还没有静态页阅读记录。打开任意文章并勾选清单，或滚动阅读后回到这里即可看到。", "No static reading history yet. Open any article, tick a checklist item, or scroll, then come back here.")}</p>`}
    </section>
    <section class="progress-section">
      <div class="progress-section-head"><div><p class="eyebrow">PATHS / ${String(appPaths().length).padStart(2, "0")}</p><h2>${dg("二十条路径", "Twenty paths")}</h2></div><span>${dg("点进去继续，回来会看到进度。", "Open one to continue; progress is here when you return.")}</span></div>
      <div class="progress-overview">${appPaths().map((path) => {
        const count = Object.keys(state.progress[path.id] || {}).length;
        const n = path.nodes ? path.nodes.length : 0;
        return `<a class="progress-path" href="${path.urlZh ? (state.lang === "en" ? path.urlEn : path.urlZh) : ("?r=path/" + path.id)}"><strong>${esc(tr(path.title))}</strong><span>${n ? count + " / " + n : "—"}</span></a>`;
      }).join("")}</div>
    </section>
    <section class="progress-section">
      <div class="progress-section-head"><div><p class="eyebrow">SITE MAPS / ${String(SITES.length).padStart(2, "0")}</p><h2>${dg("八个分站的三步地图", "Three-step maps for eight sites")}</h2></div><span>${dg("完成一个阶段，就在分站地图里勾掉一个。", "Check one stage off on the site map when it is done.")}</span></div>
      <div class="site-progress-grid">${SITES.map((site) => {
        const stages = SITE_MAPS[site.id] || [];
        const count = Object.keys(state.siteProgress[site.id] || {}).length;
        const pct = stages.length ? Math.round(count / stages.length * 100) : 0;
        return `<a class="site-progress-card" href="?r=site/${esc(site.id)}">
          <div class="site-progress-top"><strong>${esc(tr(site.name))}</strong><span>${count} / ${stages.length}</span></div>
          <div class="site-progress-meter"><i style="width:${pct}%"></i></div>
          <div class="site-progress-stages">${stages.map((stage, index) => `<span class="${Boolean((state.siteProgress[site.id] || {})[String(index)]) ? "on" : ""}">${index + 1} ${esc(tr(stage.tag))}</span>`).join("")}</div>
        </a>`;
      }).join("")}</div>
    </section>
    <section class="settings"><div class="settings-row"><h3>${esc(t("progressLang"))}</h3><div class="segmented"><button type="button" class="${state.lang === "zh" ? "on" : ""}" onclick="setLang('zh')">中文</button><button type="button" class="${state.lang === "en" ? "on" : ""}" onclick="setLang('en')">English</button></div></div>
      <div class="settings-row"><h3>${esc(t("progressTheme"))}</h3><div class="segmented"><button type="button" class="${state.theme === "auto" ? "on" : ""}" onclick="setTheme('auto')">${esc(t("themeAuto"))}</button><button type="button" class="${state.theme === "light" ? "on" : ""}" onclick="setTheme('light')">${esc(t("themeLight"))}</button><button type="button" class="${state.theme === "dark" ? "on" : ""}" onclick="setTheme('dark')">${esc(t("themeDark"))}</button></div></div>
      <div class="settings-row"><h3>${esc(t("progressSettings"))}</h3><div><button class="ghost-btn" type="button" onclick="exportProgress()">${esc(t("progressExport"))}</button> <button class="ghost-btn" type="button" onclick="document.getElementById('progressImportInput').click()">${dg("导入", "Import")}</button> <button class="ghost-btn" type="button" onclick="resetProgress()">${esc(t("progressReset"))}</button><input id="progressImportInput" type="file" accept="application/json,.json" hidden onchange="importProgressFile(this)"><span id="progressImportStatus" role="status" class="article-meta"></span></div></div></section>
  </div>`;
}
function articleCard(article) {
  const image = ARTICLE_IMAGES[article.id];
  const deep = article.deepMinutes ? { minutes: article.deepMinutes } : DEEP_DIVES[article.id];
  return `<a class="card article-card" href="${esc(article.urls ? (state.lang === "en" ? article.urls.en : article.urls.zh) : ("?r=article/" + article.id))}">
    ${image ? `<div class="article-thumb"><img src="${esc(imgSrc(image))}" alt="${esc(tr(image.alt))}" loading="lazy" decoding="async"></div>` : ""}
    <div class="card-kicker">${esc(tr(article.kicker))}${deep ? ` <span class="card-deep">DEEP ${deep.minutes} MIN</span>` : ""}</div>
    <h3>${esc(tr(article.title))}</h3>
    <p>${esc(tr(article.summary))}</p>
    <div class="card-arrow">${esc(t("readMore"))} ${ICONS.arrow}</div>
  </a>`;
}
function siteView(id) {
  const site = SITES.find((item) => item.id === id) || SITES[0];
  const articles = appArticles().filter((article) => article.site === site.id);
  const pathsBySite = {
    story: [{ id: "story", label: { zh: "故事、编剧与分镜", en: "Story, script and storyboard" } }, { id: "first-film", label: { zh: "7 天第一条片", en: "First film in 7 days" } }, { id: "producing", label: { zh: "从剧本到预算", en: "From script to budget" } }],
    shoot: [{ id: "live-film", label: { zh: "14 天真人短片", en: "14-day live-action short" } }, { id: "first-film", label: { zh: "7 天第一条片", en: "First film in 7 days" } }, { id: "producing", label: { zh: "拍摄前的预算与许可", en: "Budget and permits before the shoot" } }],
    post: [{ id: "post", label: { zh: "剪辑、调色与声音", en: "Edit, grade and sound" } }, { id: "first-film", label: { zh: "7 天第一条片", en: "First film in 7 days" } }, { id: "distribution", label: { zh: "交付与发布", en: "Delivery and release" } }],
    ai: [{ id: "first-film", label: { zh: "7 天第一条片", en: "First film in 7 days" } }, { id: "post", label: { zh: "生成之后的后期", en: "Post after generation" } }, { id: "distribution", label: { zh: "AI 内容的发布与标注", en: "Release and disclosure" } }],
    animation: [{ id: "first-film", label: { zh: "7 天第一条片", en: "First film in 7 days" } }, { id: "post", label: { zh: "合成、声音与交付", en: "Comp, sound and delivery" } }, { id: "distribution", label: { zh: "动画短片发行", en: "Animation release" } }],
    formats: [{ id: "first-film", label: { zh: "7 天第一条片", en: "First film in 7 days" } }, { id: "distribution", label: { zh: "发布与运营", en: "Publish and distribute" } }, { id: "career", label: { zh: "接单与报价", en: "Client work and quoting" } }],
    tools: [{ id: "first-film", label: { zh: "7 天第一条片", en: "First film in 7 days" } }, { id: "live-film", label: { zh: "14 天真人短片", en: "14-day live-action short" } }, { id: "producing", label: { zh: "预算、租赁与保险", en: "Budget, rental and insurance" } }],
    context: [{ id: "history", label: { zh: "影像史", en: "Image history" } }, { id: "literacy", label: { zh: "媒介素养", en: "Media literacy" } }, { id: "distribution", label: { zh: "平台规则与发布", en: "Platform rules and release" } }]
  };
  const paths = pathsBySite[site.id] || [];
  const brief = SITE_BRIEFS[site.id];
  const startArticles = brief ? brief.start.map((id) => ARTICLES.find((article) => article.id === id)).filter(Boolean) : [];
  const ruleList = brief ? (brief.rules[state.lang] || brief.rules.zh) : [];
  const firstStep = SITE_FIRST_STEPS[site.id];
  const mapHtml = (SITE_MAPS[site.id] || []).map((stage, index) => {
    const links = stage.links.map((id) => ARTICLES.find((article) => article.id === id)).filter(Boolean);
    const check = (SITE_STAGE_CHECKS[site.id] || [])[index];
    const checked = Boolean((state.siteProgress[site.id] || {})[String(index)]);
    return `<div class="site-map-card">
      <p class="site-map-step"><b>${String(index + 1).padStart(2, "0")}</b>${esc(tr(stage.tag))}</p>
      <h3>${esc(tr(stage.title))}</h3>
      <p>${esc(tr(stage.desc))}</p>
      ${check ? `<div class="site-map-pass${checked ? " is-done" : ""}"><label><input id="stage-check-${esc(site.id)}-${index}" type="checkbox" ${checked ? "checked" : ""} aria-label="${esc(tr(check))}" onchange="toggleSiteStage('${site.id}',${index},this.checked)"><span><b>${dg("过关条件", "PASS CONDITION")}</b>${esc(tr(check))}</span></label></div>` : ""}
      <div class="site-map-links">${links.map((article) => `<a href="?r=article/${esc(article.id)}"><span>${esc(tr(article.title))}</span>${ICONS.arrow}</a>`).join("")}</div>
    </div>`;
  }).join("");
  const briefHtml = brief ? `<section class="site-brief">
    <div>
      <p class="eyebrow">START HERE / ${String(startArticles.length).padStart(2, "0")}</p>
      <h2>${esc(t("siteStartTitle"))}</h2>
      <p>${esc(tr(brief.fit))}</p>
      <div class="site-brief-start">${startArticles.map((article) => `<a href="?r=article/${esc(article.id)}"><span class="brief-link-text"><strong>${esc(tr(article.title))}</strong><small>${esc(tr(article.summary))}</small></span>${ICONS.arrow}</a>`).join("")}</div>
    </div>
    <div>
      <p class="eyebrow">RULES / ${String(ruleList.length).padStart(2, "0")}</p>
      <h2>${esc(t("siteRulesTitle"))}</h2>
      <ol class="site-brief-rules">${ruleList.map((rule, index) => `<li><b>${String(index + 1).padStart(2, "0")}</b><span>${esc(rule)}</span></li>`).join("")}</ol>
      ${firstStep ? `<div class="site-brief-do"><b>${esc(t("siteDoTitle"))}</b><span>${esc(tr(firstStep))}</span></div>` : ""}
    </div>
  </section>` : "";
  const special = site.id === "formats"
    ? `<section class="section" style="border-top:0;padding-top:12px">${sectionHead(t("formatsKicker"), t("siteFormatsTitle"), "?r=formats", t("formatsAll"))}<div class="format-grid">${FORMATS.map(formatCard).join("")}</div></section>`
    : site.id === "tools"
      ? `<section class="section" style="border-top:0;padding-top:12px">${sectionHead(t("toolsLibraryKicker"), t("siteToolsTitle"), "?r=tools", t("toolsAll"))}<p class="section-sub">${esc(t("toolsLibraryLead"))}</p>${toolDirectory()}</section>
        <section class="section">${sectionHead(t("howtoKicker"), t("howtoTitle"), "?r=howtos", t("allGuides"))}<p class="section-sub">${esc(t("howtoLead"))}</p>${howtoGrid()}</section>`
      : site.id === "context"
        ? `<section class="section" style="border-top:0;padding-top:12px">${sectionHead("TIMELINE", t("siteContextHistory"), "?r=article/1839", t("readMore"))}${historyTimeline()}</section>
          <section class="section">${sectionHead("LITERACY", t("siteContextLiteracy"), "?r=article/media-literacy", t("readMore"))}${literacyGrid()}</section>`
        : "";
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="?r=">${esc(t("tabHome"))}</a><span>/</span><a href="?r=sites">${esc(t("navSites"))}</a><span>/</span><span>${esc(tr(site.name))}</span></div>
    <div class="page-head site-page-head">
      <p class="eyebrow">${esc(site.num)} / ${esc(site.domain)}</p>
      <h1>${esc(tr(site.name))}</h1>
      <p>${esc(tr(site.desc))}</p>
      <div class="site-topics">${site.topics.map((topic) => `<span class="topic-chip">${esc(tr(topic))}</span>`).join("")}</div>
      <p class="site-preview-note">${esc(t("sitePreviewNote"))}</p>
    </div>
    ${briefHtml}
    ${mapHtml ? `<section class="site-map">
      <div class="site-map-head"><div><p class="eyebrow">SITE MAP / 03 STEPS</p><h2>${dg("三步进站地图", "A three-step map through this site")}</h2></div><p>${dg("先读，再练，最后交片。每一步只看三篇，别一次刷完。", "Read, practice, then deliver. Three articles per step; do not try to finish the whole site in one sitting.")}</p></div>
      <div class="site-map-grid">${mapHtml}</div>
    </section>` : ""}
    ${special}
    <section class="section" style="border-top:0;padding-top:12px">
      <div class="section-head"><div><p class="eyebrow">ARTICLES / ${String(articles.length).padStart(2, "0")}</p><h2 class="section-title">${esc(t("siteArticlesTitle"))}</h2></div></div>
      <div class="grid-2">${articles.map(articleCard).join("")}</div>
    </section>
    <section class="section">
      <div class="section-head"><div><p class="eyebrow">PATHS</p><h2 class="section-title">${esc(t("sitePathsTitle"))}</h2></div></div>
      <div class="related">${paths.map((path) => `<a href="?r=path/${path.id}">${esc(tr(path.label))} ${ICONS.arrow}</a>`).join("")}</div>
    </section>
  </div>`;
}
function articleKind(article) {
  if (article && article.deep) return "deep";
  if (article && article.type && article.type !== "article" && article.type !== "path") return "structure";
  if (DEEP_DIVES[article.id]) return "deep";
  if (FIELD_NOTES.some((note) => note.id === article.id)) return "field";
  return "structure";
}
function filteredArticles() {
  const filter = state.articleFilter;
  const query = normalizeSearch(filter.query);
  const matches = appArticles().filter((article) => {
    if (filter.site !== "all" && article.site !== filter.site) return false;
    if (filter.depth !== "all" && articleKind(article) !== filter.depth) return false;
    if (!query) return true;
    const hay = normalizeSearch([
      tr(article.title), article.title && article.title.en || "", tr(article.summary), article.summary && article.summary.en || "",
      article.site, article.id, SEARCH_ALIASES[article.id] || ""
    ].join(" "));
    return hay.includes(query);
  });
  if (!query) return matches;
  const intent = SEARCH_INTENTS[query];
  return matches.map((article, index) => {
    const title = normalizeSearch([article.title.zh, article.title.en].join(" "));
    const alias = normalizeSearch(SEARCH_ALIASES[article.id] || "");
    const summary = normalizeSearch([article.summary.zh, article.summary.en].join(" "));
    const score = (intent === article.id ? 300 : 0) + (title.includes(query) ? 120 : 0) + (alias.includes(query) ? 80 : 0) + (summary.includes(query) ? 40 : 0);
    return { article, score, index };
  }).sort((a, b) => b.score - a.score || a.index - b.index).map((item) => item.article);
}
function articleFilterBar() {
  const filter = state.articleFilter;
  const siteChoices = [
    { id: "all", name: { zh: "全部", en: "All" } },
    { id: "main", name: { zh: "主站", en: "Main" } },
    ...SITES
  ];
  const depthChoices = [
    { id: "all", label: { zh: "全部", en: "All" } },
    { id: "deep", label: { zh: "深读", en: "Deep dives" } },
    { id: "field", label: { zh: "现场手册", en: "Field notes" } },
    { id: "structure", label: { zh: "结构页", en: "Structure pages" } }
  ].map((item) => ({ ...item, count: item.id === "all" ? appArticles().length : appArticles().filter((article) => articleKind(article) === item.id).length }));
  const current = filteredArticles();
  return `<div class="filter-row" role="group" aria-label="${dg("按分站筛选", "Filter by site")}"><span class="filter-label">${dg("分站", "SITE")}</span>${siteChoices.map((site) => `<button type="button" class="filter-chip${filter.site === site.id ? " is-active" : ""}" data-filter="site:${esc(site.id)}" aria-pressed="${filter.site === site.id}" onclick="setArticleFilter('site','${esc(site.id)}')">${esc(tr(site.name))}</button>`).join("")}</div>
    <div class="filter-row" role="group" aria-label="${dg("按深度筛选", "Filter by depth")}"><span class="filter-label">${dg("深度", "DEPTH")}</span>${depthChoices.map((depth) => `<button type="button" class="filter-chip${filter.depth === depth.id ? " is-active" : ""}" data-filter="depth:${depth.id}" aria-pressed="${filter.depth === depth.id}" onclick="setArticleFilter('depth','${depth.id}')">${esc(tr(depth.label))} <b>${depth.count}</b></button>`).join("")}</div>
    <div class="filter-row"><span class="filter-label">${dg("搜索", "FIND")}</span><input class="filter-search" id="articleQuery" type="search" value="${esc(filter.query)}" aria-label="${dg("按标题、摘要或旧名筛选文章", "Filter articles by title, summary, or old name")}" placeholder="${dg("标题、摘要、旧名", "Title, summary, old name")}" oninput="setArticleQuery(this.value)"></div>
    <div class="filter-foot"><p class="filter-count" id="articleCount" role="status" aria-live="polite">${current.length} / ${appArticles().length}</p><button type="button" class="filter-clear" onclick="clearArticleFilters()">${dg("清除筛选", "Clear filters")}</button></div>`;
}
function articleResultsHTML() {
  const items = filteredArticles();
  if (!items.length) return `<div class="empty"><p>${dg("没有匹配的文章，换一个分站或关键词。", "No matching articles. Try another site or keyword.")}</p></div>`;
  return `<div class="grid-3">${items.map(articleCard).join("")}</div>`;
}
function renderArticleResults() {
  const results = document.getElementById("articleResults");
  if (results) results.innerHTML = articleResultsHTML();
  const count = document.getElementById("articleCount");
  if (count) count.textContent = `${filteredArticles().length} / ${appArticles().length}`;
}
function syncArticleHash() {
  const filter = state.articleFilter;
  const params = new URLSearchParams(location.search);
  params.set("r", "articles");
  if (filter.site !== "all") params.set("site", filter.site); else params.delete("site");
  if (filter.depth !== "all") params.set("depth", filter.depth); else params.delete("depth");
  if (filter.query) params.set("q", filter.query); else params.delete("q");
  try { history.replaceState(null, "", location.pathname + "?" + params.toString()); } catch (e) {}
}
function setArticleFilter(key, value) {
  state.articleFilter[key] = value;
  syncArticleHash();
  const filters = document.getElementById("articleFilters");
  if (filters) {
    filters.innerHTML = articleFilterBar();
    const active = filters.querySelector(`[data-filter="${key}:${value}"]`);
    if (active) active.focus();
  }
  renderArticleResults();
}
function setArticleQuery(value) {
  state.articleFilter.query = value;
  syncArticleHash();
  renderArticleResults();
}
function clearArticleFilters() {
  state.articleFilter = { site: "all", depth: "all", query: "" };
  syncArticleHash();
  const filters = document.getElementById("articleFilters");
  if (filters) {
    filters.innerHTML = articleFilterBar();
    const query = filters.querySelector("#articleQuery");
    if (query) query.focus();
  }
  renderArticleResults();
}
function articlesView() {
  return `<div class="wrap">
    <div class="page-head"><p class="eyebrow">ALL ARTICLES / ${String(appArticles().length).padStart(2, "0")}</p><h1>${esc(t("articlesTitle"))}</h1><p>${esc(t("articlesLead").replace("{n}", String(appArticles().length)))}</p></div>
    <div class="article-filters" id="articleFilters">${articleFilterBar()}</div>
    <div id="articleResults">${articleResultsHTML()}</div>
  </div>`;
}
function sitesView() {
  return `<div class="wrap"><div class="page-head"><p class="eyebrow">8 SITES</p><h1>${esc(t("sitesTitle"))}</h1><p>${esc(t("sitesLead"))}</p></div>
    <div class="grid-4">${SITES.map(siteCard).join("")}</div>
    <p class="site-note">${esc(t("sitesNote"))}</p>
  </div>`;
}
function glossaryFormatLink(item) {
  if (!item.format) return "";
  const format = FORMATS.find((entry) => entry.id === item.format);
  if (!format) return "";
  return `<div class="glossary-links"><a href="?r=format/${esc(item.format)}" data-glossary-format>${state.lang === "zh" ? "片型" : "FORMAT"} · ${esc(tr(format.name))}</a></div>`;
}
function glossaryView() {
  const groups = SITES.map((site) => ({ site, terms: GLOSSARY.filter((item) => item.site === site.id) })).filter((group) => group.terms.length);
  return `<div class="wrap">
    <header class="page-head"><p class="eyebrow">GLOSSARY / ${GLOSSARY.length} TERMS</p><h1>${state.lang === "zh" ? "术语表：先把词说对" : "Glossary: get the word right first"}</h1><p>${state.lang === "zh" ? "按分站分组，每个词只给一句人话，再链到能读下去的文章。看不懂的词，先在这里停一下。" : "Grouped by subsite. One plain sentence per term, then a link to the article that goes deeper. If a word stops you, stop here first."}</p></header>
    <div class="glossary-grid">${groups.map(({ site, terms }) => `<section class="glossary-group"><p class="eyebrow">${esc(site.num)} / ${esc(site.domain)}</p><h2>${esc(tr(site.name))}</h2>${terms.map((item) => `<div class="glossary-item"><a href="${item.href}">${esc(tr(item.term))}</a><small> / ${esc(state.lang === "zh" ? item.term.en : item.term.zh)}</small><p>${esc(tr(item.def))}</p>${glossaryFormatLink(item)}</div>`).join("")}</section>`).join("")}</div>
    <p class="glossary-foot">${state.lang === "zh" ? "术语会随文章更新；发现定义不准，可在“关于与许可”查看更正原则。" : "Terms change with the articles. If a definition is off, see the correction policy on the about page."}</p>
  </div>`;
}
function aboutView() {
  return `<div class="wrap">
    <header class="page-head"><p class="eyebrow">${esc(tr(ABOUT.kicker))}</p><h1>${esc(tr(ABOUT.title))}</h1><p>${esc(tr(ABOUT.lead))}</p></header>
    <div class="about-grid">${ABOUT.sections.map((section) => `<section><h2>${esc(tr(section.title))}</h2>${tr(section.body)}</section>`).join("")}</div>
    <div class="about-links">${ABOUT.links.map((item) => `<a class="btn btn-ghost" href="${item.href}">${esc(tr(item.label))} ${ICONS.arrow}</a>`).join("")}</div>
  </div>`;
}
function templatesView() {
  return `<div class="wrap">
    <header class="page-head"><p class="eyebrow">TEMPLATES / ${TEMPLATES.length}</p><h1>${dg(TEMPLATES.length + " 个能直接下载的模板", TEMPLATES.length + " templates you can download now")}</h1><p>${dg("不是示意图，是能填的表：从 7 天任务、预算追踪、通告、镜头、素材命名、交付 QC、字幕 CPS、AI 标注、场地许可到客户修改记录。全部在本地生成，不上传任何内容。", "Not mockups, but fillable sheets: seven-day plan, budget tracker, call sheet, shot list, asset naming, delivery QC, subtitle CPS, AI disclosure, location permit, and client revision log. All generated locally; nothing is uploaded.")}</p></header>
    <div class="template-grid">${TEMPLATES.map((template) => {
      const label = template.format === "csv" ? "CSV" : "Markdown";
      return `<article class="template-card" id="template-${esc(template.id)}">
        <div class="template-card-head"><div><p class="eyebrow">${esc(template.num)} / ${esc(label)}</p><h2>${esc(tr(template.name))}</h2></div><span class="template-badge">${esc(label)}</span></div>
        <p class="template-use">${esc(tr(template.use))}</p>
        ${templatePreview(template)}
        <div class="template-actions"><span class="template-file">${esc(template.filename)}</span><button class="btn btn-primary" type="button" data-download-template="${esc(template.id)}">${dg("下载", "Download")} ${ICONS.arrow}</button></div>
      </article>`;
    }).join("")}</div>
    <p class="template-note">${dg("示例行只是格式说明，下载后请删掉；所有价格、联系方式和授权信息都要按你的项目重填。CSV 用 UTF-8 BOM，Excel 和 Numbers 可直接打开。", "Sample rows explain the format; delete them after download. Every price, contact, and license must be filled for your project. CSV uses UTF-8 BOM and opens in Excel and Numbers.")}</p>
  </div>`;
}
function templatePreview(template) {
  if (template.headers) {
    const headers = template.headers[state.lang].slice(0, 4);
    const rows = template.rows[state.lang].slice(0, 2).map((row) => row.slice(0, 4));
    return `<div class="template-preview"><table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  const section = template.sections[state.lang][0];
  return `<div class="template-preview"><table><thead><tr><th>${esc(section.title)}</th></tr></thead><tbody>${section.items.slice(0, 3).map((item) => `<tr><td>☐ ${esc(item)}</td></tr>`).join("")}</tbody></table></div>`;
}
function trustIndexView() {
  const pages = Object.entries(TRUST_PAGES);
  return `<div class="wrap">
    <header class="page-head"><p class="eyebrow">TRUST / 06</p><h1>${dg("先把信任写清楚", "Write trust down first")}</h1><p>${dg("编辑标准、来源、更正、隐私、许可、使用条款；六页都不是装饰，是内容库的边界。", "Standards, sources, corrections, privacy, license, and terms. Six pages, not decoration: they are the boundaries of the library.")}</p></header>
    <div class="trust-grid">${pages.map(([id, page]) => `<a class="trust-card" href="?r=trust/${esc(id)}"><p class="eyebrow">${esc(page.num)} / TRUST</p><h2>${esc(tr(page.name))}</h2><p>${esc(tr(page.lead))}</p></a>`).join("")}</div>
    <div class="trust-links"><a class="btn btn-ghost" href="?r=about">${dg("关于 TVCN", "About TVCN")} ${ICONS.arrow}</a><a class="btn btn-ghost" href="?r=templates">${dg("下载模板", "Templates")} ${ICONS.arrow}</a></div>
  </div>`;
}
function trustPageView(id) {
  const page = TRUST_PAGES[id];
  if (!page) return notFoundView();
  return `<div class="wrap">
    <div class="breadcrumbs"><a href="?r=">${esc(t("tabHome"))}</a><span>/</span><a href="?r=trust">TRUST</a><span>/</span><span>${esc(tr(page.name))}</span></div>
    <header class="page-head"><p class="eyebrow">TRUST ${esc(page.num)} / 06</p><h1>${esc(tr(page.name))}</h1><p>${esc(tr(page.lead))}</p><div class="trust-meta"><span>${dg("最后更新", "Last updated")} ${esc(page.updated)}</span><span>${dg("已上线", "Live")}</span></div></header>
    <div class="trust-body">${page.sections.map((section) => `<section><h2>${esc(tr(section.title))}</h2>${tr(section.body)}</section>`).join("")}</div>
    <div class="trust-links">${page.links.map((link) => `<a class="btn btn-ghost" href="${esc(link.href)}">${esc(tr(link.label))} ${ICONS.arrow}</a>`).join("")}<a class="btn btn-ghost" href="?r=trust">${dg("全部信任页", "All trust pages")} ${ICONS.arrow}</a></div>
  </div>`;
}
function structureGlyph(kind) {
  const base = '<path class="sd-line" d="M8 12 H152 M8 30 H152 M8 48 H152"/>';
  const shapes = {
    hook: '<circle class="sd-accent" cx="54" cy="30" r="12"/><path class="sd-ink" d="M72 30 H132 M120 20 L132 30 L120 40"/>',
    line: '<path class="sd-ink" d="M20 30 H140 M20 42 H96"/><circle class="sd-dot" cx="148" cy="30" r="3"/>',
    box: '<rect class="sd-ink" x="44" y="14" width="56" height="34" rx="3"/><path class="sd-accent" d="M22 58 H138"/>',
    question: '<circle class="sd-ink" cx="80" cy="28" r="16"/><path class="sd-accent" d="M74 24 Q80 14 88 24 Q88 32 80 32"/><circle class="sd-dot" cx="80" cy="42" r="2.5"/>',
    arrow: '<path class="sd-accent" d="M18 46 C46 46 58 16 88 16 M72 8 L88 16 L72 24"/><path class="sd-ink" d="M18 56 H142"/>',
    zigzag: '<path class="sd-accent" d="M14 46 L46 16 L78 46 L110 16 L146 42"/>',
    check: '<path class="sd-accent" d="M56 32 L72 46 L108 14"/><circle class="sd-line" cx="82" cy="30" r="26"/>',
    figure: '<circle class="sd-ink" cx="82" cy="18" r="10"/><path class="sd-ink" d="M82 28 V48 M66 36 H98 M72 58 L64 58 M92 58 L100 58"/>',
    wave: '<path class="sd-accent" d="M10 32 Q26 12 42 32 T74 32 T106 32 T138 32 T150 32"/>'
  };
  return `<svg class="structure-svg" viewBox="0 0 160 64" aria-hidden="true" focusable="false">${base}${shapes[kind] || shapes.line}</svg>`;
}
function structuresView() {
  return `<div class="wrap">
    <header class="page-head"><p class="eyebrow">STRUCTURES / 21</p><h1>${dg("21 条结构演示", "21 structure demos")}</h1><p>${dg("每条四帧，按播放看顺序。全部是结构示意，不是实拍，也不冒充真实案例；先看骨架，再决定要不要按它拍。", "Four frames each; press play to see the order. All are structural illustrations, not live action, and never presented as real cases. Read the skeleton first, then decide whether to shoot it.")}</p></header>
    <div class="structure-grid">${STRUCTURE_DEMOS.map((demo) => `<article class="structure-card" data-demo="${esc(demo.id)}">
      <div class="structure-card-head"><div><p class="eyebrow">${esc(demo.num)} / ${esc(tr(demo.format))}</p><h2>${esc(tr(demo.title))}</h2></div></div>
      <p>${esc(tr(demo.use))}</p>
      <div class="structure-strip">${demo.beats.map((beat, index) => `<div class="structure-frame${index === 0 ? " on" : ""}" data-frame="${index}"><span class="sf-num">0${index + 1}</span>${structureGlyph(beat.kind)}<b>${esc(tr(beat.label))}</b><small>${esc(tr(beat.note))}</small></div>`).join("")}</div>
      <div class="structure-foot"><span>${dg("结构示意 · 非实拍", "Illustration · not live action")}</span><button class="structure-play" type="button" data-demo-play="${esc(demo.id)}" data-play="${esc(dg("播放四帧", "Play 4 frames"))}" data-replay="${esc(dg("重播", "Replay"))}">${dg("播放四帧", "Play 4 frames")}</button></div>
    </article>`).join("")}</div>
    <p class="template-note">${dg("这些是结构，不是模板。每一帧都应该换成你自己的场景、人物和动作；直接照搬四格，只会得到一条没有现场感的片子。", "These are structures, not templates. Replace every frame with your own place, person, and action. Copying the four panels gives you a film with no set life.")}</p>
  </div>`;
}
function notFoundView() {
  return `<div class="wrap">
    <header class="page-head"><p class="eyebrow">404 / NOT FOUND</p><h1>${esc(t("notFoundTitle"))}</h1><p>${esc(t("notFoundText"))}</p></header>
    <div class="about-links"><a class="btn btn-primary" href="?r=">${esc(t("tabHome"))} ${ICONS.arrow}</a><a class="btn btn-ghost" href="?r=search">${esc(t("tabSearch"))} ${ICONS.arrow}</a></div>
  </div>`;
}
function articleNav(article) {
  const pool = appArticles().filter((item) => item.site === article.site);
  if (pool.length < 2) return "";
  const index = pool.findIndex((item) => item.id === article.id);
  const prev = pool[(index - 1 + pool.length) % pool.length];
  const next = pool[(index + 1) % pool.length];
  return `<nav class="article-nav"><a href="?r=article/${esc(prev.id)}"><span class="mono">${state.lang === "zh" ? "上一篇" : "PREVIOUS"}</span>${esc(tr(prev.title))}</a><a href="?r=article/${esc(next.id)}"><span class="mono">${state.lang === "zh" ? "下一篇" : "NEXT"}</span>${esc(tr(next.title))}</a></nav>`;
}
function menuView() {
  return `<p class="menu-kicker">站点 / 9</p><div class="menu-grid"><a class="menu-site" href="https://tvcn.org/" data-site-nav="main"><strong>主站 · TVCN</strong><small>tvcn.org</small></a>${SITES.map((site) => `<a class="menu-site" href="https://${esc(site.domain)}/" data-site-nav="${esc(site.id)}"><strong>${esc(tr(site.name))}</strong><small>${esc(site.domain)}</small></a>`).join("")}</div>`;
}
function renderMenu() {
  const inner = document.getElementById("menuInner");
  if (inner) inner.innerHTML = menuView();
  updateSiteNav();
}

let menuReturnFocus = null;
function menuFocusables() {
  const panel = document.getElementById("menuPanel");
  if (!panel) return [];
  return [...panel.querySelectorAll("a[href], button, input, select, textarea, [tabindex]:not([tabindex='-1'])")];
}
function setPageInert(active) {
  ["main", "site-footer", "tabbar", ".brand", ".desktop-nav", "#langBtn", "#themeBtn", "#searchBtn"].forEach((selector) => {
    const element = document.querySelector(selector);
    if (!element) return;
    if (active) element.setAttribute("inert", "");
    else element.removeAttribute("inert");
  });
}
function closeMenu(restoreFocus = false) {
  const panel = document.getElementById("menuPanel");
  const btn = document.getElementById("menuBtn");
  if (panel) panel.hidden = true;
  if (btn) btn.setAttribute("aria-expanded", "false");
  document.body.classList.remove("menu-open");
  setPageInert(false);
  if (restoreFocus) {
    const target = menuReturnFocus && document.contains(menuReturnFocus) ? menuReturnFocus : btn;
    if (target) target.focus();
    menuReturnFocus = null;
  }
}
function toggleMenu() {
  const panel = document.getElementById("menuPanel");
  const btn = document.getElementById("menuBtn");
  if (!panel || !btn) return;
  if (panel.hidden) {
    menuReturnFocus = btn;
    renderMenu();
    panel.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    setPageInert(true);
    const first = menuFocusables()[0];
    if (first) first.focus({ preventScroll: true });
  } else closeMenu(true);
}
function handleMenuKeydown(event) {
  const panel = document.getElementById("menuPanel");
  const btn = document.getElementById("menuBtn");
  if (!panel || panel.hidden || !btn) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeMenu(true);
    return;
  }
  if (event.key !== "Tab") return;
  const focusables = menuFocusables();
  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    btn.focus();
  } else if (event.shiftKey && document.activeElement === btn) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    btn.focus();
  } else if (!event.shiftKey && document.activeElement === btn) {
    event.preventDefault();
    first.focus();
  }
}
function updateFov() {
  const width = parseFloat(document.getElementById("sensorWidth") && document.getElementById("sensorWidth").value);
  const focal = parseFloat(document.getElementById("focalLength") && document.getElementById("focalLength").value);
  const out = document.getElementById("fovOut");
  const equiv = document.getElementById("fovEquiv");
  if (!out || !width || !focal) return;
  const angle = 2 * Math.atan(width / (2 * focal)) * 180 / Math.PI;
  out.textContent = angle.toFixed(1) + "°";
  if (equiv) equiv.textContent = (width === 36 ? "Full frame" : width === 23.5 ? "APS-C" : "M4/3") + " · " + focal + "mm";
}
function updateStorage() {
  const hours = parseFloat(document.getElementById("storageHours") && document.getElementById("storageHours").value);
  const bitrate = parseFloat(document.getElementById("storageBitrate") && document.getElementById("storageBitrate").value);
  const copies = parseFloat(document.getElementById("storageCopies") && document.getElementById("storageCopies").value);
  const out = document.getElementById("storageOut");
  const equiv = document.getElementById("storageEquiv");
  if (!out || !hours || !bitrate || !copies) return;
  const gb = hours * bitrate * 0.45 * copies;
  out.textContent = gb >= 1000 ? (gb / 1000).toFixed(2) + " TB" : Math.round(gb) + " GB";
  if (equiv) equiv.textContent = `${Math.round(copies)} × ${Math.round(bitrate)} Mbps`;
}
function updateExposure() {
  const denom = parseFloat(document.getElementById("expShutter") && document.getElementById("expShutter").value);
  const aperture = parseFloat(document.getElementById("expAperture") && document.getElementById("expAperture").value);
  const iso = parseFloat(document.getElementById("expIso") && document.getElementById("expIso").value);
  const out = document.getElementById("expOut");
  const equiv = document.getElementById("expEquiv");
  if (!out || !denom || !aperture || !iso) return;
  const ev = Math.log2((aperture * aperture) / (1 / denom)) - Math.log2(iso / 100);
  out.textContent = ev.toFixed(1);
  if (equiv) equiv.textContent = `f/${aperture} · 1/${denom} · ISO ${iso}`;
}
function updateNd() {
  const scene = parseFloat(document.getElementById("ndScene") && document.getElementById("ndScene").value);
  const aperture = parseFloat(document.getElementById("ndAperture") && document.getElementById("ndAperture").value);
  const denom = parseFloat(document.getElementById("ndShutter") && document.getElementById("ndShutter").value);
  const iso = parseFloat(document.getElementById("ndIso") && document.getElementById("ndIso").value);
  const out = document.getElementById("ndOut");
  const equiv = document.getElementById("ndEquiv");
  if (!out || !scene || !aperture || !denom || !iso) return;
  const currentEv = Math.log2((aperture * aperture) / (1 / denom)) - Math.log2(iso / 100);
  const stops = Math.max(0, scene - currentEv);
  out.textContent = stops.toFixed(1) + (state.lang === "zh" ? " 档" : " stops");
  const nearest = [0, 3, 6, 10, 15].reduce((best, item) => Math.abs(item - stops) < Math.abs(best - stops) ? item : best, 0);
  const ndLabel = nearest === 0 ? (state.lang === "zh" ? "无需 ND" : "No ND") : `ND${Math.pow(2, nearest)}`;
  if (equiv) equiv.textContent = `${ndLabel} · f/${aperture} · 1/${denom}`;
}
function updateFileSize() {
  const minutes = parseFloat(document.getElementById("sizeMinutes") && document.getElementById("sizeMinutes").value);
  const bitrate = parseFloat(document.getElementById("sizeBitrate") && document.getElementById("sizeBitrate").value);
  const out = document.getElementById("sizeOut");
  const equiv = document.getElementById("sizeEquiv");
  if (!out || !minutes || !bitrate) return;
  const gb = minutes * 60 * bitrate / 8 / 1000;
  out.textContent = gb >= 1000 ? (gb / 1000).toFixed(2) + " TB" : gb.toFixed(1) + " GB";
  if (equiv) equiv.textContent = `${minutes} min · ${bitrate} Mbps`;
}
function updateCps() {
  const chars = parseFloat(document.getElementById("cpsChars") && document.getElementById("cpsChars").value);
  const seconds = parseFloat(document.getElementById("cpsSeconds") && document.getElementById("cpsSeconds").value);
  const out = document.getElementById("cpsOut");
  const equiv = document.getElementById("cpsEquiv");
  if (!out || !chars || !seconds) return;
  const cps = chars / seconds;
  out.textContent = cps.toFixed(1) + " CPS";
  if (equiv) {
    const verdict = cps <= 9
      ? (state.lang === "zh" ? "可读" : "Comfortable")
      : cps <= 12
        ? (state.lang === "zh" ? "偏快，删字或加时长" : "Fast; cut words or hold longer")
        : (state.lang === "zh" ? "太快，观众读不完" : "Too fast to read");
    equiv.textContent = verdict;
  }
}
function updateAspect() {
  const width = parseFloat(document.getElementById("aspectW") && document.getElementById("aspectW").value);
  const height = parseFloat(document.getElementById("aspectH") && document.getElementById("aspectH").value);
  const target = (document.getElementById("aspectTarget") && document.getElementById("aspectTarget").value) || "9:16";
  const out = document.getElementById("aspectOut");
  const equiv = document.getElementById("aspectEquiv");
  if (!out || !width || !height) return;
  const [tw, th] = target.split(":").map(Number);
  const sourceRatio = width / height;
  const targetRatio = tw / th;
  let outW = width;
  let outH = height;
  if (sourceRatio > targetRatio) outW = height * targetRatio;
  else outH = width / targetRatio;
  out.textContent = `${Math.round(outW)} × ${Math.round(outH)}`;
  if (equiv) {
    const cropped = sourceRatio > targetRatio
      ? (1 - outW / width) * 100
      : (1 - outH / height) * 100;
    equiv.textContent = state.lang === "zh"
      ? `裁掉 ${cropped.toFixed(1)}% ${sourceRatio > targetRatio ? "宽度" : "高度"}`
      : `${cropped.toFixed(1)}% of ${sourceRatio > targetRatio ? "width" : "height"} cropped`;
  }
}
function updateBudget() {
  const total = parseFloat(document.getElementById("budgetTotal") && document.getElementById("budgetTotal").value);
  const people = parseFloat(document.getElementById("budgetPeople") && document.getElementById("budgetPeople").value);
  const gear = parseFloat(document.getElementById("budgetGear") && document.getElementById("budgetGear").value);
  const place = parseFloat(document.getElementById("budgetPlace") && document.getElementById("budgetPlace").value);
  const out = document.getElementById("budgetOut");
  const equiv = document.getElementById("budgetEquiv");
  if (!out || !Number.isFinite(total) || !Number.isFinite(people) || !Number.isFinite(gear) || !Number.isFinite(place)) return;
  const post = Math.max(0, total * (1 - (people + gear + place) / 100));
  const money = (value) => "¥" + new Intl.NumberFormat(state.lang === "zh" ? "zh-CN" : "en-US", { maximumFractionDigits: 0 }).format(value);
  out.textContent = money(post);
  if (equiv) {
    equiv.textContent = state.lang === "zh"
      ? `人 ${money(total * people / 100)} · 器材 ${money(total * gear / 100)} · 场地 ${money(total * place / 100)}`
      : `People ${money(total * people / 100)} · Gear ${money(total * gear / 100)} · Location ${money(total * place / 100)}`;
  }
}
function toggleNode(pathId, nodeId, checked) {
  if (!state.progress[pathId]) state.progress[pathId] = {};
  if (checked) state.progress[pathId][nodeId] = true;
  else delete state.progress[pathId][nodeId];
  saveProgress();
  render();
  const checkbox = document.getElementById(`node-check-${pathId}-${nodeId}`);
  if (checkbox) checkbox.focus({ preventScroll: true });
}
function toggleSiteStage(siteId, index, checked) {
  const key = String(index);
  if (!state.siteProgress[siteId]) state.siteProgress[siteId] = {};
  if (checked) state.siteProgress[siteId][key] = true;
  else delete state.siteProgress[siteId][key];
  saveSiteProgress();
  render();
  const checkbox = document.getElementById(`stage-check-${siteId}-${index}`);
  if (checkbox) checkbox.focus({ preventScroll: true });
}
function exportProgress() {
  const store = loadReading();
  store.progress.paths = state.progress;
  store.progress.sites = state.siteProgress;
  saveReading(store);
  const payload = { version: 3, schema: 3, exportedAt: new Date().toISOString(), visited: store.visited, checks: store.checks, favorites: store.favorites, progress: store.progress };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "tvcn-reading-v3.json";
  link.click();
  URL.revokeObjectURL(url);
}
function importProgressText(text) {
  const raw = JSON.parse(text);
  if (!raw || typeof raw !== "object" || Array.isArray(raw) || !["visited", "checks", "favorites", "progress", "siteProgress", "schema", "version"].some((key) => key in raw)) {
    throw new Error("invalid-reading-data");
  }
  const store = normalizeReading(raw);
  saveReading(store);
  state.progress = store.progress.paths;
  state.siteProgress = store.progress.sites;
  render();
  const status = document.getElementById("progressImportStatus");
  if (status) status.textContent = dg("已导入阅读数据。", "Reading data imported.");
  return true;
}
function importProgressFile(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function () {
    try { importProgressText(String(reader.result || "")); }
    catch (e) {
      const status = document.getElementById("progressImportStatus");
      if (status) status.textContent = dg("导入失败：请选择有效的 TVCN 阅读数据 JSON。", "Import failed: choose a valid TVCN reading data JSON file.");
    }
    input.value = "";
  };
  reader.readAsText(file);
}
function resetProgress() {
  if (confirm(t("progressResetConfirm"))) {
    const store = defaultReading();
    saveReading(store);
    state.progress = store.progress.paths;
    state.siteProgress = store.progress.sites;
    render();
  }
}
function syncSearchQuery(value) {
  const params = new URLSearchParams(location.search);
  params.set("r", "search");
  if (value) params.set("q", value); else params.delete("q");
  try { history.replaceState(null, "", location.pathname + "?" + params.toString()); } catch (e) {}
}
function setSearch(value) {
  state.query = value;
  const input = document.getElementById("searchInput");
  if (input) input.value = value;
  updateSearchResults();
  syncSearchQuery(value);
}
function onSearchInput(value) {
  state.query = value;
  updateSearchResults();
  syncSearchQuery(value);
}
function bindView() {
  if (state.route.name === "tools") { updateFov(); updateStorage(); updateExposure(); updateNd(); updateFileSize(); updateCps(); updateAspect(); updateBudget(); }
}
const SEO_BASE = "https://tvcn.org";
const ARTICLE_BASE = "https://tvcn.org";
const SEO_DEFAULT = {
  zh: "490 对中英双语影像制作知识：故事、拍摄、后期、AI、动画、片型与工具，每篇给出做法与验收。",
  en: "490 bilingual guides to video production: story, shooting, post, AI, animation, formats, and tools, each with steps and checks."
};
function setMeta(attribute, key, content) {
  let el = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}
function setLink(rel, href, id, hreflang) {
  let el = id ? document.getElementById(id) : null;
  if (!el) {
    el = document.createElement("link");
    el.rel = rel;
    if (hreflang) el.setAttribute("hreflang", hreflang);
    if (id) el.id = id;
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}
function updateSeo(route, notFound) {
  const lang = state.lang === "en" ? "en" : "zh";
  const fallback = SEO_DEFAULT[lang];
  let description = fallback;
  let type = "website";
  let image = "assets/og-cover.png";
  const article = route.name === "article" ? ARTICLES.find((item) => item.id === route.id) : null;
  if (article) {
    description = tr(article.summary) || fallback;
    type = "article";
    if (ARTICLE_IMAGES[article.id] && ARTICLE_IMAGES[article.id].src && !/\.svg$/i.test(ARTICLE_IMAGES[article.id].src)) image = ARTICLE_IMAGES[article.id].src;
  } else if (route.name === "format") {
    const item = FORMATS.find((entry) => entry.id === route.id);
    if (item) description = tr(item.lead || item.summary || item.use) || fallback;
  } else if (route.name === "case") {
    const item = CASES.find((entry) => entry.id === route.id);
    if (item) description = tr(item.logline || item.summary) || fallback;
  } else if (route.name === "path") {
    const item = PATHS.find((entry) => entry.id === route.id);
    if (item) description = tr(item.promise || item.lead) || fallback;
  } else if (route.name === "site") {
    const item = SITES.find((entry) => entry.id === route.id);
    if (item) description = tr(item.promise || item.lead) || fallback;
  } else if (route.name === "trust" && route.id && TRUST_PAGES[route.id]) {
    description = tr(TRUST_PAGES[route.id].lead) || fallback;
  } else if (route.name === "search") {
    description = lang === "en" ? "Search 490 bilingual video-production guides by problem, format, tool, or term." : "按问题、片型、工具或术语搜索 490 对中英双语影像制作指南。";
  }
  if (notFound) description = lang === "en" ? "This address has no content. Return to the TVCN home page or search the library." : "这个地址没有内容。回到 TVCN 首页，或搜索整个知识库。";
  description = String(description).replace(/\s+/g, " ").trim();
  if (description.length > 168) description = description.slice(0, 166).trim() + "…";
  const zhArticleUrl = article ? `${ARTICLE_BASE}/article/${article.id}/` : SEO_BASE + "/";
  const enArticleUrl = article ? `${ARTICLE_BASE}/en/article/${article.id}/` : SEO_BASE + "/?lang=en";
  const url = article ? (lang === "en" ? enArticleUrl : zhArticleUrl) : SEO_BASE + "/" + (lang === "en" ? "?lang=en" : "");
  const imageUrl = image.startsWith("http") ? image : SEO_BASE + "/" + image.replace(/^\.?\//, "");
  const locale = lang === "en" ? "en_US" : "zh_CN";
  const alternate = lang === "en" ? "zh_CN" : "en_US";
  document.title = document.title || (lang === "en" ? "TVCN · Video Production Knowledge" : "TVCN · 影像制作知识库");
  setMeta("name", "description", description);
  setMeta("property", "og:type", type);
  setMeta("property", "og:title", document.title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:url", url);
  setMeta("property", "og:image", imageUrl);
  setMeta("property", "og:locale", locale);
  setMeta("property", "og:locale:alternate", alternate);
  setMeta("name", "twitter:title", document.title);
  setMeta("name", "twitter:description", description);
  setMeta("name", "twitter:image", imageUrl);
  setMeta("name", "robots", "noindex,follow");
  setLink("canonical", url, "canonicalLink");
  setLink("alternate", zhArticleUrl, "hreflangZh", "zh-CN");
  setLink("alternate", enArticleUrl, "hreflangEn", "en");
  setLink("alternate", zhArticleUrl, "hreflangDefault", "x-default");
  const isHome = route.name === "home" && !notFound;
  const schema = article ? {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: document.title.replace(/ · TVCN$/, ""),
    description,
    image: [imageUrl],
    inLanguage: lang === "en" ? "en" : "zh-CN",
    author: { "@type": "Organization", name: "TVCN" },
    publisher: { "@type": "Organization", name: "TVCN", logo: { "@type": "ImageObject", url: SEO_BASE + "/assets/icon-512.png" } },
    datePublished: "2026-11-21",
    dateModified: "2026-11-22",
    url,
    mainEntityOfPage: url
  } : isHome ? {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "TVCN",
    alternateName: lang === "en" ? "Video Production Knowledge" : "影像制作知识库",
    url: SEO_BASE + "/",
    description,
    inLanguage: lang === "en" ? "en" : "zh-CN",
    publisher: { "@type": "Organization", name: "TVCN", logo: { "@type": "ImageObject", url: SEO_BASE + "/assets/icon-512.png" } }
  } : {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: document.title,
    description,
    url,
    inLanguage: lang === "en" ? "en" : "zh-CN",
    isPartOf: { "@type": "WebSite", name: "TVCN", url: SEO_BASE + "/" }
  };
  const schemaEl = document.getElementById("routeSchema");
  if (schemaEl) schemaEl.textContent = JSON.stringify(schema);
}
function appArticles() {
  const c = window.__TVCN_CATALOG__;
  return c && Array.isArray(c.articles) && c.articles.length ? c.articles : ARTICLES;
}
function appPaths() {
  return PATHS.concat(Array.isArray(window.__TVCN_EXTRA_PATHS__) ? window.__TVCN_EXTRA_PATHS__ : []);
}
function appStat(key, fallback) {
  const st = window.__TVCN_STATS__;
  return st && typeof st[key] === "number" ? st[key] : fallback;
}
function render() {
  const route = state.route;
  if (route.name === "article" && route.id) {
    const cat = window.__TVCN_CATALOG__;
    const hit = cat && Array.isArray(cat.articles) ? cat.articles.find((x) => x.id === route.id || x.slug === route.id) : null;
    const target = hit && hit.urls ? (state.lang === "en" ? hit.urls.en : hit.urls.zh) : ((state.lang === "en" ? "/en/article/" : "/article/") + encodeURIComponent(route.id) + "/");
    location.replace(target);
    return;
  }
  let html = "";
  let notFound = false;
  if (route.name === "home") html = homeView();
  else if (route.name === "match") html = matchView();
  else if (route.name === "paths") html = pathsView();
  else if (route.name === "methods") html = methodsView();
  else if (route.name === "path") html = PATHS.some((item) => item.id === route.id) ? pathView(route.id) : (notFound = true, notFoundView());
  else if (route.name === "article") html = ARTICLES.some((item) => item.id === route.id) ? articleView(route.id) : (notFound = true, notFoundView());
  else if (route.name === "articles") html = articlesView();
  else if (route.name === "site") html = SITES.some((item) => item.id === route.id) ? siteView(route.id) : (notFound = true, notFoundView());
  else if (route.name === "search") html = searchView();
  else if (route.name === "tools") html = toolsView();
  else if (route.name === "formats") html = formatsView();
  else if (route.name === "format") html = FORMATS.some((item) => item.id === route.id) ? formatView(route.id) : (notFound = true, notFoundView());
  else if (route.name === "cases") html = casesView();
  else if (route.name === "case") html = CASES.some((item) => item.id === route.id) ? caseView(route.id) : (notFound = true, notFoundView());
  else if (route.name === "howtos") html = howtosView();
  else if (route.name === "howto") html = HOWTOS.some((item) => item.id === route.id) ? howtoView(route.id) : (notFound = true, notFoundView());
  else if (route.name === "progress") html = progressView();
  else if (route.name === "sites") html = sitesView();
  else if (route.name === "glossary") html = glossaryView();
  else if (route.name === "templates") html = templatesView();
  else if (route.name === "structures") html = structuresView();
  else if (route.name === "trust") html = !route.id ? trustIndexView() : (TRUST_PAGES[route.id] ? trustPageView(route.id) : (notFound = true, notFoundView()));
  else if (route.name === "about") html = aboutView();
  else { notFound = true; html = notFoundView(); }
  const main = document.getElementById("main");
  if (main) main.innerHTML = html;
  applyTheme();
  applyI18n();
  updateTabs();
  bindView();
  renderMenu();
  const currentArticle = ARTICLES.find((item) => item.id === route.id) || ARTICLES[0] || { title: "" };
  const currentSite = SITES.find((item) => item.id === route.id) || SITES[0];
  const currentFormat = FORMATS.find((item) => item.id === route.id) || FORMATS[0];
  const currentGuide = HOWTOS.find((item) => item.id === route.id) || HOWTOS[0];
  const currentCase = CASES.find((item) => item.id === route.id) || CASES[0];
  const titles = { home: t("pageHomeTitle"), match: dg("按需求找方案 · TVCN", "Match a route · TVCN"), paths: t("pagePathsTitle"), methods: dg("方法卡 · TVCN", "Method cards · TVCN"), path: tr((PATHS.find((p) => p.id === route.id) || PATHS[0]).title), article: tr(currentArticle.title), articles: t("articlesTitle"), site: tr(currentSite.name), search: t("pageSearchTitle"), tools: t("pageToolsTitle"), formats: t("formatsTitle"), format: tr(currentFormat.name), cases: t("casesTitle"), case: tr(currentCase.title), howtos: t("howtoTitle"), howto: tr(currentGuide.title), progress: t("pageProgressTitle"), sites: t("pageSitesTitle"), glossary: t("pageGlossaryTitle"), templates: dg("模板 · TVCN", "Templates · TVCN"), structures: dg("结构演示 · TVCN", "Structure demos · TVCN"), trust: dg("信任 · TVCN", "Trust · TVCN"), about: t("pageAboutTitle") };
  if (route.name === "trust" && route.id && TRUST_PAGES[route.id]) document.title = tr(TRUST_PAGES[route.id].name) + " · TVCN";
  else document.title = notFound ? t("pageNotFoundTitle") : (titles[route.name] || t("pageHomeTitle"));
  updateSeo(route, notFound);
  if (main) main.setAttribute("aria-label", document.title);
}
function onHashChange() {
  state.route = parseRoute();
  state.query = state.route.query;
  if (state.route.name === "articles") {
    state.articleFilter = { site: state.route.site, depth: state.route.depth, query: state.route.query };
  }
  closeMenu();
  render();
  const main = document.getElementById("main");
  if (main) {
    main.setAttribute("aria-label", document.title);
    main.focus({ preventScroll: true });
  }
  window.scrollTo({ top: 0, behavior: "auto" });
}

window.__TVCN_BOOT__ = function () {
document.getElementById("langBtn").addEventListener("click", toggleLang);
document.getElementById("themeBtn").addEventListener("click", cycleTheme);
document.getElementById("searchBtn").addEventListener("click", () => { const params = new URLSearchParams(location.search); params.set("r", "search"); location.search = params.toString(); });
document.getElementById("menuBtn").addEventListener("click", toggleMenu);
document.addEventListener("keydown", handleMenuKeydown);
document.addEventListener("click", (event) => {
  const roleChip = event.target.closest("[data-match-role]");
  if (roleChip) { state.match.role = state.match.role === roleChip.dataset.matchRole ? "" : roleChip.dataset.matchRole; render(); return; }
  const fmtChip = event.target.closest("[data-match-format]");
  if (fmtChip) { state.match.format = state.match.format === fmtChip.dataset.matchFormat ? "" : fmtChip.dataset.matchFormat; render(); return; }
  const conChip = event.target.closest("[data-match-constraint]");
  if (conChip) { state.match.constraint = state.match.constraint === conChip.dataset.matchConstraint ? "" : conChip.dataset.matchConstraint; render(); return; }
  const download = event.target.closest("[data-download-template]");
  if (download) {
    downloadTemplate(download.dataset.downloadTemplate);
    return;
  }
  const media = event.target.closest("[data-media-play]");
  if (media) {
    toggleMedia(media.dataset.mediaPlay);
    return;
  }
  const play = event.target.closest("[data-demo-play]");
  if (play) {
    const card = play.closest(".structure-card");
    if (!card) return;
    const frames = [...card.querySelectorAll(".structure-frame")];
    if (!frames.length) return;
    if (card._demoTimer) clearInterval(card._demoTimer);
    frames.forEach((frame, index) => frame.classList.toggle("on", index === 0));
    play.textContent = play.dataset.play || "Play 4 frames";
    let step = 0;
    card._demoTimer = setInterval(() => {
      step += 1;
      if (step >= frames.length) {
        clearInterval(card._demoTimer);
        card._demoTimer = null;
        play.textContent = play.dataset.replay || "Replay";
        return;
      }
      frames.forEach((frame, index) => frame.classList.toggle("on", index === step));
    }, 1100);
    return;
  }
  const panel = document.getElementById("menuPanel");
  if (event.target.closest("#menuPanel a")) { closeMenu(true); return; }
  if (panel && !panel.hidden && !event.target.closest("#menuPanel") && !event.target.closest("#menuBtn")) closeMenu(false);
});
document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  const main = document.getElementById("main");
  if (!main) return;
  main.focus({ preventScroll: false });
  main.scrollIntoView({ behavior: "auto", block: "start" });
});
window.addEventListener("popstate", onHashChange);
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  const manifest = document.createElement("link");
  manifest.rel = "manifest";
  manifest.href = "/manifest.webmanifest";
  document.head.appendChild(manifest);
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  });
}
if (window.matchMedia) {
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  if (query.addEventListener) query.addEventListener("change", () => { if (state.theme === "auto") applyTheme(); });
}
function normalizeReadingTimes() {
  const plain = (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  for (const article of ARTICLES) {
    if (article._readingNormalized) continue;
    if (!article.sections) { article._readingNormalized = true; continue; }
    const zhMeta = (article.meta && article.meta.zh) || "";
    const bodyChars = article.sections.reduce((sum, section) => sum + plain(section.body && section.body.zh).length, 0);
    const deep = DEEP_DIVES[article.id];
    const deepChars = deep ? deep.sections.reduce((sum, section) => sum + plain(section.body && section.body.zh).length, 0) : 0;
    const minutes = Math.max(2, Math.ceil(bodyChars / 250));
    const deepMinutes = deep ? (deep.minutes || Math.max(2, Math.ceil(deepChars / 250))) : 0;
    const tagZh = zhMeta.split("·").slice(1).join("·").trim() || "入门";
    const tagEn = ((article.meta && article.meta.en) || "").split("·").slice(1).join("·").trim() || "Beginner";
    article.meta = deep
      ? { zh: `${minutes} 分钟速读 + ${deepMinutes} 分钟深读 · ${tagZh}`, en: `${minutes} min quick read + ${deepMinutes} min deep read · ${tagEn}` }
      : { zh: `${minutes} 分钟阅读 · ${tagZh}`, en: `${minutes} min read · ${tagEn}` };
    article._readingNormalized = true;
  }
}
normalizeReadingTimes();
render();
document.documentElement.dataset.tvcnReady = "1";
try { window.__TVCN_READY__ = true; } catch (e) {}
};
