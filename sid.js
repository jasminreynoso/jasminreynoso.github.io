(() => {
  const sequences = {
    blink: ["half:90", "closed:115", "half:110"],
    slow: ["half:160", "closed:440", "half:160"],
    dilate: ["dilated:780", "narrow:140"],
    glance: ["look-left:270", "look-right:420", "idle:220"],
    ear: ["ear-left:100", "idle:130", "ear-right:160", "idle:210"],
    tail: ["tail-up:260", "tail-twitch:150", "tail-up:260"],
    purr: ["purr-low:150", "purr-high:155", "purr-low:190", "purr-high:155", "closed:520"],
    annoyed: ["airplane:220", "annoyed:510", "tail-twitch:135", "annoyed:450"],
    fluff: ["airplane:115", "fluffed:220", "annoyed:160", "fluffed:430"],
    swat: ["airplane:100", "swat-up:130", "swat-out:160", "fluffed:530", "annoyed:290"],
    eat: ["mouth-open:220", "bite:150", "chew-left:165", "chew-right:165", "chew-left:165", "chew-right:170"],
    lick: ["lick:370", "idle:300"],
    vomit: ["queasy:370", "gag:470", "spit:360", "sick:520"],
    sleep: ["sleep-a:780", "sleep-b:660", "sleep-a:800"],
    stretch: ["stretch-a:330", "stretch-b:420", "tail-up:360"],
    box: ["peek:360", "box:1200", "peek:300"],
    peek: ["peek:700", "dilated:300"],
    "look-left": ["look-left:700"],
    "look-right": ["look-right:700"],
    "look-wide": ["dilated:550"],
  };
  const reducedFrames = {
    blink: "half", slow: "closed", dilate: "dilated", glance: "look-right", ear: "ear-right",
    tail: "tail-up", purr: "closed", annoyed: "annoyed", fluff: "fluffed", swat: "fluffed",
    eat: "bite", lick: "lick", vomit: "sick", sleep: "sleep-a", stretch: "stretch-b",
    box: "box", peek: "peek", "look-left": "look-left", "look-right": "look-right", "look-wide": "dilated",
  };
  const storageKey = "jasmin-online:sid-v1";
  const frameData = window.SidFrames;
  let unmount;

  function setSprite(sprite, name) {
    const index = frameData.positions[name];
    sprite.style.setProperty("--sid-column", index % frameData.columns);
    sprite.style.setProperty("--sid-row", Math.floor(index / frameData.columns));
  }

  function mount(stage) {
    const listeners = new AbortController();
    const listen = (target, name, handler) => target.addEventListener(name, handler, { signal: listeners.signal });
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const cat = stage.querySelector("[data-sid-cat]");
    const sprite = cat.querySelector("[data-sid-sprite]");
    const treat = stage.querySelector("[data-sid-feed]");
    const treatIcon = treat.querySelector("[data-sid-sprite]");
    const ghost = stage.querySelector("[data-sid-drag]");
    const mess = stage.querySelector("[data-sid-mess]");
    const cleanup = stage.querySelector("[data-sid-clean]");
    const status = stage.querySelector("[data-sid-status]");
    const secret = stage.querySelector("[data-sid-secret]");
    let saved = {};
    let frameTimer;
    let idleTimer;
    let episode;
    let petPointer;
    let treatPointer;
    let suppressPetClick = false;
    let suppressTreatClick = false;
    let lastLook = 0;

    try {
      saved = JSON.parse(localStorage.getItem(storageKey)) ?? {};
    } catch {
      // Sid still works when storage is disabled.
    }
    const behavior = window.createSidBehavior({ saved });

    function save() {
      try {
        localStorage.setItem(storageKey, JSON.stringify(behavior.save()));
      } catch {
        // Keep the current visit interactive even without storage.
      }
    }

    function paint(frame) {
      setSprite(sprite, frame);
      cat.dataset.frame = frame;
    }

    function say(text) {
      if (text && text !== status.textContent) status.textContent = text;
    }

    function syncControls() {
      const makingMess = episode === "vomit";
      const needsCleaning = behavior.stage === "mess";
      treat.setAttribute("aria-disabled", String(behavior.stage !== "ready"));
      mess.hidden = !needsCleaning || makingMess;
      cleanup.hidden = !needsCleaning || makingMess;
      secret.hidden = !behavior.secret;
      stage.dataset.sidState = behavior.stage;
    }

    function play(name, finish) {
      if (episode === name && !finish) return;
      clearTimeout(frameTimer);
      const series = sequences[name].map(entry => {
        const [frame, duration] = entry.split(":");
        return [frame, Number(duration)];
      });
      const reduced = motion.matches;
      const steps = reduced ? [[reducedFrames[name], series.reduce((sum, [, ms]) => sum + ms, 0)]] : series;
      episode = name;
      stage.dataset.sidPose = name;

      function next(index) {
        if (index === steps.length) {
          episode = undefined;
          delete stage.dataset.sidPose;
          paint(behavior.rest);
          if (finish) finish();
          else syncControls();
          return;
        }
        const [frame, ms] = steps[index];
        paint(frame);
        frameTimer = setTimeout(() => next(index + 1), ms);
      }

      next(0);
    }

    function planIdle(delay = 2700 + Math.random() * 3600) {
      clearTimeout(idleTimer);
      if (!document.hidden && behavior.stage === "ready") idleTimer = setTimeout(ambient, delay);
    }

    function ambient() {
      if (!episode && !petPointer && !treatPointer) {
        const action = behavior.ambient();
        if (action) {
          if (!motion.matches) run(action);
          else if (action.pose === "sleep") {
            say(action.text);
            paint(behavior.rest);
          }
        }
      }
      planIdle();
    }

    function run(action) {
      if (!action) return;
      say(action.text);
      play(action.pose);
      syncControls();
    }

    function pet(tail = false) {
      const action = tail ? behavior.touchTail() : behavior.pet();
      if (!action) return;
      save();
      run(action);
      planIdle();
    }

    function feed() {
      const action = behavior.treat();
      if (!action) return;
      save();
      say(action.text);
      play(action.pose, () => {
        const ending = behavior.finishTreat();
        run(ending);
        planIdle();
      });
      syncControls();
      planIdle();
    }

    function clean(event) {
      if (cleanup.hidden) return;
      const action = behavior.clean();
      if (!action) return;
      save();
      run(action);
      if (document.activeElement === event.currentTarget || document.activeElement === document.body) {
        treat.focus({ preventScroll: true });
      }
      planIdle();
    }

    function position(event) {
      const rect = sprite.getBoundingClientRect();
      return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
    }

    function isMouth(event) {
      const { x, y } = position(event);
      return x >= 0.2 && x <= 0.76 && y >= 0.24 && y <= 0.69;
    }

    listen(cat, "click", event => {
      if (event.detail && suppressPetClick) return;
      const { x, y } = position(event);
      const tail = event.detail > 0 && x > 0.7 && x < 1.02 && y >= 0.54 && y <= 0.89;
      pet(tail);
    });
    listen(cat, "pointerdown", event => {
      if (event.button !== 0 || petPointer) return;
      suppressPetClick = false;
      petPointer = { id: event.pointerId, x: event.clientX, y: event.clientY, last: -Infinity, moved: false };
      cat.setPointerCapture(event.pointerId);
    });
    listen(cat, "pointermove", event => {
      if (petPointer?.id !== event.pointerId) return;
      const distance = Math.hypot(event.clientX - petPointer.x, event.clientY - petPointer.y);
      if (distance < 6) return;
      petPointer.moved = true;
      const { x, y } = position(event);
      if (event.timeStamp - petPointer.last < 95 || x < 0.08 || x > 0.84 || y < 0.09 || y > 0.92) return;
      petPointer.x = event.clientX;
      petPointer.y = event.clientY;
      petPointer.last = event.timeStamp;
      pet();
    });
    function releasePet(event) {
      if (petPointer?.id !== event.pointerId) return;
      suppressPetClick = petPointer.moved;
      petPointer = undefined;
    }
    listen(cat, "pointerup", releasePet);
    listen(cat, "pointercancel", releasePet);
    listen(cat, "lostpointercapture", releasePet);

    listen(treat, "click", event => {
      if (event.detail && suppressTreatClick) return;
      feed();
    });
    listen(treat, "pointerdown", event => {
      if (event.button !== 0 || treatPointer || behavior.stage !== "ready") return;
      suppressTreatClick = false;
      treatPointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, hovering: false };
      treat.setPointerCapture(event.pointerId);
    });
    listen(treat, "pointermove", event => {
      if (treatPointer?.id !== event.pointerId || behavior.stage !== "ready") return;
      if (!treatPointer.moved && Math.hypot(event.clientX - treatPointer.x, event.clientY - treatPointer.y) < 7) return;
      treatPointer.moved = true;
      ghost.style.left = event.clientX + "px";
      ghost.style.top = event.clientY + "px";
      ghost.hidden = false;
      const nearMouth = isMouth(event);
      if (nearMouth === treatPointer.hovering) return;
      treatPointer.hovering = nearMouth;
      clearTimeout(frameTimer);
      episode = undefined;
      delete stage.dataset.sidPose;
      paint(nearMouth ? "mouth-open" : behavior.rest);
    });
    function releaseTreat(event) {
      if (treatPointer?.id !== event.pointerId) return;
      const moved = treatPointer.moved;
      treatPointer = undefined;
      ghost.hidden = true;
      suppressTreatClick = moved;
      if (!moved) return;
      if (event.type === "pointerup" && isMouth(event)) feed();
      else if (behavior.stage === "ready") paint(behavior.rest);
    }
    listen(treat, "pointerup", releaseTreat);
    listen(treat, "pointercancel", releaseTreat);
    listen(treat, "lostpointercapture", releaseTreat);
    listen(mess, "click", clean);
    listen(cleanup, "click", clean);

    listen(document, "pointermove", event => {
      if (motion.matches || episode || behavior.asleep || behavior.stage !== "ready" ||
          petPointer || treatPointer || event.pointerType !== "mouse" || event.timeStamp - lastLook < 420) return;
      const { x, y } = position(event);
      if (x < -1.5 || x > 2.5 || y < -1.5 || y > 2.5) return;
      lastLook = event.timeStamp;
      if (Math.random() > 0.46) return;
      play(x < 0.25 ? "look-left" : x > 0.75 ? "look-right" : "look-wide");
    });
    listen(document, "visibilitychange", () => planIdle(1200));

    stage.style.setProperty("--sid-atlas-columns", frameData.columns);
    stage.style.setProperty("--sid-atlas-rows", frameData.rows);
    setSprite(treatIcon, "treat");
    setSprite(ghost, "treat");
    setSprite(mess.querySelector("[data-sid-sprite]"), "spill");
    paint(behavior.rest);
    stage.classList.add("sid-ready");
    treat.hidden = false;
    cat.disabled = false;
    if (behavior.stage === "mess") say("unfortunate");
    syncControls();
    planIdle(1800);

    return () => {
      listeners.abort();
      clearTimeout(frameTimer);
      clearTimeout(idleTimer);
    };
  }

  window.mountSid = (root) => {
    unmount?.();
    const stage = root.querySelector("[data-sid-toy]");
    unmount = stage && frameData && window.createSidBehavior ? mount(stage) : undefined;
  };
})();
