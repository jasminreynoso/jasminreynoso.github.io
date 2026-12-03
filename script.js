const oldHomeLinks = {
  "#projects": "laboratory.html",
  "#writing": "cabinet.html#writing",
  "#about": "human.html",
};

const siteFolder = new URL(".", location.href);
const staticPages = new Set([
  "", "index.html", "laboratory.html", "garden.html", "cabinet.html",
  "observatory.html", "human.html", "clips.html", "inspiration.html", "changelog.html", "loose-scrap.html", "image-sources.html",
]);

function normalizeLegacyLink(url) {
  const page = url.pathname.slice(siteFolder.pathname.length);
  const home = page === "" || page === "index.html";
  const formerFindsPages = { "clips.html": "clips", "observatory.html": "writing", "inspiration.html": "inspiration" };
  if (Object.hasOwn(formerFindsPages, page)) {
    const fragment = page === "clips.html" && /^#clip-[a-z0-9-]+$/.test(url.hash) ?
      url.hash : "#" + formerFindsPages[page];
    return new URL("cabinet.html" + fragment, siteFolder);
  }
  return home && Object.hasOwn(oldHomeLinks, url.hash)
    ? new URL(oldHomeLinks[url.hash], siteFolder)
    : url;
}

function initializePage() {
  const main = document.querySelector("main");
  window.initializeCollection?.(main);
  window.initializeFinds?.(main);
  window.initializeArchivePlate?.(document);
  const rabbitLinks = document.querySelectorAll("[data-rabbit-trigger]");
  const destinations = [...document.querySelectorAll("[data-rabbit]:not([aria-current])")];
  if (destinations.length) {
    for (const rabbit of rabbitLinks) {
      rabbit.href = destinations[Math.floor(Math.random() * destinations.length)].href;
    }
  }

  const next = document.querySelector("[data-next-obsession]");
  if (next) {
    const list = document.querySelector("[data-obsessions]");
    const entries = [...list.children];
    const counter = document.querySelector("[data-obsession-counter]");
    let active = 0;

    function showInterest() {
      entries.forEach((entry, index) => { entry.hidden = index !== active; });
      counter.textContent = `${active + 1} / ${entries.length}`;
    }

    if (entries.length > 1) {
      list.classList.add("is-rotating");
      showInterest();
      next.hidden = false;
      next.addEventListener("click", () => {
        active = (active + 1) % entries.length;
        showInterest();
      });
    }
  }

  window.mountSid?.(document);
}

function focusDestination(url, main) {
  let target = main;
  if (url.hash) {
    try {
      target = document.getElementById(decodeURIComponent(url.hash.slice(1))) ?? main;
    } catch {
      // A malformed fragment can still land at the page heading.
    }
  }
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
  if (target === main) {
    document.querySelector(".site").scrollTop = 0;
    window.scrollTo(0, 0);
  } else {
    target.scrollIntoView();
  }
}

function enableContinuousNavigation() {
  let renderedPath = location.pathname;
  let pending;

  async function navigate(url, push) {
    pending?.abort();
    const request = new AbortController();
    pending = request;

    try {
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok || response.redirected) throw new Error("Page unavailable");
      const source = await response.text();
      if (request.signal.aborted) return;

      const page = new DOMParser().parseFromString(source, "text/html");
      const nextMain = page.querySelector("main");
      const nextRail = page.querySelector(".rail");
      const previousRoom = [...document.body.classList].find((name) => name.startsWith("room-"));
      const nextRoom = [...page.body.classList].find((name) => name.startsWith("room-"));
      if (!nextMain || !nextRail || !nextRoom) throw new Error("Unexpected page");

      if (push) history.pushState(null, "", url);
      document.title = page.title;
      const pageMetadata = 'link[rel="canonical"], meta[name="description"], meta[name="robots"], ' +
        'meta[property^="og:"], meta[name^="twitter:"], script[data-site-schema]';
      document.head.querySelectorAll(pageMetadata).forEach((tag) => tag.remove());
      for (const tag of page.head.querySelectorAll(pageMetadata)) {
        document.head.append(document.importNode(tag, true));
      }
      if (previousRoom) document.body.classList.remove(previousRoom);
      document.body.classList.add(nextRoom);
      const main = document.importNode(nextMain, true);
      const oldMain = document.querySelector("main");
      oldMain.querySelector("dialog[open]")?.close();
      oldMain.replaceWith(main);
      document.querySelector(".rail").replaceWith(document.importNode(nextRail, true));
      renderedPath = url.pathname;
      initializePage();
      focusDestination(url, main);
    } catch {
      if (!request.signal.aborted) {
        if (push) location.assign(url);
        else location.reload();
      }
    } finally {
      if (pending === request) pending = undefined;
    }
  }

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || !document.querySelector(".music.is-open, .music[data-music-ready]")) return;
    const link = event.target.closest("a[href]");
    if (!link || link.target || link.hasAttribute("download")) return;

    const destination = new URL(link.href);
    if (destination.origin !== location.origin || !destination.pathname.startsWith(siteFolder.pathname)) return;
    if (!staticPages.has(destination.pathname.slice(siteFolder.pathname.length))) return;
    const url = normalizeLegacyLink(destination);
    if (url.pathname === location.pathname && url.search === location.search && url.hash) return;

    event.preventDefault();
    navigate(url, true);
  });

  window.addEventListener("popstate", () => {
    const url = new URL(location.href);
    if (url.pathname !== renderedPath) navigate(url, false);
    else pending?.abort();
  });
}

const initial = new URL(location.href);
const startPage = normalizeLegacyLink(initial);
if (startPage.href !== initial.href) {
  location.replace(startPage);
} else {
  initializePage();
  if (["http:", "https:"].includes(location.protocol)) enableContinuousNavigation();
}
