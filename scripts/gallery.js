(() => {
  const filters = document.querySelector(".filters");
  const links = [...filters.querySelectorAll("a")];
  const albums = [...document.querySelectorAll(".album")];
  const films = document.querySelector(".films");
  const arrows = document.querySelector(".film-arrows");
  const [back, next] = arrows.children;

  function updateArrows() {
    const max = films.scrollWidth - films.clientWidth;
    arrows.hidden = max < 2;
    back.disabled = films.scrollLeft < 2;
    next.disabled = films.scrollLeft >= max - 2;
  }
  for (const [i, arrow] of [back, next].entries()) {
    arrow.addEventListener("click", () => {
      const card = films.querySelector(".movie:not([hidden])");
      films.scrollBy({
        left: (i ? 1 : -1) * (card.offsetWidth + parseFloat(getComputedStyle(films).gap)),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });
    });
  }
  films.addEventListener("scroll", updateArrows, { passive: true });
  new ResizeObserver(updateArrows).observe(films);

  for (const album of albums.slice(1)) {
    const button = album.querySelector(".expand-album");
    const extra = [...album.querySelectorAll(".media-tile")].slice(5);
    function expand(open) {
      button.setAttribute("aria-expanded", String(open));
      button.querySelector("span").textContent = open
        ? "Zwiń album"
        : "Pokaż pozostałe zdjęcia (" + extra.length + ")";
      for (const item of extra) item.hidden = !open;
    }
    button.hidden = !extra.length;
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      expand(open);
      if (!open) album.scrollIntoView();
      else extra[0].focus({ preventScroll: true });
    });
    expand(false);
  }
  function filter(scroll) {
    const active = links.find((link) => link.hash === location.hash) ?? links[0];
    const id = active.hash.slice(1);
    for (const link of links) {
      if (link === active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    for (const album of albums) album.hidden = !["wszystko", album.id].includes(id) && album.id !== "filmy";
    for (const movie of films.children)
      movie.hidden = !["wszystko", "filmy", movie.dataset.album].includes(id);
    const photos = albums.slice(1).find((album) => album.id === id);
    if (photos) photos.after(albums[0]);
    else albums[1].before(albums[0]);
    films.scrollLeft = 0;
    updateArrows();
    if (scroll) filters.scrollIntoView({ block: "start" });
  }
  filters.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    filter(true);
  });
  window.addEventListener("popstate", () => filter(true));
  filter(false);
})();
