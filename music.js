(() => {
  "use strict";

  let playlist;
  try {
    const url = new URL(window.musicConfig?.playlistUrl);
    if (url.origin === "https://soundcloud.com" && /^\/[^/]+\/sets\/[^/]+\/?$/.test(url.pathname)) {
      playlist = url.href;
    }
  } catch {
    // Leave the dock available to report a missing configuration.
  }

  const widget = document.createElement("aside");
  widget.className = "music";
  widget.setAttribute("aria-label", "Music");
  widget.innerHTML = `
    <div class="music-header">
      <button class="music-toggle" type="button" aria-expanded="false" aria-controls="music-panel">
        <span class="music-record" aria-hidden="true"></span>
        <span>good sound burgers</span>
        <span class="music-toggle-mark" aria-hidden="true"></span>
      </button>
      <button class="music-quick-play" type="button" aria-label="Play music" hidden>▶</button>
    </div>
    <div class="music-panel" id="music-panel" hidden>
      <p class="music-status" role="status" hidden></p>
      <div class="music-start">
        <button type="button" data-music-action="load">Load SoundCloud</button>
      </div>
      <div class="music-embed" hidden></div>
      <div class="music-controls" hidden>
        <p class="music-track" hidden></p>
        <div class="music-progress">
          <progress aria-label="Track progress" max="1" value="0"></progress>
          <span aria-hidden="true">0:00 / 0:00</span>
        </div>
        <div class="music-actions">
          <button type="button" data-music-action="previous" aria-label="Previous track">Prev</button>
          <button type="button" data-music-action="play">Play</button>
          <button type="button" data-music-action="next" aria-label="Next track">Next</button>
          <button type="button" data-music-action="mute">Mute</button>
        </div>
        <label class="music-volume">Volume
          <input type="range" min="0" max="100" value="50">
        </label>
      </div>
      <a class="music-external" target="_blank" rel="noopener noreferrer" hidden>Open playlist on SoundCloud</a>
    </div>`;
  document.body.append(widget);
  document.body.classList.add("has-music");
  new ResizeObserver(() => {
    document.documentElement.style.setProperty("--dock-height", widget.offsetHeight + "px");
  }).observe(widget);

  const query = (selector) => widget.querySelector(selector);
  const toggle = query(".music-toggle");
  const quickPlay = query(".music-quick-play");
  const panel = query(".music-panel");
  const status = query(".music-status");
  const start = query(".music-start");
  const load = start.querySelector("button");
  const embed = query(".music-embed");
  const controls = query(".music-controls");
  const track = query(".music-track");
  const progress = query("progress");
  const time = query(".music-progress span");
  const volume = query("input");
  const external = query(".music-external");
  const play = query('[data-music-action="play"]');
  const mute = query('[data-music-action="mute"]');

  const preferenceKey = "good-sound-burgers:preferences";
  const resumeKey = `good-sound-burgers:soundcloud:${playlist}`;
  const randomTrackKey = resumeKey + ":last-random-start";
  const preferences = readStorage("localStorage", preferenceKey) ?? {};
  const resume = readStorage("sessionStorage", resumeKey);
  let resumePosition = Number.isFinite(resume?.position) && resume.position > 0 ? resume.position : 0;
  let lastRandomTrack = readStorage("localStorage", randomTrackKey);
  let savedVolume = Number.isFinite(preferences.volume) ? Math.min(100, Math.max(0, preferences.volume)) : 50;
  let muted = preferences.muted === true;
  let player;
  let ready = false;
  let playing = false;
  let loading = false;
  let playOnReady = false;
  let pickingTrack = false;
  let randomStartTimer;
  let index = 0;
  let duration = 0;
  let lastSaved = 0;
  let events;

  if (playlist) {
    external.href = playlist;
    external.hidden = false;
  } else {
    start.hidden = true;
    say("No SoundCloud playlist has been set up yet.");
  }

  function readStorage(storage, key) {
    try {
      return JSON.parse(window[storage].getItem(key));
    } catch {
      return null;
    }
  }

  function saveStorage(storage, key, value) {
    try {
      window[storage].setItem(key, JSON.stringify(value));
    } catch {
      // Keep the current session usable without storage.
    }
  }

  function say(message = "") {
    status.textContent = message;
    status.hidden = !message;
  }

  function formatTime(milliseconds) {
    const seconds = Math.max(0, Math.floor(milliseconds / 1000));
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function paintProgress(position = 0) {
    progress.max = duration || 1;
    progress.value = position;
    time.textContent = `${formatTime(position)} / ${formatTime(duration)}`;
  }

  function updateTrack() {
    player.getCurrentSound((sound) => {
      track.textContent = sound?.title || "";
      track.hidden = !sound?.title;
      duration = Number(sound?.duration) || 0;
      player.getPosition(paintProgress);
    });
    player.getCurrentSoundIndex((value) => {
      if (Number.isInteger(value) && value >= 0) index = value;
    });
  }

  function applyPreferences() {
    volume.value = savedVolume;
    mute.textContent = muted ? "Unmute" : "Mute";
    player.setVolume(muted ? 0 : savedVolume);
  }

  function setPlaying(value) {
    playing = value;
    play.textContent = value ? "Pause" : "Play";
    quickPlay.textContent = value ? "Ⅱ" : "▶";
    quickPlay.setAttribute("aria-label", value ? "Pause music" : "Play music");
  }

  function pause() {
    finishRandomStart();
    if (ready) player.pause();
  }

  function togglePlayback() {
    if (!ready) return;
    if (playing) pause();
    else player.play();
  }

  function finishRandomStart() {
    clearTimeout(randomStartTimer);
    pickingTrack = false;
  }

  function playRandomTrack() {
    if (playing || pickingTrack || document.hidden) return;
    pickingTrack = true;
    resumePosition = 0;
    randomStartTimer = setTimeout(finishRandomStart, 5000);
    player.getSounds((sounds) => {
      if (!pickingTrack || playing || document.hidden) return;
      const candidates = (Array.isArray(sounds) ? sounds : []).flatMap((sound, trackIndex) =>
        sound && sound.streamable !== false && sound.embeddable_by !== "none" ? [trackIndex] : []
      );
      const attempted = new Set();
      const previous = lastRandomTrack;

      function tryTrack() {
        if (!pickingTrack || playing || document.hidden) return;
        clearTimeout(randomStartTimer);
        const remaining = candidates.filter((candidate) => !attempted.has(candidate));
        if (!remaining.length || attempted.size >= 3) {
          finishRandomStart();
          if (!attempted.size) player.play();
          return;
        }
        const different = remaining.filter((candidate) => candidate !== previous);
        const choices = different.length ? different : remaining;
        const choice = choices[Math.floor(Math.random() * choices.length)];
        attempted.add(choice);
        lastRandomTrack = choice;
        saveStorage("localStorage", randomTrackKey, choice);
        randomStartTimer = setTimeout(tryTrack, 4500);
        player.load(playlist, {
          auto_play: true,
          show_artwork: false,
          start_track: choice,
          callback: () => {
            applyPreferences();
            updateTrack();
          },
        });
      }

      tryTrack();
    });
  }

  function failed() {
    if (player) {
      for (const event of [events.READY, events.PLAY, events.PAUSE, events.FINISH, events.PLAY_PROGRESS, events.ERROR]) {
        player.unbind(event);
      }
      player = undefined;
    }
    embed.replaceChildren();
    embed.hidden = true;
    controls.hidden = true;
    start.hidden = false;
    say("SoundCloud couldn’t load here. Try again or open the playlist on SoundCloud.");
  }

  function loadAPI() {
    if (window.SC?.Widget) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const timeout = setTimeout(fail, 12000);
      function fail() {
        clearTimeout(timeout);
        script.remove();
        reject(new Error("SoundCloud Widget API unavailable"));
      }
      script.src = "https://w.soundcloud.com/player/api.js";
      script.addEventListener("load", () => {
        if (!window.SC?.Widget) return fail();
        clearTimeout(timeout);
        resolve();
      }, { once: true });
      script.addEventListener("error", fail, { once: true });
      document.head.append(script);
    });
  }

  function mount() {
    const url = new URL("https://w.soundcloud.com/player/");
    const resumeIndex = Number.isInteger(resume?.index) && resume.index >= 0 ? resume.index : 0;
    url.search = new URLSearchParams({
      url: playlist,
      auto_play: "false",
      color: "#586647",
      show_artwork: "false",
      start_track: String(resumeIndex),
    });
    const frame = document.createElement("iframe");
    frame.title = "SoundCloud playlist player";
    frame.allow = "autoplay";
    frame.src = url.href;
    const Widget = window.SC.Widget;
    events = Widget.Events;

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("SoundCloud player timed out")), 12000);
      embed.hidden = false;
      embed.replaceChildren(frame);
      player = Widget(frame);
      player.bind(events.READY, () => {
        clearTimeout(timeout);
        if (ready) return;
        ready = true;
        widget.setAttribute("data-music-ready", "");
        quickPlay.hidden = false;
        applyPreferences();
        updateTrack();
        const returnFocus = document.activeElement === load;
        start.hidden = true;
        controls.hidden = false;
        say();
        if (returnFocus) play.focus({ preventScroll: true });
        if (playOnReady) playRandomTrack();
        playOnReady = false;
        resolve();
      });
      player.bind(events.ERROR, () => {
        if (!ready) {
          clearTimeout(timeout);
          reject(new Error("SoundCloud rejected the playlist"));
          return;
        }
        setPlaying(false);
        say("This track couldn’t play here. Try Next or open the playlist on SoundCloud.");
      });
      player.bind(events.PLAY, () => {
        if (document.hidden) {
          pause();
          return;
        }
        finishRandomStart();
        setPlaying(true);
        say();
        updateTrack();
        if (resumePosition) {
          const position = resumePosition;
          resumePosition = 0;
          player.getCurrentSoundIndex((value) => {
            if (value === resumeIndex) player.seekTo(position);
          });
        }
      });
      player.bind(events.PAUSE, () => setPlaying(false));
      player.bind(events.FINISH, () => {
        setPlaying(false);
        saveStorage("sessionStorage", resumeKey, { index, position: 0 });
      });
      player.bind(events.PLAY_PROGRESS, ({ currentPosition }) => {
        if (!Number.isFinite(currentPosition)) return;
        paintProgress(currentPosition);
        if (!playing || Date.now() - lastSaved < 1000) return;
        lastSaved = Date.now();
        saveStorage("sessionStorage", resumeKey, { index, position: currentPosition });
      });
    });
  }

  async function connect() {
    if (!playlist || loading || ready) return;
    loading = true;
    widget.setAttribute("aria-busy", "true");
    load.setAttribute("aria-disabled", "true");
    say("Loading SoundCloud…");
    try {
      await loadAPI();
      if (!panel.hidden || playOnReady) await mount();
      else say();
    } catch {
      if (playOnReady && panel.hidden) toggle.click();
      playOnReady = false;
      failed();
    } finally {
      loading = false;
      widget.removeAttribute("aria-busy");
      load.removeAttribute("aria-disabled");
    }
  }

  toggle.addEventListener("click", () => {
    const opening = panel.hidden;
    if (!opening) toggle.focus();
    panel.hidden = !opening;
    widget.classList.toggle("is-open", opening);
    toggle.setAttribute("aria-expanded", String(opening));
  });

  widget.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) toggle.click();
  });
  load.addEventListener("click", connect);
  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-music-invite]")) return;
    if (!playlist) {
      if (panel.hidden) toggle.click();
      toggle.focus({ preventScroll: true });
      return;
    }
    if (!panel.hidden) toggle.click();
    if (ready) {
      playRandomTrack();
      return;
    }
    playOnReady = true;
    connect();
  });
  quickPlay.addEventListener("click", togglePlayback);
  controls.addEventListener("click", (event) => {
    const action = event.target.closest("button")?.dataset.musicAction;
    if (!ready || !action) return;
    if (action === "mute") {
      muted = !muted;
      applyPreferences();
      saveStorage("localStorage", preferenceKey, { volume: savedVolume, muted });
    }
    if (action === "previous") player.prev();
    if (action === "next") player.next();
    if (action === "play") togglePlayback();
  });
  volume.addEventListener("input", () => {
    savedVolume = Number(volume.value);
    applyPreferences();
    saveStorage("localStorage", preferenceKey, { volume: savedVolume, muted });
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  document.addEventListener("site:clip-open", pause);
  window.addEventListener("pagehide", pause);
})();
