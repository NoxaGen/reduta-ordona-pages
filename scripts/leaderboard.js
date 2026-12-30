class RangeBoard {
  constructor(dialog) {
    this.url = dialog.dataset.rank;
    this.local = this.url === "local";
    this.key = "reduta:four-ranges:top";
    this.el = dialog.querySelector(".podium-board");
    this.message = this.el.querySelector(".board-message");
    this.form = this.el.querySelector("form");
    this.field = this.form.elements.nick;
    this.submit = this.form.querySelector("button");
    this.list = this.el.querySelector("ol");
    this.retry = this.el.querySelector(".reload-board");
    this.retry.addEventListener("click", () => this.show(this.match));
    this.form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.save();
    });
    this.el.querySelector(".board-type").textContent = this.local
      ? "Tylko w tej przeglądarce"
      : "Ranking strzelnicy";
  }

  async request(body) {
    const res = await fetch(this.url, {
      method: body ? "POST" : "GET",
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: window.AbortSignal?.timeout?.(8500),
    });
    const data = await res.json();
    if (!res.ok && !data.error) throw new Error("Ranking unavailable");
    return data;
  }

  begin() {
    this.match = null;
    this.el.hidden = true;
    this.form.reset();
    this.token = this.local ? null : this.openRun();
  }

  async openRun() {
    try {
      const data = await this.request({ action: "begin" });
      return data.token || null;
    } catch {
      return null;
    }
  }

  rows() {
    const rows = JSON.parse(localStorage.getItem(this.key) || "[]");
    return rows
      .filter(
        (r) =>
          typeof r.nick === "string" &&
          Number.isInteger(r.points) &&
          r.points >= 0 &&
          r.points <= ArcheryRound.limit,
      )
      .slice(0, 10);
  }

  record(nick) {
    const points = this.match.total;
    let rows = this.rows();
    if (rows.length === 10 && rows[9].points >= points) return { rows, error: "outside_top" };
    const existing = rows.find((r) => r.nick.toLowerCase() === nick.toLowerCase());
    if (existing?.points >= points) return { rows, error: "nick_taken" };
    rows = rows.filter((r) => r !== existing);
    rows.push({ nick, points });
    rows.sort((a, b) => b.points - a.points);
    rows = rows.slice(0, 10);
    localStorage.setItem(this.key, JSON.stringify(rows));
    return { rows, saved: nick };
  }

  draw(rows, saved) {
    this.list.replaceChildren(
      ...rows.map((entry, i) => {
        const item = document.createElement("li");
        const pos = document.createElement("span");
        pos.textContent = String(i + 1).padStart(2, "0");
        const points = document.createElement("b");
        points.textContent = entry.points + " pkt";
        item.append(pos, document.createTextNode(entry.nick), points);
        if (entry.nick === saved) item.classList.add("my-score");
        return item;
      }),
    );
  }

  async show(match) {
    this.match = match;
    this.el.hidden = false;
    this.form.hidden = true;
    this.submit.disabled = false;
    this.retry.hidden = true;
    this.list.replaceChildren();
    this.message.textContent = "Sprawdzam wyniki…";
    try {
      const rows = this.local ? this.rows() : (await this.request()).rows;
      if (this.match !== match) return;
      this.draw(rows);
      if (rows.length === 10 && match.total <= rows[9].points) {
        this.message.textContent =
          "Do TOP 10 potrzeba więcej niż " +
          rows[9].points +
          " pkt. Przy remisie liczy się wcześniejszy wynik.";
      } else {
        if (!this.local && !(await this.token)) {
          if (this.match !== match) return;
          this.message.textContent = "Ponownie łączę z rankingiem…";
          this.token = this.openRun();
          const token = await this.token;
          if (this.match !== match) return;
          if (!token) {
            this.message.textContent =
              "Nie udało się połączyć z rankingiem. Ponów próbę bez wychodzenia z wyniku.";
            this.retry.hidden = false;
            return;
          }
        }
        if (this.match !== match) return;
        this.message.textContent = this.local
          ? "Wchodzisz do lokalnego TOP 10!"
          : "Wchodzisz do TOP 10! Nick i wynik będą widoczne na stronie.";
        this.form.hidden = false;
      }
    } catch {
      if (this.match !== match) return;
      this.message.textContent = this.local
        ? "Brak dostępu do pamięci przeglądarki."
        : "Nie udało się odczytać rankingu.";
      this.retry.hidden = this.local;
    }
  }

  async save() {
    const match = this.match;
    if (!match?.complete || this.submit.disabled || this.form.hidden) return;
    const nick = this.field.value.trim();
    if (!/^[a-zA-ZĄĆĘŁŃÓŚŹŻąćęłńóśźż0-9_-]{2,16}$/u.test(nick)) {
      this.message.textContent = "Popraw nick zgodnie z opisem.";
      this.field.focus();
      return;
    }
    this.submit.disabled = true;
    this.message.textContent = "Zapisuję wynik…";
    try {
      const data = this.local
        ? this.record(nick)
        : await this.request({
            action: "submit",
            token: await this.token,
            nick,
            hits: match.hits,
          });
      if (this.match !== match) return;
      if (data.rows) this.draw(data.rows, data.saved);
      const messages = {
        outside_top: "Ranking się zmienił. Ten wynik jest już poza TOP 10.",
        nick_taken: "Ten nick ma już taki sam lub lepszy wynik. Wpisz inny nick.",
        expired: "Ten turniej został już zapisany lub upłynęła godzina od jego rozpoczęcia.",
        nickname: "Popraw nick zgodnie z opisem.",
        too_fast: `Ponów zapis za ${data.seconds ?? 18} s. Twój wynik pozostaje na ekranie.`,
        unavailable: "Serwer nie mógł zapisać wyniku. Ponów próbę bez zamykania gry.",
      };
      this.form.hidden = Boolean(data.saved) || ["expired", "outside_top"].includes(data.error);
      this.message.textContent = data.saved
        ? "Wynik zapisany. Miejsce " +
          (data.rows.findIndex((row) => row.nick === data.saved) + 1) +
          " w TOP 10."
        : messages[data.error] || "Nie udało się zapisać. Spróbuj ponownie.";
    } catch {
      if (this.match === match) this.message.textContent = "Nie udało się zapisać. Spróbuj ponownie.";
    } finally {
      if (this.match === match) this.submit.disabled = false;
    }
  }
}
