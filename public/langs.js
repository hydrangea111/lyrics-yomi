/* 가사 독음 달기 - 유럽어·영어·러시아어·광동어 (한글 변환 엔진 + 언어별 규칙) */
(function (root) {
  "use strict";
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
  const JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ",
    "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];
  const syl = (c, v, j) => String.fromCharCode(0xAC00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(j || ""));
  const CODA_OK = new Set(["ㄹ", "ㅁ", "ㄴ", "ㅇ"]);
  const NO_GLIDE = { "ㅑ": "ㅏ", "ㅕ": "ㅓ", "ㅛ": "ㅗ", "ㅠ": "ㅜ", "ㅖ": "ㅔ", "ㅒ": "ㅐ" };
  const PAL = {
    y: { "ㅏ": "ㅑ", "ㅐ": "ㅒ", "ㅓ": "ㅕ", "ㅔ": "ㅖ", "ㅗ": "ㅛ", "ㅜ": "ㅠ" },
    w: { "ㅏ": "ㅘ", "ㅐ": "ㅙ", "ㅓ": "ㅝ", "ㅔ": "ㅞ", "ㅗ": "ㅝ", "ㅣ": "ㅟ" },
  };
  const CL_FIRST = new Set(["ㅂ", "ㅍ", "ㅋ", "ㄱ", "ㅅ"]);   // 블라, 플라, 클라, 글라, 슬라

  /* 토큰: {c:자음 자모, l:설측음, nocoda:받침 금지, coda:받침 강제} / {v:모음 자모} / {g:'y'|'w'} */
  function mergeGlides(tk) {
    const out = [];
    for (let i = 0; i < tk.length; i++) {
      const t = tk[i];
      if (t.g) {
        const n = tk[i + 1];
        if (n && n.v) { out.push({ v: PAL[t.g][n.v] || n.v }); i++; }
        else out.push({ v: t.g === "y" ? "ㅣ" : "ㅜ" });
      } else out.push(t);
    }
    return out;
  }

  function hangulize(tokens) {
    const tk = mergeGlides(tokens), out = [];
    const open = () => {
      const s = out[out.length - 1];
      return !!s && s >= "가" && s <= "힣" && (s.charCodeAt(0) - 0xAC00) % 28 === 0;
    };
    const addCoda = (j) => { const s = out.pop(); out.push(String.fromCharCode(s.charCodeAt(0) + JONG.indexOf(j))); };
    for (let i = 0; i < tk.length; i++) {
      const t = tk[i], n = tk[i + 1];
      if (t.v) { out.push(syl("ㅇ", t.v)); continue; }
      let c = t.c;
      if (t.coda && open() && JONG.includes(c)) { addCoda(c); continue; }
      if (c === "ㄹ" && !t.l && n && n.l && tk[i + 2] && tk[i + 2].v && open()) { addCoda("ㄹ"); continue; }   // rl → ㄹㄹ (Carlos 칼로스)
      if (t.coda && c === "ㄹ" && n && n.l) continue;   // 어두 gli·lh: 앞에 받침으로 붙일 음절이 없으면 생략
      if (t.l && n && n.v && i > 0 && tk[i - 1].v && open()) addCoda("ㄹ");   // 모음 사이 l → ㄹㄹ (hello→헬로)
      if (n && n.v) {
        let v = n.v;
        if ("ㅈㅊㅉ".includes(c)) v = NO_GLIDE[v] || v;
        out.push(syl(c, v)); i++; continue;
      }
      if (CL_FIRST.has(c) && n && n.l && tk[i + 2] && tk[i + 2].v) { out.push(syl(c, "ㅡ", "ㄹ")); continue; }
      if (!t.nocoda && CODA_OK.has(c) && open()) { addCoda(c); continue; }
      out.push(syl(c, "ㅡ"));
    }
    return out.join("");
  }

  const V = (v) => ({ v });
  const C = (c, o) => Object.assign({ c }, o || {});
  const G = (g) => ({ g });

  /* ---------------- 영어 (CMU 발음 사전) ---------------- */
  const EN_V = { AA: ["ㅏ"], AE: ["ㅐ"], AH: ["ㅓ"], AO: ["ㅗ"], AW: ["ㅏ", "ㅜ"], AY: ["ㅏ", "ㅣ"], EH: ["ㅔ"],
    ER: ["ㅓ"], EY: ["ㅔ", "ㅣ"], IH: ["ㅣ"], IY: ["ㅣ"], OW: ["ㅗ"], OY: ["ㅗ", "ㅣ"], UH: ["ㅜ"], UW: ["ㅜ"] };
  const EN_SHORT = new Set(["AA", "AE", "AH", "EH", "IH", "UH", "AO"]);
  const EN_C = { B: "ㅂ", CH: "ㅊ", D: "ㄷ", DH: "ㄷ", F: "ㅍ", G: "ㄱ", HH: "ㅎ", JH: "ㅈ", K: "ㅋ", M: "ㅁ", N: "ㄴ",
    P: "ㅍ", S: "ㅅ", T: "ㅌ", TH: "ㅅ", V: "ㅂ", Z: "ㅈ", ZH: "ㅈ" };

  function enWord(phones) {
    const ph = phones.split(" ").map((p) => p.replace(/\d/g, ""));
    const tk = [];
    for (let i = 0; i < ph.length; i++) {
      const p = ph[i], prev = ph[i - 1], next = ph[i + 1];
      if (EN_V[p]) { EN_V[p].forEach((v) => tk.push(V(v))); continue; }
      const nextIsV = !!next && !!EN_V[next];
      if (p === "R") { if (nextIsV) tk.push(C("ㄹ")); continue; }
      if (p === "L") { tk.push(C("ㄹ", { l: true })); continue; }
      if (p === "NG") { tk.push(C("ㅇ", { coda: true })); continue; }
      if (p === "W") { tk.push(G("w")); continue; }
      if (p === "Y") { tk.push(G("y")); continue; }
      if (p === "SH") { tk.push(C("ㅅ")); tk.push(G("y")); continue; }
      if ((p === "K" || p === "P" || p === "T") && prev && EN_SHORT.has(prev) && !nextIsV) {
        tk.push(C(p === "K" ? "ㄱ" : p === "P" ? "ㅂ" : "ㅅ", { coda: true })); continue;
      }
      if (EN_C[p]) tk.push(C(EN_C[p]));
    }
    return hangulize(tk);
  }

  /* ---------------- IPA (프랑스어·포르투갈어 사전) ---------------- */
  const IPA = {
    fr: { v: { i: "ㅣ", y: "ㅟ", u: "ㅜ", e: "ㅔ", "ø": "ㅚ", o: "ㅗ", "ɛ": "ㅔ", "œ": "ㅚ", "ə": "ㅡ", "ɔ": "ㅗ",
      a: "ㅏ", "ɑ": "ㅏ", "ɪ": "ㅣ", "ʊ": "ㅜ" },
    nasal: { "ɛ": "ㅐ", "œ": "ㅐ" } },
    pt: { v: { i: "ㅣ", y: "ㅣ", u: "ㅜ", e: "ㅔ", o: "ㅗ", "ɛ": "ㅔ", "ɔ": "ㅗ", "ə": "ㅓ", a: "ㅏ", "ɐ": "ㅏ",
      "ɪ": "ㅣ", "ʊ": "ㅜ" }, nasal: {} },
  };
  const IPA_C = { p: "ㅍ", b: "ㅂ", t: "ㅌ", d: "ㄷ", k: "ㅋ", g: "ㄱ", "ɡ": "ㄱ", f: "ㅍ", v: "ㅂ", s: "ㅅ", z: "ㅈ",
    "ʒ": "ㅈ", m: "ㅁ", n: "ㄴ" };

  function ipaWord(ipa, L, prefix) {
    const cfg = IPA[L];
    const s = ipa.normalize("NFD").replace(/[\/ˈˌ.ː‿ʼ'ˑ\s]/g, "");
    const tk = prefix ? [prefix] : [];
    let nasalDone = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i], nx = s[i + 1];
      if (ch === "̃") {
        if (!nasalDone) { tk.push(C("ㅇ", { coda: true })); nasalDone = true; }
        continue;
      }
      if (cfg.v[ch]) {
        if (nasalDone && (ch === "ʊ" || ch === "ɪ" || ch === "y") && L === "pt") { if (nx === "̃") i++; continue; }
        const hasNasal = nx === "̃";
        tk.push(V(hasNasal && cfg.nasal[ch] ? cfg.nasal[ch] : cfg.v[ch]));
        continue;
      }
      nasalDone = false;
      if ((ch === "t" || ch === "d") && (nx === "ʃ" || nx === "ʒ")) { tk.push(C(ch === "t" ? "ㅊ" : "ㅈ")); i++; continue; }
      if (ch === "ʃ") { tk.push(C("ㅅ")); tk.push(G("y")); continue; }
      if (ch === "j") { tk.push(G("y")); continue; }
      if (ch === "w") { tk.push(G("w")); continue; }
      if (ch === "ɥ") { tk.push(G("w")); tk.push(V("ㅣ")); continue; }
      if (ch === "l" || ch === "ɫ") { tk.push(C("ㄹ", { l: true })); continue; }
      if (ch === "ʁ" || ch === "ɾ" || ch === "r" || ch === "ʀ") { tk.push(C("ㄹ", { nocoda: true })); continue; }
      if (L === "pt" && (ch === "x" || ch === "ɣ" || ch === "h")) {
        const nextV = !!nx && !!cfg.v[nx];
        tk.push(nextV ? C("ㅎ") : C("ㄹ", { nocoda: true })); continue;
      }
      if (ch === "ɲ") { tk.push(C("ㄴ")); tk.push(G("y")); continue; }
      if (ch === "ʎ") { tk.push(C("ㄹ", { coda: true })); tk.push(C("ㄹ", { l: true })); tk.push(V("ㅣ")); continue; }
      if (ch === "ŋ") { tk.push(C("ㅇ", { coda: true })); continue; }
      if (ch === "x") { tk.push(C("ㅎ")); continue; }
      if (IPA_C[ch]) tk.push(C(IPA_C[ch]));
    }
    return hangulize(tk);
  }

  /* ---------------- 스페인어 ---------------- */
  const strip = (w) => w.toLowerCase().replace(/[áàâä]/g, "a").replace(/[éèêë]/g, "e").replace(/[íìîï]/g, "i")
    .replace(/[óòôö]/g, "o").replace(/[úùû]/g, "u");
  const VOW = { a: "ㅏ", e: "ㅔ", i: "ㅣ", o: "ㅗ", u: "ㅜ" };

  function esWord(word) {
    const w = strip(word), tk = [];
    for (let i = 0; i < w.length; i++) {
      const ch = w[i], nx = w[i + 1], nx2 = w[i + 2];
      if (VOW[ch]) { tk.push(V(VOW[ch])); continue; }
      switch (ch) {
        case "c":
          if (nx === "h") { tk.push(C("ㅊ")); i++; }
          else tk.push(C("ei".includes(nx || "-") ? "ㅅ" : "ㅋ"));
          break;
        case "q": tk.push(C("ㅋ")); if (nx === "u") i++; break;
        case "g":
          if (nx === "u" && (nx2 === "e" || nx2 === "i")) { tk.push(C("ㄱ")); i++; }
          else if (nx === "ü") { tk.push(C("ㄱ")); tk.push(G("w")); i++; }
          else tk.push(C("ei".includes(nx || "-") ? "ㅎ" : "ㄱ"));
          break;
        case "ü": tk.push(G("w")); break;
        case "j": tk.push(C("ㅎ")); break;
        case "h": break;
        case "l":
          if (nx === "l") { tk.push(G("y")); i++; } else tk.push(C("ㄹ", { l: true }));
          break;
        case "y":
          if (!nx || !VOW[nx]) tk.push(V("ㅣ")); else tk.push(G("y"));
          break;
        case "ñ": tk.push(C("ㄴ")); tk.push(G("y")); break;
        case "r": if (nx === "r") i++; tk.push(C("ㄹ", { nocoda: true })); break;
        case "x": tk.push(C("ㅋ")); tk.push(C("ㅅ")); break;
        case "z": case "s": tk.push(C("ㅅ")); break;
        case "b": case "v": tk.push(C("ㅂ")); break;
        case "w": tk.push(G("w")); break;
        case "k": tk.push(C("ㅋ")); break;
        case "d": tk.push(C("ㄷ")); break;
        case "f": tk.push(C("ㅍ")); break;
        case "m": tk.push(C("ㅁ")); break;
        case "n": {
          const velar = nx === "g" || nx === "k" || (nx === "c" && !"ei".includes(nx2 || "-")) || (nx === "q");
          tk.push(velar ? C("ㅇ", { coda: true }) : C("ㄴ"));
          break;
        }
        case "p": tk.push(C("ㅍ")); break;
        case "t": tk.push(C("ㅌ")); break;
        default: break;
      }
    }
    return hangulize(tk);
  }

  /* ---------------- 포르투갈어 (브라질 발음, 규칙) ---------------- */
  const PT_V = { a: "ㅏ", "á": "ㅏ", "à": "ㅏ", "â": "ㅏ", e: "ㅔ", "é": "ㅔ", "ê": "ㅔ", i: "ㅣ", "í": "ㅣ",
    o: "ㅗ", "ó": "ㅗ", "ô": "ㅗ", u: "ㅜ", "ú": "ㅜ", "ü": "ㅜ" };
  const PT_EXC = { "de": "지", "que": "키", "e": "이", "o": "우", "os": "우스", "a": "ㅏ", "um": "웅", "uma": "우마" };

  function ptWord(word) {
    const w = word.toLowerCase().replace(/[ìî]/g, "i").replace(/[ùû]/g, "u");
    if (PT_EXC[w] && PT_EXC[w] !== "ㅏ") return PT_EXC[w];
    const L = w.length, tk = [];
    const isV = (ch) => !!ch && (!!PT_V[ch] || ch === "ã" || ch === "õ");
    const eiNext = (c) => c === "e" || c === "i" || c === "é" || c === "ê" || c === "í";
    for (let i = 0; i < L; i++) {
      const ch = w[i], nx = w[i + 1], nx2 = w[i + 2], pv = w[i - 1];
      const atEnd = i === L - 1 || (nx === "s" && i === L - 2);
      if (ch === "ã" || ch === "õ") {
        tk.push(V(ch === "ã" ? "ㅏ" : "ㅗ"));
        if (nx === "e") { tk.push(V("ㅣ")); tk.push(C("ㅇ", { coda: true })); i++; }   // ãe → 마잉, õe → 오잉
        else if (nx === "o") { tk.push(V("ㅜ")); tk.push(C("ㅇ", { coda: true })); i++; }  // ão → 아웅
        else tk.push(C("ㅇ", { coda: true }));
        continue;
      }
      if (PT_V[ch]) {
        const nasalM = (nx === "m" || nx === "n") && (!isV(nx2) && nx2 !== "h" || !nx2) && "aeiouáéíóúâêô".includes(ch);
        if (nasalM) {   // 비음 받침은 뒤 자음에 동화: b·p 앞 ㅁ, d·t 등 ㄴ, k·g 앞·어말 ㅇ
          const k = "kgcqx".includes(nx2 || "") && !(nx2 === "c" && w[i + 3] && eiNext(w[i + 3]));
          const nas = !nx2 ? "ㅇ" : ("bp".includes(nx2) ? "ㅁ" : k ? "ㅇ" : "ㄴ");
          tk.push(V(PT_V[ch])); tk.push(C(nas, { coda: true })); i++; continue;
        }
        if (atEnd && ch === "e") tk.push(V("ㅣ"));
        else if (atEnd && ch === "o") tk.push(V("ㅜ"));
        else tk.push(V(PT_V[ch]));
        continue;
      }
      switch (ch) {
        case "c":
          if (nx === "h") { tk.push(C("ㅅ")); tk.push(G("y")); i++; }
          else tk.push(C(eiNext(nx) ? "ㅅ" : "ㅋ"));
          break;
        case "ç": tk.push(C("ㅅ")); break;
        case "d": tk.push(C((nx === "i" || nx === "í" || (nx === "e" && i === L - 2)) ? "ㅈ" : "ㄷ")); break;
        case "t": if (nx === "c" && nx2 === "h") { tk.push(C("ㅊ")); tk.push(G("y")); i += 2; break; }
          tk.push(C((nx === "i" || nx === "í" || (nx === "e" && i === L - 2)) ? "ㅊ" : "ㅌ")); break;
        case "g":
          if (nx === "u" && eiNext(nx2)) { tk.push(C("ㄱ")); i++; }
          else tk.push(C(eiNext(nx) ? "ㅈ" : "ㄱ"));
          break;
        case "q": tk.push(C("ㅋ")); if (nx === "u") { if (eiNext(nx2)) i++; else { tk.push(G("w")); i++; } } break;
        case "l":
          if (nx === "h") { tk.push(C("ㄹ", { coda: true })); tk.push(C("ㄹ", { l: true })); tk.push(G("y")); i++; }
          else if (!nx || !isV(nx)) tk.push(V("ㅜ"));               // 음절말 l → 우
          else tk.push(C("ㄹ", { l: true }));
          break;
        case "n": if (nx === "h") { tk.push(C("ㄴ")); tk.push(G("y")); i++; } else tk.push(C("ㄴ")); break;
        case "r":
          if (nx === "r") { tk.push(C("ㅎ")); i++; }
          else if (!pv || "nls".includes(pv)) tk.push(C("ㅎ"));
          else if (isV(nx)) tk.push(C("ㄹ"));
          else tk.push(C("ㄹ", { nocoda: true }));
          break;
        case "s":
          if (nx === "s") { tk.push(C("ㅅ")); i++; }
          else if (nx === "c" && eiNext(nx2)) { tk.push(C("ㅅ")); i++; }
          else if (isV(pv) && isV(nx)) tk.push(C("ㅈ"));
          else tk.push(C("ㅅ"));
          break;
        case "x":
          if (i === 1 && pv === "e" && isV(nx)) tk.push(C("ㅈ"));            // ex+모음(exame·exato)은 z 소리
          else { tk.push(C("ㅅ")); tk.push(G("y")); }
          break;
        case "z": tk.push(C(nx ? "ㅈ" : "ㅅ")); break;
        case "j": tk.push(C("ㅈ")); break;
        case "h": break;
        case "b": case "v": tk.push(C("ㅂ")); break;
        case "f": tk.push(C("ㅍ")); break;
        case "k": tk.push(C("ㅋ")); break;
        case "m": tk.push(C("ㅁ")); break;
        case "p": tk.push(C("ㅍ")); break;
        case "w": tk.push(G("w")); break;
        case "y": tk.push(V("ㅣ")); break;
        default: break;
      }
    }
    return hangulize(tk);
  }

  /* ---------------- 이탈리아어 ---------------- */
  const IT_SINGLE = { b: "ㅂ", d: "ㄷ", f: "ㅍ", m: "ㅁ", n: "ㄴ", p: "ㅍ", t: "ㅌ", v: "ㅂ", k: "ㅋ", z: "ㅊ", s: "ㅅ", r: "ㄹ", j: "ㅈ" };
  const IT_EXC = { pizza: "피자", mozzarella: "모차렐라" };

  function itWord(word) {
    if (IT_EXC[word.toLowerCase()]) return IT_EXC[word.toLowerCase()];
    const w = strip(word), tk = [];
    for (let i = 0; i < w.length; i++) {
      const ch = w[i], nx = w[i + 1], nx2 = w[i + 2], nx3 = w[i + 3];
      if (VOW[ch]) { tk.push(V(VOW[ch])); continue; }
      if (ch === nx && !VOW[ch]) {                         // 겹자음
        if (ch === "l" || ch === "m" || ch === "n") tk.push(C(ch === "l" ? "ㄹ" : ch === "m" ? "ㅁ" : "ㄴ", { coda: true }));
        continue;
      }
      if (ch === "c") {
        if (nx === "h") { tk.push(C("ㅋ")); i++; }
        else if (nx === "i" && nx2 && VOW[nx2] && nx2 !== "i") { tk.push(C("ㅊ")); i++; }
        else tk.push(C("ei".includes(nx || "-") ? "ㅊ" : "ㅋ"));
      } else if (ch === "g") {
        if (nx === "h") { tk.push(C("ㄱ")); i++; }
        else if (nx === "n") { tk.push(C("ㄴ")); tk.push(G("y")); i++; }
        else if (nx === "l" && nx2 === "i") {
          tk.push(C("ㄹ", { coda: true })); tk.push(C("ㄹ", { l: true })); tk.push(V("ㅣ")); i += 2;
        } else if (nx === "i" && nx2 && VOW[nx2] && nx2 !== "i") { tk.push(C("ㅈ")); i++; }
        else tk.push(C("ei".includes(nx || "-") ? "ㅈ" : "ㄱ"));
      } else if (ch === "s" && nx === "c" && (nx2 === "e" || nx2 === "i")) {
        tk.push(C("ㅅ")); tk.push(G("y"));
        i += (nx2 === "i" && nx3 && VOW[nx3] && nx3 !== "i") ? 2 : 1;
      } else if (ch === "q") { tk.push(C("ㅋ")); tk.push(G("w")); if (nx === "u") i++; }
      else if (ch === "l") tk.push(C("ㄹ", { l: true }));
      else if (ch === "h") { /* 묵음 */ }
      else if (ch === "w") tk.push(G("w"));
      else if (ch === "y") tk.push(V("ㅣ"));
      else if (ch === "x") { tk.push(C("ㅋ")); tk.push(C("ㅅ")); }
      else if (IT_SINGLE[ch]) {
        if (ch === "r") tk.push(C("ㄹ", { nocoda: true }));
        else if (ch === "n" && (nx === "g" || nx === "c" || nx === "q") && !"ei".includes(nx2 || "-")) tk.push(C("ㅇ", { coda: true }));
        else tk.push(C(IT_SINGLE[ch]));
      }
    }
    return hangulize(tk);
  }

  /* ---------------- 러시아어 (강세 사전 + 실제 발음 규칙) ---------------- */
  const RU_C = { "б": "ㅂ", "в": "ㅂ", "г": "ㄱ", "д": "ㄷ", "ж": "ㅈ", "з": "ㅈ", "к": "ㅋ", "м": "ㅁ", "н": "ㄴ",
    "п": "ㅍ", "р": "ㄹ", "с": "ㅅ", "т": "ㅌ", "ф": "ㅍ", "х": "ㅎ", "ц": "ㅉ", "ч": "ㅊ" };
  const RU_V = { "а": "ㅏ", "о": "ㅗ", "у": "ㅜ", "ы": "ㅢ", "э": "ㅔ", "и": "ㅣ" };
  const RU_IOT = { "я": "ㅏ", "ю": "ㅜ", "ё": "ㅗ", "е": "ㅔ" };
  const RU_VOWELS = "аеёиоуыэюя";
  const RU_DEVOICE = { "б": "п", "в": "ф", "г": "к", "д": "т", "ж": "ш", "з": "с" };
  const RU_VOICE = { "п": "б", "ф": "в", "к": "г", "т": "д", "ш": "ж", "с": "з" };
  const RU_VLESS = "пфктшсчщхц", RU_VCD = "бгджз";
  const RU_CLITIC = { "не": "니", "по": "파", "ни": "니" };
  const RU_STOP_CODA = { "к": "ㄱ", "п": "ㅂ" };

  function ruWord(word) {
    let w = word.toLowerCase();
    if (RU_CLITIC[w]) return RU_CLITIC[w];
    const vo = (s, upto) => { let n = 0; for (let i = 0; i < upto; i++) if (RU_VOWELS.includes(s[i])) n++; return n; };
    let stress = null;
    const acute = w.indexOf("́");                       // 사용자가 직접 단 강세 표시
    if (acute > 0) { stress = vo(w, acute); w = w.replace(/́/g, ""); }
    w = w.replace(/[^а-яё]/g, "");
    if (!w) return "";
    const nV = vo(w, w.length);
    if (stress === null) {
      const yo = w.indexOf("ё");
      if (yo >= 0) stress = vo(w, yo);
      else if (nV <= 1) stress = 0;
      else {
        const d = data.ruStress;
        const s = d && d[w];
        if (s !== undefined && s !== null) stress = +s;
      }
    }
    // 철자와 소리가 다른 곳
    w = w.replace(/^что/, "што").replace(/^чтоб/, "штоб").replace(/конечно/, "конешно").replace(/скучно/, "скушно")
      .replace(/(о|е)го$/, "$1во").replace(/^сегодня/, "севодня").replace(/вств/g, "ств").replace(/стн/g, "сн")
      .replace(/здн/g, "зн").replace(/лнц/g, "нц").replace(/рдц/g, "рц").replace(/стл/g, "сл")
      .replace(/(сч|зч)/g, "щ").replace(/т?ь?ся$/, (m) => (m.endsWith("ться") || m === "тся" ? "ца" : m));
    // 유성·무성 동화, 어말 무성화
    const arr = w.split("");
    for (let i = arr.length - 1; i >= 0; i--) {
      const c = arr[i];
      if (!RU_DEVOICE[c] && !RU_VOICE[c]) continue;
      let j = i + 1;
      while (arr[j] === "ь" || arr[j] === "ъ") j++;
      const nx = arr[j];
      if (nx === undefined || RU_VLESS.includes(nx)) { if (RU_DEVOICE[c]) arr[i] = RU_DEVOICE[c]; }
      else if (RU_VCD.includes(nx) && RU_VOICE[c]) arr[i] = RU_VOICE[c];
    }
    const tk = [];
    let k = -1;
    const last = nV - 1;
    for (let i = 0; i < arr.length; i++) {
      const ch = arr[i], prev = arr[i - 1];
      const isV = RU_VOWELS.includes(ch);
      if (isV) k++;
      const known = stress !== null;
      const stressed = !known || k === stress;
      const pre = known && k < stress, firstPre = known && k === stress - 1;
      if (RU_V[ch] && ch !== "а" && ch !== "о") { tk.push(V(RU_V[ch])); continue; }
      if (ch === "а") { tk.push(V(stressed || firstPre || k === 0 || k === last ? "ㅏ" : "ㅓ")); continue; }
      if (ch === "о") {
        if (stressed) tk.push(V("ㅗ"));
        else tk.push(V(firstPre || k === 0 ? "ㅏ" : "ㅓ"));
        continue;
      }
      if (RU_IOT[ch]) {
        const afterVowelOrStart = !prev || RU_V[prev] || RU_IOT[prev] || prev === "ь" || prev === "ъ" || prev === "й";
        if ((ch === "е" || ch === "я") && !stressed && (ch === "е" || pre)) {   // 강세 없는 е·(강세 앞) я → 이
          if (afterVowelOrStart) tk.push(G("y"));
          tk.push(V("ц" === prev ? "ㅡ" : "ㅣ")); continue;
        }
        if (ch === "е" && !afterVowelOrStart) tk.push(V("ㅔ"));
        else { if (!"шщ".includes(prev || "-")) tk.push(G("y")); tk.push(V(RU_IOT[ch])); }
        continue;
      }
      if (ch === "ъ") continue;
      if (ch === "ь") {
        const p = prev;
        if (i === arr.length - 1 && p && "чшщжтпфксзбвгдхр".includes(p)) tk.push(V("ㅣ"));   // ночь 노치, ть 티, рь 리
        continue;
      }
      if (ch === "й") { tk.push(G("y")); continue; }
      if (ch === "л") { tk.push(C("ㄹ", { l: true })); continue; }
      if (ch === "ш" || ch === "щ") { tk.push(C("ㅅ")); tk.push(G("y")); continue; }
      if (RU_STOP_CODA[ch] && tk.length && tk[tk.length - 1].v &&
        (i === arr.length - 1 || "кптчцсшщхф".includes(arr[i + 1]) && ch !== "т")) {
        tk.push(C(RU_STOP_CODA[ch], { coda: true })); continue;                   // 어말 무성 파열음은 받침(드룩·흘렙)
      }
      if (RU_C[ch]) tk.push(C(RU_C[ch], ch === "р" ? { nocoda: true } : undefined));
    }
    return hangulize(tk);
  }

  /* ---------------- 독일어 (규칙, 실제 발음 기준) ---------------- */
  function deWord(word) {
    let w = word.toLowerCase().replace(/ß/g, "ss").replace(/[’']/g, "");
    if (!w) return "";
    const VOW = "aeiouäöüy", isV = (c) => !!c && VOW.includes(c);
    let body = w, suf = [];
    const len = w.length;
    if (len >= 4 && /[^aeiouäöüy]en$/.test(w)) { body = w.slice(0, -2); suf = [V("ㅓ"), C("ㄴ")]; }
    else if (len >= 4 && /[^aeiouäöüy]er$/.test(w)) { body = w.slice(0, -2); suf = [V("ㅓ")]; }
    else if (len >= 4 && /[^aeiouäöüy]el$/.test(w) && w !== "hotel") { body = w.slice(0, -2); suf = [V("ㅓ"), C("ㄹ", { coda: true })]; }
    else if (len >= 3 && /[^aeiouäöüy]e$/.test(w)) { body = w.slice(0, -1); suf = [V("ㅓ")]; }
    const tk = [], n = body.length, atEnd = (i) => i >= n - 1 && !suf.length;
    const shush = (after) => { tk.push(C("ㅅ")); if (isV(after)) tk.push(G("y")); else tk.push(V("ㅠ")); };   // sch·st·sp: 슈
    for (let i = 0; i < n; i++) {
      const c = body[i], nx = body[i + 1], nx2 = body[i + 2];
      const pv = body[i - 1] === "h" && isV(body[i - 2]) ? body[i - 2] : body[i - 1];
      if (isV(c)) {
        if (c === "a") {
          if (nx === "i" || nx === "y") { tk.push(V("ㅏ"), V("ㅣ")); i++; }
          else if (nx === "u") { tk.push(V("ㅏ"), V("ㅜ")); i++; }
          else if (nx === "a") { tk.push(V("ㅏ")); i++; }
          else tk.push(V("ㅏ"));
        } else if (c === "ä") { if (nx === "u") { tk.push(V("ㅗ"), V("ㅣ")); i++; } else tk.push(V("ㅔ")); }
        else if (c === "e") {
          if (nx === "i" || nx === "y") { tk.push(V("ㅏ"), V("ㅣ")); i++; }
          else if (nx === "u") { tk.push(V("ㅗ"), V("ㅣ")); i++; }
          else if (nx === "e") { tk.push(V("ㅔ")); i++; }
          else tk.push(V("ㅔ"));
        } else if (c === "i") { if (nx === "e") { tk.push(V("ㅣ")); i++; } else tk.push(V("ㅣ")); }
        else if (c === "o") { if (nx === "o") i++; tk.push(V("ㅗ")); }
        else if (c === "u") tk.push(V("ㅜ"));
        else if (c === "ö") tk.push(V("ㅚ"));
        else if (c === "ü") tk.push(V("ㅟ"));
        else if (c === "y") { if (i === 0 && isV(nx)) tk.push(G("y")); else tk.push(V("ㅟ")); }
        continue;
      }
      if (nx === c && c !== "r" && "bdfgklmnpstz".includes(c)) continue;          // 겹자음은 하나로
      switch (c) {
        case "h": if (isV(pv)) break; tk.push(C("ㅎ")); break;                    // 모음 뒤 h는 묵음(장음)
        case "b": tk.push(atEnd(i) || (nx === "s" || nx === "t") && i + 1 >= n - 1 ? C("ㅂ", { coda: true }) : C("ㅂ")); break;
        case "d":
          if (nx === "t") { tk.push(C("ㅌ")); i++; }
          else tk.push(atEnd(i) ? C("ㅌ") : C("ㄷ"));
          break;
        case "g":
          if (pv === "n") { break; }
          if (nx === "i" && nx2 === undefined && !suf.length && isV(pv)) { tk.push(C("ㅎ"), V("ㅣ")); i++; break; }
          tk.push(atEnd(i) ? (isV(pv) ? C("ㄱ", { coda: true }) : C("ㅋ")) : C("ㄱ"));
          break;
        case "n":
          if (nx === "g") { tk.push(C("ㅇ", { coda: true })); i++; }
          else if (nx === "k") { tk.push(C("ㅇ", { coda: true })); }
          else tk.push(C("ㄴ"));
          break;
        case "c":
          if (nx === "h") {
            if (nx2 === "s") { tk.push(C("ㄱ", { coda: true }), C("ㅅ")); i += 2; break; }
            const velar = "aou".includes(pv || "-") || (pv === undefined && "aoulr".includes(nx2 || "-"));
            if (pv === undefined) { tk.push(C(velar ? "ㅋ" : "ㅎ")); i++; break; }
            tk.push(C("ㅎ"));
            if (!isV(nx2) && !velar && !(i + 1 >= n - 1 && suf.length)) tk.push(V("ㅣ"));
            i++; break;
          }
          if (nx === "k") { tk.push(atEnd(i + 1) ? C("ㄱ", { coda: true }) : C("ㅋ")); i++; break; }
          tk.push("eiyäöü".includes(nx || "-") ? C("ㅊ") : C("ㅋ"));
          break;
        case "f": tk.push(C("ㅍ")); break;
        case "j": tk.push(G("y")); break;
        case "k": tk.push(C("ㅋ")); break;
        case "l": tk.push(C("ㄹ", { l: true })); break;
        case "m": tk.push(C("ㅁ")); break;
        case "p": if (nx === "f" || nx === "h") { tk.push(C("ㅍ")); i++; } else tk.push(atEnd(i) ? C("ㅂ", { coda: true }) : C("ㅍ")); break;
        case "q": tk.push(C("ㅋ")); if (nx === "u") { tk.push(C("ㅂ")); i++; } break;
        case "r":
          if (isV(nx) || i === 0) tk.push(C("ㄹ"));
          else if (isV(pv) && pv !== "a" && nx === undefined) tk.push(V("ㅓ"));   // 어말 r은 어, 자음 앞은 르(Berg 베르크)
          else tk.push(C("ㄹ", { nocoda: true }));
          break;
        case "s":
          if (nx === "c" && nx2 === "h") { shush(body[i + 3]); i += 2; break; }
          if (i === 0 && (nx === "t" || nx === "p")) { shush(nx); break; }
          if (nx === "s") { tk.push(C("ㅅ")); i++; break; }
          tk.push(isV(nx) && (i === 0 || isV(pv)) ? C("ㅈ") : C("ㅅ"));
          break;
        case "t":
          if (nx === "s" && nx2 === "c" && body[i + 3] === "h") { tk.push(C("ㅊ")); if (i + 3 >= n - 1) tk.push(V("ㅣ")); i += 3; break; }
          if (nx === "z") { tk.push(C("ㅊ")); i++; break; }
          if (nx === "h") { tk.push(C("ㅌ")); i++; break; }
          if (nx === "i" && nx2 === "o" && body[i + 3] === "n" && i > 0) { tk.push(C("ㅊ"), V("ㅣ"), V("ㅗ"), C("ㄴ")); i += 3; break; }
          tk.push(C("ㅌ")); break;
        case "v": tk.push(C("ㅍ")); break;
        case "w": tk.push(C("ㅂ")); break;
        case "x": tk.push(C("ㄱ", { coda: true }), C("ㅅ")); break;
        case "z": tk.push(C("ㅊ")); break;
        default: break;
      }
    }
    suf.forEach((t) => tk.push(t));
    return hangulize(tk);
  }

  /* ---------------- 광동어 (to-jyutping 월병 → 한글) ---------------- */
  const YUE_INIT = { b: "ㅂ", p: "ㅍ", m: "ㅁ", f: "ㅍ", d: "ㄷ", t: "ㅌ", n: "ㄴ", l: "ㄹ", g: "ㄱ", k: "ㅋ", ng: "ㅇ",
    h: "ㅎ", gw: "ㄱ", kw: "ㅋ", z: "ㅈ", c: "ㅊ", s: "ㅅ" };
  const YUE_FIN = {};
  (function () {
    const set = (names, v) => names.split(" ").forEach((n) => { YUE_FIN[n] = v; });
    ["a", "aa"].forEach((a) => {
      YUE_FIN[a] = ["ㅏ"]; YUE_FIN[a + "i"] = ["ㅏ", "", "이"]; YUE_FIN[a + "u"] = ["ㅏ", "", "우"];
      YUE_FIN[a + "m"] = ["ㅏ", "ㅁ"]; YUE_FIN[a + "n"] = ["ㅏ", "ㄴ"]; YUE_FIN[a + "ng"] = ["ㅏ", "ㅇ"];
      YUE_FIN[a + "p"] = ["ㅏ", "ㅂ"]; YUE_FIN[a + "t"] = ["ㅏ", "ㅅ"]; YUE_FIN[a + "k"] = ["ㅏ", "ㄱ"];
    });
    set("e", ["ㅔ"]); set("ei", ["ㅔ", "", "이"]); set("eu", ["ㅔ", "", "우"]); set("em", ["ㅔ", "ㅁ"]);
    set("eng", ["ㅔ", "ㅇ"]); set("ep", ["ㅔ", "ㅂ"]); set("ek", ["ㅔ", "ㄱ"]);
    set("i", ["ㅣ"]); set("iu", ["ㅣ", "", "우"]); set("im", ["ㅣ", "ㅁ"]); set("in", ["ㅣ", "ㄴ"]);
    set("ing", ["ㅣ", "ㅇ"]); set("ip", ["ㅣ", "ㅂ"]); set("it", ["ㅣ", "ㅅ"]); set("ik", ["ㅣ", "ㄱ"]);
    set("o", ["ㅗ"]); set("oi", ["ㅗ", "", "이"]); set("ou", ["ㅗ", "", "우"]); set("on", ["ㅗ", "ㄴ"]);
    set("ong", ["ㅗ", "ㅇ"]); set("ot", ["ㅗ", "ㅅ"]); set("ok", ["ㅗ", "ㄱ"]);
    set("u", ["ㅜ"]); set("ui", ["ㅜ", "", "이"]); set("un", ["ㅜ", "ㄴ"]); set("ung", ["ㅜ", "ㅇ"]);
    set("ut", ["ㅜ", "ㅅ"]); set("uk", ["ㅜ", "ㄱ"]);
    set("oe", ["ㅓ"]); set("oeng", ["ㅓ", "ㅇ"]); set("oek", ["ㅓ", "ㄱ"]); set("eoi", ["ㅓ", "", "이"]);
    set("eon", ["ㅓ", "ㄴ"]); set("eot", ["ㅓ", "ㅅ"]);
    set("yu", ["ㅟ"]); set("yun", ["ㅟ", "ㄴ"]); set("yut", ["ㅟ", "ㅅ"]);
  })();

  function jyutpingSyllable(jp) {
    const s = jp.toLowerCase().replace(/[1-6]$/, "");
    if (s === "m") return "음";
    if (s === "ng") return "응";
    const m = /^(ng|gw|kw|[bpmfdtnlgkhzcsjw])?(.*)$/.exec(s);
    const ini = m[1] || "", fin = YUE_FIN[m[2]];
    if (!fin) return null;
    const tk = [];
    if (ini === "j") tk.push(G("y"));
    else if (ini === "w") tk.push(G("w"));
    else if (ini) tk.push(C(YUE_INIT[ini]));
    if (ini === "gw" || ini === "kw") tk.push(G("w"));
    tk.push(V(fin[0]));
    if (fin[1]) tk.push(C(fin[1], { coda: true }));
    if (fin[2]) tk.push(V(fin[2] === "이" ? "ㅣ" : "ㅜ"));
    return hangulize(tk);
  }

  /* jyutpingList: ToJyutping.getJyutpingList(line) = [[글자, 월병|null], ...] */
  function yueLine(list) {
    return list.map(([ch, jp]) => {
      if (!jp) return ch;
      const parts = jp.split(" ").map((p) => jyutpingSyllable(p) || p);
      return parts.join("");
    }).join("");
  }

  /* ---------------- 공통 진입점 ---------------- */
  const WORD_RE = /[\p{L}\p{M}'’]+/gu;
  const data = {};
  function setData(name, obj) { data[name] = obj; }

  function mapWords(line, fn) {
    return line.replace(WORD_RE, (w) => { const r = fn(w); return r == null ? w : r; });
  }

  /* 포르투갈어가 아닌 듯한 낱말(영어 등)은 변환하지 않고 원문 그대로 둔다 */
  const PT_EN = new Set(("love heart hearts friend friends forever tonight baby girl boy life dream dreams away stay never ever " +
    "your you and are was but all just like know only feel make give need want say the this that with from have been they them " +
    "when where what who why how can will would could should about again always every world light night day eyes mind soul " +
    "baby oh yeah hey hello hi my is it we he she be of to so up us at an by if or much so too very more most some any many").split(" "));
  function foreignPt(word) {
    const w = word.toLowerCase().replace(/[’']/g, "");
    if (/[^a-zà-úãõâêôçü]/.test(w)) return true;                       // 포르투갈어 문자가 아닌 글자(ñ·ö·키릴 등)
    if (/(ck|th|sh|ph|wh|ee|oo|ght|ough|tion|ing$|ly$|ould|ey$|ay$|ew$|ow$|ll|kk|ww|yy|ff|dd|bb|gg|pp|tt|zz|mm|nn|cc[^eií])/.test(w)) return true;
    if (/[kwy]/.test(w) && !/^(kátia|kaká|karol|kleber|wagner|walter|william|yara|yuri|kg|km|show|shopping)$/.test(w) && w.length > 1) return true;
    if (/(.)/.test(w)) return true;
    if (PT_EN.has(w)) return true;
    return false;
  }


  /* 포르투갈어 줄 안의 영어는 그대로 두고, 다른 문자도 그대로 둔다 (줄 단위로 영어/포르투갈어 판별) */
  const PT_COMMON = new Set(("tchau obrigado obrigada oi olá beija beijo a o e é de da do das dos em no na nos nas um uma uns umas que se eu tu ele ela nós vós eles elas me te lhe lhes " +
    "meu minha meus minhas teu tua seu sua nosso nossa mais mas por para com sem já não sim bem mal sol mar sal luz paz dor vez dia vida amor casa " +
    "céu terra mundo sonho tempo noite coração beijo as os ao aos à às pra pro tá né vc tô cê aqui ali lá cá só também ainda sempre nunca muito " +
    "pouco nada tudo todo toda todos todas quando onde como porque quem qual quais meio mesmo mesma outra outro nem ou ser ter estar ir vir ver " +
    "dar fazer dizer poder querer saber ficar falar amar viver morrer olhar chorar sorrir cantar dançar vem vai vou vamos foi era são está estou " +
    "estão sou somos tem têm tenho temos pode posso quer quero sei sabe diz disse fala fez faz entre até sob sobre contra desde após depois antes " +
    "agora hoje ontem amanhã gente homem mulher menina menino filho filha mãe pai irmão amigo amiga rua cidade mão olho olhos boca rosto cabelo " +
    "fogo água ar chão chuva vento flor flores lua estrela estrelas mar rio praia verão inverno ano mês hora vida morte alma fé deus verdade " +
    "mentira saudade felicidade tristeza alegria dança samba festa música canção voz som silêncio luz sombra escuro claro azul verde vermelho " +
    "branco preto amarelo grande pequeno novo velho bom boa mau má lindo linda feliz triste forte fraco doce").split(" "));
  function ptKind(w) {
    const lw = w.toLowerCase().replace(/[’']/g, "");
    if (/[^a-zà-úãõâêôçü]/.test(lw)) return "other";                       // 다른 문자·비포르투갈어 글자는 그대로
    if (lw.length === 1 && PT_COMMON.has(lw)) return "cmu";
    if (PT_COMMON.has(lw) || /[ãõçáéíóúâêôà]/.test(lw) ||
      /(ção|ções|ão|ões|mente|dade|inho|inha|ável|ível|ando|endo|indo|eiro|eira|oso|osa|agem|ência|ância|ismo|ista)$/.test(lw)) return "native";
    if (foreignPt(w)) return "en";
    return cmuKind(lw);
  }
  /* 줄 단위 판별 공통: kindFn(w) → other|native|en|cmu|no. 영어 우세 줄이면 영어는 그대로 */
  function mixedLine(line, kindFn, convert) {
    const words = line.match(WORD_RE) || [];
    const kinds = words.map(kindFn);
    const cnt = (k) => kinds.filter((x) => x === k).length;
    const nEn = cnt("en"), nNat = cnt("native"), nW = cnt("cmuw"), nCmu = cnt("cmu") + nW, nNo = cnt("no");
    // 영어 낱말이 확실한 것이 (포르투갈어·스페인어·이탈리아어로도 읽힐 수 있는 낱말 포함) 더 많을 때만 영어 줄
    const englishLine = (nEn > 0 && nEn > nNat + nW) || (nNat === 0 && nCmu > 0 && nNo === 0);
    let idx = 0;
    return line.replace(WORD_RE, (w) => {
      const k = kinds[idx++];
      if (k === "other" || k === "en") return w;
      if (k === "native") return convert(w);
      return englishLine ? w : convert(w);
    });
  }
  const enLike = (w) => /(ck|th|sh|ph|wh|ee|oo|ght|ough|tion|ing$|ly$|ould|ey$|ay$|ew$|ow$)/.test(w) || PT_EN.has(w) || /(.)/.test(w);
  const cmuHas = (lw) => !!(data.cmu && data.cmu[lw]);
  const cmuKind = (lw) => (cmuHas(lw) ? (/[aeiouàèéìòù]$/.test(lw) ? "cmuw" : "cmu") : "no");
  const ES_COMMON = new Set(("a o y e u de del la el lo los las un una unos unas que se yo tú tu él ella nosotros ellos ellas me te le les mi mis su sus " +
    "más pero por para con sin ya no sí si bien mal sol mar sal luz paz dolor vez día vida amor casa cielo tierra mundo sueño tiempo noche corazón " +
    "beso al en es son soy eres está estoy estás están fue era ser estar ir ver dar hacer decir poder querer saber quiero quieres puedo " +
    "aquí allí ahí hoy ayer mañana siempre nunca muy poco nada todo todos toda todas cuando donde como porque quien cual mismo otra otro ni " +
    "hola adiós gracias amigo amiga niño niña mujer hombre gente madre padre hijo hija ojos boca mano agua fuego viento lluvia flor luna estrella " +
    "mar río playa verano invierno año mes hora muerte alma dios verdad mentira música canción voz silencio sombra azul verde rojo blanco negro " +
    "grande pequeño nuevo viejo bueno buena malo mala lindo linda feliz triste fuerte dulce baila bailar canta cantar vamos vámonos oye mira ven " +
    "dime déjame quédate contigo conmigo ti mí tú").split(" "));
  function esKind(w) {
    const lw = w.toLowerCase().replace(/[’']/g, "");
    if (/[^a-záéíóúüñ]/.test(lw)) return "other";
    if (lw.length === 1 && ES_COMMON.has(lw)) return "cmu";
    if (ES_COMMON.has(lw) || /[áéíóúñ]/.test(lw) || /(ción|ciones|mente|dad|ando|iendo|ito|ita|oso|osa|ismo|ista|ado|ada|ido|ida)$/.test(lw)) return "native";
    if (enLike(lw) || /[kw]/.test(lw)) return "en";
    return cmuKind(lw);
  }
  const IT_COMMON = new Set(("a e o i il lo la gli le un uno una dei delle del della di da in con su per tra fra che chi cui non si no sì " +
    "io tu lui lei noi voi loro mi ti ci vi mio mia miei tuo tua suo sua più ma già bene male sole mare luce pace vita amore casa cielo terra " +
    "mondo sogno tempo notte cuore bacio ciao grazie amico amica uomo donna gente madre padre figlio figlia occhi bocca mano acqua fuoco vento " +
    "pioggia fiore luna stella estate inverno anno ora morte anima dio verità musica canzone voce silenzio ombra azzurro verde rosso bianco nero " +
    "grande piccolo nuovo vecchio buono bella bello felice triste forte dolce sempre mai molto poco niente tutto tutti tutta quando dove come " +
    "perché chi quale stesso altra altro né sono sei è siamo siete essere stare andare vedere dare fare dire potere volere sapere voglio vuoi " +
    "qui lì qua là oggi ieri domani").split(" "));
  function itKind(w) {
    const lw = w.toLowerCase().replace(/[’']/g, "");
    if (/[^a-zàèéìòù]/.test(lw)) return "other";
    if (lw.length === 1 && IT_COMMON.has(lw)) return "cmu";
    if (IT_COMMON.has(lw) || /[àèéìòù]/.test(lw) || /(zione|zioni|mente|ità|ando|endo|ino|ina|oso|osa|ismo|ista|ato|ata|ito|ita|gli|ghi|ghe)$/.test(lw)) return "native";
    if (enLike(lw) || /[kwxyj]/.test(lw)) return "en";
    return cmuKind(lw);
  }
  function ruLine(line) {
    const raw = line.replace(WORD_RE, (w, off) => {
        if (!/[Ѐ-ӿ]/.test(w)) return w;
        const lw = w.toLowerCase();
        if (lw === "ль") return "";
        if (lw === "в" || lw === "к" || lw === "с") {           // 한 글자 전치사: 뒤 낱말 첫소리에 맞춰 유성/무성
          const m = /^\s+([а-яёА-ЯЁ])/.exec(line.slice(off + w.length));
          const nx = m ? m[1].toLowerCase() : "";
          const vl = "пфктшсчщхц".includes(nx);
          const vd = "бгджз".includes(nx) || (lw === "с" && nx === "в" ? false : false);
          const base = { "в": ["ㅂ", "ㅍ"], "к": ["ㄱ", "ㅋ"], "с": ["ㅈ", "ㅅ"] }[lw];
          return syl(vl || !m ? base[1] : (lw === "в" ? base[0] : vd ? base[0] : base[1]), "ㅡ");
        }
        return ruWord(w);
      });
    // 'ль'는 앞 낱말에 붙는 불변화사(не потому ль → 파타물): 앞 음절에 ㄹ 받침
    return raw.replace(/([가-힣])\s+/g, (m, ch) => {
      const c = ch.charCodeAt(0) - 0xAC00;
      return c % 28 === 0 ? String.fromCharCode(0xAC00 + c + JONG.indexOf("ㄹ")) : ch + "르";
    }).replace(//g, "르");
  }

  function ptLine(line) { return mixedLine(line, ptKind, ptWord); }

  const EN_FIX = { hello: "HH EH L OW", hallo: "HH EH L OW" };
  function convertLine(lang, line) {
    switch (lang) {
      case "en": return mapWords(line, (w) => {
        const key = w.toLowerCase().replace(/’/g, "'").replace(/^'+|'+$/g, "");
        const p = (EN_FIX[key] && EN_FIX[key]) || data.cmu[key] || data.cmu[key.replace(/'/g, "")];
        if (p) return enWord(p);
        const m = /^(.+)'s$/.exec(key);
        if (m && data.cmu[m[1]]) return enWord(data.cmu[m[1]]) + "스";
        return null;
      });
      case "fr": return mapWords(line, (w) => {
        const key = w.toLowerCase().replace(/’/g, "'");
        if (data.fr[key]) return ipaWord(data.fr[key], "fr");
        const m = /^(j|l|d|m|t|s|n|c|qu|jusqu|lorsqu|puisqu)'(.+)$/.exec(key);
        if (m && data.fr[m[2]]) {
          const pre = { j: "ㅈ", l: "ㄹ", d: "ㄷ", m: "ㅁ", t: "ㅌ", s: "ㅅ", n: "ㄴ", c: "ㅅ", qu: "ㅋ", jusqu: "ㅋ", lorsqu: "ㅋ", puisqu: "ㅋ" }[m[1]];
          return ipaWord(data.fr[m[2]], "fr", C(pre, m[1] === "l" ? { l: true } : undefined));
        }
        return null;
      });
      case "pt": return ptLine(line);
      case "de": return mapWords(line, (w) => (/^[a-zäöüßA-ZÄÖÜ'’]+$/.test(w) ? deWord(w) : null));
      case "es": return mixedLine(line, esKind, esWord);
      case "it": return mixedLine(line, itKind, itWord);
      case "ru": return ruLine(line);

      default: return line;
    }
  }

  const api = { hangulize, enWord, ipaWord, esWord, itWord, ptWord, ruWord, jyutpingSyllable, yueLine, convertLine, setData };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DokeumLangs = api;
})(typeof self !== "undefined" ? self : this);
