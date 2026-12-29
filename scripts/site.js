const header = document.querySelector(".masthead");
const toggle = header.querySelector(".toggle");
const menu = document.getElementById("menu");
const mobile = window.matchMedia("(max-width: 1020px)");

function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Zamknij menu" : "Otwórz menu");
  header.classList.toggle("is-open", open);
  if (open) menu.querySelector("a").focus({ preventScroll: true });
}

function updateHeader() {
  header.classList.toggle("is-solid", window.scrollY > 24);
}

function markSection() {
  const links = Array.from(menu.querySelectorAll("a"));
  const forContact = ["#dojazd", "#pierwszy-trening", "#godziny"].includes(location.hash);
  const hash = forContact ? "#kontakt" : location.hash;
  const current = links.find((link) => link.pathname === location.pathname && link.hash === hash);
  if (!current) return;
  for (const link of links) link.removeAttribute("aria-current");
  current.setAttribute("aria-current", current.hash ? "location" : "page");
}

toggle.addEventListener("click", () => setMenu(!header.classList.contains("is-open")));
menu.addEventListener("click", () => setMenu(false));
document.addEventListener("click", (event) => {
  if (!header.contains(event.target)) setMenu(false);
});
document.addEventListener("focusin", (event) => {
  if (!header.contains(event.target)) setMenu(false);
});
header.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header.classList.contains("is-open")) {
    setMenu(false);
    toggle.focus();
  }
});
mobile.addEventListener("change", () => setMenu(false));
window.addEventListener("scroll", updateHeader, { passive: true });
window.addEventListener("hashchange", markSection);
document.querySelector("[data-year]").textContent = Math.max(2026, new Date().getFullYear());
header.classList.add("is-ready");
updateHeader();
markSection();
