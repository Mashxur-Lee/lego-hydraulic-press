/* Starts the deck: formulas, gain strips, the drawings and their controls, then Reveal. */
(() => {
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // ── Formulas ──
  renderMathInElement(document.querySelector(".slides"), {
    delimiters: [
      { left: "\\[", right: "\\]", display: true },
      { left: "\\(", right: "\\)", display: false },
    ],
    fleqn: true,
    throwOnError: false,
  });

  // ── Gain strips: <ol class="gain-strip" data-stages="2"> colours the first two bricks ──
  const STAGES = [
    { name: "reducer", label: "×3", gain: 3 },
    { name: "worm", label: "×36", gain: 36 },
    { name: "rack", label: "×3", gain: 3 },
    { name: "fluid", label: "×5.84", gain: PRESS.hydraulic },
  ];
  for (const strip of $$(".gain-strip")) {
    const reached = Number(strip.dataset.stages);
    STAGES.forEach((stage, i) => {
      const li = document.createElement("li");
      li.className = `brick ${stage.name}${i < reached ? "" : " is-later"}`;
      li.textContent = stage.label;
      strip.append(li);
    });
    const total = STAGES.slice(0, reached).reduce((product, stage) => product * stage.gain, 1);
    const li = document.createElement("li");
    li.className = "gain-total";
    li.textContent = `= ×${Math.round(total).toLocaleString("en-US")}${reached < STAGES.length ? " so far" : ""}`;
    strip.append(li);
    strip.setAttribute("aria-label", `Force gain so far: times ${Math.round(total)}`);
  }

  // ── After a click the arrow keys must go back to turning slides ──
  const letGo = (el) => el.addEventListener("pointerup", () => setTimeout(() => el.blur(), 0));
  const keepKeys = (el) => el.addEventListener("keydown", (e) => [" ", "Enter"].includes(e.key) && e.stopPropagation());

  // ── The machine on the first and last slides: presses and lets go, slowly, while its slide is up ──
  const PERIOD = 26000; // ms for one press and one return
  const idle = $$(".machine[data-idle]").map((host) => ({ host, machine: drawMachine(host) }));
  const idleTurns = (ms) => {
    const t = (ms % PERIOD) / PERIOD;
    const there = t < 0.5 ? t * 2 : 2 - t * 2;
    const eased = Math.min(Math.max((there - 0.06) / 0.88, 0), 1);
    return eased * PRESS.maxTurns;
  };
  const tickIdle = (now) => {
    const current = idle.find(({ host }) => host.closest("section").classList.contains("present"));
    if (current) current.machine.set(idleTurns(now));
    requestAnimationFrame(tickIdle);
  };
  requestAnimationFrame(tickIdle);

  // ── The machine with S1 and S2 ──
  const demo = document.querySelector("#press-demo");
  if (demo) {
    const machine = drawMachine(demo.querySelector(".machine"));
    const out = (name) => demo.querySelector(`[data-out="${name}"]`);
    const SPEED = 12; // motor turns per second on the slide
    let turns = 0;
    let direction = 0;
    let last = 0;

    const show = () => {
      const rack = turns * PRESS.rackPerTurn;
      machine.set(turns);
      out("turns").textContent = turns.toFixed(1);
      out("rack").textContent = `${rack.toFixed(1)} mm`;
      out("press").textContent = `${(rack / PRESS.hydraulic).toFixed(2)} mm`;
    };
    const step = (now) => {
      if (!direction) return;
      turns = Math.min(Math.max(turns + (direction * SPEED * Math.min(now - last, 100)) / 1000, 0), PRESS.maxTurns);
      last = now;
      show();
      requestAnimationFrame(step);
    };
    const run = (next, button) => {
      const wasIdle = direction === 0;
      direction = next;
      $$(".push", demo).forEach((b) => b.classList.toggle("is-down", b === button));
      if (next && wasIdle) {
        last = performance.now();
        requestAnimationFrame(step);
      }
    };
    for (const button of $$(".push", demo)) {
      const way = Number(button.dataset.direction);
      button.addEventListener("pointerdown", () => run(way, button));
      button.addEventListener("keydown", (e) => [" ", "Enter"].includes(e.key) && !e.repeat && run(way, button));
      button.addEventListener("keyup", () => run(0));
      button.addEventListener("blur", () => run(0));
      button.addEventListener("contextmenu", (e) => e.preventDefault());
      keepKeys(button);
      letGo(button);
    }
    addEventListener("pointerup", () => run(0));
    addEventListener("pointercancel", () => run(0));
    show();
  }

  // ── The H-bridge: which way the current goes ──
  const bridge = document.querySelector("#bridge");
  if (bridge) {
    const choose = (which) => {
      $$(".current-path", bridge).forEach((path) => path.toggleAttribute("hidden", path.dataset.path !== which));
      $$(".bridge-table tr", bridge).forEach((row) => row.classList.toggle("is-on", row.dataset.path === which));
      $$(".push", bridge).forEach((b) => {
        b.classList.toggle("is-down", b.dataset.path === which);
        b.setAttribute("aria-pressed", String(b.dataset.path === which));
      });
    };
    for (const button of $$(".push", bridge)) {
      button.addEventListener("click", () => choose(button.dataset.path));
      keepKeys(button);
      letGo(button);
    }
    choose("s1");
  }

  // ── The syringes ──
  $$(".syringes").forEach((host) => {
    const syringes = drawSyringes(host, { forces: host.dataset.forces !== "off" });
    syringes.set(Number(host.dataset.ml || 0));
    const slider = host.dataset.slider && document.querySelector(host.dataset.slider);
    if (!slider) return;
    const out = (name) => slider.closest("section").querySelector(`[data-out="${name}"]`);
    const show = () => {
      const ml = Number(slider.value);
      syringes.set(ml);
      out("ml").textContent = `${ml.toFixed(1)} ml`;
      out("x1").textContent = `${((ml * 1000) / PRESS.a1).toFixed(1)} mm`;
      out("x2").textContent = `${((ml * 1000) / PRESS.a2).toFixed(1)} mm`;
    };
    slider.addEventListener("input", show);
    letGo(slider);
    show();
  });

  // ── Photos open larger when clicked ──
  const dialog = document.querySelector(".photo-dialog");
  const large = dialog.querySelector("img");
  for (const img of $$(".slides img")) {
    img.classList.add("can-enlarge");
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.title = "Click to enlarge";
    const open = () => {
      large.src = img.src;
      large.alt = img.alt;
      dialog.showModal();
    };
    img.addEventListener("click", open);
    img.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      e.stopPropagation();
      open();
    });
  }
  dialog.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => document.activeElement?.blur());
  // a key pressed over a photo belongs to the photo, not to the slides behind it
  dialog.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (["ArrowRight", "ArrowLeft", " ", "Enter"].includes(e.key)) {
      e.preventDefault();
      dialog.close();
    }
  });

  // ── Reveal ──
  const upright = matchMedia("(max-aspect-ratio: 4/5)");
  const size = () => (upright.matches ? { width: 560, height: 1150, margin: 0.05 } : { width: 1100, height: 700, margin: 0.07 });
  const mark = () => document.documentElement.classList.toggle("is-portrait", upright.matches);
  mark();

  Reveal.initialize({
    ...size(),
    center: true,
    hash: true,
    transition: "slide",
    transitionSpeed: "default",
    backgroundTransition: "fade",
    controls: true,
    controlsLayout: "bottom-right",
    controlsBackArrows: "faded",
    controlsTutorial: false,
    progress: true,
    slideNumber: "c/t",
    plugins: [RevealNotes],
  });

  upright.addEventListener("change", () => {
    mark();
    Reveal.configure(size());
  });
  document.fonts.ready.then(() => Reveal.layout());
})();
