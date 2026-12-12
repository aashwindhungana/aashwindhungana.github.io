"use strict";

const root = document.documentElement;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

/* =========================================================
   Theme
   ========================================================= */
const themeButton = document.querySelector("#theme-toggle");
const THEME_KEY = "portfolio-theme";

function setTheme(theme) {
  root.dataset.theme = theme;
  const isDark = theme === "dark";
  themeButton.setAttribute("aria-pressed", String(isDark));
  themeButton.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", isDark ? "#0f0e0c" : "#f4f1e8");
}

let savedTheme = null;
try {
  savedTheme = localStorage.getItem(THEME_KEY);
} catch {
  /* storage unavailable */
}
setTheme(savedTheme || root.dataset.theme || "light");

function applyTheme(theme) {
  setTheme(theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* ignore */
  }
}

let themeTransitioning = false;

themeButton.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  const canAnimate =
    typeof document.startViewTransition === "function" &&
    !prefersReducedMotion &&
    !themeTransitioning;

  if (!canAnimate) {
    if (!themeTransitioning) applyTheme(next);
    return;
  }

  const rect = themeButton.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  themeTransitioning = true;
  root.classList.add("theme-switching");

  let transition;
  try {
    transition = document.startViewTransition(() => applyTheme(next));
  } catch {
    themeTransitioning = false;
    root.classList.remove("theme-switching");
    applyTheme(next);
    return;
  }

  transition.ready
    .then(() => {
      root.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 600,
          easing: "cubic-bezier(0.65, 0, 0.35, 1)",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    })
    .catch(() => {
      /* Skipped transitions still leave the theme applied. */
    });

  transition.finished
    .finally(() => {
      themeTransitioning = false;
      root.classList.remove("theme-switching");
    })
    .catch(() => {
      /* ignore */
    });
});

/* =========================================================
   Mobile navigation
   ========================================================= */
const navToggle = document.querySelector("#nav-toggle");
const siteNav = document.querySelector("#site-nav");
const siteHeader = document.querySelector("#site-header");
const main = document.querySelector("#main");
const footer = document.querySelector(".site-footer");
let lastFocused = null;

function setMenu(open) {
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  siteNav.classList.toggle("is-open", open);
  document.body.classList.toggle("menu-open", open);
  main.inert = open;
  footer.inert = open;

  if (open) {
    lastFocused = document.activeElement;
    const current = siteNav.querySelector(".nav-link.is-active");
    const firstLink = current || siteNav.querySelector("a");
    if (firstLink) {
      /* Wait for the click's default focus action to finish before
         moving focus into the panel; otherwise the toggle steals it
         back and keyboard users stay outside the open menu. */
      window.requestAnimationFrame(() => {
        if (navToggle.getAttribute("aria-expanded") === "true") {
          firstLink.focus({ preventScroll: true });
        }
      });
    }
  } else if (lastFocused) {
    lastFocused.focus({ preventScroll: true });
  }
}

navToggle.addEventListener("click", () => {
  setMenu(navToggle.getAttribute("aria-expanded") !== "true");
});

siteNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.querySelector(".brand").addEventListener("click", () => {
  if (siteNav.classList.contains("is-open")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
    setMenu(false);
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 880 && siteNav.classList.contains("is-open")) {
    setMenu(false);
  }
});

/* =========================================================
   Scroll progress + header state
   ========================================================= */
const progressBar = document.querySelector("#scroll-progress-bar");
const hero = document.querySelector(".hero");

let maxScroll = 1;
let scrollFrame = 0;
let lastPercent = -1;
let lastScrolled = null;
let lastParallax = -1;
let lastY = window.scrollY;
let scrollDirection = 0;
let headerHidden = false;
let navRevealUntil = 0;
const desktopHeader = window.matchMedia("(min-width: 881px)");

function setHeaderHidden(hidden) {
  if (hidden === headerHidden) return;
  headerHidden = hidden;
  siteHeader.classList.toggle("is-hidden", hidden);
}

function headerHasKeyboardFocus() {
  const el = document.activeElement;
  return (
    !!el &&
    typeof el.matches === "function" &&
    siteHeader.contains(el) &&
    el.matches(":focus-visible")
  );
}

function measureScroll() {
  maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
}

