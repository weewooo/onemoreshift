// One More Shift — small page behaviours. No dependencies.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Top bar turns solid after the hero starts scrolling away.
  const bar = document.querySelector(".bar");
  const onScroll = () => bar.classList.toggle("is-solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const box = document.querySelector("#lightbox");
  const shots = [...document.querySelectorAll(".shot, .monitor__screen")];
  const controls = box.querySelector(".gallery-controls");
  const wait = box.querySelector(".lightbox__wait");
  box.querySelector("img").onload = () => box.classList.remove("is-loading");
  box.querySelector("img").onerror = () => { wait.textContent = "This picture could not be loaded."; };
  let current = 0;
  function show(index) {
    current = (index + shots.length) % shots.length;
    const link = shots[current];
    const image = box.querySelector("img");
    const small = link.querySelector("img");
    // The small picture from the page stands in until the large one is there.
    image.style.backgroundImage = `url("${small.currentSrc || small.src}")`;
    wait.textContent = "Loading picture…";
    box.classList.add("is-loading");
    image.src = link.href;
    image.alt = small.alt;
    if (image.complete && image.naturalWidth) box.classList.remove("is-loading");
    controls.querySelector("span").textContent = (current + 1) + " / " + shots.length + "   ·   " + image.alt;
  }
  shots.forEach((link, index) => link.onclick = event => {
    if (!box.showModal || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    show(index);
    box.showModal();
  });
  controls.firstElementChild.onclick = () => show(current - 1);
  controls.lastElementChild.onclick = () => show(current + 1);
  box.onkeydown = e => {
    if (e.key === "ArrowLeft") show(current - 1);
    if (e.key === "ArrowRight") show(current + 1);
  };
  box.onclick = e => { if (e.target === box) box.close(); };

  const recipe = document.querySelector("#recipe");
  const skills = [...document.querySelectorAll(".ticker button")];
  function choose(button) {
    skills.forEach(b => b.setAttribute("aria-pressed", b === button));
    recipe.querySelector("h3").textContent = button.textContent;
    recipe.querySelector("strong").textContent = button.dataset.points + " base points";
    recipe.querySelector("ol").replaceChildren(...button.dataset.steps.split("|").map(step => {
      const item = document.createElement("li");
      item.textContent = step;
      return item;
    }));
  }
  skills.forEach(button => button.onclick = () => {
    choose(button);
    if (recipe.getBoundingClientRect().bottom > innerHeight)
      recipe.scrollIntoView({block:"nearest", behavior:reduce ? "instant" : "smooth"});
  });
  choose(skills[0]);

  const gauge = document.querySelector(".timer i");
  const combo = document.querySelector("#combo");
  const state = document.querySelector("#combo-state");
  let value = 1, start = 0, frame;
  function multiplier(elapsed) {
    return 1 + (value - 1) * Math.max(0, Math.min(1, (4.8 - elapsed) / .8));
  }
  function update() {
    const elapsed = (performance.now() - start) / 1000;
    const left = value === 1 ? 0 : Math.max(0, 4 - elapsed);
    const shown = multiplier(elapsed);
    gauge.style.transform = "scaleX(" + left / 4 + ")";
    combo.textContent = document.querySelector("#mult-val").textContent = "×" + shown.toFixed(1);
    document.querySelector("#mult-bar").style.width = ((shown - 1) / 7 * 100) + "%";
    if (elapsed < 4.8 && value > 1) {
      state.textContent = left ? left.toFixed(1) + " s left to keep the chain" : "Chain draining";
      frame = requestAnimationFrame(update);
    } else state.textContent = "Score a skillshot to start.";
  }
  function score(increment) {
    cancelAnimationFrame(frame);
    value = increment ? Math.min(8, multiplier((performance.now() - start) / 1000) + increment) : 1;
    start = performance.now();
    update();
  }
  document.querySelector("#award").onclick = () => score(.1);
  document.querySelector("#hall").onclick = () => score(.5);
  document.querySelector("#clear").onclick = () => score(0);
  update();

  // ----- Copy hash -----
  document.querySelectorAll("[data-copy]").forEach((b) => {
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied"; }
      catch { b.textContent = "Select it"; }
      setTimeout(() => (b.textContent = "Copy"), 1600);
    });
  });
})();

const menu = document.querySelector(".menu");
const compact = matchMedia("(max-width: 1100px)");
function layoutMenu() {
  menu.hidden = !compact.matches;
  menu.setAttribute("aria-expanded", "false");
}
compact.addEventListener("change", layoutMenu);
layoutMenu();
const collapse = () => menu.setAttribute("aria-expanded", "false");
menu.addEventListener("click", () => menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", e => { if (!menu.contains(e.target)) collapse(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    collapse();
    menu.focus();
  }
});

const trailer = document.querySelector(".trailer");
const film = trailer.querySelector("video");
if (matchMedia("(max-width: 760px)").matches || navigator.connection?.saveData) {
  film.src = "assets/video/trailer-720p.mp4";
}
document.querySelector("#watch").addEventListener("click", e => {
  if (!trailer.showModal || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  trailer.showModal();
  film.play().catch(() => { /* Native controls remain available. */ });
});
trailer.addEventListener("close", () => film.pause());
trailer.addEventListener("click", e => { if (e.target === trailer) trailer.close(); });

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll(".hero__image, .clip video").forEach(video => {
  const button = video.parentElement.querySelector(".motion");
  const label = video.dataset.src ? "clip" : "background video";
  let enabled = !still && !navigator.connection?.saveData, visible = !video.dataset.src, refused = false;
  video.muted = true;
  const source = video.dataset.src || (innerWidth <= 760 ? "assets/video/hero-mobile.mp4" : "assets/video/hero.mp4");
  function sync() {
    if (enabled && visible && !document.querySelector("dialog[open]") && !document.hidden) {
      if (!video.src && (video.dataset.src || still)) video.src = source;
      video.play().catch(e => { refused = e.name === "NotAllowedError"; state(); });
    } else video.pause();
    state();
  }
  // "Play" appears only if the browser refuses autoplay, motion is reduced or the visitor paused the clip.
  function state() {
    if (!video.paused) refused = false;
    button.hidden = video.paused && enabled && !refused;
    button.textContent = video.paused ? "▶ Play" : "Ⅱ";
    button.setAttribute("aria-label", (video.paused ? "Play " : "Pause ") + label);
  }
  sync();
  button.onclick = () => { enabled = video.paused; sync(); };
  video.onplay = video.onpause = state;
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(video);
  document.addEventListener("visibilitychange", sync);
  document.querySelectorAll("dialog").forEach(d => new MutationObserver(sync).observe(d, {attributes:true, attributeFilter:["open"]}));
});

// The installer only runs on Windows. Phones and tablets never get the .exe link, only this page's address for the PC.
if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) {
  const link = "https://onemoreshift.relicstech.site/";
  document.querySelectorAll(".phone-note").forEach(note => { note.hidden = false; });
  document.querySelectorAll("[data-installer]").forEach(button => {
    const label = button.firstChild, meta = button.querySelector(".btn__meta");
    button.removeAttribute("data-installer"); // release.js no longer puts the download back
    button.href = link;
    label.textContent = "Copy link for your PC ";
    meta.removeAttribute("data-version");
    meta.textContent = "Windows only";
    button.addEventListener("click", async e => {
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(link);
        label.textContent = "Link copied ";
        setTimeout(() => { label.textContent = "Copy link for your PC "; }, 2400);
      } catch { prompt("Open this link on your PC", link); }
    });
  });
}
