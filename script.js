const $ = (selector, root = document) => root.querySelector(selector);
const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

// Monthly chart. The numbers come from the table in index.html, so change them there.
const chart = $("#roi");
if (chart) {
  const table = $("table", chart);
  const months = [...table.tBodies[0].rows].map((row) => {
    const [name, roi, spend, revenue, orders] = [...row.cells].map((cell) => cell.textContent);
    return { name, roi: +roi, spend: +spend, revenue: +revenue, orders: +orders };
  });
  const million = (n) => `Rp${n.toFixed(2)}M`;
  const metrics = [
    { key: "roi", label: "ROI", top: 16, steps: [5, 10, 15], format: (n) => n.toFixed(2), line: 9.10,
      total: "9.10", text: "ROI for the whole year, shown as the dashed line. Point at a month to read it." },
    { key: "spend", label: "Spend", top: 4.8, steps: [1, 2, 3, 4], format: million,
      total: "Rp20.6M", text: "Ad spend for the year. October alone took 21% of it." },
    { key: "revenue", label: "Revenue", top: 40, steps: [10, 20, 30], format: million,
      total: "Rp187M", text: "Revenue from ads for the year. February, March, April and October made 64% of it." },
    { key: "orders", label: "Orders", top: 720, steps: [200, 400, 600], format: String,
      total: "3,518", text: "Orders from ads for the year, from 8 in June to 646 in October." },
  ];
  let metric = metrics[0];

  const plot = $(".plot", chart);
  const segments = $(".segments", chart);
  const reading = $(".reading", chart);
  const value = $(".reading-value", chart);
  const text = $(".reading-text", chart);

  const grid = make("div", "grid");
  const yearLine = make("div", "year-line");
  const lens = make("div", "lens glass");
  lens.dataset.glass = "lens";
  const columns = make("div", "columns");

  const bars = months.map((month, i) => {
    const button = make("button", "column");
    button.type = "button";
    button.setAttribute("aria-label",
      `${month.name}: ROI ${month.roi}, spend ${month.spend} million, revenue ${month.revenue} million, ${month.orders} orders`);
    button.append(make("span", "bar"), make("span", "month", month.name.slice(0, 3)));
    button.addEventListener("pointerenter", () => showMonth(i));
    button.addEventListener("focus", () => showMonth(i));
    button.addEventListener("click", () => showMonth(i));
    columns.append(button);
    return button;
  });
  plot.append(grid, columns, yearLine, lens);

  function showMonth(i) {
    const month = months[i];
    value.textContent = metric.format(month[metric.key]);
    const others = metrics.filter((m) => m !== metric).map((m) => `${m.label} ${m.format(month[m.key])}`);
    text.replaceChildren(make("strong", "", month.name), make("span", "", others.join(", ")));
    lens.style.setProperty("--x", i);
    lens.classList.add("on");
    bars.forEach((bar, n) => bar.classList.toggle("active", n === i));
  }

  function showMetric(next) {
    metric = next;
    value.textContent = metric.total;
    text.textContent = metric.text;
    grid.replaceChildren(...metric.steps.map((step) => {
      const line = make("div", "grid-line");
      line.style.bottom = `${(step / metric.top) * 100}%`;
      line.append(make("span", "", String(step)));
      return line;
    }));
    yearLine.hidden = !metric.line;
    if (metric.line) yearLine.style.bottom = `${(metric.line / metric.top) * 100}%`;
    bars.forEach((bar, n) => {
      bar.firstChild.style.height = `${(months[n][metric.key] / metric.top) * 100}%`;
      bar.classList.remove("active");
    });
    lens.classList.remove("on");
    [...segments.children].forEach((b, n) => b.setAttribute("aria-pressed", metrics[n] === metric));
  }

  for (const item of metrics) {
    const button = make("button", "", item.label);
    button.type = "button";
    button.addEventListener("click", () => showMetric(item));
    segments.append(button);
  }

  const toggle = $(".text-button", chart);
  function showTable(on) {
    table.hidden = !on;
    plot.hidden = segments.hidden = reading.hidden = on;
    toggle.textContent = on ? "Show as chart" : "Show as table";
  }
  toggle.addEventListener("click", () => showTable(table.hidden));
  toggle.hidden = false;
  showTable(false);
  showMetric(metrics[0]);
  window.addGlass?.(lens);
}

// On a phone the menu scrolls sideways, so keep the current item in view.
const nav = $("nav");
function centre(link) {
  const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  nav.scrollTo({ left: link.offsetLeft - (nav.clientWidth - link.offsetWidth) / 2, behavior: smooth ? "smooth" : "auto" });
}
const here = $("[aria-current]", nav);
if (here) centre(here);

// Mark the menu item for the section on screen.
const links = [...document.querySelectorAll('nav a[href^="#"]')];
if (links.length) {
  const spy = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const link = links.find((a) => a.hash === "#" + entry.target.id);
      if (entry.isIntersecting) {
        link.setAttribute("aria-current", "true");
        centre(link);
      }
      else link.removeAttribute("aria-current");
    }
  }, { rootMargin: "-45% 0px -54% 0px" });
  links.forEach((a) => spy.observe($(a.hash)));
}

// The three second loops play only while they are on screen.
const toggleVideos = $("#video-toggle");
if (toggleVideos) {
  const videos = [...document.querySelectorAll(".videos video")];
  const onScreen = new Set();
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const update = () => {
    videos.forEach((video) => {
      if (playing && onScreen.has(video)) video.play().catch(() => {});
      else video.pause();
    });
    toggleVideos.textContent = playing ? "Pause the videos" : "Play the videos";
  };
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) onScreen[entry.isIntersecting ? "add" : "delete"](entry.target);
    update();
  }, { threshold: .25 });
  videos.forEach((video) => watcher.observe(video));
  toggleVideos.addEventListener("click", () => { playing = !playing; update(); });
  toggleVideos.hidden = false;
  update();
}

// CV filter: mark the lines that match the role.
const filter = $(".filter");
if (filter) {
  const buttons = [...filter.querySelectorAll("button")];
  const lines = [...document.querySelectorAll("[data-tags]")];
  const status = $(".filter-status");
  buttons.forEach((button) => button.addEventListener("click", () => {
    const on = button.getAttribute("aria-pressed") !== "true";
    buttons.forEach((b) => b.setAttribute("aria-pressed", on && b === button));
    let found = 0;
    lines.forEach((line) => {
      const match = on && line.dataset.tags.split(" ").includes(button.dataset.tag);
      line.classList.toggle("match", match);
      if (match) found++;
    });
    status.textContent = on ? `${found} matching lines` : "";
  }));
  filter.hidden = false;
}