function applyScroll() {
  scrollFrame = 0;
  const y = window.scrollY;

  const percent = Math.min(100, Math.max(0, (y / maxScroll) * 100));
  if (Math.abs(percent - lastPercent) > 0.1) {
    progressBar.style.width = `${percent}%`;
    lastPercent = percent;
  }

  const scrolled = y > 8;
  if (scrolled !== lastScrolled) {
    siteHeader.classList.toggle("is-scrolled", scrolled);
    lastScrolled = scrolled;
  }

  /* Header: stay out of the way while reading downwards, return on
     the first upward scroll. Sticky-header transforms are desktop
     only; on mobile the nav panel itself is fixed to the viewport. */
  if (y < lastY - 1) scrollDirection = -1;
  else if (y > lastY + 1) scrollDirection = 1;
  lastY = y;

  if (
    !desktopHeader.matches ||
    document.body.classList.contains("menu-open") ||
    headerHasKeyboardFocus() ||
    performance.now() < navRevealUntil
  ) {
    setHeaderHidden(false);
  } else if (y < 140 || scrollDirection < 0) {
    setHeaderHidden(false);
  } else if (scrollDirection > 0 && y > 220) {
    setHeaderHidden(true);
  }

  if (hero) {
    const parallax = !prefersReducedMotion && window.innerWidth > 960
      ? Math.min(y, 900)
      : 0;
    if (parallax !== lastParallax) {
      hero.style.setProperty("--parallax", `${parallax}px`);
      lastParallax = parallax;
    }
  }
}

function onScroll() {
  if (!scrollFrame) scrollFrame = window.requestAnimationFrame(applyScroll);
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", () => {
  measureScroll();
  if (!desktopHeader.matches) setHeaderHidden(false);
  onScroll();
}, { passive: true });
siteHeader.addEventListener("focusin", () => setHeaderHidden(false));

/* An in-page jump should land with the header in place so the
   scroll-padding offset is filled, not left as a blank strip. */
document.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  navRevealUntil = performance.now() + 1200;
  setHeaderHidden(false);
});

window.addEventListener("load", measureScroll);
measureScroll();
onScroll();

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    measureScroll();
    onScroll();
  }).catch(() => {});
}

/* =========================================================
   Reveal on scroll
   ========================================================= */
const revealItems = document.querySelectorAll(".reveal");
const titleReveals = document.querySelectorAll(".section-title.reveal");

if ("IntersectionObserver" in window && !prefersReducedMotion) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );

  revealItems.forEach((item) => {
    if (!item.classList.contains("section-title")) revealObserver.observe(item);
  });

  /* Titles are clipped before they reveal, which zeroes their intersection
     area. Observe their unclipped parent instead. */
  const titleObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const title = entry.target.querySelector(".section-title.reveal");
        if (title) title.classList.add("is-in");
        titleObserver.unobserve(entry.target);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
  );

  titleReveals.forEach((title) => {
    if (title.parentElement) titleObserver.observe(title.parentElement);
  });
} else {
  revealItems.forEach((item) => item.classList.add("is-in"));
}

/* =========================================================
   Active section highlighting
   ========================================================= */
const navLinks = Array.from(document.querySelectorAll(".nav-link"));
const sections = Array.from(document.querySelectorAll("main section[id]"));

if ("IntersectionObserver" in window && sections.length) {
  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const id = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          const isCurrent = link.getAttribute("href") === id;
          link.classList.toggle("is-active", isCurrent);
          if (isCurrent) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      }
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
  );

  sections.forEach((section) => spy.observe(section));
}

/* =========================================================
   Kathmandu clock
   ========================================================= */
const clockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kathmandu",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function updateClocks() {
  const time = clockFormat.format(new Date());
  document.querySelectorAll("[data-clock]").forEach((el) => {
    el.textContent = time;
  });
}

updateClocks();
window.setInterval(updateClocks, 30000);

/* =========================================================
   Subtle tilt on the portrait card
   ========================================================= */
const tiltCard = document.querySelector("[data-tilt]");

