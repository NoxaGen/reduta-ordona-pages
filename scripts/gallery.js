(() => {
  const filters = document.querySelector(".filters");
  const links = [...filters.querySelectorAll("a")];
  const albums = [...document.querySelectorAll(".album")];
  const films = document.querySelector(".films");
  const arrows = document.querySelector(".film-arrows");
  const [back, next] = arrows.children;
  const tiles = [...document.querySelectorAll(".media-tile")];
  const viewer = document.querySelector(".viewer");
  const stage = viewer.querySelector(".stage");
  const note = viewer.querySelector(".viewer-foot p");
  let selection, current, touch;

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
    selection = tiles.filter(
      (tile) => !tile.closest(".album").hidden && (!tile.dataset.album || !tile.hidden),
    );
    if (photos) selection.sort((a, b) => Number(!!a.dataset.album) - Number(!!b.dataset.album));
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

  function clearStage() {
    const video = stage.querySelector("video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    stage.replaceChildren();
  }
  function show(index) {
    clearStage();
    current = (index + selection.length) % selection.length;
    const tile = selection[current];
    viewer.querySelector(".viewer-count").textContent =
      (tile.dataset.album ? "Film" : "Zdjęcie") + " · " + (current + 1) + " / " + selection.length;
    if (tile.dataset.album) {
      note.textContent = tile.querySelector("strong").textContent;
      const video = document.createElement("video");
      video.controls = true;
      video.playsInline = true;
      video.poster = tile.querySelector("img").src;
      video.setAttribute("aria-label", note.textContent);
      if (tile.dataset.captions) {
        const cc = document.createElement("track");
        Object.assign(cc, {
          kind: "captions",
          label: "Polski",
          srclang: "pl",
          src: tile.dataset.captions,
          default: true,
        });
        video.append(cc);
      }
      video.src = tile.href;
      stage.append(video);
      video.play().catch(() => {});
    } else {
      const image = new Image();
      image.alt = tile.querySelector("img").alt;
      note.textContent = image.alt;
      image.src = tile.href;
      stage.append(image);
    }
  }
  for (const tile of tiles)
    tile.addEventListener("click", (event) => {
      if (!viewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      viewer.showModal();
      show(selection.indexOf(tile));
    });
  viewer.querySelector(".close").addEventListener("click", () => viewer.close());
  viewer.querySelector(".back").addEventListener("click", () => show(current - 1));
  viewer.querySelector(".forward").addEventListener("click", () => show(current + 1));
  viewer.addEventListener("close", clearStage);
  viewer.addEventListener("keydown", (event) => {
    if (event.target.tagName === "VIDEO") return;
    if (event.key === "ArrowLeft") show(current - 1);
    if (event.key === "ArrowRight") show(current + 1);
  });
  stage.addEventListener("click", (event) => {
    if (event.target === stage) viewer.close();
  });
  stage.addEventListener(
    "touchstart",
    (event) => {
      touch = event.touches.length === 1 && event.target.tagName === "IMG" ? event.touches[0] : null;
    },
    { passive: true },
  );
  stage.addEventListener("touchend", (event) => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    touch = null;
  });
})();
