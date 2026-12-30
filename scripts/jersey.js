(() => {
  const panel = document.getElementById("konfigurator");
  const form = panel.querySelector("form");
  const template = form.querySelector("template");
  const items = form.querySelector(".items");
  const add = form.querySelector(".add-item");
  const submit = form.querySelector("[type=submit]");
  const result = form.querySelector(".feedback");
  const fallback = form.querySelector(".fallback");
  const draftOnly = form.hasAttribute("data-draft");
  function resetDraft() {
    if (!draftOnly) return;
    fallback.hidden = true;
    fallback.removeAttribute("href");
    result.textContent = "";
  }
  form.addEventListener("input", resetDraft);
  const trigger = document.querySelector(".ask-shirt");
  const sleeves = document.querySelector(".sleeves");
  const price = { krótki: 107, długi: 111 };
  const receipt = panel.querySelector(".confirmation");
  const heading = panel.querySelector("h2");
  const originalHeading = heading.cloneNode(true);
  let sequence = 0;
  let sending = false;

  function toggle(open) {
    trigger.setAttribute("aria-expanded", String(open));
    trigger.querySelector("span").textContent = open ? "Zwiń formularz" : "Sprawdź";
    panel.hidden = !open;
    const target = open ? panel.querySelector("h2") : trigger;
    target.focus({ preventScroll: true });
    (open ? panel.querySelector("header") : trigger).scrollIntoView({ block: open ? "start" : "center" });
  }
  function variants() {
    return [...items.children].map((row) => {
      const selected = (name) => row.querySelector('input[name^="' + name + '-"]:checked')?.value;
      return {
        fit: selected("fit"),
        size: selected("size"),
        sleeve: selected("length"),
        quantity: row.querySelector("input[type=number]").valueAsNumber,
      };
    });
  }
  function summarize() {
    resetDraft();
    let count = 0,
      total = 0;
    const recap = form.querySelector(".item-recap");
    recap.replaceChildren();
    variants().forEach(({ quantity, sleeve, size, fit }, index) => {
      const row = items.children[index];
      const amount = Number.isInteger(quantity) && quantity > 0 && quantity <= 99 ? quantity : 0;
      const line = document.createElement("li");
      line.textContent = [
        amount + " × " + (size || "wybierz rozmiar"),
        fit || "Krój do wyboru",
        sleeve + " rękaw",
      ].join(" · ");
      recap.append(line);
      count += amount;
      total += amount * price[sleeve];
      row.querySelector("output").value = amount * price[sleeve] + " zł";
      row.querySelector("legend span").textContent = String(index + 1).padStart(2, "0");
      row.querySelector(".remove").hidden = items.children.length === 1;
      row.querySelector(".minus").disabled = quantity <= 1;
      row.querySelector(".plus").disabled = quantity >= 99;
    });
    add.hidden = items.children.length >= 24;
    form.querySelector(".estimate span").textContent = count + " szt.";
    form.querySelector(".estimate strong").textContent = total + " zł";
  }
  function addVariant() {
    const row = template.content.firstElementChild.cloneNode(true);
    const id = ++sequence;
    for (const field of row.querySelectorAll("input")) field.name += "-" + id;
    const length = sleeves.querySelector(":checked").value.split(" ")[0];
    row.querySelector('input[value="' + length + '"]').checked = true;
    const qty = row.querySelector("input[type=number]");
    qty.id = "ilosc-" + id;
    row.querySelector(".quantity label").htmlFor = qty.id;
    row.querySelector(".plus").addEventListener("click", () => {
      qty.stepUp();
      summarize();
    });
    row.querySelector(".minus").addEventListener("click", () => {
      qty.stepDown();
      summarize();
    });
    row.querySelector(".remove").addEventListener("click", () => {
      row.remove();
      summarize();
      add.focus({ preventScroll: true });
    });
    items.append(row);
    summarize();
    return row;
  }

  trigger.hidden = false;
  trigger.addEventListener("click", () => toggle(panel.hidden));
  panel.querySelector(".dismiss").addEventListener("click", () => toggle(false));
  sleeves.addEventListener("change", () => {
    if (items.children.length !== 1) return;
    const length = sleeves.querySelector(":checked").value.split(" ")[0];
    items.querySelector('input[value="' + length + '"]').checked = true;
    summarize();
  });
  add.addEventListener("click", () => {
    const row = addVariant();
    row.querySelector("input").focus({ preventScroll: true });
    row.scrollIntoView({ block: "center" });
  });
  items.addEventListener("input", summarize);
  items.addEventListener("change", (event) => {
    if (items.children.length === 1 && event.target.name.startsWith("length-")) {
      sleeves.querySelector('input[value^="' + event.target.value + '"]').checked = true;
    }
  });
  addVariant();
  if (location.hash === "#konfigurator") toggle(true);

  receipt.querySelector("button").addEventListener("click", () => {
    receipt.hidden = true;
    form.hidden = false;
    heading.replaceChildren(...originalHeading.cloneNode(true).childNodes);
    toggle(true);
  });

  function confirmInquiry({ code, message }) {
    receipt.querySelector(".receipt-code strong").textContent = code;
    receipt.querySelector(".receipt-status").textContent = message;
    const list = form.querySelector(".item-recap");
    const estimate = form.querySelector(".estimate");
    receipt.querySelector(".item-recap").replaceChildren(...list.cloneNode(true).childNodes);
    receipt.querySelector(".estimate").replaceChildren(...estimate.cloneNode(true).childNodes);
    heading.textContent = "Zapytanie przyjęte";
    form.hidden = true;
    receipt.hidden = false;
    form.reset();
    items.replaceChildren();
    addVariant();
    if (!panel.hidden) {
      receipt.focus({ preventScroll: true });
      panel.querySelector("header").scrollIntoView();
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (sending) return;
    const data = Object.fromEntries(new FormData(form));
    const payload = {
      customer: data.customer.trim(),
      email: data.email.trim(),
      support: data.support,
      website: data.website,
      items: variants(),
    };
    const summary = [...form.querySelectorAll(".item-recap li")].map((line) => line.textContent);
    const status = data.support === "klub" ? "Jestem klubowiczem." : "Wspieram klub cegiełką.";
    const body = [
      "Dzień dobry, proszę o informację o dostępności i cenie koszulek.",
      ...summary,
      status,
      payload.customer,
      "E-mail do odpowiedzi: " + payload.email,
    ].join("\n");
    fallback.href =
      "mailto:kontakt@reduta-ordona.pl?subject=Koszulki%20Reduty&body=" + encodeURIComponent(body);
    if (draftOnly) {
      result.textContent =
        "Wiadomość gotowa. Otwórz pocztę lub skopiuj treść i wyślij ją na kontakt@reduta-ordona.pl.\n\n" +
        body;
      fallback.textContent = "Otwórz w programie pocztowym";
      fallback.hidden = false;
      result.focus();
      return;
    }
    sending = true;
    form.setAttribute("aria-busy", "true");
    form.querySelector(".cart").inert = true;
    form.querySelector(".details-panel").inert = true;
    submit.disabled = true;
    submit.querySelector("span").textContent = "Wysyłanie…";
    result.textContent = "";
    fallback.hidden = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      const message = await response.json();
      if (!response.ok || message.ok !== true) {
        result.textContent = message.message || "Nie udało się przekazać zapytania.";
        fallback.hidden = response.status < 500;
      } else {
        confirmInquiry(message);
      }
    } catch {
      result.textContent =
        "Nie udało się potwierdzić wysyłki. Skontaktuj się z klubem, zanim ponowisz zapytanie.";
      fallback.hidden = false;
    } finally {
      clearTimeout(timeout);
      sending = false;
      form.removeAttribute("aria-busy");
      form.querySelector(".cart").inert = false;
      form.querySelector(".details-panel").inert = false;
      submit.disabled = false;
      submit.querySelector("span").textContent = "Wyślij zapytanie";
      if (!panel.hidden && !form.hidden) result.focus();
    }
  });
})();
