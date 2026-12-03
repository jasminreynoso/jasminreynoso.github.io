(() => {
  const maxTreats = 10;
  const integer = (value, maximum) => Number.isSafeInteger(value)
    ? Math.max(0, Math.min(value, maximum))
    : 0;

  function createBehavior({ saved = {}, now = Date.now, random = Math.random } = {}) {
    const counters = {
      pets: integer(saved.pets, Number.MAX_SAFE_INTEGER),
      treats: integer(saved.treats, Number.MAX_SAFE_INTEGER),
      sinceCleanup: integer(saved.sinceCleanup, maxTreats),
      secret: saved.secret === true,
    };
    let stage = counters.sinceCleanup >= maxTreats ? "mess" : "ready";
    let lastActivity = now();
    let lastPet = -Infinity;
    let heat = 0;
    let streak = 0;
    let asleep = false;
    let annoyedUntil = 0;
    const pick = (items) => items[Math.floor(random() * items.length)];

    function wake() {
      lastActivity = now();
      const wasAsleep = asleep;
      asleep = false;
      return wasAsleep;
    }

    function pet() {
      if (stage !== "ready") return;
      const wasAsleep = wake();
      const gap = lastActivity - lastPet;
      lastPet = lastActivity;
      streak = gap > 1900 ? 1 : streak + 1;
      heat = Math.min(14, Math.max(0, heat - gap / 400) + 1);
      counters.pets = Math.min(Number.MAX_SAFE_INTEGER, counters.pets + 1);

      const foundSecret = !counters.secret && counters.pets >= 3;
      if (foundSecret) counters.secret = true;
      if (wasAsleep) return { pose: "stretch", text: "oh" };
      if (foundSecret) return { pose: "glance", text: "there's something behind you" };

      if (heat >= 7 || now() < annoyedUntil) {
        annoyedUntil = now() + 1050;
        if (heat >= 9 && random() < 0.42) return { pose: "swat", text: "he has had enough" };
        return pick([{ pose: "fluff", text: "he has had enough" }, { pose: "annoyed", text: "don't touch that" }]);
      }
      if (streak >= 4) {
        return pick([{ pose: "purr", text: "prrrrrrrrr" }, { pose: "slow", text: "prrr" }, { pose: "purr", text: "again?" }]);
      }
      if (streak >= 2) return { pose: "slow", text: "prrrrrrrrr" };
      return pick([{ pose: "ear", text: "he doesn't know you" }, { pose: "dilate", text: "he's looking at you" }, { pose: "glance", text: "sid" }]);
    }

    function touchTail() {
      if (stage !== "ready") return;
      wake();
      annoyedUntil = now() + 450;
      return pick([{ pose: "fluff", text: "don't touch that" }, { pose: "annoyed", text: "don't touch that" }]);
    }

    function treat() {
      if (stage !== "ready") return;
      wake();
      stage = "eating";
      counters.treats = Math.min(Number.MAX_SAFE_INTEGER, counters.treats + 1);
      counters.sinceCleanup++;
      return { pose: "eat", text: "sid has a treat" };
    }

    function finishTreat() {
      if (stage !== "eating") return;
      stage = counters.sinceCleanup >= maxTreats ? "mess" : "ready";
      return stage === "mess" ? { pose: "vomit", text: "oh god" } :
        { pose: "lick", text: counters.sinceCleanup > 7 ? "again?" : pick(["good", "gone", "again?"]) };
    }

    function clean() {
      if (stage !== "mess") return;
      wake();
      stage = "ready";
      counters.sinceCleanup = 0;
      heat = 0;
      streak = 0;
      annoyedUntil = 0;
      return { pose: "lick", text: pick(["sid has learned nothing", "again?"]) };
    }

    function ambient() {
      if (stage !== "ready") return;
      if (now() - lastActivity >= 28000) {
        const text = asleep ? "" : "asleep";
        asleep = true;
        return { pose: "sleep", text };
      }
      const chance = random();
      if (chance < 0.025) return { pose: "box", text: "box" };
      if (chance < 0.055) return { pose: "peek", text: "?" };
      if (chance < 0.16) return { pose: "stretch" };
      if (chance < 0.43) return { pose: "tail" };
      if (chance < 0.58) return { pose: "ear" };
      return { pose: "blink" };
    }

    return {
      get stage() { return stage; },
      get asleep() { return asleep; },
      get secret() { return counters.secret; },
      get rest() { return stage === "mess" ? "sick" : asleep ? "sleep-a" : "idle"; },
      save: () => ({ ...counters }),
      pet, touchTail, treat, finishTreat, clean, ambient,
    };
  }

  window.createSidBehavior = createBehavior;
})();
