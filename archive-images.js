(() => {
  const entries = [
  {
    "id": "church",
    "title": "Reading Between the Lines",
    "alt": "Looking straight up through the repeating steel slats of a church.",
    "width": 750,
    "height": 1000
  },
  {
    "id": "wisp",
    "title": "The Will-o’-the-Wisp and the Snake",
    "alt": "Two thin lights hover near a snake in front of a dark ruin.",
    "width": 1000,
    "height": 664
  },
  {
    "id": "fern",
    "title": "Ferns. Specimen of Cyanotype",
    "alt": "Pale fern fronds spread across a deep-blue cyanotype.",
    "width": 775,
    "height": 1000
  },
  {
    "id": "mannequin",
    "title": "Mannequin",
    "alt": "A white-suited mannequin in a window with street reflections behind it.",
    "width": 750,
    "height": 1000
  },
  {
    "id": "walking",
    "title": "Man Walking",
    "alt": "Overlaid phases of a person walking, recorded as a motion study.",
    "width": 288,
    "height": 400
  },
  {
    "id": "radiolaria",
    "title": "Spumellaria",
    "alt": "Spiny radiolarians arranged in a natural-history plate.",
    "width": 705,
    "height": 1000
  },
  {
    "id": "sand",
    "title": "Chladni II",
    "alt": "Colored salt traces a standing-wave pattern on a plate.",
    "width": 948,
    "height": 1000
  },
  {
    "id": "sound-atlas",
    "title": "Forsøg over Klangfigurerne, plate 1",
    "alt": "Table of drawn geometric figures from experiments with vibrating plates.",
    "width": 923,
    "height": 1000
  },
  {
    "id": "balloon",
    "title": "The Eye, Like a Strange Balloon, Mounts toward Infinity",
    "alt": "A floating eye resembling a hot-air balloon hangs over a low horizon.",
    "width": 720,
    "height": 1000
  },
  {
    "id": "stars",
    "title": "Celestograph I (back)",
    "alt": "Handwriting on the reverse of one of Strindberg’s camera-less photographic plates.",
    "width": 1000,
    "height": 719
  },
  {
    "id": "forest",
    "title": "Forest LiDAR",
    "alt": "A forest rendered as a sparse cloud of laser measurements.",
    "width": 1000,
    "height": 565
  },
  {
    "id": "crystals",
    "title": "Snow Crystals",
    "alt": "Individual snow crystals photographed against dark ground.",
    "width": 782,
    "height": 1000
  },
  {
    "id": "winter",
    "title": "Winter, Fifth Avenue",
    "alt": "A horse-drawn vehicle appears through snow and haze on Fifth Avenue.",
    "width": 694,
    "height": 1000
  },
  {
    "id": "voynich",
    "title": "Voynich Manuscript, folio 68r",
    "alt": "Radial diagrams and dense undeciphered writing on a manuscript folio.",
    "width": 1000,
    "height": 476
  },
  {
    "id": "bocklin",
    "title": "Das Irrlicht",
    "alt": "A light appears in a shadowed landscape.",
    "width": 729,
    "height": 1000
  },
  {
    "id": "double-exposure",
    "title": "Image of a Ghost, Produced by Double Exposure",
    "alt": "A translucent figure occupies the same photographic space as a solid one.",
    "width": 691,
    "height": 1000
  },
  {
    "id": "hand",
    "title": "X-ray of Anna Bertha Röntgen’s Hand",
    "alt": "The bones of a hand and the dark outline of a ring on an early radiograph.",
    "width": 695,
    "height": 1000
  },
  {
    "id": "birds",
    "title": "Birds in Flight",
    "alt": "Successive positions of flying birds spread across a photographic plate.",
    "width": 1000,
    "height": 496
  },
  {
    "id": "point-face",
    "title": "Point cloud of the Pentti Eskola statue",
    "alt": "A statue’s head in profile, reduced to a bright grid of measured points.",
    "width": 1000,
    "height": 750
  },
  {
    "id": "bear",
    "title": "Trail Camera Black Bear",
    "alt": "A black bear photographed by a trail camera.",
    "width": 1000,
    "height": 562
  },
  {
    "id": "shadow",
    "title": "A Shadow of a Human",
    "alt": "A person appears only as a shadow.",
    "width": 1000,
    "height": 793
  },
  {
    "id": "nightview",
    "title": "Nightview",
    "alt": "A dark city seen from above, dotted with lit windows.",
    "width": 767,
    "height": 1000
  },
  {
    "id": "church-outside",
    "title": "Reading Between the Lines, exterior",
    "alt": "An exterior view of the slatted steel church in Borgloon.",
    "width": 1000,
    "height": 750
  },
  {
    "id": "sand-on-black",
    "title": "Chladni Plate Pattern 3",
    "alt": "A pale double loop of grains on a nearly black vibrating plate.",
    "width": 1000,
    "height": 983
  },
  {
    "id": "bear-creek",
    "title": "Brown Bear in Creek",
    "alt": "A brown bear sits in the shallow water of a creek.",
    "width": 1000,
    "height": 672
  },
  {
    "id": "plankton-plate",
    "title": "Plankton plate",
    "alt": "Black-and-white illustration of a lopsided, many-chambered plankton form with needle-like spines.",
    "width": 960,
    "height": 960
  }
];
  const shown = new WeakSet();
  const storageKey = "jasmin-online:last-archive-image";
  let previous;

  try {
    previous = sessionStorage.getItem(storageKey);
  } catch {
    // Page-to-page rotation still works without storage.
  }

  function showImage(root) {
    const plate = root.querySelector("[data-archive-plate]");
    if (!plate || shown.has(plate)) return;
    shown.add(plate);

    const choices = entries.filter(({ id }) => id !== previous);
    const item = choices[Math.floor(Math.random() * choices.length)] ?? entries[0];
    const image = plate.querySelector("img");
    const source = plate.querySelector("[data-archive-credit]");
    image.alt = item.alt;
    image.width = item.width;
    image.height = item.height;
    image.src = "images/archive/" + item.id + ".jpg";
    source.href = "image-sources.html#" + item.id;
    source.setAttribute("aria-label", "Image source for " + item.title);

    previous = item.id;
    try {
      sessionStorage.setItem(storageKey, previous);
    } catch {
      // Keep the in-memory choice when storage is unavailable.
    }
  }

  window.archiveImages = entries;
  window.initializeArchivePlate = showImage;
  showImage(document);
})();
