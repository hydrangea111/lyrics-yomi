# -*- coding: utf-8 -*-
"""외국어 가사 -> 한글 독음 변환 핵심 로직 (일본어, 중국어)."""
import re

# ---------------------------------------------------------------- 한글 조합
CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"
JUNG = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ"
JONG = ["", "ㄱ", "ㄲ", "ㄳ", "ㄴ", "ㄵ", "ㄶ", "ㄷ", "ㄹ", "ㄺ", "ㄻ", "ㄼ", "ㄽ", "ㄾ", "ㄿ",
        "ㅀ", "ㅁ", "ㅂ", "ㅄ", "ㅅ", "ㅆ", "ㅇ", "ㅈ", "ㅊ", "ㅋ", "ㅌ", "ㅍ", "ㅎ"]


def compose(cho, jung, jong=""):
    return chr(0xAC00 + (CHO.index(cho) * 21 + JUNG.index(jung)) * 28 + JONG.index(jong))


def is_syllable(ch):
    return "가" <= ch <= "힣"


def add_jong(text, jong):
    """마지막 음절에 받침이 없으면 받침을 붙인다. 성공 여부를 함께 돌려준다."""
    if text and is_syllable(text[-1]):
        code = ord(text[-1]) - 0xAC00
        if code % 28 == 0:
            return text[:-1] + chr(0xAC00 + code + JONG.index(jong)), True
    return text, False


