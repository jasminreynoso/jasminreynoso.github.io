(() => {
  const categories = ["everything", "clips", "pics", "writing", "music", "books", "links", "inspiration", "misc"];
  const sizes = ["small", "medium", "wide", "full"];
  const archive = new Map((window.archiveImages ?? []).map((item) => [item.id, item]));
  let active;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function safeURL(value) {
    if (!value || typeof value !== "string") return;
    try {
      const url = new URL(value, location.href);
      if (["http:", "https:"].includes(url.protocol) || (url.protocol === "file:" && location.protocol === "file:")) {
        return url.href;
      }
    } catch {
      // Skip invalid media and link URLs.
    }
  }

  function link(label, url) {
    const item = element("a", label);
    item.href = url;
    return item;
  }

  const dateOf = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";

  function normalize(item) {
    if (!item || typeof item !== "object") return;
    const plate = archive.get(item.archive);
    const image = safeURL(plate ? "images/archive/" + plate.id + ".jpg" : item.image);
    const url = safeURL(item.url);
    const video = safeURL(item.video);
    if (!image && !url && !video && !item.title && !item.description && !item.content) return;
    const type = categories.slice(1).includes(item.type) ? item.type : video ? "clips" : image ? "pics" : url ? "links" : "misc";
    const tags = Array.isArray(item.tags) ? item.tags : [];
    return {
      ...item,
      type,
      tags: new Set([type, ...(video ? ["clips"] : []), ...tags]),
      image, url, video,
      alt: item.alt ?? plate?.alt ?? item.title ?? "",
      width: plate?.width,
      height: plate?.height,
      source: plate ? { label: "source", url: "image-sources.html#" + plate.id } : item.source,
      date: dateOf(item.date),
    };
  }

  function appendImage(container, entry) {
    if (!entry.image) return;
    const image = element("img");
    image.src = entry.image;
    image.alt = entry.alt;
    image.loading = "lazy";
    image.decoding = "async";
    if (entry.width && entry.height) {
      image.width = entry.width;
      image.height = entry.height;
    }
    container.append(image);
  }

  function renderEntry(entry, collections, open) {
    const title = entry.title || (entry.video ? "video" : "");
    const article = element("article", "", "find-entry find-" + entry.type);
    if (sizes.includes(entry.size)) article.dataset.size = entry.size;
    if (typeof entry.id === "string" && /^[a-z0-9-]+$/.test(entry.id)) {
      article.id = "find-" + entry.id;
      article.tabIndex = -1;
    }
    const body = element("div", "", "find-copy");
    const media = element("figure", "", "find-media");
    if (entry.video && /\.(mp4|webm)$/i.test(new URL(entry.video).pathname)) {
      const ext = new URL(entry.video).pathname.split(".").pop().toLowerCase();
      const files = { ["video." + ext]: entry.video };
      const captions = safeURL(entry.captions);
      if (captions) files["captions.vtt"] = captions;
      const button = collections.clipButton({ title, files }, entry.image, open);
      media.append(button);
    } else if (entry.video) {
      appendImage(media, entry);
      media.append(link(title ? "watch " + title : "watch video", entry.video));
    } else {
      appendImage(media, entry);
    }

    if (entry.title) {
      const linkedTitle = entry.url && !entry.linkLabel;
      const heading = element("h3", linkedTitle ? "" : entry.title);
      if (linkedTitle) heading.append(link(entry.title, entry.url));
      body.append(heading);
    } else if (entry.url) {
      body.append(link(entry.url, entry.url));
    }
    if (entry.description) body.append(element("p", entry.description));
    if (typeof entry.content === "string") {
      for (const paragraph of entry.content.split(/\n[\t ]*\n+/).filter(Boolean)) {
        body.append(element("p", paragraph));
      }
    }
    if (entry.url && entry.title && entry.linkLabel) body.append(link(entry.linkLabel, entry.url));
    const sourceText = typeof entry.source === "string" ? entry.source : entry.source?.label;
    const sourceURL = safeURL(entry.source?.url);
    if (sourceText || sourceURL) {
      const credit = element("p", sourceURL ? "" : sourceText, "find-credit");
      if (sourceURL) {
        const cite = link(sourceText || "source", sourceURL);
        if (sourceText === "source") cite.setAttribute("aria-label", "Image source for " + (entry.alt || entry.title));
        credit.append(cite);
      }
      if (entry.image && !body.children.length) {
        const caption = element("figcaption", "", "find-caption");
        caption.append(credit);
        media.append(caption);
      } else {
        body.append(credit);
      }
    }
    if (media.children.length) article.append(media);
    if (body.children.length) article.append(body);
    return article;
  }

  function categoryFromHash(hash) {
    if (hash === "rabbit-index") return "misc";
    return categories.includes(hash) ? hash : "everything";
  }

  function order(items, mode) {
    const sorted = [...items];
    if (mode === "random") {
      for (let i = sorted.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
      }
      return sorted;
    }
    return sorted.sort(({ date: a }, { date: b }) => {
      if (!a || !b) return Number(Boolean(b)) - Number(Boolean(a));
      return mode === "oldest" ? a.localeCompare(b) : b.localeCompare(a);
    });
  }

  window.initializeFinds = async (main) => {
    active?.abort();
    const region = main?.querySelector("[data-finds]");
    if (!region) return;
    const controller = new AbortController();
    active = controller;
    const { signal } = controller;
    const buttons = [...region.querySelectorAll("[data-find-filter]")];
    const sort = region.querySelector("select");
    const toolbar = region.querySelector("[data-finds-toolbar]");
    const list = region.querySelector("[data-finds-items]");
    const status = region.querySelector("[data-finds-status]");
    const fallback = region.querySelector("[data-finds-fallback]");
    const collections = window.siteCollections;
    const [configured, dropped] = await Promise.allSettled([
      fetch("finds.json", { signal }).then((response) => {
        if (!response.ok) throw new Error("Finds collection is unavailable");
        return response.json();
      }).then((entries) => {
        if (!Array.isArray(entries)) throw new Error("Invalid Finds collection");
        return entries;
      }),
      collections.getCatalog(),
    ]);
    if (signal.aborted || !region.isConnected) return;
    const open = collections.wireDialog(region);
    const records = configured.value ?? [];
    const clipOptions = new Map(records.filter((record) => typeof record?.clip === "string").map((record) => [record.clip, record]));
    const items = records.filter((record) => !record?.clip).map(normalize).filter(Boolean).map((entry) => ({
      tags: entry.tags, date: entry.date, node: renderEntry(entry, collections, open),
    }));
    if (dropped.status === "fulfilled") {
      const { entries, byKey } = dropped.value;
      for (const entry of entries.filter(({ kind }) => kind === "clip")) {
        const node = collections.renderClip(entry, byKey, open);
        node.classList.add("find-entry", "find-clips");
        const options = clipOptions.get(entry.slug);
        if (sizes.includes(options?.size)) node.dataset.size = options.size;
        const tags = Array.isArray(options?.tags) ? options.tags : [];
        items.push({ tags: new Set(["clips", ...tags]), date: dateOf(options?.date), node });
      }
    }

    let ordered = order(items, sort.value);
    let category;
    const render = () => {
      buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.findFilter === category)));
      const visible = ordered.filter(({ tags }) => category === "everything" || tags.has(category));
      list.replaceChildren(...visible.map(({ node }) => node));
      const unavailable = configured.status === "rejected" ||
        (dropped.status === "rejected" && ["everything", "clips"].includes(category));
      status.textContent = unavailable ? "some finds couldn’t load" : visible.length ? "" : "nothing to see";
      fallback.hidden = !unavailable;
    };
    const applyHash = () => {
      const hash = location.hash.slice(1);
      const target = items.find(({ node }) => node.id && node.id === hash);
      category = target ? (hash.startsWith("clip-") ? "clips" : "everything") : categoryFromHash(hash);
      render();
      if (target) target.node.scrollIntoView();
      else if (hash && (categories.includes(hash) || hash === "rabbit-index")) {
        toolbar.scrollIntoView({ block: "nearest" });
      }
    };
    for (const button of buttons) {
      button.addEventListener("click", () => {
        const next = button.dataset.findFilter;
        if (next === category) return;
        category = next;
        history.pushState(null, "", "#" + (category === "everything" ? "collection" : category));
        render();
      }, { signal });
    }
    sort.addEventListener("change", () => {
      ordered = order(items, sort.value);
      render();
    }, { signal });
    window.addEventListener("hashchange", () => {
      if (location.pathname.endsWith("/cabinet.html")) applyHash();
    }, { signal });
    toolbar.hidden = false;
    applyHash();
  };
})();
