# 가사 독음 달기

일본어·중국어·광동어·영어·러시아어·스페인어·포르투갈어·이탈리아어·프랑스어 노래 가사에 한글 독음을 달아 주는 웹 도구입니다.
입력한 가사는 서버로 전송되지 않고 브라우저 안에서만 처리됩니다. 이 도구는 사용자가 넣은 가사에 발음 표기만 붙이며, 가사를 저장하거나 제공하지 않습니다.

- 사이트: https://dh-lyrics-yomi.web.app
- 독음은 한글 맞춤 표기(외래어 표기법에 가깝게)로 만든 근사치입니다. 실제 발음과 다를 수 있습니다.

## 언어별 방식

| 언어 | 방식 |
| --- | --- |
| 일본어 | kuromoji(IPADIC) 형태소 분석 → 읽기/발음 → 한글. 조사 は·へ·を는 와·에·오. 장음 표기 3종 선택 |
| 중국어 | pinyin-pro(병음) → 한글, 성조 미표기 |
| 광동어 | to-jyutping(월병) → 한글 |
| 영어 | CMU 발음 사전(ARPAbet) → 한글. 사전에 없는 단어는 원문 유지 |
| 프랑스어 | ipa-dict(IPA) → 한글. 사전에 없는 단어는 원문 유지 |
| 러시아어·스페인어·포르투갈어(브라질)·이탈리아어 | 철자 기준 규칙 변환 |

공통 한글 조합 엔진(`public/langs.js`의 `hangulize`)이 자음·모음 토큰을 음절로 묶고, 받침·으 삽입·블라/플라 같은 자음군을 처리합니다.

## 구조

```
public/         배포되는 정적 사이트 (index.html, core.js, langs.js, lib/, dict/)
src/            index.html 템플릿(index.template.html)과 화면 스크립트(ui_script2.js) — public/index.html은 이 둘을 합친 결과
tools/          사전 JSON 생성(build_dicts.mjs), 파비콘(make_favicon.py)·허브 썸네일(make_thumb.py) 생성
desktop/        같은 변환 로직의 Python/Tkinter 데스크톱 버전(일본어·중국어)
```

`public/dict/fr.json`은 [ipa-dict](https://github.com/open-dict-data/ipa-dict)의 `fr_FR`에서 첫 발음만 뽑아 JSON으로 만든 것이고,
`public/dict/cmu.json`은 `tools/build_dicts.mjs`로 만듭니다.

## 배포

```
npm install
firebase deploy --only hosting --project <프로젝트>
```

## 사용한 오픈소스

kuromoji (Apache-2.0, 사전은 IPADIC 라이선스), pinyin-pro (MIT), to-jyutping (BSD-2-Clause),
cmu-pronouncing-dictionary (ISC), ipa-dict (MIT).

## 라이선스

MIT
