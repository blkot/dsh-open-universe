// src/host-scan.js
import { setImmediate as yieldHost } from "node:timers/promises";

// node_modules/.pnpm/@noble+hashes@1.8.0/node_modules/@noble/hashes/esm/utils.js
function isBytes(a) {
  return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
}
function abytes(b, ...lengths) {
  if (!isBytes(b))
    throw new Error("Uint8Array expected");
  if (lengths.length > 0 && !lengths.includes(b.length))
    throw new Error("Uint8Array expected of length " + lengths + ", got length=" + b.length);
}
function aexists(instance, checkFinished = true) {
  if (instance.destroyed)
    throw new Error("Hash instance has been destroyed");
  if (checkFinished && instance.finished)
    throw new Error("Hash#digest() has already been called");
}
function aoutput(out, instance) {
  abytes(out);
  const min = instance.outputLen;
  if (out.length < min) {
    throw new Error("digestInto() expects output buffer of length at least " + min);
  }
}
function clean(...arrays) {
  for (let i = 0; i < arrays.length; i++) {
    arrays[i].fill(0);
  }
}
function createView(arr) {
  return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
}
function rotr(word, shift) {
  return word << 32 - shift | word >>> shift;
}
function utf8ToBytes(str) {
  if (typeof str !== "string")
    throw new Error("string expected");
  return new Uint8Array(new TextEncoder().encode(str));
}
function toBytes(data) {
  if (typeof data === "string")
    data = utf8ToBytes(data);
  abytes(data);
  return data;
}
var Hash = class {
};
function createHasher(hashCons) {
  const hashC = (msg) => hashCons().update(toBytes(msg)).digest();
  const tmp = hashCons();
  hashC.outputLen = tmp.outputLen;
  hashC.blockLen = tmp.blockLen;
  hashC.create = () => hashCons();
  return hashC;
}

// node_modules/.pnpm/@noble+hashes@1.8.0/node_modules/@noble/hashes/esm/_md.js
function setBigUint64(view, byteOffset, value, isLE) {
  if (typeof view.setBigUint64 === "function")
    return view.setBigUint64(byteOffset, value, isLE);
  const _32n = BigInt(32);
  const _u32_max = BigInt(4294967295);
  const wh = Number(value >> _32n & _u32_max);
  const wl = Number(value & _u32_max);
  const h = isLE ? 4 : 0;
  const l = isLE ? 0 : 4;
  view.setUint32(byteOffset + h, wh, isLE);
  view.setUint32(byteOffset + l, wl, isLE);
}
function Chi(a, b, c) {
  return a & b ^ ~a & c;
}
function Maj(a, b, c) {
  return a & b ^ a & c ^ b & c;
}
var HashMD = class extends Hash {
  constructor(blockLen, outputLen, padOffset, isLE) {
    super();
    this.finished = false;
    this.length = 0;
    this.pos = 0;
    this.destroyed = false;
    this.blockLen = blockLen;
    this.outputLen = outputLen;
    this.padOffset = padOffset;
    this.isLE = isLE;
    this.buffer = new Uint8Array(blockLen);
    this.view = createView(this.buffer);
  }
  update(data) {
    aexists(this);
    data = toBytes(data);
    abytes(data);
    const { view, buffer, blockLen } = this;
    const len = data.length;
    for (let pos = 0; pos < len; ) {
      const take = Math.min(blockLen - this.pos, len - pos);
      if (take === blockLen) {
        const dataView = createView(data);
        for (; blockLen <= len - pos; pos += blockLen)
          this.process(dataView, pos);
        continue;
      }
      buffer.set(data.subarray(pos, pos + take), this.pos);
      this.pos += take;
      pos += take;
      if (this.pos === blockLen) {
        this.process(view, 0);
        this.pos = 0;
      }
    }
    this.length += data.length;
    this.roundClean();
    return this;
  }
  digestInto(out) {
    aexists(this);
    aoutput(out, this);
    this.finished = true;
    const { buffer, view, blockLen, isLE } = this;
    let { pos } = this;
    buffer[pos++] = 128;
    clean(this.buffer.subarray(pos));
    if (this.padOffset > blockLen - pos) {
      this.process(view, 0);
      pos = 0;
    }
    for (let i = pos; i < blockLen; i++)
      buffer[i] = 0;
    setBigUint64(view, blockLen - 8, BigInt(this.length * 8), isLE);
    this.process(view, 0);
    const oview = createView(out);
    const len = this.outputLen;
    if (len % 4)
      throw new Error("_sha2: outputLen should be aligned to 32bit");
    const outLen = len / 4;
    const state = this.get();
    if (outLen > state.length)
      throw new Error("_sha2: outputLen bigger than state");
    for (let i = 0; i < outLen; i++)
      oview.setUint32(4 * i, state[i], isLE);
  }
  digest() {
    const { buffer, outputLen } = this;
    this.digestInto(buffer);
    const res = buffer.slice(0, outputLen);
    this.destroy();
    return res;
  }
  _cloneInto(to) {
    to || (to = new this.constructor());
    to.set(...this.get());
    const { blockLen, buffer, length, finished, destroyed, pos } = this;
    to.destroyed = destroyed;
    to.finished = finished;
    to.length = length;
    to.pos = pos;
    if (length % blockLen)
      to.buffer.set(buffer);
    return to;
  }
  clone() {
    return this._cloneInto();
  }
};
var SHA256_IV = /* @__PURE__ */ Uint32Array.from([
  1779033703,
  3144134277,
  1013904242,
  2773480762,
  1359893119,
  2600822924,
  528734635,
  1541459225
]);

