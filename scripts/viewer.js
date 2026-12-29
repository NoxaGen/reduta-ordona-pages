(() => {
  const tiles = [...document.querySelectorAll(".media-tile, a[data-set]")];
  if (!tiles.length || !window.HTMLDialogElement) return;
  const template = document.createElement("template");
  template.innerHTML = `<dialog class="viewer" aria-label="Podgląd galerii">
<div class="viewer-layout">
<div class="viewer-top">
<span class="viewer-count"></span><button type="button" class="copy-link text-link"><svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15l6-6m-4-3 2-2a5 5 0 0 1 7 7l-3 3m-4 4-2 2a5 5 0 1 1-7-7l3-3"/></svg>
<span aria-live="polite">Kopiuj link</span></button><input type="text" class="share-address" readonly aria-label="Adres materiału" hidden /><button type="button" class="circle close" aria-label="Zamknij podgląd" autofocus>
<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" >
<path d="M5 5l14 14m0-14L5 19" />
</svg>
</button>
</div>
<div class="stage"></div>
<div class="viewer-foot">
<button type="button" class="circle back" aria-label="Poprzedni materiał">
<svg class="icon icon-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" >
<path d="M3 12h17m-7-7 7 7-7 7" />
</svg>
</button>
<p aria-live="polite"></p>
<button type="button" class="circle forward" aria-label="Następny materiał">
<svg class="icon icon-arrow" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" >
<path d="M3 12h17m-7-7 7 7-7 7" />
</svg>
</button>
</div>
</div>
</dialog>`;
  const viewer = template.content.firstElementChild;
  document.body.append(viewer);
  const stage = viewer.querySelector(".stage");
  const note = viewer.querySelector(".viewer-foot p");
  const share = viewer.querySelector(".copy-link");
  const address = viewer.querySelector(".share-address");
  let selection, current, touch;
  function clearStage() {
    const video = stage.querySelector("video");
    if (video) {
      video.pause();
      video.removeAttribute("src");
      video.load();
    }
    stage.replaceChildren();
  }
  function show(index, autoplay = true) {
    clearStage();
    current = (index + selection.length) % selection.length;
    const tile = selection[current];
    const movie = tile.pathname.endsWith(".mp4");
    share.querySelector("span").textContent = "Kopiuj link";
    address.hidden = true;
    viewer.querySelector(".viewer-count").textContent =
      (movie ? "Film" : "Zdjęcie") + " · " + (current + 1) + " / " + selection.length;
    if (movie) {
      note.textContent = tile.dataset.title || tile.querySelector("strong").textContent;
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
      if (autoplay) video.play().catch(() => {});
    } else {
      const image = new Image();
      image.alt = tile.querySelector("img").alt;
      note.textContent = image.alt;
      image.src = tile.href;
      stage.append(image);
    }
  }

  function fileKey(tile) {
    return tile.pathname.split("/").pop();
  }
  function open(tile, autoplay = true) {
    selection = tile.dataset.set
      ? tiles.filter((item) => item.dataset.set === tile.dataset.set)
      : [...document.querySelectorAll(".album:not([hidden]) .media-tile")].filter(
          (item) => !item.dataset.album || !item.hidden,
        );
    if (!selection.includes(tile)) return;
    for (const arrow of viewer.querySelectorAll(".back,.forward")) arrow.disabled = selection.length < 2;
    viewer.showModal();
    show(selection.indexOf(tile), autoplay);
  }
  share.addEventListener("click", async () => {
    const url = new URL("galeria.html", location.href);
    url.searchParams.set("material", fileKey(selection[current]));
    try {
      await navigator.clipboard.writeText(url.href);
      share.querySelector("span").textContent = "Skopiowano";
    } catch {
      address.hidden = false;
      address.value = url.href;
      address.focus();
      address.select();
    }
  });
  for (const tile of tiles) {
    tile.setAttribute("aria-haspopup", "dialog");
    tile.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      open(tile);
    });
  }
  const key = new URLSearchParams(location.search).get("material");
  const linked = tiles.find((tile) => tile.classList.contains("media-tile") && fileKey(tile) === key);
  if (linked) {
    open(linked, false);
    viewer.addEventListener(
      "close",
      () => {
        const album = linked.closest(".album");
        history.replaceState(null, "", location.pathname);
        album.scrollIntoView({ block: "start", behavior: "instant" });
      },
      { once: true },
    );
  }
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
