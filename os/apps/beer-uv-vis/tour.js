/* A note can include several examples per chapter. Mark select options with
   data-tour to make the player visit them using the same controls as the reader. */
"use strict";

function startTour() {
  const main = document.querySelector("main");
  const chapters = [...main.querySelectorAll("section")];
  const footer = document.querySelector("footer");
  footer.innerHTML = `
    <div class="progress"></div>
    <div class="player">
      <button id="play" title="Play or pause the tour (D)"></button>
      <button id="loop" aria-pressed="false" title="Repeat the tour (L)">
        <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10V7a2 2 0 0 1 2-2h11m-3-3 3 3-3 3m4 2v3a2 2 0 0 1-2 2H4m3 3-3-3 3-3" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>Loop
      </button>
    </div>
    <nav aria-label="Chapters">${chapters.map((s, i) =>
      `<button><span>0${i + 1}</span> ${s.dataset.label}</button>`).join("")}
    </nav>
    <div class="arrows">
      <button aria-label="Previous chapter" id="prev">←</button>
      <button aria-label="Next chapter" id="next">→</button>
    </div>
    <span class="sr-only" role="status"></span>`;
  const play = footer.querySelector("#play");
  const loop = footer.querySelector("#loop");
  const tabs = [...footer.querySelectorAll("nav button")];
  const progress = footer.querySelector(".progress");
  const steps = chapters.flatMap((chapter, index) => {
    const examples = [...chapter.querySelectorAll("option[data-tour]")];
    return examples.length ? examples.map(option => ({ index, option })) : [{ index }];
  });
  let active = 0, step = 0, timer, scrollTimer, playing = false, looping = false;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  function show(index) {
    chapters[active].dispatchEvent(new Event("leavestudy"));
    active = (index + chapters.length) % chapters.length;
    chapters.forEach((s, i) => {
      s.hidden = i !== active;
      if (i === active) tabs[i].setAttribute("aria-current", "step");
      else tabs[i].removeAttribute("aria-current");
    });
    main.scrollTo({ top: 0, behavior: "instant" });
    footer.querySelector('[role="status"]').textContent = chapters[active].dataset.label;
  }

  function clearStep() {
    clearTimeout(timer);
    clearTimeout(scrollTimer);
    progress.style.animation = "none";
    // Cancel a pending automatic smooth scroll when the reader takes over.
    main.scrollTo({ top: main.scrollTop, behavior: "instant" });
  }

  function pause() {
    clearStep();
    chapters[active].dispatchEvent(new Event("pausestudy"));
    playing = looping = false;
    play.innerHTML = '<span aria-hidden="true">▶</span> Tour';
    loop.setAttribute("aria-pressed", "false");
  }

  function visit() {
    clearStep();
    const { index, option } = steps[step];
    show(index);
    if (option) {
      option.selected = true;
      option.parentElement.dispatchEvent(new Event("change"));
    }
    // In a short reader or on a phone, give the figures their own reading time.
    const overflow = main.scrollHeight - main.clientHeight;
    const duration = (index === 0 ? 8500 : 12500) + (overflow > 5 ? 6000 : 0);
    chapters[index].dispatchEvent(new CustomEvent("tourstep", { detail: { duration } }));
    if (overflow > 5) {
      const pages = Math.ceil(overflow / Math.max(1, main.clientHeight * 0.82));
      let page = 0;
      const scroll = () => {
        page++;
        main.scrollTo({ top: overflow * page / pages, behavior: motion.matches ? "instant" : "smooth" });
        if (page < pages) scrollTimer = setTimeout(scroll, duration / (pages + 1));
      };
      scrollTimer = setTimeout(scroll, duration / (pages + 1));
    }
    if (!motion.matches) {
      void progress.offsetWidth;
      progress.style.animation = `advance ${duration}ms linear forwards`;
    }
    timer = setTimeout(() => {
      if (++step === steps.length) {
        if (!looping) return pause();
        step = 0;
      }
      visit();
    }, duration);
  }

  function start(repeat) {
    looping = repeat;
    playing = true;
    play.innerHTML = '<span aria-hidden="true">Ⅱ</span> Pause';
    loop.setAttribute("aria-pressed", String(repeat));
    step = steps.findIndex(s => s.index === active);
    visit();
  }

  function jump(index) {
    pause();
    show(index);
  }
  play.onclick = () => playing ? pause() : start(false);
  loop.onclick = () => looping ? pause() : start(true);
  tabs.forEach((tab, i) => { tab.onclick = () => jump(i); });
  footer.querySelector("#prev").onclick = () => jump(active - 1);
  footer.querySelector("#next").onclick = () => jump(active + 1);
  main.querySelector(".enter").onclick = () => {
    jump(1);
    tabs[1].focus({ preventScroll: true });
  };
  for (const event of ["pointerdown", "wheel", "input", "focusin"]) {
    main.addEventListener(event, () => { if (playing) pause(); }, { passive: true });
  }
  document.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.key === "Escape") return pause();
    if (event.target.closest("select, input, textarea, canvas")) return;
    if ([" ", "PageDown", "PageUp", "Home", "End", "ArrowUp", "ArrowDown"].includes(event.key) && playing) pause();
    if (event.key.toLowerCase() === "d") play.click();
    if (event.key.toLowerCase() === "l") loop.click();
    if (event.key === "ArrowRight") jump(active + 1);
    if (event.key === "ArrowLeft") jump(active - 1);
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  // A hidden iframe in the Library or a minimized KogasonOS window is still loaded.
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) pause();
  }).observe(main);
  pause();
  show(0);
  mountSpecimen(main.querySelector(".dial"));
}