// node_modules/.pnpm/@noble+hashes@1.8.0/node_modules/@noble/hashes/esm/sha2.js
var SHA256_K = /* @__PURE__ */ Uint32Array.from([
  1116352408,
  1899447441,
  3049323471,
  3921009573,
  961987163,
  1508970993,
  2453635748,
  2870763221,
  3624381080,
  310598401,
  607225278,
  1426881987,
  1925078388,
  2162078206,
  2614888103,
  3248222580,
  3835390401,
  4022224774,
  264347078,
  604807628,
  770255983,
  1249150122,
  1555081692,
  1996064986,
  2554220882,
  2821834349,
  2952996808,
  3210313671,
  3336571891,
  3584528711,
  113926993,
  338241895,
  666307205,
  773529912,
  1294757372,
  1396182291,
  1695183700,
  1986661051,
  2177026350,
  2456956037,
  2730485921,
  2820302411,
  3259730800,
  3345764771,
  3516065817,
  3600352804,
  4094571909,
  275423344,
  430227734,
  506948616,
  659060556,
  883997877,
  958139571,
  1322822218,
  1537002063,
  1747873779,
  1955562222,
  2024104815,
  2227730452,
  2361852424,
  2428436474,
  2756734187,
  3204031479,
  3329325298
]);
var SHA256_W = /* @__PURE__ */ new Uint32Array(64);
var SHA256 = class extends HashMD {
  constructor(outputLen = 32) {
    super(64, outputLen, 8, false);
    this.A = SHA256_IV[0] | 0;
    this.B = SHA256_IV[1] | 0;
    this.C = SHA256_IV[2] | 0;
    this.D = SHA256_IV[3] | 0;
    this.E = SHA256_IV[4] | 0;
    this.F = SHA256_IV[5] | 0;
    this.G = SHA256_IV[6] | 0;
    this.H = SHA256_IV[7] | 0;
  }
  get() {
    const { A, B, C, D, E, F, G, H } = this;
    return [A, B, C, D, E, F, G, H];
  }
  // prettier-ignore
  set(A, B, C, D, E, F, G, H) {
    this.A = A | 0;
    this.B = B | 0;
    this.C = C | 0;
    this.D = D | 0;
    this.E = E | 0;
    this.F = F | 0;
    this.G = G | 0;
    this.H = H | 0;
  }
  process(view, offset) {
    for (let i = 0; i < 16; i++, offset += 4)
      SHA256_W[i] = view.getUint32(offset, false);
    for (let i = 16; i < 64; i++) {
      const W15 = SHA256_W[i - 15];
      const W2 = SHA256_W[i - 2];
      const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
      const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
      SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
    }
    let { A, B, C, D, E, F, G, H } = this;
    for (let i = 0; i < 64; i++) {
      const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
      const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
      const sigma0 = rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22);
      const T2 = sigma0 + Maj(A, B, C) | 0;
      H = G;
      G = F;
      F = E;
      E = D + T1 | 0;
      D = C;
      C = B;
      B = A;
      A = T1 + T2 | 0;
    }
    A = A + this.A | 0;
    B = B + this.B | 0;
    C = C + this.C | 0;
    D = D + this.D | 0;
    E = E + this.E | 0;
    F = F + this.F | 0;
    G = G + this.G | 0;
    H = H + this.H | 0;
    this.set(A, B, C, D, E, F, G, H);
  }
  roundClean() {
    clean(SHA256_W);
  }
  destroy() {
    this.set(0, 0, 0, 0, 0, 0, 0, 0);
    clean(this.buffer);
  }
};
var sha256 = /* @__PURE__ */ createHasher(() => new SHA256());

