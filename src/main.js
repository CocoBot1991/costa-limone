import { STOPS } from "./data.js";
import { initLemon } from "./lemon.js";
import { initGrotto } from "./grotto.js";
import { initPostcard } from "./postcard.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function initChrome() {
  const header = $("[data-header]");
  const progress = $(".scroll-progress");
  const menu = $("#mobile-menu");
  const toggle = $(".menu-toggle");
  const desktopMq = window.matchMedia("(min-width: 901px)");
  let menuOpen = false;
  let scrollRaf = 0;

  function updateScroll() {
    scrollRaf = 0;
    const y = window.scrollY || window.pageYOffset || 0;
    header?.classList.toggle("is-scrolled", y > 24);
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    progress?.style.setProperty("--progress", (Math.min(1, Math.max(0, y / max))).toFixed(4));
  }

  function requestScrollUpdate() {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(updateScroll);
  }

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate);
  updateScroll();

  if (!menu || !toggle) return;

  function setMenu(open, restoreFocus = true) {
    if (menuOpen === open) return;
    menuOpen = open;
    menu.hidden = !open;
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
    if (open) {
      requestAnimationFrame(() => {
        const first = menu.querySelector("a");
        first?.focus({ preventScroll: true });
      });
    } else if (restoreFocus) {
      toggle.focus({ preventScroll: true });
    }
  }

  toggle.addEventListener("click", () => setMenu(!menuOpen));

  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (link) setMenu(false, false);
  });

  document.addEventListener("keydown", (event) => {
    if (!menuOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setMenu(false);
      return;
    }
    if (event.key !== "Tab") return;

    const items = [toggle, ...$$("a, button", menu)].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const current = items.indexOf(document.activeElement);
    if (event.shiftKey && (current <= 0 || current === -1)) {
      event.preventDefault();
      items[items.length - 1].focus();
    } else if (!event.shiftKey && current === items.length - 1) {
      event.preventDefault();
      items[0].focus();
    }
  });

  desktopMq.addEventListener("change", (event) => {
    if (event.matches && menuOpen) setMenu(false, false);
  });

  window.addEventListener("hashchange", () => {
    if (menuOpen) setMenu(false, false);
  });
}

function initReveal() {
  const items = $$("[data-reveal]");
  if (!items.length) return;

  if (reducedMotion.matches || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-in"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -7% 0px", threshold: 0.08 }
  );

  for (const item of items) {
    item.classList.add("will-reveal");
    observer.observe(item);
  }
}

function initRoute() {
  const route = $("#route");
  if (!route) return;

  const panel = $("#stop-panel");
  const scroller = $("#atlas-scroller");
  const pins = $$(".pin", route);
  const tabs = $$(".stop-tab", route);
  const images = $$("[data-stop-img]", route);
  const copy = $(".stop-copy", route);

  const fields = {
    name: $("#stop-name"),
    it: $("#stop-it"),
    italian: $("#stop-italian"),
    count: $("#stop-count"),
    coord: $("#stop-coord"),
    lede: $("#stop-lede"),
    desc: $("#stop-desc"),
    todo: $("#stop-do"),
    caption: $("#stop-caption")
  };

  const narrowMq = window.matchMedia("(max-width: 900px)");
  let current = 0;

  function ensurePinVisible(index) {
    if (!scroller) return;
    if (!narrowMq.matches || scroller.scrollWidth <= scroller.clientWidth + 1) return;
    const pin = pins[index];
    const stage = scroller.querySelector(".atlas__stage");
    if (!pin || !stage) return;
    const x = (parseFloat(pin.style.getPropertyValue("--x")) / 100) * stage.clientWidth;
    const left = Math.max(0, x - scroller.clientWidth / 2);
    scroller.scrollTo({
      left,
      top: 0,
      behavior: reducedMotion.matches ? "auto" : "smooth"
    });
  }

  function setStop(rawIndex, options = {}) {
    const total = STOPS.length;
    const index = ((rawIndex % total) + total) % total;
    const stop = STOPS[index];
    current = index;

    pins.forEach((pin, i) => pin.setAttribute("aria-pressed", String(i === index)));
    tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", String(i === index)));

    images.forEach((img, i) => {
      const active = i === index;
      img.classList.toggle("is-active", active);
      img.setAttribute("aria-hidden", String(!active));
    });

    if (fields.name) fields.name.textContent = stop.name;
    if (fields.it) fields.it.textContent = stop.it;
    if (fields.italian) fields.italian.textContent = stop.it;
    if (fields.count) fields.count.textContent = "第 " + (index + 1) + " 站 / " + total;
    if (fields.coord) fields.coord.textContent = stop.coord;
    if (fields.lede) fields.lede.textContent = stop.lede;
    if (fields.desc) fields.desc.textContent = stop.desc;
    if (fields.todo) fields.todo.textContent = stop.todo;
    if (fields.caption) fields.caption.textContent = stop.caption;
    panel?.setAttribute("aria-label", "当前站点：" + stop.name + " " + stop.it + "。" + stop.lede);

    if (options.animate !== false && !reducedMotion.matches && copy?.animate) {
      copy.animate(
        [
          { opacity: 0.45, translate: "0 7px" },
          { opacity: 1, translate: "0 0" }
        ],
        { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
      );
    }

    if (options.scroll !== false) ensurePinVisible(index);
  }

  pins.forEach((pin) => {
    pin.addEventListener("click", () => setStop(Number(pin.dataset.stop), { scroll: false }));
  });

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => setStop(Number(tab.dataset.stop)));
  });

  $("#stop-prev")?.addEventListener("click", () => setStop(current - 1));
  $("#stop-next")?.addEventListener("click", () => setStop(current + 1));

  route.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (event.target.closest("input, textarea, select")) return;
    event.preventDefault();
    setStop(current + (event.key === "ArrowRight" ? 1 : -1));
  });

  setStop(0, { animate: false, scroll: false });
}

