(() => {
  // src/art.js
  var tau = Math.PI * 2;
  function random(seed) {
    return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  }
  function dot(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function halo(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "transparent");
    dot(c, x, y, r, g);
  }
  function sky(c, w, h) {
    const g = c.createRadialGradient(
      w * 0.5,
      h * 0.46,
      0,
      w * 0.5,
      h * 0.46,
      Math.max(w, h) * 0.7
    );
    g.addColorStop(0, "#183462");
    g.addColorStop(0.57, "#09172f");
    g.addColorStop(1, "#030711");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const rand = random(9);
    for (let i = 0; i < w * h / 700; i++) {
      const x = rand() * w, y = rand() * h, r = rand() ** 4 * 1.2 + 0.28;
      c.globalAlpha = 0.15 + rand() * 0.75;
      dot(c, x, y, r, "#d5ebff");
      if (i % 31 === 0) {
        halo(c, x, y, 9, "#75bcff99");
        c.fillRect(x - 4, y - 0.35, 8, 0.7);
        c.fillRect(x - 0.35, y - 4, 0.7, 8);
      }
    }
    c.globalAlpha = 1;
  }
  var cache = /* @__PURE__ */ new Map();
  function planet(tone) {
    if (cache.has(tone)) return cache.get(tone);
    const a = document.createElement("canvas");
    a.width = a.height = 600;
    const c = a.getContext("2d"), img = c.createImageData(600, 600), rand = random(21);
    const palette = [
      [
        [20, 48, 148],
        [66, 162, 253],
        [160, 249, 242],
        [255, 225, 182]
      ],
      [
        [74, 29, 150],
        [160, 108, 255],
        [255, 167, 196],
        [255, 238, 211]
      ],
      [
        [190, 50, 6],
        [255, 121, 38],
        [255, 182, 64],
        [255, 242, 173]
      ]
    ][tone];
    for (let i = 0; i < 36e4; i++) {
      const x = (i % 600 - 300) / 299, y = (Math.floor(i / 600) - 300) / 299, z = Math.sqrt(1 - x * x - y * y);
      if (!z) continue;
      let u = Math.atan2(x, z), v = Math.asin(y);
      for (let j = 1; j < 8; j++) {
        const k = 2 ** j;
        v += 0.17 * Math.sin(k * u + 2 * Math.cos(k * v)) / k;
        u += 0.26 * Math.cos(k * v + u) / k;
      }
      const f = Math.min(
        2.999,
        Math.max(
          0,
          1.36 + 0.64 * Math.sin(v * 14) + 0.48 * Math.sin(v * 39 + u) + 0.3 * Math.sin(v * 90) + 0.17 * Math.sin(v * 250) + rand() * 0.27
        )
      );
      const b = Math.floor(f), light = Math.max(0, -x * 0.58 - y * 0.65 + z * 0.42);
      for (let m = 0; m < 3; m++) {
        const base = palette[b][m] * (1 - f + b) + palette[b + 1][m] * (f - b);
        img.data[i * 4 + m] = [6, 12, 39][m] + base * (tone === 2 ? 0.98 : 0.06 + light ** 0.75) + [146, 218, 255][m] * (1 - z) ** 3 * (0.36 + light);
      }
      img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    cache.set(tone, a);
    return a;
  }
  function art(c, mode, t = 0) {
    const rand = random(71);
    c.save();
    if (mode === 2) {
      c.rotate(-0.32);
      for (let i = 0; i < 2900; i++) {
        const y = 1 - 2 * i / 2900, a = i * 2.39996 + t * 0.48, r = 115 * Math.sqrt(1 - y * y), z = Math.sin(a);
        dot(
          c,
          r * Math.cos(a),
          115 * y,
          1.2 + z * 0.66,
          ["#ff8c57", "#59ebff", "#ff508c", "#faefb0"][i % 4]
        );
      }
    } else if (mode === 3) {
      c.rotate(-0.26);
      for (let i = 1; i < 5; i++) {
        c.strokeStyle = "#a2d5ff66";
        c.lineWidth = 0.7;
        c.beginPath();
        c.ellipse(0, 0, i * 39, i * 24, 0, 0, tau);
        c.stroke();
        const a = t * 0.48 / i + i * 4.6, s = [0, 6, 11, 18, 8][i];
        c.drawImage(
          planet(i % 2),
          Math.cos(a) * 39 * i - s,
          Math.sin(a) * 24 * i - s,
          2 * s,
          2 * s
        );
      }
      halo(c, 0, 0, 103, "#ff9b37");
      c.drawImage(planet(2), -38, -38, 76, 76);
    } else {
      c.rotate(-0.36);
      const tone = mode % 2;
      halo(c, 0, 0, 155, tone ? "#9b5fffaa" : "#3aafffbb");
      for (let side = 0; side < 2; side++) {
        if (side) c.drawImage(planet(tone), -93, -93, 186, 186);
        for (let i = 0; i < 8500; i++) {
          const a = rand() * tau + t * 0.12;
          const radius = 111 + rand() * 54;
          const x = Math.cos(a) * radius, y = Math.sin(a) * radius * 0.285 + (rand() - 0.5) * 2;
          if (y > 0 !== !!side || radius > 137 && radius < 143) continue;
          c.globalAlpha = (0.25 + rand() * 0.7) * (radius > 151 ? 0.4 : 1);
          dot(
            c,
            x,
            y,
            rand() * 0.94 + 0.22,
            ["#98eaff", "#ffb891", "#ffe5bd", "#d6c7ff"][i % 4]
          );
        }
        c.globalAlpha = 1;
      }
      for (let i = 0; i < 3; i++) {
        const a = t * 0.23 + i * 2.21 - 0.37, x = 160 * Math.cos(a), y = 106 * Math.sin(a), s = [13, 7, 5][i];
        c.drawImage(planet((i + 1) % 3), x - s, y - s, 2 * s, 2 * s);
      }
    }
    c.restore();
  }
  var fmt = (n) => new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1
  }).format(n);
  var analogies = (n) => [
    [n / 82e5, "\u5EA7\u7EBD\u7EA6", "\u6BCF\u4E2A Token \u4EE3\u8868\u4E00\u4E2A\u4EBA\uFF0C\u6BCF\u57CE\u6309 820 \u4E07\u4EBA\u8BA1"],
    [n / 1e5, "\u672C\u957F\u7BC7\u5C0F\u8BF4", "\u6BCF\u672C\u6309 10 \u4E07 Token \u8BA1"],
    [n / 86400, "\u5929", "\u6BCF\u79D2\u8BFB\u4E00\u4E2A Token\uFF0C\u663C\u591C\u4E0D\u505C"]
  ];
  function poster(s) {
    const a = document.createElement("canvas");
    a.width = 2400;
    a.height = 1350;
    const c = a.getContext("2d");
    sky(c, 2400, 1350);
    function label(str, x, y, size, color = "#fff", weight = 600, width = 2100) {
      c.font = weight + " " + size + "px system-ui";
      c.fillStyle = color;
      c.fillText(str, x, y, width);
    }
    const g = c.createLinearGradient(120, 0, 1500, 0);
    ["#ffe1ff", "#c1eaff", "#e2ffe6", "#fff0c4", "#f7d9ff"].forEach(
      (v, i) => g.addColorStop(i / 4, v)
    );
    label("\u2726   D S H    U N I V E R S E    " + s.year, 128, 150, 46);
    label(fmt(s.total) + " tokens", 115, 390, 198, g, 800);
    label(
      s.top.length + " \u4E2A\u6A21\u578B   \xB7   " + s.count.toLocaleString() + " \u6761\u7528\u91CF\u8BB0\u5F55",
      128,
      503,
      54,
      "#bdcfe7",
      400
    );
    c.textAlign = "center";
    const columns = [
      ["\u6700\u5E38\u7528\u6A21\u578B", s.top[0][0], "\u5360\u5168\u5E74 Token \u7684 " + s.share + "%"],
      [
        "\u7528\u91CF\u6362\u7B97",
        Number((s.total / 1e5).toPrecision(3)) + " \u672C\u957F\u7BC7\u5C0F\u8BF4",
        "\u6BCF\u672C\u6309 10 \u4E07 Token \u8BA1"
      ],
      ["\u5E74\u5EA6\u8DB3\u8FF9", s.days + " \u4E2A\u6D3B\u8DC3\u65E5", s.peak[0] + " \u7528\u91CF\u6700\u9AD8"]
    ];
    columns.forEach(([title, value, detail], i) => {
      const x = 450 + i * 750;
      c.save();
      c.translate(x, 742);
      art(c, i + 1);
      c.restore();
      label(title, x, 956, 32, "#cadcf6");
      label(value, x, 1034, 53, "white", 700, 675);
      label(detail, x, 1098, 37, "#bdcfe7", 400);
    });
    c.textAlign = "left";
    label(
      "DSH  /  \u5E74\u5EA6\u5B87\u5B99     \xB7     " + s.total.toLocaleString() + " tokens",
      128,
      1230,
      36,
      "#98abc8",
      400
    );
    return a;
  }

  // src/data.js
  function compact({ event: { type, time, seq, data } }) {
    if (type === "request/context") return { seq, model: data.model };
    if (type === "assistant/message" || type === "compaction/summary") {
      const u = data.usage;
      const tokens = u?.totalTokens ?? (u?.inputTokens || 0) + (u?.outputTokens || 0);
      if (Number.isSafeInteger(tokens) && tokens > 0)
        return {
          seq,
          time,
          tokens,
          key: JSON.stringify([type, time, tokens, data.message?.id ?? seq]),
          own: type === "compaction/summary" ? data.model : null
        };
    }
  }
  function calls(records) {
    const sorted = records.filter(Boolean).sort((a, b) => a.seq - b.seq);
    let model = "\u672A\u77E5\u6A21\u578B";
    const out = [];
    sorted.forEach((r) => {
      if (r.model) model = r.model;
      if (r.tokens)
        out.push({
          key: r.key,
          time: r.time,
          tokens: r.tokens,
          model: r.own || model
        });
    });
    return out;
  }
  async function read(api, sessionId, signal) {
    const address = { kind: "session", sessionId }, maxMessages = 60;
    let page;
    for await (const frame of api.follow({ address, maxMessages }, signal)) {
      if (frame.type === "snapshot") {
        page = frame;
        break;
      }
    }
    if (!page) throw Error("\u7F3A\u5C11\u5FEB\u7167");
    const throughSeq = page.cursor, rows = [];
    let beforeSeq = Infinity;
    while (true) {
      rows.push(...page.records.map(compact).filter(Boolean));
      if (!page.hasMore) break;
      const next = page.records[0]?.event.seq;
      if (!(next < beforeSeq)) throw Error("\u5206\u9875\u6E38\u6807\u65E0\u6548");
      beforeSeq = next;
      const res = await api.page(
        { address, throughSeq, beforeSeq, maxMessages },
        signal
      );
      if (!res.ok) throw res.error;
      page = res.value;
    }
    return calls(rows);
  }
  async function load(api, signal, progress) {
    const res = await api.list({}, signal);
    if (!res.ok) throw res.error;
    const list = res.value.items.filter(
      (x) => !x.blank && x.origin !== "subagent"
    );
    const all = [];
    let failed = 0, done = 0;
    for (const item of list) {
      signal.throwIfAborted();
      try {
        all.push(...await read(api, item.sessionId, signal));
      } catch {
        signal.throwIfAborted();
        failed++;
      }
      progress(++done, list.length);
    }
    return {
      all: [...new Map(all.map((row) => [row.key, row])).values()],
      failed
    };
  }
  var rank = (m) => [...m].sort(
    (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))
  );
  function report(all, year) {
    let total = 0, count = 0;
    const days = /* @__PURE__ */ new Map(), models = /* @__PURE__ */ new Map(), hours = /* @__PURE__ */ new Map();
    const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    for (const { time, tokens, model } of all) {
      const d = new Date(time);
      if (d.getFullYear() !== year) continue;
      total += tokens;
      count++;
      add(days, d.getMonth() + 1 + "\u6708" + d.getDate() + "\u65E5", tokens);
      add(models, model, tokens);
      add(hours, d.getHours(), 1);
    }
    if (!count) return null;
    const top = rank(models), hour = rank(hours)[0][0], share = Math.round(100 * top[0][1] / total);
    const daysCount = days.size;
    return {
      total,
      count,
      top,
      hour,
      share,
      days: daysCount,
      peak: rank(days)[0],
      year,
      cards: [
        [
          share >= 75 ? "\u6052\u661F\u5B88\u671B\u8005" : "\u661F\u9645\u65C5\u884C\u5BB6",
          top[0][0] + " \u5360\u5168\u5E74\u7528\u91CF\u7684 " + share + "%"
        ],
        [
          ["\u5348\u591C\u89C2\u661F\u4EBA", "\u6668\u5149\u6355\u624B", "\u767D\u663C\u9886\u822A\u5458", "\u66AE\u8272\u8FFD\u5149\u8005"][Math.floor(hour / 6)],
          hour + " \u70B9\u662F\u56DE\u590D\u4E0E\u538B\u7F29\u8BB0\u5F55\u6700\u591A\u7684\u65F6\u6BB5"
        ],
        [
          daysCount >= 30 ? "\u957F\u822A\u63A2\u7D22\u5BB6" : "\u661F\u56FE\u7ED8\u5236\u8005",
          daysCount + " \u4E2A\u6D3B\u8DC3\u65E5\uFF0C\u7559\u4E0B " + count + " \u6761\u7528\u91CF\u8BB0\u5F55"
        ]
      ]
    };
  }

  // src/style.css
  var style_default = ':host {\n  display: block;\n  color-scheme: dark;\n}\n* {\n  box-sizing: border-box;\n}\nmain {\n  height: 100%;\n  isolation: isolate;\n  position: relative;\n  background: #061226;\n  color: white;\n  display: flex;\n  flex-direction: column;\n  font:\n    14px system-ui,\n    sans-serif;\n  text-align: center;\n  overflow: auto;\n  container-type: inline-size;\n}\n.sky {\n  position: absolute;\n  inset: 0;\n  width: 100%;\n  height: 100%;\n  z-index: -1;\n  pointer-events: none;\n}\nheader,\nfooter {\n  padding: clamp(14px, 5cqw, 35px);\n  flex: none;\n}\nheader {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  letter-spacing: 2.4px;\n  font-size: 12px;\n  color: #cae3ff;\n}\nselect,\nbutton {\n  font: inherit;\n  cursor: pointer;\n  background: none;\n  border: none;\n  color: inherit;\n}\nselect {\n  border: 1px solid #abcaff54;\n  border-radius: 20px;\n  padding: 6px 12px;\n  font-size: 14px;\n  background: #0e1b32;\n}\nsection {\n  display: flex;\n  flex: 1 0 auto;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 0 5%;\n  min-height: 350px;\n}\nsection > * {\n  animation: rise 0.52s ease-out both;\n}\n@keyframes rise {\n  from {\n    opacity: 0;\n    transform: translateY(14px) scale(0.96);\n  }\n}\nh1 {\n  margin: 12px 0 8px;\n  font-size: clamp(24px, 8.5cqw, 48px);\n  letter-spacing: 0.02em;\n}\np,\n.detail,\nsection > button:not(.pack) {\n  margin: 0;\n  color: #bcd0ec;\n  line-height: 1.7;\n  font-size: clamp(13px, 3.5cqw, 16px);\n}\n.scene {\n  width: min(100%, 650px);\n  height: clamp(180px, 38vh, 500px);\n  margin: 1vh 0;\n}\n.metric {\n  font-size: clamp(24px, 10cqw, 62px);\n  letter-spacing: -0.04em;\n  line-height: 1.24;\n  font-weight: 800;\n  background: linear-gradient(\n    115deg,\n    #f7defe,\n    #c4efff,\n    #d7ffed,\n    #ffe6c4,\n    #fcdffc\n  );\n  background-clip: text;\n  color: transparent;\n  overflow-wrap: anywhere;\n  max-width: 100%;\n  margin-bottom: 8px;\n}\n.detail {\n  font-variant-numeric: tabular-nums;\n}\nsection > button:not(.pack) {\n  color: #a2e5ff;\n  margin-top: 12px;\n  padding: 8px;\n}\nnav,\n.actions {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 10px;\n}\nnav {\n  gap: 0;\n  margin-bottom: 12px;\n}\nnav button {\n  padding: 10px 5px;\n}\nnav button:after {\n  content: "";\n  display: block;\n  width: 6px;\n  height: 6px;\n  background: #7890ae88;\n  border-radius: 6px;\n}\nnav .current:after {\n  width: 25px;\n  background: #d7f3ff;\n}\n.actions button {\n  border-radius: 32px;\n  height: 48px;\n}\n#next {\n  background: linear-gradient(110deg, #caf0ff, #e6e2ff 70%, #ffe6d5);\n  color: #0a1a30;\n  font-size: 16px;\n  font-weight: 650;\n  width: min(100%, 300px);\n}\n#back {\n  width: 48px;\n  flex: none;\n  border: 1px solid #b8d9ff77;\n  font-size: 21px;\n}\nbutton:hover {\n  filter: brightness(1.18);\n}\nsmall {\n  color: #ffdb94;\n}\n.pack,\n.cards button {\n  background:\n    radial-gradient(ellipse at 50% 30%, #123b6c, #141735 67%) padding-box,\n    linear-gradient(135deg, #a7ffff, #a586f4, #ffeab1, #83dfff) border-box;\n  border: 2px solid transparent;\n  box-shadow: 0 12px 55px #5095ff33;\n}\n.pack {\n  margin: 30px 0;\n  display: grid;\n  justify-items: center;\n  align-items: center;\n  width: min(56cqw, 240px);\n  aspect-ratio: 0.68;\n  letter-spacing: 2px;\n  position: relative;\n  border-block: 12px double #b1c8fc;\n  transform: rotate(-7deg);\n  animation:\n    rise 0.6s,\n    hover 4s ease-in-out infinite alternate;\n}\n@keyframes hover {\n  to {\n    transform: translateY(-8px) rotate(6deg);\n  }\n}\n.pack i,\n.cards i {\n  font: normal 90px Georgia;\n  color: #ffeabc;\n  text-shadow: 0 0 24px #ffae70;\n}\n.pack strong {\n  font-size: 32px;\n}\n.cards {\n  display: grid;\n  gap: 14px;\n  width: min(100%, 430px);\n  margin: 24px 0;\n}\n.cards button {\n  border-radius: 16px;\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  text-align: left;\n  padding: 18px;\n  min-height: 94px;\n}\n.cards button:nth-child(2) {\n  filter: hue-rotate(44deg);\n}\n.cards button:nth-child(3) {\n  filter: hue-rotate(-38deg);\n}\n.cards i {\n  font-size: 42px;\n}\n.cards strong,\n.cards span {\n  display: block;\n  overflow-wrap: anywhere;\n}\n.cards strong {\n  font-size: 19px;\n  margin-bottom: 6px;\n}\n.cards span {\n  color: #c8d6f1;\n  font-size: 13px;\n}\n.open {\n  animation: turn 0.55s;\n}\n@keyframes turn {\n  from {\n    transform: perspective(500px) rotateY(90deg);\n  }\n}\n.poster {\n  width: min(100%, 920px);\n  margin: 28px 0;\n  border-radius: 12px;\n  border: 1px solid #8199bc66;\n}\n@media (prefers-reduced-motion: reduce) {\n  * {\n    animation: none !important;\n  }\n}\n.metric.model {\n  font-size: clamp(18px, 7.6cqw, 50px);\n}\nmain {\n  container-type: size;\n}\n@container (max-height:760px) {\n  header,\n  footer {\n    padding: 14px 20px;\n  }\n  h1 {\n    font-size: clamp(24px, 7cqw, 36px);\n    margin: 4px 0 6px;\n  }\n  .scene {\n    height: clamp(170px, 34cqh, 245px);\n    margin: 0;\n  }\n  .metric:not(.model) {\n    font-size: clamp(26px, 9cqw, 48px);\n  }\n  nav {\n    margin-bottom: 6px;\n  }\n  .pack {\n    max-width: 195px;\n    margin: 18px 0;\n  }\n  .cards {\n    margin: 12px 0;\n    gap: 10px;\n  }\n  .cards button {\n    min-height: 80px;\n    padding: 12px;\n  }\n}\n@keyframes unseal {\n  to {\n    transform: scale(1.22) rotate(0);\n    filter: brightness(3);\n    opacity: 0;\n  }\n}\n.pack.unseal {\n  animation: unseal 0.38s ease-in both;\n}\n';

  // src/story.js
  function mount(host, fetchData) {
    const root = host.shadowRoot || host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${style_default}</style><main><canvas class="sky"></canvas><header><b>\u2726\u3000DSH UNIVERSE</b><select aria-label="\u7EDF\u8BA1\u5E74\u5EA6"></select></header><section aria-live="polite"></section><footer><small></small><nav></nav><div class="actions"><button id="back" aria-label="\u4E0A\u4E00\u6B65">\u2190</button><button id="next"></button></div></footer></main>`;
    const $ = (q) => root.querySelector(q), year = $("select"), section = $("section"), next = $("#next"), back = $("#back");
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let controller, step = 0, variant = 0, s, all, frame, failed, visible = true;
    function size(canvas) {
      const { width: w, height: h } = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2);
      canvas.width = w * d;
      canvas.height = h * d;
      const c = canvas.getContext("2d");
      c.scale(d, d);
      return { c, w, h };
    }
    let scene, last = 0;
    function draw(t) {
      if (!scene) return;
      const { c, w, h } = scene;
      c.clearRect(0, 0, w, h);
      c.save();
      c.translate(w / 2, h / 2);
      const k = Math.min(w / 357, h / 278);
      c.scale(k, k);
      art(c, step, t / 1e3);
      c.restore();
    }
    function tick(t) {
      if (!visible || !scene || motion.matches) return;
      if (t - last > 40) {
        draw(t);
        last = t;
      }
      frame = requestAnimationFrame(tick);
    }
    function resize() {
      cancelAnimationFrame(frame);
      const { c, w, h } = size($(".sky"));
      sky(c, w, h);
      scene = $(".scene") ? size($(".scene")) : null;
      draw(0);
      tick(performance.now());
    }
    const obs = new ResizeObserver(resize);
    obs.observe($("main"));
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      resize();
    });
    io.observe(host);
    motion.addEventListener("change", resize);
    function button(text, fn, parent) {
      const el = document.createElement("button");
      el.textContent = text;
      el.onclick = fn;
      parent.append(el);
      return el;
    }
    function page(title, sub) {
      section.innerHTML = "<h1></h1><p></p>";
      $("h1").textContent = title;
      $("p").textContent = sub;
    }
    function go(i) {
      step = i;
      variant = 0;
      render();
    }
    function render() {
      const a = analogies(s.total)[variant];
      const titles = [
        "\u4F60\u7684\u5E74\u5EA6\u5B87\u5B99",
        "\u4F60\u7684\u4E3B\u661F",
        "\u5982\u679C\u628A Token \u6362\u7B97\u6210\u2026",
        "\u4F60\u7684\u65F6\u95F4\u8F68\u8FF9",
        "\u5E74\u5EA6\u6210\u5C31\u5361\u5305",
        "\u4F60\u7684\u5E74\u5EA6\u6210\u5C31",
        "\u5E74\u5EA6\u661F\u56FE"
      ];
      const subs = [
        s.year + " \u5E74\uFF0C\u4F60\u548C " + s.top.length + " \u4E2A\u6A21\u578B\u4E00\u8D77\u822A\u884C",
        s.top.length + " \u4E2A\u6A21\u578B\uFF0C\u6309 Token \u7528\u91CF\u6392\u5217",
        a[2],
        "\u4E00\u5929\u4E2D\uFF0C" + s.hour + " \u70B9\u7684\u7528\u91CF\u8BB0\u5F55\u6700\u591A",
        "\u6839\u636E\u6A21\u578B\u504F\u597D\u3001\u6D3B\u8DC3\u65F6\u6BB5\u548C\u9891\u7387\u751F\u6210",
        "\u70B9\u51FB\u5361\u7247\uFF0C\u63ED\u6653\u4F60\u7684\u822A\u884C\u8BB0\u5F55",
        "\u4FDD\u5B58\u56FE\u7247\uFF0C\u5206\u4EAB\u8FD9\u4E00\u5E74\u7684\u65C5\u7A0B"
      ];
      page(titles[step], subs[step]);
      const append = (tag, txt, cls = "") => {
        const el = document.createElement(tag);
        el.textContent = txt;
        el.className = cls;
        section.append(el);
        return el;
      };
      const flip = () => {
        let n = 0;
        for (const [i, [name, detail]] of s.cards.entries()) {
          const el = button(
            "",
            () => {
              if (el.classList.contains("open")) return;
              el.classList.add("open");
              el.querySelector("strong").textContent = name;
              el.querySelector("span").textContent = detail;
              if (++n === 3) next.textContent = "\u67E5\u770B\u5E74\u5EA6\u661F\u56FE  \u2192";
            },
            $(".cards")
          );
          el.innerHTML = "<i>" + ["\u2727", "\u263E", "\u2735"][i] + "</i><div><strong>" + ["\u6A21\u578B\u504F\u597D", "\u6D3B\u8DC3\u65F6\u6BB5", "\u822A\u884C\u8DB3\u8FF9"][i] + "</strong><span>\u70B9\u51FB\u7FFB\u5F00</span></div>";
        }
      };
      if (step <= 3) {
        append("canvas", "", "scene");
        const [name, n] = s.top[step === 1 ? variant : 0];
        const values = [
          fmt(s.total) + " tokens",
          name,
          Number(a[0].toPrecision(3)) + " " + a[1],
          s.days + " \u4E2A\u6D3B\u8DC3\u65E5"
        ];
        append("strong", values[step], step === 1 ? "metric model" : "metric");
        append(
          "div",
          [
            s.total.toLocaleString() + " Token  \xB7  " + s.count.toLocaleString() + " \u6761\u7528\u91CF\u8BB0\u5F55",
            fmt(n) + " tokens  \xB7  \u5360\u5168\u5E74 " + Math.round(n / s.total * 100) + "%",
            s.total.toLocaleString() + " tokens",
            s.peak[0] + " \u8FBE\u5230\u5CF0\u503C  \xB7  " + fmt(s.peak[1]) + " tokens"
          ][step],
          "detail"
        );
        if (step === 2 || step === 1 && s.top.length > 1) {
          const len = step === 1 ? s.top.length : 3;
          button(
            (step === 1 ? "\u5207\u6362\u6A21\u578B" : "\u6362\u4E2A\u6BD4\u55BB") + "\u3000" + (variant + 1) + " / " + len + "\u3000\u21BB",
            () => {
              variant = (variant + 1) % len;
              render();
            },
            section
          );
        }
      } else if (step === 4) {
        const pack = button(
          "",
          () => {
            if (motion.matches) return go(5);
            pack.onanimationend = (e) => {
              if (e.animationName === "unseal" && pack.isConnected) go(5);
            };
            pack.classList.add("unseal");
          },
          section
        );
        pack.className = "pack";
        pack.innerHTML = "<b>U N I V E R S E</b><i>\u2727</i><strong>" + s.year + "</strong><span>\u2726\u30003 \u5F20\u9650\u5B9A\u5361\u3000\u2726</span>";
      } else if (step === 5) {
        append("div", "", "cards");
        flip();
      } else {
        const img = poster(s);
        img.className = "poster";
        section.append(img);
        button("\u91CD\u65B0\u63A2\u7D22\u3000\u21BB", () => go(0), section);
      }
      $("small").textContent = failed ? "\u6709 " + failed + " \u4E2A\u4F1A\u8BDD\u8BFB\u53D6\u5931\u8D25\uFF0C\u7EDF\u8BA1\u4E0D\u5B8C\u6574" : "";
      $("nav").replaceChildren();
      titles.forEach((title, i) => {
        const b = button("", () => go(i), $("nav"));
        b.title = title;
        b.setAttribute("aria-label", title);
        b.className = i === step ? "current" : "";
      });
      back.hidden = !step;
      back.onclick = () => go(step - 1);
      next.disabled = false;
      next.textContent = [
        "\u5F00\u59CB\u63A2\u7D22  \u2192",
        "\u770B\u770B\u7528\u91CF  \u2192",
        "\u67E5\u770B\u65F6\u95F4\u8F68\u8FF9  \u2192",
        "\u9886\u53D6\u5E74\u5EA6\u5361\u5305  \u2192",
        "\u62C6\u5F00\u5361\u5305  \u2726",
        "\u5168\u90E8\u7FFB\u5F00",
        "\u4FDD\u5B58\u5206\u4EAB\u56FE  \u2193"
      ][step];
      next.onclick = () => {
        if (step === 5 && $(".cards button:not(.open)")) {
          section.querySelectorAll(".cards button").forEach((b) => b.click());
          return;
        }
        if (step === 4) return $(".pack").click();
        if (step !== 6) return go(step + 1);
        const link = document.createElement("a");
        link.href = $(".poster").toDataURL();
        link.download = "DSH-Universe-" + s.year + ".png";
        link.click();
      };
      resize();
    }
    function select() {
      s = report(all, +year.value);
      if (s) return go(0);
      cancelAnimationFrame(frame);
      scene = null;
      $("nav").replaceChildren();
      back.hidden = true;
      page(year.value + " \u5E74\u6682\u65E0\u8BB0\u5F55", "\u6709\u6A21\u578B\u7528\u91CF\u540E\uFF0C\u518D\u6765\u63A2\u7D22\u4F60\u7684\u5B87\u5B99\u3002");
      next.textContent = "\u91CD\u65B0\u8BFB\u53D6";
      next.onclick = start;
    }
    year.onchange = select;
    async function start() {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      next.disabled = true;
      next.textContent = "\u6B63\u5728\u8BFB\u53D6\u2026";
      back.hidden = true;
      page("\u6B63\u5728\u7ED8\u5236\u661F\u56FE", "\u8BFB\u53D6 DSH \u53EF\u89C1\u4F1A\u8BDD\u7684\u7528\u91CF\u8BB0\u5F55");
      try {
        const data = await fetchData(signal, (i, n) => {
          $("p").textContent = "\u5DF2\u8BFB\u53D6 " + i + " / " + n + " \u4E2A\u4F1A\u8BDD";
        });
        if (signal.aborted) return;
        all = data.all;
        failed = data.failed;
        if (failed && !all.length) throw Error();
        const years = new Set(
          Array.from(
            { length: Math.max(1, (/* @__PURE__ */ new Date()).getFullYear() - 2025) },
            (_, i) => 2026 + i
          )
        );
        year.replaceChildren(
          ...[...years].filter((y) => y >= 2026).sort((a, b) => b - a).map((y) => new Option(y, y))
        );
        if (all.length)
          year.value = [...year.options].find((o) => report(all, +o.value))?.value || year.value;
        next.disabled = false;
        select();
      } catch {
        if (signal.aborted) return;
        page("\u6682\u65F6\u65E0\u6CD5\u8BFB\u53D6\u7528\u91CF", "\u8BF7\u68C0\u67E5 DSH \u4F1A\u8BDD\u8FDE\u63A5\u540E\u91CD\u8BD5\u3002");
        next.disabled = false;
        next.textContent = "\u91CD\u8BD5";
        next.onclick = start;
      }
    }
    start();
    return () => {
      controller.abort();
      obs.disconnect();
      io.disconnect();
      motion.removeEventListener("change", resize);
      cancelAnimationFrame(frame);
      root.replaceChildren();
    };
  }

  // src/plugin.js
  var id = "@local/dsh-open-universe";
  window.__ModuleLoader__.load({
    id,
    factory(require2) {
      const R = require2("react");
      function Planet({ size = 20, className }) {
        return R.createElement(
          "svg",
          {
            width: size,
            height: size,
            className,
            viewBox: "0 0 48 48",
            fill: "none",
            stroke: "currentColor",
            strokeWidth: 3
          },
          R.createElement("circle", { cx: 24, cy: 24, r: 14 }),
          R.createElement("ellipse", {
            cx: 24,
            cy: 24,
            rx: 24,
            ry: 6,
            transform: "rotate(-30 24 24)"
          })
        );
      }
      return {
        name: "open-universe",
        inject: ["sidebarRightTabs", "slots", "remote", "remote.session"],
        apply(ctx) {
          function Body() {
            const ref = R.useRef(null);
            R.useEffect(
              () => mount(
                ref.current,
                (signal, progress) => load(ctx.remote.session, signal, progress)
              ),
              []
            );
            return R.createElement("div", {
              ref,
              style: {
                width: "100%",
                height: "100%",
                minHeight: 0,
                overflow: "hidden"
              }
            });
          }
          ctx.effect(
            () => ctx.sidebarRightTabs.register({
              id,
              kind: "open-universe",
              title: () => "\u5E74\u5EA6\u5B87\u5B99",
              guide: [
                {
                  id: "universe",
                  order: 25,
                  title: () => "\u5E74\u5EA6\u5B87\u5B99",
                  description: () => "\u56DE\u987E\u6A21\u578B\u4E0E Token \u7528\u91CF\uFF0C\u5F00\u542F\u5E74\u5EA6\u5361\u5305",
                  icon: Planet
                }
              ]
            }),
            "universe: guide"
          );
          ctx.effect(
            () => ctx.slots.inject(
              "sidebar.right.pane.tab",
              () => ctx.slots.register(
                { name: "sidebar.right.pane.tab", key: id },
                Body
              )
            ),
            "universe: tab"
          );
        }
      };
    }
  });
})();
