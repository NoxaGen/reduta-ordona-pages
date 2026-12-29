const film = document.querySelector(".club-film");
const video = film.querySelector("video");
const opener = document.querySelector(".film-trigger");

opener.addEventListener("click", (event) => {
  if (!film.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  video.poster = "images/klub/poznaj-lucznikow.webp";
  if (!video.src) video.src = opener.href;
  film.showModal();
  video.play().catch(() => {});
});
film.addEventListener("click", (event) => {
  if (event.target === film) film.close();
});
film.addEventListener("close", () => video.pause());

for (const card of document.querySelectorAll(".activity[data-panel]")) {
  const panel = document.getElementById(card.dataset.panel);
  if (!panel?.showModal) continue;
  card.setAttribute("aria-haspopup", "dialog");
  card.addEventListener("click", (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    panel.showModal();
    panel.scrollTop = 0;
  });
  panel.addEventListener("click", (event) => {
    if (event.target === panel) panel.close();
  });
  panel.querySelector("a").addEventListener("click", () => panel.close());
}

const choices = document.querySelector(".bow-options");
const bows = [...choices.querySelectorAll(".bow-option")];

function selectBow(selected) {
  for (const bow of bows) {
    const panel = document.getElementById(bow.getAttribute("aria-controls"));
    const active = selected === bow;
    bow.setAttribute("aria-expanded", String(active));
    panel.hidden = !active;
  }
}

bows.forEach((bow, index) => {
  const panel = document.getElementById(bow.hash.slice(1));
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-labelledby", bow.id);
  bow.setAttribute("role", "button");
  bow.setAttribute("aria-controls", panel.id);

  bow.addEventListener("click", (event) => {
    event.preventDefault();
    const belowFold = !panel.hidden && panel.getBoundingClientRect().top > innerHeight * 0.62;
    selectBow(panel.hidden || belowFold ? bow : null);
    if (!panel.hidden && panel.getBoundingClientRect().top > innerHeight * 0.62) {
      bow.querySelector(".bow-caption").scrollIntoView({ block: "start" });
    }
  });
  bow.addEventListener("keydown", (event) => {
    if (event.key === " ") {
      event.preventDefault();
      bow.click();
      return;
    }
    const next = {
      ArrowLeft: (index + bows.length - 1) % bows.length,
      ArrowRight: (index + 1) % bows.length,
      Home: 0,
      End: bows.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    bows[next].focus();
    selectBow(bows[next]);
  });
});
selectBow(bows.find((bow) => bow.hash === location.hash) ?? document.querySelector("#wybor-olimpijski"));

const gallery = document.querySelector(".jersey-gallery");
const flip = gallery.querySelector(".flip-shirt");
flip.hidden = false;
flip.addEventListener("click", () => {
  const rear = gallery.classList.toggle("show-back");
  flip.querySelector("span").textContent = rear ? "Pokaż przód" : "Pokaż tył";
});
