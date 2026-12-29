(() => {
  const menu = document.querySelector(".paths");
  const links = [...menu.querySelectorAll("a")];
  const plans = links.map((link) => document.getElementById(link.hash.slice(1)));
  function show(link) {
    const target = links.indexOf(link);
    links.forEach((item, index) => {
      if (index === target) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
      plans[index].hidden = index !== target;
    });
  }
  function restore() {
    const current = links.find((item) => item.hash === location.hash);
    show(current || links[0]);
    if (current) menu.scrollIntoView({ block: "start", behavior: "instant" });
  }
  links.forEach((item, i) => {
    item.setAttribute("aria-controls", plans[i].id);
    item.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (location.hash !== item.hash) history.pushState(null, "", item.hash);
      show(item);
      if (menu.getBoundingClientRect().top > innerHeight * 0.32) menu.scrollIntoView({ block: "start" });
    });
  });
  restore();
  window.addEventListener("popstate", restore);
})();
