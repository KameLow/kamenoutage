/* 恩返しシリーズ：相関図・年表・本の紹介（文章と並び順は lastest/ONGAESHI.js） */
(function () {
  "use strict";
  const { esc } = Parts;
  const $ = (id) => document.getElementById(id);
  const chara = (id) => CHARACTERS.items.find((c) => c.id === String(id));
  const book = (id) => BOOKS.items.find((b) => b.id === id);
  const char = (c) => c && c.color ? `--char:${esc(c.color)};` : "";
  const link = (c) => `characters.html#${encodeURIComponent(c.id)}`;
  const icon = (c) => `<img src="${esc(c.icon || c.image)}" alt="" decoding="async">`;

  $("series-title").textContent = ONGAESHI.title || "";
  $("series-title").hidden = !ONGAESHI.title;      /* title が空なら見出しを出さない */
  $("series-desc").innerHTML = ONGAESHI.description.map((t) => `<p>${esc(t)}</p>`).join("");

  const showGrid = /[?&]grid/.test(location.search);

  /* 押したまま動かしたあとに、アイコンや表紙のリンクが開かないようにする */
  const noClickAfterDrag = (el, moved) => {
    el.addEventListener("dragstart", (ev) => ev.preventDefault());
    el.addEventListener("click", (ev) => { if (moved()) { ev.preventDefault(); ev.stopPropagation(); } }, true);
  };

  /* ---------- 相関図：座標からSVGを組み立てる ---------- */
  const R = ONGAESHI.relations;
  const UX = 130, UY = 150, ICON = 52;         /* 座標1あたりの幅・高さ、アイコンの半径 */
  const GAP = 24, LINE = 20;                   /* 並んだ矢印の間隔、説明文の行の高さ */
  const nodes = new Map();
  R.nodes.forEach((n) => { const c = chara(n.id); if (c) nodes.set(String(n.id), { c, x: n.x * UX, y: n.y * UY }); });
  const color = (c) => esc(c.color || "var(--accent)");
  const f = (n) => n.toFixed(1);

  const nameHalf = (c) => [...c.name].length * 8 + 9;     /* 名前の枠の幅の半分 */

  /* アイコン（円）と名前を避けて、線の始まる距離を出す。o は中心からの横ずれ、d は向き */
  const edge = (node, o, d) => {
    let t = Math.sqrt(Math.max(0, ICON * ICON - o.x * o.x - o.y * o.y)) + 8;
    const hw = nameHalf(node.c) + 6, top = ICON - 14, bottom = ICON + 22;
    const span = (p, v, a, b) => v ? [(a - p) / v, (b - p) / v].sort((m, n) => m - n) : (p > a && p < b ? [-Infinity, Infinity] : [1, 0]);
    const sx = span(o.x, d.x, -hw, hw), sy = span(o.y, d.y, top, bottom);
    const inT = Math.max(sx[0], sy[0]), outT = Math.min(sx[1], sy[1]);
    if (inT < outT && outT > 0 && inT < t + 4) t = Math.max(t, outT);
    return t;
  };
  const head = (x, y, d, col) => {
    const bx = x - d.x * 11, by = y - d.y * 11;
    return `<path d="M${f(x)} ${f(y)}L${f(bx - d.y * 6)} ${f(by + d.x * 6)}L${f(bx + d.y * 6)} ${f(by - d.x * 6)}Z" fill="${col}"/>`;
  };
  /* 文字の幅の目安（全角1、半角0.6文字ぶん） */
  const wide = (t) => [...t].reduce((w, c) => w + (/[ -~｡-ﾟ]/.test(c) ? 0.6 : 1), 0);
  /* 説明文：キャラの色の枠で囲む */
  const sizeOf = (text) => {
    const ls = String(text).split("\n");
    return { ls, hw: Math.max(...ls.map(wide)) * 7 + 9, hh: ls.length * LINE / 2 + 4 };
  };
  const labelSvg = (k, x, y, col) => `<rect class="rel-box" x="${f(x - k.hw)}" y="${f(y - k.hh)}" width="${f(k.hw * 2)}" height="${f(k.hh * 2)}" rx="6" stroke="${col}"/>
    <text class="rel-text" text-anchor="middle">${k.ls.map((l, i) =>
      `<tspan x="${f(x)}" y="${f(y + (i - (k.ls.length - 1) / 2) * LINE + 5)}">${esc(l)}</tspan>`).join("")}</text>`;

  const links = R.links.filter((l) => nodes.has(String(l.from)) && nodes.has(String(l.to)) && String(l.from) !== String(l.to));
  const pairKey = (l) => [String(l.from), String(l.to)].sort().join("|");
  const same = {};
  links.forEach((l) => (same[pairKey(l)] = same[pairKey(l)] || []).push(l));

  /* 両向きの矢印は、2人の色のグラデーションにする（線は端から端まで、説明の枠は枠の中で色が変わる） */
  const gradient = (id, a, b, c1, c2) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(a.x)}" y1="${f(a.y)}" x2="${f(b.x)}" y2="${f(b.y)}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;

  const linkSvg = (l, no) => {
    const list = same[pairKey(l)];
    const base = { a: nodes.get(String(list[0].from)), b: nodes.get(String(list[0].to)) };
    const A = nodes.get(String(l.from)), B = nodes.get(String(l.to));
    let dx = base.b.x - base.a.x, dy = base.b.y - base.a.y;
    const len = Math.hypot(dx, dy);
    if (!len) return "";
    /* 線に直角な向き。上向きにそろえて、先に書いた矢印が上（縦の線なら左）に来るようにする */
    const up = dx > 0.01 ? -1 : 1;
    const n = { x: -dy / len * up, y: dx / len * up };
    const off = ((list.length - 1) / 2 - list.indexOf(l)) * GAP;
    const o = { x: n.x * off, y: n.y * off };
    const d = { x: (B.x - A.x) / len, y: (B.y - A.y) / len };
    const t1 = edge(A, o, d), t2 = edge(B, o, { x: -d.x, y: -d.y });
    if (t1 + t2 >= len) return "";
    const p1 = { x: A.x + o.x + d.x * t1, y: A.y + o.y + d.y * t1 };
    const p2 = { x: B.x + o.x - d.x * t2, y: B.y + o.y - d.y * t2 };
    const col = color(A.c), both = l.arrow === "both", none = l.arrow === "none";
    /* 説明の枠は、線が1本なら線の真ん中に重ね、2本並ぶときや線が短いときは線の外側に置く */
    const k = sizeOf(l.text || ""), mv = l.move || [0, 0];
    const run = Math.min(k.hw / (Math.abs(d.x) || 1e-6), k.hh / (Math.abs(d.y) || 1e-6)) * 2;
    const beside = off !== 0 || len - t1 - t2 - run < 50;
    let s = off > 0 ? n : { x: -n.x, y: -n.y };
    if (!off && (s.y > 0.01 || (Math.abs(s.y) <= 0.01 && s.x < 0))) s = { x: -s.x, y: -s.y };
    const away = beside ? Math.abs(s.x) * k.hw + Math.abs(s.y) * k.hh + 7 : 0;
    const at = (t) => ({ x: p1.x + (p2.x - p1.x) * t + s.x * away + mv[0], y: p1.y + (p2.y - p1.y) * t + s.y * away + mv[1] });
    const e1 = both ? 8 : 0, e2 = none ? 0 : 8;
    const col2 = both ? color(B.c) : col;
    return {
      defs: both ? gradient(`rel-line${no}`, p1, p2, col, col2) : "",
      line: `<path d="M${f(p1.x + d.x * e1)} ${f(p1.y + d.y * e1)}L${f(p2.x - d.x * e2)} ${f(p2.y - d.y * e2)}" stroke="${both ? `url(#rel-line${no})` : col}" stroke-width="2"/>` +
        (none ? "" : head(p2.x, p2.y, d, col2)) + (both ? head(p1.x, p1.y, { x: -d.x, y: -d.y }, col) : ""),
      tips: none ? [] : both ? [p1, p2] : [p2],
      size: l.text ? k : null, at, fixed: !!l.move,
      label: ({ x: tx, y: ty }) => {
        const reach = Math.abs(d.x) * k.hw + Math.abs(d.y) * k.hh;
        return (both ? `<defs>${gradient(`rel-box${no}`, { x: tx - d.x * reach, y: ty - d.y * reach }, { x: tx + d.x * reach, y: ty + d.y * reach }, col, col2)}</defs>` : "") +
          labelSvg(k, tx, ty, both ? `url(#rel-box${no})` : col);
      }
    };
  };
  const groupSvg = (g) => {
    const m = g.members.map((id) => nodes.get(String(id))).filter(Boolean);
    if (!m.length) return "";
    const xs = m.map((k) => k.x), ys = m.map((k) => k.y);
    const x = Math.min(...xs) - 88, y = Math.min(...ys) - 68, w = Math.max(...xs) + 88 - x, h = Math.max(...ys) + 104 - y;
    return `<rect class="rel-group" x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/>
      <text class="rel-group-text" x="${x + w / 2}" y="${y + h - 13}" text-anchor="middle">${esc(g.text || "")}</text>`;
  };
  const nodeSvg = (n) => `<a class="rel-node" href="${link(n.c)}" transform="translate(${f(n.x)} ${f(n.y)})">
      <circle r="${ICON}" fill="var(--bg)"/>
      <image href="${esc(n.c.icon || n.c.image)}" x="${-ICON}" y="${-ICON}" width="${ICON * 2}" height="${ICON * 2}" clip-path="url(#rel-clip)"/>
      <circle class="rel-ring" r="${ICON}" stroke="${color(n.c)}"/>
      <rect class="rel-box" x="${-nameHalf(n.c)}" y="${ICON - 12}" width="${nameHalf(n.c) * 2}" height="28" rx="14" stroke="${color(n.c)}"/>
      <text y="${ICON + 8}" text-anchor="middle">${esc(n.c.name)}</text></a>`;
  const gridSvg = () => {
    const xs = R.nodes.map((n) => n.x), ys = R.nodes.map((n) => n.y), out = [];
    const x0 = Math.floor(Math.min(...xs)) - 1, x1 = Math.ceil(Math.max(...xs)) + 1, y0 = Math.floor(Math.min(...ys)) - 1, y1 = Math.ceil(Math.max(...ys)) + 1;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push(`<text x="${x * UX + 4}" y="${y * UY - 4}">${x},${y}</text>`);
    for (let x = x0; x <= x1; x++) out.push(`<path d="M${x * UX} ${y0 * UY}V${y1 * UY}"/>`);
    for (let y = y0; y <= y1; y++) out.push(`<path d="M${x0 * UX} ${y * UY}H${x1 * UX}"/>`);
    return `<g class="rel-grid">${out.join("")}</g>`;
  };

  const drawn = links.map(linkSvg).filter(Boolean);
  /* 説明の枠は線の真ん中が基本。ほかの矢印の先・アイコン・説明と重なるときは、線に沿って少しずらす
     （move を書いた説明は、ずらさずに move のとおりに置く） */
  const placed = [];
  drawn.filter((g) => g.size).sort((a, b) => b.fixed - a.fixed).forEach((g) => {
    const hit = (p, q, hw, hh) => Math.abs(p.x - q.x) < g.size.hw + hw && Math.abs(p.y - q.y) < g.size.hh + hh;
    const cost = (t) => {
      const p = g.at(t);
      return Math.abs(t - 0.5) +
        drawn.reduce((n, o) => n + o.tips.filter((q) => hit(p, q, 9, 9)).length, 0) +
        [...nodes.values()].filter((n) => hit(p, n, ICON, ICON)).length +
        placed.filter((o) => hit(p, o, o.hw + 3, o.hh + 3)).length;
    };
    const t = g.fixed ? 0.5 : [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7].reduce((m, c) => cost(c) < cost(m) - 1e-9 ? c : m);
    const p = g.at(t);
    placed.push({ x: p.x, y: p.y, hw: g.size.hw, hh: g.size.hh });
    g.text = g.label(p);
  });
  const view = $("relations");
  view.innerHTML = `<svg role="group" aria-label="相関図"><defs><clipPath id="rel-clip"><circle r="${ICON}"/></clipPath>${drawn.map((k) => k.defs).join("")}</defs>
      <g id="rel-stage">${(R.groups || []).map(groupSvg).join("")}${drawn.map((k) => k.line).join("")}${[...nodes.values()].map(nodeSvg).join("")}${drawn.map((k) => k.text || "").join("")}${showGrid ? gridSvg() : ""}</g></svg>
    <ul class="visually-hidden">${links.map((l) => `<li>${esc(nodes.get(String(l.from)).c.name)}から${esc(nodes.get(String(l.to)).c.name)}へ：${esc(String(l.text || "").replace(/\n/g, ""))}</li>`).join("")}</ul>`;

  /* ---------- 相関図：拡大縮小とドラッグ移動 ---------- */
  const stage = $("rel-stage");
  const MIN = 0.15, MAX = 3, PAD = 26;
  let box = stage.getBBox(), z = 1, px = 0, py = 0, lastW = 0;
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const apply = () => {
    const w = view.clientWidth, h = view.clientHeight;
    /* 図を見失わないように、画面の中に必ず一部が残る範囲で動かす */
    px = clamp(px, w * 0.35 - (box.x + box.width) * z, w * 0.65 - box.x * z);
    py = clamp(py, h * 0.35 - (box.y + box.height) * z, h * 0.65 - box.y * z);
    stage.setAttribute("transform", `translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${z.toFixed(4)})`);
    /* 縦に収まっている間は、縦のスワイプをページのスクロールに使う */
    view.style.touchAction = box.height * z <= h + 1 ? "pan-y" : "none";
  };
  /* 全体が収まる大きさで、真ん中に置く（最初の表示と「全体」ボタン） */
  const fit = () => {
    const w = view.clientWidth, h = view.clientHeight;
    z = clamp(Math.min((w - PAD) / box.width, (h - PAD) / box.height, 1.2), MIN, MAX);
    px = (w - box.width * z) / 2 - box.x * z;
    py = (h - box.height * z) / 2 - box.y * z;
    apply();
  };
  const reset = () => {
    lastW = view.clientWidth;
    const s = Math.min((lastW - PAD) / box.width, 1);
    view.style.height = `${Math.round(clamp(box.height * s + PAD, 300, 640))}px`;
    fit();
  };
  const zoomAt = (factor, x, y) => {
    const nz = clamp(z * factor, MIN, MAX);
    px = x - (x - px) * nz / z;
    py = y - (y - py) * nz / z;
    z = nz;
    apply();
  };
  const local = (ev) => { const r = view.getBoundingClientRect(); return { x: ev.clientX - r.left - view.clientLeft, y: ev.clientY - r.top - view.clientTop }; };

  $("rel-tools").addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.zoom === "fit") fit();
    else zoomAt(b.dataset.zoom === "in" ? 1.4 : 1 / 1.4, view.clientWidth / 2, view.clientHeight / 2);
  });
  /* 普通のホイールはページのスクロールのまま、Ctrl（⌘）＋ホイールで拡大縮小 */
  view.addEventListener("wheel", (ev) => {
    if (!ev.ctrlKey && !ev.metaKey) return;
    ev.preventDefault();
    const p = local(ev);
    zoomAt(Math.exp(-clamp(ev.deltaY * (ev.deltaMode ? 30 : 1), -120, 120) * 0.0025), p.x, p.y);
  }, { passive: false });

  const fingers = new Map();
  let dragged = false, start = null;
  view.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType === "mouse" && ev.button) return;
    if (!fingers.size) { dragged = false; start = local(ev); }
    fingers.set(ev.pointerId, local(ev));
  });
  view.addEventListener("pointermove", (ev) => {
    const old = fingers.get(ev.pointerId);
    if (!old) return;
    if (ev.pointerType === "mouse" && !ev.buttons) { release(ev); return; }
    const p = local(ev);
    if (!dragged) {
      if (fingers.size < 2 && Math.hypot(p.x - start.x, p.y - start.y) < 6) return;
      dragged = true;
      view.classList.add("dragging");
    }
    if (!view.hasPointerCapture(ev.pointerId)) view.setPointerCapture(ev.pointerId);
    if (fingers.size === 1) { px += p.x - old.x; py += p.y - old.y; apply(); }
    else {
      const other = [...fingers].find(([id]) => id !== ev.pointerId)[1];
      const before = Math.hypot(old.x - other.x, old.y - other.y), after = Math.hypot(p.x - other.x, p.y - other.y);
      px += (p.x - old.x) / 2; py += (p.y - old.y) / 2;
      if (before > 1) zoomAt(after / before, (p.x + other.x) / 2, (p.y + other.y) / 2);
    }
    fingers.set(ev.pointerId, p);
  });
  const release = (ev) => {
    fingers.delete(ev.pointerId);
    if (!fingers.size) view.classList.remove("dragging");
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  noClickAfterDrag(view, () => dragged);

  /* キーボード：矢印キーで移動、＋−で拡大縮小。隠れたアイコンにフォーカスしたら見える位置へ動かす */
  view.addEventListener("keydown", (ev) => {
    dragged = false;
    const step = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[ev.key];
    if (step) { px += step[0]; py += step[1]; apply(); }
    else if (!ev.ctrlKey && !ev.metaKey && /^[+;=-]$/.test(ev.key)) zoomAt(ev.key === "-" ? 0.8 : 1.25, view.clientWidth / 2, view.clientHeight / 2);
    else return;
    ev.preventDefault();
  });
  view.addEventListener("focusin", (ev) => {
    const a = ev.target.closest(".rel-node");
    if (!a || !a.matches(":focus-visible")) return;
    const r = a.getBoundingClientRect(), v = view.getBoundingClientRect();
    if (r.left < v.left) px += v.left - r.left + 12; else if (r.right > v.right) px -= r.right - v.right + 12;
    if (r.top < v.top) py += v.top - r.top + 12; else if (r.bottom > v.bottom) py -= r.bottom - v.bottom + 12;
    apply();
  });

  reset();
  window.addEventListener("resize", () => { if (view.clientWidth !== lastW) reset(); });
  /* 文字の書体が読み込まれると図の大きさが少し変わるので、まだ動かしていなければ合わせ直す */
  const first = stage.getAttribute("transform");
  if (document.fonts) document.fonts.ready.then(() => { box = stage.getBBox(); if (stage.getAttribute("transform") === first) reset(); });

  /* ---------- 年表 ---------- */
  const T = ONGAESHI.timeline;
  const STEP = 200, CELL = 158;                /* 座標1あたりの幅、表紙1冊ぶんの幅 */
  const items = T.items.filter((x) => book(x.book)).sort((a, b) => a.x - b.x);
  const minX = Math.min(0, ...items.map((x) => x.x)), maxX = Math.max(0, ...items.map((x) => x.x));
  const left = (x) => (x - minX) * STEP + 14;
  const rowOf = (id) => T.lanes.findIndex((l) => l.main === String(id)) + 1;
  const cover = (b, small) => `<a class="tl-book${small ? " small" : ""}" href="#book-${b.id}">
      <img src="${esc(b.cover)}" alt="" decoding="async">
      <span class="tl-title">${esc(b.title)}</span>
      ${small ? `<span class="tl-date">登場</span>` : `<time class="tl-date" datetime="${esc(b.date)}">${esc(Parts.looseDate(b.date))} 発行</time>`}
    </a>`;
  const cell = (x, row, html, cls) => `<div class="tl-cell${cls || ""}" style="grid-row:${row};margin-left:${left(x)}px">${html}</div>`;
  const rows = `1 / ${T.lanes.length + 1}`;

  const tl = $("timeline");
  tl.style.setProperty("--w", `${left(maxX) + CELL + 14}px`);
  tl.innerHTML =
    T.lanes.map((l, i) => {
      const m = chara(l.main), s = chara(l.sub);
      return m ? `<div class="tl-line" style="grid-row:${i + 1};${char(m)}"></div>
        <a class="tl-lane" href="${link(m)}" style="grid-row:${i + 1};${char(m)}"><span class="tl-icons">${icon(m)}${s ? icon(s) : ""}</span><span>${esc(m.name)}</span></a>` : "";
    }).join("") +
    items.map((x) => {
      const b = book(x.book);
      if (x.lane === "all") return cell(x.x, rows, cover(b), " all");
      return [[x.lane, false], ...(x.also || []).map((a) => [a, true])]
        .filter(([id]) => rowOf(id)).map(([id, small]) => cell(x.x, rowOf(id), cover(b, small))).join("");
    }).join("") +
    (showGrid ? Array.from({ length: Math.ceil(maxX) - Math.floor(minX) + 1 }, (_, i) => Math.floor(minX) + i).filter((x) => x >= minX)
      .map((x) => `<span class="tl-grid" style="grid-row:${rows};margin-left:${left(x) + CELL / 2}px">${x}</span>`).join("") : "");

  /* マウスでも、つかんで横に動かせるようにする（スマホは普通のスワイプ） */
  const scroller = tl.parentElement;
  let grab = null, slid = false;
  scroller.addEventListener("pointerdown", (ev) => {
    slid = false;
    if (ev.pointerType === "mouse" && !ev.button && ev.target.closest(".timeline")) grab = { x: ev.clientX, left: scroller.scrollLeft };
  });
  window.addEventListener("pointermove", (ev) => {
    if (!grab) return;
    if (!ev.buttons) { grab = null; scroller.classList.remove("dragging"); return; }
    const dx = ev.clientX - grab.x;
    if (!slid && Math.abs(dx) < 6) return;
    slid = true;
    scroller.classList.add("dragging");
    scroller.scrollLeft = grab.left - dx;
  });
  window.addEventListener("pointerup", () => { grab = null; scroller.classList.remove("dragging"); });
  noClickAfterDrag(scroller, () => slid);
  scroller.addEventListener("keydown", () => { slid = false; });

  /* ---------- 本の紹介（Booksページと同じ見た目に、試し読みを足す） ---------- */
  const list = $("series-books");
  list.innerHTML = items.map((x) => Parts.bookRow(book(x.book), { tagPage: "books.html" })).join("");
  items.forEach((x, i) => {
    const li = list.children[i];
    li.id = `book-${x.book}`;
    const samples = (ONGAESHI.samples || {})[x.book] || [];
    if (!samples.length) return;
    li.querySelector(".book-info").insertAdjacentHTML("beforeend", `<div class="sample"><p class="char-sub">試し読み</p><ul class="mini-thumbs">${samples.map((s, n) =>
      `<li><div class="mini-thumb"><button type="button" class="thumb-btn" data-full="${esc(s)}" data-alt="試し読み${n + 1}ページ目" aria-label="試し読み${n + 1}ページ目を拡大して見る"><img src="${esc(s)}" alt="試し読み${n + 1}ページ目" loading="lazy" decoding="async"></button></div></li>`).join("")}</ul></div>`);
  });
})();
