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
        case "x": tk.push(C("ㅅ")); tk.push(G("y")); break;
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
          tk.push(V("жшц".includes(prev || "-") ? "ㅡ" : "ㅣ")); continue;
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
    "baby oh yeah hey").split(" "));
  function foreignPt(word) {
    const w = word.toLowerCase().replace(/[’']/g, "");
    if (/[^a-zà-úãõâêôçü]/.test(w)) return true;                       // 포르투갈어 문자가 아닌 글자(ñ·ö·키릴 등)
    if (/(ck|th|sh|ph|wh|ee|oo|ght|ough|tion|ing$|ly$|ould|ey$|ay$|ew$|ow$|ll|kk|ww|yy|ff|dd|bb|gg|pp|tt|zz|mm|nn|cc[^eií])/.test(w)) return true;
    if (/[kwy]/.test(w) && !/^(kátia|kaká|karol|kleber|wagner|walter|william|yara|yuri|kg|km|show|shopping)$/.test(w) && w.length > 1) return true;
    if (/(.)/.test(w)) return true;
    if (PT_EN.has(w)) return true;
    return false;
  }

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
      case "pt": return mapWords(line, (w) => (/\p{L}/u.test(w) && !foreignPt(w) ? ptWord(w) : null));
      case "es": return mapWords(line, (w) => (/[a-zñáéíóúü]/i.test(w) ? esWord(w) : null));
      case "it": return mapWords(line, (w) => (/[a-zàèéìòù]/i.test(w) ? itWord(w) : null));
      case "ru": return line.replace(WORD_RE, (w, off) => {
        if (!/[Ѐ-ӿ]/.test(w)) return w;
        const lw = w.toLowerCase();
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
      default: return line;
    }
  }

  const api = { hangulize, enWord, ipaWord, esWord, itWord, ptWord, ruWord, jyutpingSyllable, yueLine, convertLine, setData };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DokeumLangs = api;
})(typeof self !== "undefined" ? self : this);
