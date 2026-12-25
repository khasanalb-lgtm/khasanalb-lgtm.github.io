// Liquid glass: bends whatever is behind an element, strongest at the rim.
// Only Chromium applies SVG filters to backdrop-filter. Other browsers keep the frosted glass from style.css.
(() => {
  const chromium = /Chrome\//.test(navigator.userAgent) && CSS.supports("backdrop-filter", "blur(1px)");
  const solid = matchMedia("(prefers-reduced-transparency: reduce)").matches;
  if (!chromium || solid) return;

  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.setAttribute("aria-hidden", "true");
  svg.style.position = "absolute";
  document.body.append(svg);
  let count = 0;

  // Red and green hold the x and y push for every pixel. 128 means no push.
  function rimMap(w, h, radius, rim) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(w, h);
    const cx = w / 2, cy = h / 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const px = x + 0.5 - cx, py = y + 0.5 - cy;
        const qx = Math.abs(px) - (cx - radius), qy = Math.abs(py) - (cy - radius);
        let nx = 0, ny = 0, inside;
        if (qx > 0 && qy > 0) {
          const len = Math.hypot(qx, qy);
          inside = radius - len;
          nx = qx / len;
          ny = qy / len;
        } else if (qx > qy) {
          inside = radius - qx;
          nx = 1;
        } else {
          inside = radius - qy;
          ny = 1;
        }
        const t = Math.max(0, Math.min(1, 1 - inside / rim));
        const push = t * t * t;
        const i = (y * w + x) * 4;
        image.data[i] = 128 - Math.sign(px) * nx * push * 127;
        image.data[i + 1] = 128 - Math.sign(py) * ny * push * 127;
        image.data[i + 2] = 128;
        image.data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas.toDataURL();
  }

  function add(parent, name, attributes) {
    const node = document.createElementNS(NS, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent.append(node);
    return node;
  }

  function apply(el) {
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (!w || !h || el.dataset.size === w + "x" + h) return;
    el.dataset.size = w + "x" + h;
    const lens = el.dataset.glass === "lens";
    const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2);
    const rim = Math.max(8, Math.min(w, h) * (lens ? 0.42 : 0.34));

    // A new id each time, because Chromium caches a filter that is already in use.
    document.getElementById(el.dataset.filter)?.remove();
    const id = "glass-" + ++count;
    el.dataset.filter = id;
    const filter = add(svg, "filter", {
      id, x: 0, y: 0, width: w, height: h,
      filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB",
    });
    add(filter, "feGaussianBlur", { in: "SourceGraphic", stdDeviation: lens ? 0.3 : 5, result: "soft" });
    add(filter, "feImage", { href: rimMap(w, h, radius, rim), x: 0, y: 0, width: w, height: h, result: "map", preserveAspectRatio: "none" });
    add(filter, "feDisplacementMap", {
      in: "soft", in2: "map", scale: lens ? 46 : 70,
      xChannelSelector: "R", yChannelSelector: "G",
    });
    el.style.backdropFilter = `url(#${id}) saturate(1.5)`;
  }

  const resize = new ResizeObserver((entries) => entries.forEach((entry) => apply(entry.target)));
  window.addGlass = (el) => { el.classList.add("is-liquid"); resize.observe(el); };
  document.querySelectorAll("[data-glass]").forEach(window.addGlass);
})();