if (tiltCard && finePointer && !prefersReducedMotion) {
  const MAX_TILT = 4.5;
  let tiltFrame = 0;
  let tiltPoint = null;
  let tiltBox = null;

  /* getBoundingClientRect() on a 3D-transformed element returns the
     projected box, so measuring it while tilted feeds the rotation back
     into the next measurement and the card hunts. Measure once with the
     transform lifted, then reuse that box for the whole hover. */
  const measureTiltBox = () => {
    const inline = tiltCard.style.transform;
    tiltCard.style.transform = "none";
    const rect = tiltCard.getBoundingClientRect();
    tiltCard.style.transform = inline;
    return {
      left: rect.left,
      top: rect.top,
      width: rect.width || 1,
      height: rect.height || 1,
    };
  };

  tiltCard.addEventListener("pointerenter", () => {
    tiltBox = measureTiltBox();
    tiltCard.classList.add("is-tilting");
  });

  /* Coalesce to one write per frame; raw pointermove can fire well above
     the refresh rate and each write forces a style recalc. */
  tiltCard.addEventListener("pointermove", (event) => {
    tiltPoint = { x: event.clientX, y: event.clientY };
    if (tiltFrame) return;

    tiltFrame = window.requestAnimationFrame(() => {
      tiltFrame = 0;
      if (!tiltPoint) return;
      if (!tiltBox) tiltBox = measureTiltBox();

      const x = (tiltPoint.x - tiltBox.left) / tiltBox.width - 0.5;
      const y = (tiltPoint.y - tiltBox.top) / tiltBox.height - 0.5;
      tiltCard.style.setProperty("--ry", `${x * MAX_TILT}deg`);
      tiltCard.style.setProperty("--rx", `${-y * MAX_TILT}deg`);
    });
  });

  tiltCard.addEventListener("pointerleave", () => {
    if (tiltFrame) {
      window.cancelAnimationFrame(tiltFrame);
      tiltFrame = 0;
    }
    tiltPoint = null;
    tiltBox = null;
    tiltCard.classList.remove("is-tilting");
    tiltCard.style.setProperty("--rx", "0deg");
    tiltCard.style.setProperty("--ry", "0deg");
  });

  window.addEventListener(
    "resize",
    () => {
      tiltBox = null;
    },
    { passive: true }
  );
}

/* =========================================================
   Profile card outline
   ========================================================= */
const profileCard = document.querySelector(".profile-card");
const profileOutline = profileCard?.querySelector(".profile-outline");

if (profileCard && profileOutline) {
  const outlineRects = profileOutline.querySelectorAll("rect");

  const sizeOutline = () => {
    const width = profileCard.offsetWidth;
    const height = profileCard.offsetHeight;
    if (!width || !height) return;

    const radius =
      parseFloat(getComputedStyle(profileCard).borderTopLeftRadius) || 26;

    profileOutline.setAttribute("viewBox", `0 0 ${width} ${height}`);
    outlineRects.forEach((rect) => {
      rect.setAttribute("x", "0.5");
      rect.setAttribute("y", "0.5");
      rect.setAttribute("width", String(Math.max(0, width - 1)));
      rect.setAttribute("height", String(Math.max(0, height - 1)));
      rect.setAttribute("rx", String(Math.max(0, radius - 0.5)));
    });
  };

  sizeOutline();

  if ("ResizeObserver" in window) {
    new ResizeObserver(sizeOutline).observe(profileCard);
  } else {
    window.addEventListener("resize", sizeOutline, { passive: true });
  }

  /* Stop repainting the beam while the card is offscreen. */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          profileOutline.classList.toggle("is-offscreen", !entry.isIntersecting);
        }
      },
      { rootMargin: "120px 0px" }
    ).observe(profileCard);
  }
}

/* =========================================================
   Marquee: only animate while it can be seen
   ========================================================= */
const marquee = document.querySelector(".marquee");

if (marquee && "IntersectionObserver" in window) {
  new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        marquee.classList.toggle("is-paused", !entry.isIntersecting);
      }
    },
    { rootMargin: "80px 0px" }
  ).observe(marquee);
}

/* =========================================================
   Cursor-aware cards
   ========================================================= */
const spotlightCards = document.querySelectorAll(".contact-card");

if (finePointer && !prefersReducedMotion) {
  spotlightCards.forEach((card) => {
    card.addEventListener(
      "pointermove",
      (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--spot-x", `${((event.clientX - rect.left) / rect.width) * 100}%`);
        card.style.setProperty("--spot-y", `${((event.clientY - rect.top) / rect.height) * 100}%`);
      },
      { passive: true }
    );

    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--spot-x", "-30%");
      card.style.setProperty("--spot-y", "-30%");
    });
  });
}

/* =========================================================
   Ambient cursor atmosphere
   ========================================================= */
const ambient = document.querySelector(".ambient");
const ambientGlow = ambient?.querySelector(".ambient-glow");
const ambientRipples = ambient?.querySelector(".ambient-ripples");

