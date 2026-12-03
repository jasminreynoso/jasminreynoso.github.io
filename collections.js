(() => {
  const filePattern = /^(notes|clips)\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(notes\.txt|video\.(?:mp4|webm)|poster\.(?:webp|jpg|png)|captions\.vtt)$/;
  const linkPattern = /\[\[(?:(note|clip):)?([a-z0-9]+(?:-[a-z0-9]+)*)(?:\|([^\]\n]+))?\]\]/g;
  let catalog;

  function labelFromSlug(slug) {
    const label = slug.replaceAll("-", " ");
    return label[0].toUpperCase() + label.slice(1);
  }

  async function loadCatalog() {
    const response = await fetch("content-index.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("Content index unavailable");
    const paths = await response.json();
    if (!Array.isArray(paths)) throw new Error("Invalid content index");
    const grouped = new Map();
    for (const path of paths) {
      const match = String(path).match(filePattern);
      if (!match) continue;
      const [, group, slug, file] = match;
      const kind = group === "clips" ? "clip" : "note";
      const key = kind + ":" + slug;
      if (!grouped.has(key)) grouped.set(key, { key, kind, slug, files: {}, backlinks: [] });
      grouped.get(key).files[file] = path;
    }

    const entries = [...grouped.values()]
      .filter(({ kind, files }) => kind === "note" ? files["notes.txt"] : files["video.mp4"] || files["video.webm"])
      .sort((a, b) => b.slug.localeCompare(a.slug));

    await Promise.all(entries.map(async (entry) => {
      entry.title = labelFromSlug(entry.slug);
      entry.body = "";
      if (!entry.files["notes.txt"]) return;
      try {
        const source = await fetch(entry.files["notes.txt"]);
        if (!source.ok) throw new Error("Text unavailable");
        const lines = (await source.text()).replace(/\r\n?/g, "\n").trim().split("\n");
        entry.title = lines.shift().trim() || entry.title;
        entry.body = lines.join("\n").trim();
      } catch {
        entry.textUnavailable = true;
      }
    }));

    const byKey = new Map(entries.map((entry) => [entry.key, entry]));
    for (const entry of entries) {
      const seen = new Set();
      for (const [, kind = "note", slug] of entry.body.matchAll(linkPattern)) {
        const target = byKey.get(kind + ":" + slug);
        if (target && target !== entry && !seen.has(target.key)) {
          target.backlinks.push(entry);
          seen.add(target.key);
        }
      }
    }
    return { entries, byKey };
  }

  function getCatalog() {
    catalog ??= loadCatalog().catch((error) => {
      catalog = undefined;
      throw error;
    });
    return catalog;
  }

  function hrefFor(entry) {
    return (entry.kind === "note" ? "garden.html" : "cabinet.html") + "#" + entry.kind + "-" + entry.slug;
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function entryLink(entry, title = entry.title) {
    const link = element("a", "", title);
    link.href = hrefFor(entry);
    return link;
  }

  function addBody(article, entry, byKey) {
    if (entry.textUnavailable) {
      const line = element("p", "", "The notes file is temporarily unavailable. ");
      const link = element("a", "", "Open notes.txt");
      link.href = entry.files["notes.txt"];
      line.append(link);
      article.append(line);
    }
    for (const text of entry.body.split(/\n[\t ]*\n+/).filter(Boolean)) {
      const paragraph = element("p", "entry-text");
      let start = 0;
      for (const match of text.matchAll(linkPattern)) {
        const [markup, kind = "note", slug, label] = match;
        const target = byKey.get(kind + ":" + slug);
        paragraph.append(text.slice(start, match.index), target ? entryLink(target, label?.trim() || target.title) : label || markup);
        start = match.index + markup.length;
      }
      paragraph.append(text.slice(start));
      article.append(paragraph);
    }
    if (entry.backlinks.length) {
      const aside = element("div", "entry-backlinks");
      aside.append(element("p", "label", "related"));
      const list = element("ul");
      for (const previous of entry.backlinks) {
        const item = element("li");
        item.append(entryLink(previous));
        list.append(item);
      }
      aside.append(list);
      article.append(aside);
    }
  }

  function renderNote(entry, byKey) {
    const article = element("article", "note-entry");
    article.id = "note-" + entry.slug;
    article.tabIndex = -1;
    const heading = element("h3");
    heading.append(entryLink(entry));
    article.append(heading);
    addBody(article, entry, byKey);
    return article;
  }

  function wireDialog(region) {
    const dialog = region.querySelector("dialog");
    const video = dialog.querySelector("video");
    const heading = dialog.querySelector("h2");
    const message = dialog.querySelector("[data-clip-message]");
    const full = dialog.querySelector("[data-clip-fullscreen]");
    const direct = dialog.querySelector("[data-clip-file]");
    let opener;

    function status(text) {
      message.textContent = text;
      message.hidden = !text;
    }

    function theater(enabled) {
      dialog.classList.toggle("is-theater", enabled);
      full.textContent = enabled ? "Exit theater" : "Fullscreen";
    }

    full.addEventListener("click", async () => {
      if (dialog.classList.contains("is-theater")) {
        theater(false);
        return;
      }
      try {
        if (document.fullscreenElement === dialog) {
          await document.exitFullscreen();
        } else if (document.fullscreenEnabled && dialog.requestFullscreen) {
          await dialog.requestFullscreen();
        } else if (typeof video.webkitEnterFullscreen === "function") {
          video.webkitEnterFullscreen();
        } else {
          theater(true);
        }
      } catch {
        theater(true);
      }
    });
    dialog.addEventListener("fullscreenchange", () => {
      if (!dialog.classList.contains("is-theater")) {
        full.textContent = document.fullscreenElement === dialog ? "Exit fullscreen" : "Fullscreen";
      }
    });
    dialog.querySelector("[data-clip-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      if (document.fullscreenElement === dialog) document.exitFullscreen().catch(() => {});
      theater(false);
      video.pause();
      video.replaceChildren();
      video.removeAttribute("poster");
      video.load();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    });
    function showVideoError() {
      if (dialog.open) status("This video couldn’t play here. Try the direct file link.");
    }
    video.addEventListener("error", showVideoError);

    return (entry, poster, button) => {
      opener = button;
      heading.textContent = entry.title;
      status("");
      const sources = ["mp4", "webm"].filter((ext) => entry.files["video." + ext]);
      for (const [index, ext] of sources.entries()) {
        const source = element("source");
        source.src = entry.files["video." + ext];
        source.type = "video/" + ext;
        if (index === sources.length - 1) source.addEventListener("error", showVideoError);
        video.append(source);
      }
      if (entry.files["captions.vtt"]) {
        const captions = element("track");
        captions.src = entry.files["captions.vtt"];
        captions.kind = "captions";
        captions.srclang = "en";
        captions.label = "English";
        video.append(captions);
      }
      if (poster) video.poster = poster;
      direct.href = entry.files["video." + sources[0]];
      document.dispatchEvent(new Event("site:clip-open"));
      dialog.showModal();
      video.load();
      video.play().catch((error) => {
        if (dialog.open && error.name !== "AbortError") {
          if (error.name === "NotAllowedError") status("Press Play to start the video.");
          else showVideoError();
        }
      });
    };
  }

  function clipButton(entry, poster, open) {
    const button = element("button", "clip-open");
    button.type = "button";
    button.setAttribute("aria-label", "Play " + entry.title);
    if (poster) {
      const image = element("img");
      image.src = poster;
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.addEventListener("error", () => image.remove(), { once: true });
      button.append(image);
    }
    const icon = element("span", "clip-play-icon", "▶");
    icon.setAttribute("aria-hidden", "true");
    button.append(icon);
    button.addEventListener("click", () => open(entry, poster, button));
    return button;
  }

  function renderClip(entry, byKey, open) {
    const article = element("article", "clip-entry");
    article.id = "clip-" + entry.slug;
    article.tabIndex = -1;
    const title = element("h2", "clip-title", entry.title);
    const poster = ["poster.webp", "poster.jpg", "poster.png"].map((name) => entry.files[name]).find(Boolean);
    article.append(clipButton(entry, poster, open), title);
    addBody(article, entry, byKey);
    return article;
  }

  window.siteCollections = { getCatalog, clipButton, renderClip, wireDialog };

  window.initializeCollection = async (main) => {
    const region = main?.querySelector("[data-collection]");
    if (!region) return;
    const items = region.querySelector("[data-collection-items]");
    const message = region.querySelector("[data-collection-status]");
    message.hidden = false;
    message.textContent = "Loading notes…";
    try {
      const { entries, byKey } = await getCatalog();
      if (!region.isConnected) return;
      const relevant = entries.filter((entry) => entry.kind === "note");
      items.replaceChildren(...relevant.map((entry) => renderNote(entry, byKey)));
      message.hidden = Boolean(relevant.length);
      message.textContent = "buffering";
      const fragment = window.location.hash.slice(1);
      if (relevant.some((entry) => entry.kind + "-" + entry.slug === fragment)) {
        document.getElementById(fragment)?.scrollIntoView();
      }
    } catch {
      if (!region.isConnected) return;
      message.textContent = "The collection couldn’t load. Try refreshing or ";
      const link = element("a", "", "open the file index");
      link.href = "content-files.html#" + region.dataset.collection;
      message.append(link, ".");
    }
  };
})();
