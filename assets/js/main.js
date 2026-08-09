const header = document.querySelector("[data-header]");
const nav = document.querySelector("[data-nav]");
const navToggle = document.querySelector("[data-nav-toggle]");
const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
const main = document.querySelector("main");
const footer = document.querySelector("footer");
const wordmark = document.querySelector(".wordmark");
const mobileNavigation = window.matchMedia("(max-width: 780px)");
const sectionIds = navLinks.map((link) => link.getAttribute("href")).filter(Boolean);
const sections = sectionIds
  .map((id) => document.querySelector(id))
  .filter((section) => section instanceof HTMLElement);
let focusReturnTarget = null;

function setHeaderState() {
  header?.classList.toggle("is-scrolled", window.scrollY > 18);
}

function setBackgroundInert(inert) {
  [main, footer, wordmark].forEach((node) => {
    if (node instanceof HTMLElement) node.inert = inert;
  });
}

function setNavigation(open, { restoreFocus = false } = {}) {
  if (!nav || !navToggle) return;

  const shouldOpen = Boolean(open && mobileNavigation.matches);
  if (shouldOpen && document.activeElement instanceof HTMLElement) {
    focusReturnTarget = document.activeElement;
  }

  nav.classList.toggle("is-open", shouldOpen);
  navToggle.setAttribute("aria-expanded", String(shouldOpen));
  document.body.classList.toggle("nav-open", shouldOpen);
  setBackgroundInert(shouldOpen);

  const label = navToggle.querySelector(".sr-only");
  if (label) label.textContent = shouldOpen ? "Close navigation" : "Open navigation";

  if (shouldOpen) {
    window.requestAnimationFrame(() => nav.querySelector("a")?.focus());
  } else if (restoreFocus && focusReturnTarget) {
    focusReturnTarget.focus();
    focusReturnTarget = null;
  }
}

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

navToggle?.addEventListener("click", () => {
  const isOpen = navToggle.getAttribute("aria-expanded") === "true";
  setNavigation(!isOpen, { restoreFocus: isOpen });
});

navLinks.forEach((link) => {
  link.addEventListener("click", () => setNavigation(false, { restoreFocus: true }));
});

document.addEventListener("keydown", (event) => {
  const isOpen = navToggle?.getAttribute("aria-expanded") === "true";
  if (event.key === "Escape" && isOpen) {
    event.preventDefault();
    setNavigation(false, { restoreFocus: true });
    return;
  }

  if (event.key !== "Tab" || !isOpen || !nav || !navToggle) return;
  const focusable = [navToggle, ...nav.querySelectorAll("a[href]")];
  const first = focusable[0];
  const last = focusable.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

function handleNavigationBreakpoint(event) {
  if (!event.matches) setNavigation(false);
}

if (typeof mobileNavigation.addEventListener === "function") {
  mobileNavigation.addEventListener("change", handleNavigationBreakpoint);
} else {
  mobileNavigation.addListener(handleNavigationBreakpoint);
}

if ("IntersectionObserver" in window) {
  const activeSectionObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];

      if (!visible) return;

      navLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${visible.target.id}`;
        if (isActive) {
          link.setAttribute("aria-current", "true");
        } else {
          link.removeAttribute("aria-current");
        }
      });
    },
    {
      rootMargin: "-28% 0px -58% 0px",
      threshold: [0, 0.2, 0.5],
    },
  );

  sections.forEach((section) => activeSectionObserver.observe(section));
}

document.querySelectorAll("[data-year]").forEach((node) => {
  node.textContent = String(new Date().getFullYear());
});
