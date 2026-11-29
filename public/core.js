/* 가사 독음 달기 - 변환 핵심 (일본어: kuromoji, 중국어: pinyin-pro) */
(function (root) {
  "use strict";
  const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
  const JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
  const JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ",
    "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"];

  const compose = (c, v, j) =>
    String.fromCharCode(0xAC00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(j || ""));
  const isSyl = (ch) => !!ch && ch >= "가" && ch <= "힣";

  function addJong(text, jong) {
    if (text && isSyl(text[text.length - 1])) {
      const code = text.charCodeAt(text.length - 1) - 0xAC00;
      if (code % 28 === 0) {
        return [text.slice(0, -1) + String.fromCharCode(0xAC00 + code + JONG.indexOf(jong)), true];
      }
    }
    return [text, false];
  }
  function lastVowel(text) {
    for (let i = text.length - 1; i >= 0; i--) {
      if (isSyl(text[i])) return JUNG[Math.floor((text.charCodeAt(i) - 0xAC00) / 28) % 21];
    }
    return null;
  }

  /* ---------- 일본어 ---------- */
  const BASE = ("あ아 い이 う우 え에 お오 か카 き키 く쿠 け케 こ코 さ사 し시 す스 せ세 そ소 " +
    "た타 ち치 つ츠 て테 と토 な나 に니 ぬ누 ね네 の노 は하 ひ히 ふ후 へ헤 ほ호 " +
    "ま마 み미 む무 め메 も모 や야 ゆ유 よ요 ら라 り리 る루 れ레 ろ로 わ와 を오 " +
    "が가 ぎ기 ぐ구 げ게 ご고 ざ자 じ지 ず즈 ぜ제 ぞ조 だ다 ぢ지 づ즈 で데 ど도 " +
    "ば바 び비 ぶ부 べ베 ぼ보 ぱ파 ぴ피 ぷ푸 ぺ페 ぽ포 ゔ부 " +
    "ぁ아 ぃ이 ぅ우 ぇ에 ぉ오 ゃ야 ゅ유 ょ요 ゎ와").split(" ");
  const DIGRAPH = ("きゃ캬 きゅ큐 きょ쿄 ぎゃ갸 ぎゅ규 ぎょ교 しゃ샤 しゅ슈 しょ쇼 しぇ셰 " +
    "じゃ자 じゅ주 じょ조 じぇ제 ちゃ차 ちゅ추 ちょ초 ちぇ체 " +
    "にゃ냐 にゅ뉴 にょ뇨 ひゃ햐 ひゅ휴 ひょ효 びゃ뱌 びゅ뷰 びょ뵤 " +
    "ぴゃ퍄 ぴゅ퓨 ぴょ표 みゃ먀 みゅ뮤 みょ묘 りゃ랴 りゅ류 りょ료 " +
    "ふぁ파 ふぃ피 ふぇ페 ふぉ포 ふゅ퓨 てぃ티 てゅ튜 でぃ디 でゅ듀 とぅ투 どぅ두 " +
    "うぃ위 うぇ웨 うぉ워 つぁ차 つぃ치 つぇ체 つぉ초 " +
    "ゔぁ바 ゔぃ비 ゔぇ베 ゔぉ보 ゔゅ뷰 くぁ콰 ぐぁ과 いぇ예").split(" ");
  const KANA1 = {}, KANA2 = {};
  BASE.forEach((p) => { KANA1[p[0]] = p.slice(1); });
  DIGRAPH.forEach((p) => { KANA2[p.slice(0, 2)] = p.slice(2); });
  const SIMPLE_V = { "ㅘ": "ㅏ", "ㅝ": "ㅓ", "ㅟ": "ㅣ", "ㅞ": "ㅔ", "ㅑ": "ㅏ", "ㅕ": "ㅓ", "ㅛ": "ㅗ", "ㅠ": "ㅜ", "ㅖ": "ㅔ", "ㅒ": "ㅐ" };

  const kataToHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

  function kanaToHangul(src, longMode) {
    const s = kataToHira(src);
    let out = "";
    for (let i = 0; i < s.length;) {
      const c = s[i], two = s.slice(i, i + 2);
      if (KANA2[two]) { out += KANA2[two]; i += 2; }
      else if (KANA1[c]) { out += KANA1[c]; i += 1; }
      else if (c === "っ") {                                   // 촉음은 뒤 자음 따라: きっぷ 킵푸, ばっか 박카
        const nx = s[i + 1] || "";
        out = addJong(out, (nx && "かきくけこがぎぐげご".includes(nx)) ? "ㄱ" : (nx && "ぱぴぷぺぽばびぶべぼ".includes(nx)) ? "ㅂ" : "ㅅ")[0]; i += 1;
      } else if (c === "ん") {                                 // ん도 뒤 소리 따라: さんぽ 삼포, ぎんこう 깅코
        const nx = s[i + 1] || "";
        const r = addJong(out, (nx && "まみむめもばびぶべぼぱぴぷぺぽ".includes(nx)) ? "ㅁ" : (nx && "かきくけこがぎぐげご".includes(nx)) ? "ㅇ" : "ㄴ"); out = r[0];
        if (!r[1]) out += "응";
        i += 1;
      } else if (c === "ー" || c === "ｰ") {
        if (longMode !== "skip") {
          const v = lastVowel(out);
          if (v) out += compose("ㅇ", SIMPLE_V[v] || v);
        }
        i += 1;
      } else { out += c; i += 1; }
    }
    return out;
  }

  const JA_FIX = { "私": "ワタシ" };
  const ATTACH_POS = ["助詞", "助動詞", "記号"];

  /* 보이지 않는 문자(ZWSP·BOM·방향 제어·소프트 하이픈 등) 제거, NBSP는 공백으로 */
  const INVISIBLE = /[­͏؜᠎​-‏‪-‮⁠-⁤⁦-⁯﻿￹-￻]/g;
  const sanitize = (s) => String(s).replace(INVISIBLE, "").replace(/[   ]/g, " ");

  /* 사전(IPADIC)이 잘못 읽거나 나누는 낱말: 이어 붙인 표기 → 읽기 */
  const JA_COMPOUND = {
    "薄紅": "ウスクレナイ", "花景色": "ハナゲシキ", "頬杖": "ホオヅエ", "頬づえ": "ホオヅエ", "頬ずえ": "ホオヅエ",
    "紅": "クレナイ", "二人": "フタリ", "微笑み": "ホホエミ", "微笑": "ホホエミ", "一人": "ヒトリ", "粉雪": "コナユキ",
  };
  let userDict = {};                                  // 사용자 사전(표기→읽기), 화면에서 설정
  const setUserDict = (d) => { userDict = d || {}; };
  const NONINDEP = (t) => (t.pos === "動詞" || t.pos === "形容詞") && (t.pos_detail_1 || "") === "非自立";

  const kataOf = (s) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  function mergeJa(tokens) {
    const out = [];
    for (let i = 0; i < tokens.length;) {
      let hit = null;
      for (let n = Math.min(4, tokens.length - i); n >= 1 && !hit; n--) {
        const s = tokens.slice(i, i + n).map((t) => t.surface_form).join("");
        const rd = userDict[s] || JA_COMPOUND[s];
        if (rd && (n > 1 || tokens[i].reading !== rd)) hit = { n, s };
      }
      if (hit) {
        const first = tokens[i];
        const r = kataOf(userDict[hit.s] || JA_COMPOUND[hit.s]);
        out.push({ surface_form: hit.s, reading: r, pronunciation: r, pos: "名詞", pos_detail_1: "一般" });
        i += hit.n; void first; continue;
      }
      const t = tokens[i], prev = out[out.length - 1];
      if (t.surface_form === "人気" && tokens[i + 1] && /^[のがは]$/.test(tokens[i + 1].surface_form) &&
        tokens[i + 2] && /^な/.test(tokens[i + 2].surface_form)) {          // 人気のない: 인기척(ひとけ)
        out.push(Object.assign({}, t, { reading: "ヒトケ", pronunciation: "ヒトケ" })); i++; continue;
      }
      if (t.surface_form === "側" && (!prev || prev.pos === "助詞" || prev.pos === "記号")) {
        out.push(Object.assign({}, t, { reading: "ソバ", pronunciation: "ソバ" })); i++; continue;
      }
      if (t.pos === "名詞" && t.pos_detail_1 === "固有名詞" && t.surface_form === "薄") {
        out.push(Object.assign({}, t, { reading: "ウス", pronunciation: "ウス" })); i++; continue;
      }
      out.push(t); i++;
    }
    return out;
  }

  /* 실제 발음의 장음: おう→오오, えい→에에 (동사 어미 う·카타카나 외래어는 제외) */
  function lengthen(src, t, prev) {
    if (/^[ァ-ヶー]+$/.test(t.surface_form) && t.pos !== "助動詞") return src;
    if (t.pos === "助動詞" && t.surface_form === "う") {                 // 行こう·食べよう의 う
      const lastCh = prev ? (prev.reading && prev.reading !== "*" ? prev.reading : prev.surface_form).slice(-1) : "";
      return /[オコソトノホモヨロゴゾドボポョ]/.test(lastCh) ? "オ" : src;
    }
    if (t.pos === "動詞" || t.pos === "形容詞") return src;
    return src.replace(/([オコソトノホモヨロヲゴゾドボポョ])ウ/g, "$1ー").replace(/([エケセテネヘメレゲゼデベペ])イ/g, "$1ー");
  }

  function japaneseLine(tokens, longMode) {
    let out = "";
    tokens = mergeJa(tokens);
    for (let idx = 0; idx < tokens.length; idx++) {
      const t = tokens[idx];
      const surf = t.surface_form;
      if (!surf.trim()) { out += surf; continue; }
      const pos = t.pos, pos2 = t.pos_detail_1 || "";
      const reading = t.reading && t.reading !== "*" ? t.reading : null;
      const pron = t.pronunciation && t.pronunciation !== "*" ? t.pronunciation : null;
      let src;
      if (pos === "助詞" && pron) src = pron;                         // は→와, へ→에, を→오
      else if (longMode === "keep") src = reading || pron;
      else src = pron || reading;
      if (!src) src = surf;
      else if (longMode === "keep" && pos !== "助詞" && reading && pron &&
        reading.endsWith("ハ") && pron.endsWith("ワ")) src = src.slice(0, -1) + "ワ"; // こんにちは
      if (JA_FIX[surf]) src = JA_FIX[surf];
      if (longMode === "repeat" && pos !== "助詞") src = lengthen(src, t, tokens[idx - 1]);
      const piece = kanaToHangul(src, longMode);
      const attached = ATTACH_POS.includes(pos) || pos2.includes("接尾") || NONINDEP(t) || !out;
      if (!attached && !/[ 「『(（]$/.test(out)) out += " ";
      out += piece;
    }
    return out;
  }

  /* ---------- 중국어 ---------- */
  const INIT = { b: "ㅂ", p: "ㅍ", m: "ㅁ", f: "ㅍ", d: "ㄷ", t: "ㅌ", n: "ㄴ", l: "ㄹ", g: "ㄱ", k: "ㅋ", h: "ㅎ",
    j: "ㅈ", q: "ㅊ", x: "ㅅ", zh: "ㅈ", ch: "ㅊ", sh: "ㅅ", r: "ㄹ", z: "ㅉ", c: "ㅊ", s: "ㅆ" };
  const INIT_ORDER = ["zh", "ch", "sh"].concat("bpmfdtnlgkhjqxrzcs".split(""));
  const FIN = {
    a: ["ㅏ", "", ""], o: ["ㅗ", "", ""], e: ["ㅓ", "", ""], i: ["ㅣ", "", ""], u: ["ㅜ", "", ""], "ü": ["ㅟ", "", ""],
    ai: ["ㅏ", "", "이"], ei: ["ㅔ", "", "이"], ao: ["ㅏ", "", "오"], ou: ["ㅗ", "", "우"],
    an: ["ㅏ", "ㄴ", ""], en: ["ㅓ", "ㄴ", ""], ang: ["ㅏ", "ㅇ", ""], eng: ["ㅓ", "ㅇ", ""], ong: ["ㅜ", "ㅇ", ""],
    ia: ["ㅑ", "", ""], ie: ["ㅣ", "", "에"], iao: ["ㅑ", "", "오"], iu: ["ㅣ", "", "우"],
    ian: ["ㅣ", "", "엔"], in: ["ㅣ", "ㄴ", ""], iang: ["ㅑ", "ㅇ", ""], ing: ["ㅣ", "ㅇ", ""], iong: ["ㅠ", "ㅇ", ""],
    ua: ["ㅘ", "", ""], uo: ["ㅝ", "", ""], uai: ["ㅘ", "", "이"], ui: ["ㅞ", "", "이"],
    uan: ["ㅘ", "ㄴ", ""], un: ["ㅜ", "ㄴ", ""], uang: ["ㅘ", "ㅇ", ""],
    "üe": ["ㅟ", "", "에"], "üan": ["ㅟ", "", "엔"], "ün": ["ㅟ", "ㄴ", ""],
  };
  const ZERO = { a: "아", ai: "아이", an: "안", ang: "앙", ao: "아오", e: "어", ei: "에이", en: "언", eng: "엉", er: "얼",
    o: "오", ou: "어우", yi: "이", ya: "야", yao: "야오", ye: "예", you: "요우", yan: "옌", yin: "인", yang: "양",
    ying: "잉", yong: "융", wu: "우", wa: "와", wo: "워", wai: "와이", wei: "웨이", wan: "완", wen: "원",
    wang: "왕", weng: "웡", yu: "위", yue: "위에", yuan: "위엔", yun: "윈" };
  const NO_GLIDE = { "ㅑ": "ㅏ", "ㅕ": "ㅓ", "ㅛ": "ㅗ", "ㅠ": "ㅜ", "ㅖ": "ㅔ", "ㅒ": "ㅐ" };

  function pinyinToHangul(py) {
    py = py.toLowerCase().replace(/v/g, "ü");
    if (ZERO[py]) return ZERO[py];
    const ini = INIT_ORDER.find((i) => py.startsWith(i)) || "";
    let fin = py.slice(ini.length);
    if (!ini || !fin) return null;
    if ("jqx".includes(ini) && fin[0] === "u") fin = "ü" + fin.slice(1);
    const cho = INIT[ini];
    if (fin === "i" && ["zh", "ch", "sh", "r", "z", "c", "s"].includes(ini)) return compose(cho, "ㅡ");
    if (!FIN[fin]) return null;
    let [jung, jong, tail] = FIN[fin];
    // j·q 뒤 ia·iao·iang·iong은 '자'가 아니라 실제 소리대로 '지아'
    if ("jq".includes(ini) && "ㅑㅛㅠ".includes(jung)) {
      return compose(cho, "ㅣ") + compose("ㅇ", ({ "ㅑ": "ㅏ", "ㅛ": "ㅗ", "ㅠ": "ㅜ" })[jung], jong) + tail;
    }
    if ("ㅈㅊㅉ".includes(cho)) jung = NO_GLIDE[jung] || jung;
    return compose(cho, jung, jong) + tail;
  }

  /* items: pinyin-pro type:"all" 결과. 한자(isZh)만 변환하고 나머지는 원문 그대로 */
  function chineseLine(items) {
    return items.map((it) => {
      if (!it.isZh) return it.origin;
      return pinyinToHangul(it.pinyin) || it.origin;
    }).join("");
  }

  const api = { setUserDict, sanitize, kanaToHangul, japaneseLine, pinyinToHangul, chineseLine };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.DokeumCore = api;
})(typeof self !== "undefined" ? self : this);