if (ambient && finePointer && !prefersReducedMotion && window.innerWidth > 900) {
  ambient.classList.add("is-active");

  let targetX = window.innerWidth * 0.5;
  let targetY = window.innerHeight * 0.32;
  let currentX = targetX;
  let currentY = targetY;
  let frame = 0;
  let rippleTimer = 0;
  let pointerX = targetX;
  let pointerY = targetY;
  let hasPointer = false;

  const renderAmbient = () => {
    frame = 0;
    currentX += (targetX - currentX) * 0.11;
    currentY += (targetY - currentY) * 0.11;

    if (ambientGlow) {
      ambientGlow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
    }

    const nx = (currentX / window.innerWidth - 0.5) * 2;
    const ny = (currentY / window.innerHeight - 0.5) * 2;
    ambient.style.setProperty("--ax", nx.toFixed(3));
    ambient.style.setProperty("--ay", ny.toFixed(3));

    if (hero) {
      hero.style.setProperty("--grid-x", `${(nx * 10).toFixed(2)}px`);
      hero.style.setProperty("--grid-y", `${(ny * 8).toFixed(2)}px`);
    }

    if (Math.abs(targetX - currentX) > 0.3 || Math.abs(targetY - currentY) > 0.3) {
      frame = window.requestAnimationFrame(renderAmbient);
    }
  };

  const scheduleAmbient = () => {
    if (!frame) frame = window.requestAnimationFrame(renderAmbient);
  };

  const spawnRipple = (x, y) => {
    if (!ambientRipples || document.hidden) return;
    const ripple = document.createElement("span");
    ripple.className = "ambient-ripple";
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.addEventListener("animationend", () => ripple.remove(), { once: true });
    ambientRipples.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 4000);
  };

  const queueRipple = () => {
    window.clearTimeout(rippleTimer);
    rippleTimer = window.setTimeout(() => {
      if (!document.hidden && hasPointer) spawnRipple(pointerX, pointerY);
      queueRipple();
    }, 6000 + Math.random() * 5000);
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      pointerX = event.clientX;
      pointerY = event.clientY;
      hasPointer = true;
      scheduleAmbient();
    },
    { passive: true }
  );

  window.addEventListener(
    "pointerdown",
    (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      pointerX = event.clientX;
      pointerY = event.clientY;
      hasPointer = true;
      scheduleAmbient();
      spawnRipple(event.clientX, event.clientY);
    },
    { passive: true }
  );

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      window.cancelAnimationFrame(frame);
      frame = 0;
    } else {
      scheduleAmbient();
    }
  });

  queueRipple();
  scheduleAmbient();
}

/* =========================================================
   Copy email address
   ========================================================= */
const copyButton = document.querySelector("#copy-email");
const copyStatus = document.querySelector("#copy-status");
let copyResetTimer = null;

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      /* Fall through to the selection-based fallback. */
    }
  }

  const previousFocus = document.activeElement;
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.cssText = "position:fixed;top:0;left:-9999px;opacity:0;pointer-events:none";
  document.body.appendChild(helper);
  helper.select();
  helper.setSelectionRange(0, helper.value.length);

  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }

  helper.remove();
  if (previousFocus && typeof previousFocus.focus === "function") {
    previousFocus.focus({ preventScroll: true });
  }
  if (!copied) throw new Error("Clipboard unavailable");
}

function resetEmailFeedback() {
  if (!copyButton) return;
  copyButton.classList.remove("is-copied", "is-copy-error");
  if (copyStatus) copyStatus.textContent = "";
}

if (copyButton) {
  const email = copyButton.dataset.email || "";

  copyButton.addEventListener("click", async () => {
    window.clearTimeout(copyResetTimer);

    try {
      await copyText(email);
      copyButton.classList.remove("is-copy-error");
      copyButton.classList.add("is-copied");
      if (copyStatus) copyStatus.textContent = "Email copied to clipboard";
    } catch {
      copyButton.classList.remove("is-copied");
      copyButton.classList.add("is-copy-error");
      if (copyStatus) copyStatus.textContent = "Could not copy the email address. Please select it manually.";
    }

    copyResetTimer = window.setTimeout(resetEmailFeedback, 2000);
  });
}

/* =========================================================
   Toolkit tabs
   ========================================================= */
document.querySelectorAll("[data-tabs]").forEach((widget) => {
  const tabList = widget.querySelector('[role="tablist"]');
  if (!tabList) return;

  const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
  if (!tabs.length) return;

  const panels = new Map(
    tabs.map((tab) => [tab, document.getElementById(tab.getAttribute("aria-controls"))])
  );

  const activate = (nextTab, moveFocus = false) => {
    tabs.forEach((tab) => {
      const selected = tab === nextTab;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = panels.get(tab);
      if (panel) panel.hidden = !selected;
    });
    if (moveFocus) nextTab.focus();
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(tab));
    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      activate(tabs[nextIndex], true);
    });
  });
});

/* =========================================================
   Footer year
   ========================================================= */
document.querySelector("#year").textContent = new Date().getFullYear();