function initPacking() {
  const form = $("#packing-form");
  if (!form) return;

  const boxes = $$("input[type=checkbox]", form);
  const countEl = $("#packing-count");
  const barEl = $("#packing-bar");
  const statusEl = $("#packing-status");
  const reset = $("#packing-reset");
  const storageKey = "costa-limone-packing-v1";

  const messages = [
    "行李还空着。慢慢来。",
    "第一点夏天，已经装进去了。",
    "第一点夏天，已经装进去了。",
    "第一点夏天，已经装进去了。",
    "装到一半了。鞋子记得要舒服。",
    "装到一半了。鞋子记得要舒服。",
    "装到一半了。鞋子记得要舒服。",
    "只差最后一件了。",
    "装满了。可以出发了。"
  ];

  function save() {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify(boxes.filter((box) => box.checked).map((box) => box.value))
      );
    } catch (error) {
      /* Storage may be disabled in private windows. The list still works. */
    }
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) {
        for (const box of boxes) box.checked = saved.includes(box.value);
      }
    } catch (error) {
      /* Ignore malformed or unavailable storage. */
    }
  }

  function update() {
    const count = boxes.filter((box) => box.checked).length;
    const total = boxes.length;
    if (countEl) countEl.textContent = String(count);
    if (barEl) barEl.style.transform = "scaleX(" + (count / total).toFixed(3) + ")";
    if (statusEl) statusEl.textContent = messages[count] || messages[total];
  }

  form.addEventListener("change", () => {
    save();
    update();
  });

  reset?.addEventListener("click", () => {
    boxes.forEach((box) => {
      box.checked = false;
    });
    save();
    update();
    boxes[0]?.focus({ preventScroll: true });
  });

  load();
  update();
}

function initParallax() {
  if (reducedMotion.matches) return;

  const hero = $(".hero");
  const heroImg = $(".hero__bg img");
  const trailImg = $(".trail__frame img");
  let raf = 0;

  function update() {
    raf = 0;
    const vh = window.innerHeight || 1;
    const y = window.scrollY || 0;

    if (hero && heroImg && y < hero.offsetHeight + vh) {
      const progress = Math.min(1, Math.max(0, y / Math.max(1, hero.offsetHeight)));
      heroImg.style.transform =
        "translate3d(0, " + (progress * 58).toFixed(1) + "px, 0) scale(1.06)";
    }

    if (trailImg) {
      const frame = trailImg.parentElement;
      const rect = frame?.getBoundingClientRect();
      if (rect && rect.bottom > 0 && rect.top < vh) {
        const progress = (rect.top + rect.height / 2 - vh / 2) / vh;
        trailImg.style.setProperty("--parallax", (-progress * 2.4).toFixed(2) + "%");
      }
    }
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(update);
  }

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  update();
}

function initMedia() {
  try {
    initLemon();
  } catch (error) {
    console.error("[Costa Limone] lemon scene", error);
    $("#lemon-stage")?.classList.add("is-fallback");
  }

  try {
    initGrotto();
  } catch (error) {
    console.error("[Costa Limone] grotto scene", error);
    $(".feature--grotto")?.classList.add("is-fallback");
  }

  try {
    initPostcard();
  } catch (error) {
    console.error("[Costa Limone] postcard studio", error);
  }
}

function init() {
  initChrome();
  initReveal();
  initRoute();
  initPacking();
  initParallax();
  initMedia();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