def last_vowel(text):
    for ch in reversed(text):
        if is_syllable(ch):
            return JUNG[((ord(ch) - 0xAC00) // 28) % 21]
    return None


# ---------------------------------------------------------------- 일본어
_BASE = ("あ아 い이 う우 え에 お오 か카 き키 く쿠 け케 こ코 さ사 し시 す스 せ세 そ소 "
         "た타 ち치 つ츠 て테 と토 な나 に니 ぬ누 ね네 の노 は하 ひ히 ふ후 へ헤 ほ호 "
         "ま마 み미 む무 め메 も모 や야 ゆ유 よ요 ら라 り리 る루 れ레 ろ로 わ와 を오 "
         "が가 ぎ기 ぐ구 げ게 ご고 ざ자 じ지 ず즈 ぜ제 ぞ조 だ다 ぢ지 づ즈 で데 ど도 "
         "ば바 び비 ぶ부 べ베 ぼ보 ぱ파 ぴ피 ぷ푸 ぺ페 ぽ포 ゔ부 "
         "ぁ아 ぃ이 ぅ우 ぇ에 ぉ오 ゃ야 ゅ유 ょ요 ゎ와")
_DIGRAPH = ("きゃ캬 きゅ큐 きょ쿄 ぎゃ갸 ぎゅ규 ぎょ교 しゃ샤 しゅ슈 しょ쇼 しぇ셰 "
            "じゃ자 じゅ주 じょ조 じぇ제 ちゃ차 ちゅ추 ちょ초 ちぇ체 "
            "にゃ냐 にゅ뉴 にょ뇨 ひゃ햐 ひゅ휴 ひょ효 びゃ뱌 びゅ뷰 びょ뵤 "
            "ぴゃ퍄 ぴゅ퓨 ぴょ표 みゃ먀 みゅ뮤 みょ묘 りゃ랴 りゅ류 りょ료 "
            "ふぁ파 ふぃ피 ふぇ페 ふぉ포 ふゅ퓨 てぃ티 てゅ튜 でぃ디 でゅ듀 とぅ투 どぅ두 "
            "うぃ위 うぇ웨 うぉ워 つぁ차 つぃ치 つぇ체 つぉ초 "
            "ゔぁ바 ゔぃ비 ゔぇ베 ゔぉ보 ゔゅ뷰 くぁ콰 ぐぁ과 いぇ예")
KANA1 = {p[0]: p[1:] for p in _BASE.split()}
KANA2 = {p[:2]: p[2:] for p in _DIGRAPH.split()}

_KATA_RE = re.compile("[ァ-ヶ]")


def _kata_to_hira(s):
    return _KATA_RE.sub(lambda m: chr(ord(m.group()) - 0x60), s)


def kana_to_hangul(hira, long_mode="keep"):
    """히라가나(+가타카나) 문자열을 한글 독음으로. long_mode: keep | repeat | skip"""
    s = _kata_to_hira(hira)
    out = ""
    i = 0
    while i < len(s):
        c = s[i]
        two = s[i:i + 2]
        if two in KANA2:
            out += KANA2[two]
            i += 2
        elif c in KANA1:
            out += KANA1[c]
            i += 1
        elif c == "っ":
            out, ok = add_jong(out, "ㅅ")
            i += 1
        elif c == "ん":
            out, ok = add_jong(out, "ㄴ")
            if not ok:
                out += "응"
            i += 1
        elif c in "ーｰ":
            if long_mode == "skip":
                pass
            else:
                v = last_vowel(out)
                if v:
                    out += compose("ㅇ", _SIMPLE_V.get(v, v))
            i += 1
        else:
            out += c
            i += 1
    return out


_tagger = None
_JA_FIX = {"私": "ワタシ"}
_SIMPLE_V = {"ㅘ": "ㅏ", "ㅝ": "ㅓ", "ㅟ": "ㅣ", "ㅞ": "ㅔ", "ㅑ": "ㅏ", "ㅕ": "ㅓ",
             "ㅛ": "ㅗ", "ㅠ": "ㅜ", "ㅖ": "ㅔ", "ㅒ": "ㅐ"}


def japanese_line(line, long_mode="keep"):
    """long_mode: keep(おう→오우) | repeat(→오오) | skip(→오)"""
    global _tagger
    if _tagger is None:
        from fugashi import Tagger
        _tagger = Tagger()
    out = ""
    for w in _tagger(line):
        f = w.feature
        pron = getattr(f, "pron", None)
        kana = getattr(f, "kana", None)
        pos = getattr(f, "pos1", "")
        if pos == "助詞" and pron and pron != "*":
            src = pron                      # は→와, へ→에, を→오
        elif long_mode == "keep":
            src = kana if kana and kana != "*" else pron
        else:
            src = pron if pron and pron != "*" else kana
        if not src or src == "*":
            src = w.surface
        elif long_mode == "keep" and pos != "助詞" and kana and pron                 and kana.endswith("ハ") and pron.endswith("ワ"):
            src = src[:-1] + "ワ"           # こんにちは, こんばんは
        src = _JA_FIX.get(w.surface, src)
        piece = kana_to_hangul(src, long_mode)
        pos2 = getattr(f, "pos2", "")
        attached = (pos in ("助詞", "助動詞", "接尾辞", "補助記号", "記号", "空白")
                    or "接尾" in pos2 or not out)
        if w.white_space:
            out += w.white_space
        elif not attached and not out.endswith((" ", "「", "『", "(", "（")):
            out += " "
        out += piece
    return out


# ---------------------------------------------------------------- 중국어
_INIT = {"b": "ㅂ", "p": "ㅍ", "m": "ㅁ", "f": "ㅍ", "d": "ㄷ", "t": "ㅌ", "n": "ㄴ", "l": "ㄹ",
         "g": "ㄱ", "k": "ㅋ", "h": "ㅎ", "j": "ㅈ", "q": "ㅊ", "x": "ㅅ", "zh": "ㅈ", "ch": "ㅊ",
         "sh": "ㅅ", "r": "ㄹ", "z": "ㅉ", "c": "ㅊ", "s": "ㅆ"}
_INIT_ORDER = ["zh", "ch", "sh"] + list("bpmfdtnlgkhjqxrzcs")
# 모음, 받침, 뒤에 붙는 글자
_FIN = {
    "a": ("ㅏ", "", ""), "o": ("ㅗ", "", ""), "e": ("ㅓ", "", ""), "i": ("ㅣ", "", ""),
    "u": ("ㅜ", "", ""), "ü": ("ㅟ", "", ""),
    "ai": ("ㅏ", "", "이"), "ei": ("ㅔ", "", "이"), "ao": ("ㅏ", "", "오"), "ou": ("ㅓ", "", "우"),
    "an": ("ㅏ", "ㄴ", ""), "en": ("ㅓ", "ㄴ", ""), "ang": ("ㅏ", "ㅇ", ""),
    "eng": ("ㅓ", "ㅇ", ""), "ong": ("ㅜ", "ㅇ", ""),
    "ia": ("ㅑ", "", ""), "ie": ("ㅖ", "", ""), "iao": ("ㅑ", "", "오"), "iu": ("ㅠ", "", ""),
    "ian": ("ㅖ", "ㄴ", ""), "in": ("ㅣ", "ㄴ", ""), "iang": ("ㅑ", "ㅇ", ""),
    "ing": ("ㅣ", "ㅇ", ""), "iong": ("ㅠ", "ㅇ", ""),
    "ua": ("ㅘ", "", ""), "uo": ("ㅝ", "", ""), "uai": ("ㅘ", "", "이"), "ui": ("ㅜ", "", "이"),
    "uan": ("ㅘ", "ㄴ", ""), "un": ("ㅜ", "ㄴ", ""), "uang": ("ㅘ", "ㅇ", ""),
    "üe": ("ㅞ", "", ""), "üan": ("ㅟ", "", "안"), "ün": ("ㅟ", "ㄴ", ""),
}
_ZERO = {
    "a": "아", "ai": "아이", "an": "안", "ang": "앙", "ao": "아오", "e": "어", "ei": "에이",
    "en": "언", "eng": "엉", "er": "얼", "o": "오", "ou": "어우",
    "yi": "이", "ya": "야", "yao": "야오", "ye": "예", "you": "유", "yan": "옌", "yin": "인",
    "yang": "양", "ying": "잉", "yong": "융", "wu": "우", "wa": "와", "wo": "워", "wai": "와이",
    "wei": "웨이", "wan": "완", "wen": "원", "wang": "왕", "weng": "웡",
    "yu": "위", "yue": "웨", "yuan": "위안", "yun": "윈",
}
_NO_GLIDE = {"ㅑ": "ㅏ", "ㅕ": "ㅓ", "ㅛ": "ㅗ", "ㅠ": "ㅜ", "ㅖ": "ㅔ", "ㅒ": "ㅐ"}


def pinyin_to_hangul(py):
    """성조 없는 병음 한 음절 -> 한글. 변환 불가면 None."""
    py = py.lower().replace("v", "ü")
    if py in _ZERO:
        return _ZERO[py]
    ini = next((i for i in _INIT_ORDER if py.startswith(i)), "")
    fin = py[len(ini):]
    if not ini or not fin:
        return None
    if ini in "jqx" and fin[0] == "u":          # ju, qu, xu -> jü ...
        fin = "ü" + fin[1:]
    cho = _INIT[ini]
    if fin == "i" and ini in ("zh", "ch", "sh", "r", "z", "c", "s"):
        return compose(cho, "ㅡ")                 # 즈 츠 스 르 쯔 츠 쓰
    if fin == "üe" and ini in ("n", "l"):
        return compose(cho, "ㅟ") + "에"
    if fin not in _FIN:
        return None
    jung, jong, tail = _FIN[fin]
    if cho in "ㅈㅊㅉ":
        jung = _NO_GLIDE.get(jung, jung)
    return compose(cho, jung, jong) + tail


_pinyin_fn = None


def chinese_line(line):
    global _pinyin_fn
    if _pinyin_fn is None:
        from pypinyin import pinyin, Style
        _pinyin_fn = (pinyin, Style)
    pinyin, Style = _pinyin_fn
    out = []
    for item in pinyin(line, style=Style.NORMAL, v_to_u=True, errors=lambda s: ["\x00" + c for c in s]):
        tok = item[0]
        if tok.startswith("\x00"):
            out.append(tok[1:])
            continue
        h = pinyin_to_hangul(tok)
        out.append(h if h else tok)
    return "".join(out)


# ---------------------------------------------------------------- 공통
def convert(text, lang="ja", layout="below", long_mode="keep"):
    """layout: below(원문 아래 독음) | only(독음만)"""
    import re as _re
    text = _re.sub('[­͏؜᠎​-‏‪-‮⁠-⁤⁦-⁯﻿]', '', text)
    result = []
    for line in text.splitlines():
        if not line.strip():
            result.append("")
            continue
        yomi = japanese_line(line, long_mode) if lang == "ja" else chinese_line(line)
        if layout == "only":
            result.append(yomi)
        else:
            result.append(line)
            result.append(yomi)
            result.append("")
    return "\n".join(result).rstrip("\n") + "\n"