// src/achievements.js
var catalog = {
  M01: {
    id: "M01",
    name: "\u5B64\u661F\u5B88\u671B\u8005",
    title: "SOLUS",
    template: "\u5168\u5E74\u53EA\u70B9\u4EAE {top} \xB7 100% \u7684\u7528\u91CF\u90FD\u7ED9\u4E86\u5B83"
  },
  M02: {
    id: "M02",
    name: "\u4E3B\u661F\u4F34\u822A",
    title: "PRIME",
    template: "{top} \u5360 {share}% \xB7 \u53E6\u4E00\u9897\u661F\u4E5F\u7559\u4E0B\u4E86\u5149"
  },
  M03: {
    id: "M03",
    name: "\u53CC\u661F\u5171\u821E",
    title: "BINARY",
    template: "{top} \u5360 {share}% \xB7 \u4E24\u4E2A\u6A21\u578B\uFF0C\u5404\u6709\u4E3B\u573A"
  },
  M04: {
    id: "M04",
    name: "\u6052\u661F\u5B88\u671B\u8005",
    title: "VIGIL",
    template: "{top} \u5360 {share}% \xB7 {N} \u4E2A\u6A21\u578B\u4E0E\u5B83\u540C\u884C"
  },
  M05: {
    id: "M05",
    name: "\u4F17\u661F\u62F1\u6708",
    title: "ORBIT",
    template: "{top} \u5360 {share}% \xB7 {N} \u4E2A\u6A21\u578B\u7EC4\u6210\u661F\u7CFB\u8054\u76DF"
  },
  M06: {
    id: "M06",
    name: "\u661F\u7CFB\u8054\u76DF",
    title: "NEXUS",
    template: "{top} \u5360 {share}% \xB7 {N} \u4E2A\u6A21\u578B\u7EC4\u6210\u661F\u7CFB\u8054\u76DF"
  },
  M07: {
    id: "M07",
    name: "\u661F\u9645\u65C5\u884C\u5BB6",
    title: "ROVER",
    template: "\u5168\u5E74\u6362\u8FC7 {N} \u4E2A\u6A21\u578B \xB7 \u6700\u5E38\u7528\u5360 {share}%"
  },
  M08: {
    id: "M08",
    name: "\u7FA4\u661F\u6536\u85CF\u5BB6",
    title: "COSMOS",
    template: "\u5168\u5E74\u70B9\u4EAE {N} \u4E2A\u6A21\u578B \xB7 \u6700\u5E38\u7528\u4EC5\u5360 {share}%"
  },
  T01: {
    id: "T01",
    name: "\u5348\u591C\u89C2\u661F\u4EBA",
    title: "NIGHTOWL",
    template: "{H} \u70B9\u6700\u5E38\u4EAE\u8D77 \xB7 {\u7A97\u53E3} \u5360\u5168\u5E74\u8BB0\u5F55\u7684 {bs}%"
  },
  T02: {
    id: "T02",
    name: "\u62C2\u6653\u6446\u6E21\u4EBA",
    title: "EOS",
    template: "{H} \u70B9\u6700\u5E38\u4EAE\u8D77 \xB7 {\u7A97\u53E3} \u5360\u5168\u5E74\u8BB0\u5F55\u7684 {bs}%"
  },
  T03: {
    id: "T03",
    name: "\u6668\u5149\u6355\u624B",
    title: "AURORA",
    template: "{H} \u70B9\u6700\u5E38\u4EAE\u8D77 \xB7 {\u7A97\u53E3} \u5360\u5168\u5E74\u8BB0\u5F55\u7684 {bs}%"
  },
  T04: {
    id: "T04",
    name: "\u65E5\u4E0A\u94F8\u661F\u5E08",
    title: "VULCAN",
    template: "{H} \u70B9\u6700\u5E38\u4EAE\u8D77 \xB7 {\u7A97\u53E3} \u5360\u5168\u5E74\u8BB0\u5F55\u7684 {bs}%"
  },
  T05: {
    id: "T05",
    name: "\u767D\u663C\u9886\u822A\u5458",
    title: "ZENITH",
    template: "{H} \u70B9\u6700\u5E38\u4EAE\u8D77 \xB7 {\u7A97\u53E3} \u5360\u5168\u5E74\u8BB0\u5F55\u7684 {bs}%"
  },
  T06: {
    id: "T06",
    name: "\u659C\u9633\u6F2B\u6E38\u8005",
    title: "DRIFTER",
    template: "{H} \u70B9\u6700\u5E38\u4EAE\u8D77 \xB7 {\u7A97\u53E3} \u5360\u5168\u5E74\u8BB0\u5F55\u7684 {bs}%"
  },
  T07: {
    id: "T07",
    name: "\u66AE\u8272\u8FFD\u5149\u8005",
    title: "VESPER",
    template: "{H} \u70B9\u6700\u5E38\u4EAE\u8D77 \xB7 {\u7A97\u53E3} \u5360\u5168\u5E74\u8BB0\u5F55\u7684 {bs}%"
  },
  T08: {
    id: "T08",
    name: "\u591C\u822A\u7EC7\u661F\u5E08",
    title: "WEAVER",
    template: "{H} \u70B9\u6700\u5E38\u4EAE\u8D77 \xB7 {\u7A97\u53E3} \u5360\u5168\u5E74\u8BB0\u5F55\u7684 {bs}%"
  },
  D01: {
    id: "D01",
    name: "\u661F\u56FE\u7ED8\u5236\u8005",
    title: "ATLAS",
    template: "{D} \u4E2A\u6D3B\u8DC3\u65E5 \xB7 \u6BCF\u4E00\u6B21\u70B9\u4EAE\u90FD\u88AB\u661F\u56FE\u8BB0\u4F4F"
  },
  D02: {
    id: "D02",
    name: "\u957F\u822A\u63A2\u7D22\u5BB6",
    title: "VOYAGER",
    template: "{D} \u4E2A\u6D3B\u8DC3\u65E5 \xB7 \u4E00\u6761\u8D2F\u7A7F\u5168\u5E74\u7684\u957F\u822A\u8FF9"
  },
  D03: {
    id: "D03",
    name: "\u5B63\u98CE\u65C5\u4EBA",
    title: "MONSOON",
    template: "{D} \u4E2A\u6D3B\u8DC3\u65E5 \xB7 \u6700\u96C6\u4E2D\u7684\u4E00\u5B63\u5360 {qs}% \u7684\u6D3B\u8DC3\u65E5"
  },
  D04: {
    id: "D04",
    name: "\u5468\u672B\u5B87\u822A\u5458",
    title: "OTIUM",
    template: "{D} \u4E2A\u6D3B\u8DC3\u65E5 \xB7 \u5468\u672B\u5360 {ws}% \u7684\u6D3B\u8DC3\u65E5"
  },
  D05: {
    id: "D05",
    name: "\u8FDC\u822A\u5F52\u5BA2",
    title: "NOSTOS",
    template: "{D} \u4E2A\u6D3B\u8DC3\u65E5 \xB7 \u6700\u957F\u505C\u822A {G} \u5929\u540E\u5F52\u6765"
  },
  D06: {
    id: "D06",
    name: "\u8FDE\u661F\u8DD1\u8005",
    title: "STREAK",
    template: "{D} \u4E2A\u6D3B\u8DC3\u65E5 \xB7 \u6700\u957F\u8FDE\u7EED {L} \u5929\u4E0D\u65AD\u822A"
  },
  D07: {
    id: "D07",
    name: "\u56DB\u5B63\u5DE1\u6E38\u8005",
    title: "SEASONS",
    template: "{D} \u4E2A\u6D3B\u8DC3\u65E5 \xB7 \u56DB\u5B63\u90FD\u7559\u4E0B\u4E86\u8DB3\u8FF9"
  },
  D08: {
    id: "D08",
    name: "\u661F\u6E2F\u5E38\u5BA2",
    title: "HAVEN",
    template: "{M} \u4E2A\u6708\u91CC\u7A33\u6B65\u70B9\u4EAE {D} \u4E2A\u6D3B\u8DC3\u65E5"
  }
};
var orders = ["MTD", "MDT", "TMD", "TDM", "DMT", "DTM"];
var foilSource = (year, genesis) => "dsh-universe-foil-v1:" + year + ":" + genesis;
function visualSeed(year, genesis) {
  return new DataView(sha256(foilSource(year, genesis)).buffer).getUint32(0);
}
function packOrder(year, genesis) {
  const base = foilSource(year, genesis);
  for (let round = 0; ; round++) {
    const digest = sha256(round ? base + ":" + round : base);
    for (const byte of digest) if (byte < 252) return orders[byte % 6];
  }
}
function achievements({ year, top, total, count, hour, calendar }, hours, genesis) {
  const N = top.length, ratio = top[0][1] / total;
  const model = N === 1 ? 1 : N === 2 ? ratio >= 0.8 ? 2 : 3 : ratio >= 0.8 ? 4 : ratio >= 0.6 ? 5 : ratio >= 0.4 ? 6 : N <= 5 ? 7 : 8;
  const start = hour - hour % 3;
  const hourly = Array.from({ length: 24 }, (_, h) => hours.get(h) || 0);
  const active = calendar.filter((d) => d.tokens);
  const D = active.length, quarters = [0, 0, 0, 0], months = /* @__PURE__ */ new Set();
  let weekends = 0, G = 0, L = 0, run = 0, last;
  for (const { index } of active) {
    const date2 = new Date(Date.UTC(year, 0, index + 1)), month = date2.getUTCMonth();
    quarters[Math.floor(month / 3)]++;
    months.add(month);
    if (date2.getUTCDay() % 6 === 0) weekends++;
    if (last !== void 0) G = Math.max(G, index - last - 1);
    run = index === last + 1 ? run + 1 : 1;
    L = Math.max(L, run);
    last = index;
  }
  const qs = Math.max(...quarters) / D, ws = weekends / D;
  const date = D < 30 ? 1 : D >= 150 ? 2 : qs >= 0.6 ? 3 : ws >= 0.6 ? 4 : G >= 60 ? 5 : L >= 14 ? 6 : quarters.every(Boolean) ? 7 : 8;
  const ids = { M: "M0" + model, T: "T0" + (start / 3 + 1), D: "D0" + date };
  const fmt = (n) => String(n).padStart(2, "0");
  const fields = {
    N,
    top: top[0][0],
    share: Math.round(ratio * 100),
    H: hour,
    \u7A97\u53E3: fmt(start) + "\u2013" + fmt(start + 2) + " \u70B9",
    bs: Math.round(
      100 * hourly.slice(start, start + 3).reduce((a, b) => a + b, 0) / count
    ),
    D,
    qs: Math.round(qs * 100),
    ws: Math.round(ws * 100),
    G,
    L,
    M: months.size
  };
  return [...packOrder(year, genesis)].map((series, i) => {
    const { id, name, title, template } = catalog[ids[series]];
    return {
      id,
      name,
      title,
      detail: template.replace(/\{([^}]+)\}/g, (_, key) => fields[key]),
      foil: i === 2
    };
  });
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
        key: JSON.stringify([
          type,
          time,
          tokens,
          data.message?.id || null,
          data.message?.id ? null : seq
        ]),
        local: !data.message?.id,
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
        local: r.local,
        time: r.time,
        tokens: r.tokens,
        model: r.own || model
      });
  });
  return out;
}
function sessionCollector(cutoff) {
  const rows = [];
  let genesis = Infinity;
  return {
    add(record) {
      const { type, time } = record.event;
      if (time >= cutoff) return;
      if ((type === "user/message" || type === "assistant/message") && Number.isSafeInteger(time) && time > 0 && time <= 864e13)
        genesis = Math.min(genesis, time);
      const usage = compact(record);
      if (usage) rows.push(usage);
    },
    finish() {
      return { usage: calls(rows), genesis };
    }
  };
}
async function collectSessions(items, signal, progress, readOne, resume) {
  const list = items.filter(
    (x) => !x.blank && x.origin !== "subagent" && x.origin !== "side"
  );
  const completed = /* @__PURE__ */ new Map();
  const pending = list.filter(({ sessionId }) => {
    if (!resume?.has(sessionId)) return true;
    completed.set(sessionId, resume.get(sessionId));
    return false;
  });
  let next = 0, done = 0, failed = 0, genesis = Infinity;
  async function worker() {
    while (next < pending.length) {
      signal.throwIfAborted();
      const i = next++;
      try {
        const id = pending[i].sessionId;
        completed.set(id, await readOne(id));
      } catch {
        signal.throwIfAborted();
        failed++;
      }
      signal.throwIfAborted();
      progress(++done, pending.length);
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(3, pending.length) }, worker)
  );
  const unique = /* @__PURE__ */ new Map();
  for (const { sessionId } of list) {
    const batch = completed.get(sessionId);
    if (!batch) continue;
    genesis = Math.min(genesis, batch.genesis);
    for (const row of batch.usage) {
      const key = row.local ? JSON.stringify([sessionId, row.key]) : row.key;
      unique.set(key, row);
    }
  }
  return {
    all: [...unique.values()],
    sessions: list.length,
    resume: failed ? completed : void 0,
    genesis: Number.isFinite(genesis) ? genesis : null,
    failed
  };
}
var rank = (m, tie = (a, b) => a - b) => [...m].sort((a, b) => b[1] - a[1] || tie(a[0], b[0]));
function report(all, year, genesis = null, zone) {
  const clock = zone && new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23"
  });
  let firstUsage = Infinity;
  let total = 0, count = 0;
  const dayMs = 864e5;
  const jan = Date.UTC(year, 0, 1);
  const calendar = Array.from(
    { length: (Date.UTC(year + 1, 0, 1) - jan) / dayMs },
    (_, index) => {
      const day = new Date(jan + index * dayMs);
      return {
        index,
        label: day.getUTCMonth() + 1 + "\u6708" + day.getUTCDate() + "\u65E5",
        tokens: 0
      };
    }
  );
  const first = /* @__PURE__ */ new Map(), models = /* @__PURE__ */ new Map(), hours = /* @__PURE__ */ new Map();
  const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
  for (const { time, tokens, model } of all) {
    const d = new Date(time);
    if (d.getTime() > 0) firstUsage = Math.min(firstUsage, d.getTime());
    if (!Number.isFinite(d.getTime())) continue;
    const parts = clock && Object.fromEntries(
      clock.formatToParts(d).map((p) => [p.type, Number(p.value)])
    );
    if ((parts ? parts.year : d.getFullYear()) !== year) continue;
    const month = parts ? parts.month - 1 : d.getMonth();
    const date = parts ? parts.day : d.getDate();
    total += tokens;
    count++;
    calendar[(Date.UTC(year, month, date) - jan) / dayMs].tokens += tokens;
    first.set(model, Math.min(first.get(model) ?? Infinity, d.getTime()));
    add(models, model, tokens);
    add(hours, parts ? parts.hour : d.getHours(), 1);
  }
  if (!count) return null;
  const top = rank(
    models,
    (a, b) => first.get(a) - first.get(b) || (a < b ? -1 : a > b ? 1 : 0)
  ), hour = rank(hours)[0][0], share = Math.round(100 * top[0][1] / total);
  const daysCount = calendar.filter((day) => day.tokens > 0).length;
  const stats = {
    total,
    count,
    top,
    hour,
    share,
    days: daysCount,
    calendar,
    peak: calendar.reduce(
      (best, day) => day.tokens > best[1] ? [day.label, day.tokens] : best,
      [null, 0]
    ),
    year
  };
  const origin = genesis ?? firstUsage;
  return {
    ...stats,
    visualSeed: visualSeed(year, origin),
    cards: achievements(stats, hours, origin)
  };
}

// src/host-scan.js
async function scan(controller, query, signal, progress, { cutoff, zone }, retry) {
  const { items } = await controller.list({}, signal);
  async function readOne(id) {
    await yieldHost(void 0, { signal });
    const observation = await query.observeSession(id, {
      signal,
      projectionMode: "none"
    });
    try {
      const { header, events } = observation;
      if (header.id !== id || header.cwd === void 0 || header.origin === "side" || header.origin === "subagent")
        throw Error("Session no longer visible");
      const collector = sessionCollector(cutoff);
      for (const event of events) collector.add({ event });
      return collector.finish();
    } finally {
      observation[Symbol.dispose]();
    }
  }
  const { all, genesis, failed, sessions, resume } = await collectSessions(
    items,
    signal,
    progress,
    readOne,
    retry
  );
  return { stats: report(all, 2026, genesis, zone), failed, sessions, resume };
}
export {
  scan
};
/*! Bundled license information:

@noble/hashes/esm/utils.js:
  (*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) *)
*/
