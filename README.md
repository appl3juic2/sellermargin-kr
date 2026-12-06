# 셀러마진 — 스마트스토어 마진 계산기 (해외구매대행 · 국내 위탁) & AI 상세페이지 스튜디오

타오바오·핀둬둬 위안화 원가로 네이버 스마트스토어 권장 판매가·순수익·마진율을 계산하고,
오너클랜 같은 국내 위탁 판매의 공급가·반품률까지 반영한 실질 순이익을 계산하며,
Gemini AI로 상품명·상세페이지 카피·SEO 검색 태그 10개를 만들어 주는 셀러용 워크벤치입니다.

- **공개 배포 주소:** https://appl3juic2.github.io/sellermargin-kr/
- **호스팅:** GitHub Pages (정적 빌드, `gh-pages` 브랜치 배포)

## 기능

| 기능 | 동작 방식 |
| --- | --- |
| 해외구매대행 마진 계산기 · 판매가 시뮬레이션 | 타오바오·핀둬둬 위안화 원가·배대지·관부가세 반영, 100% 브라우저에서 즉시 계산 |
| 국내 위탁 마진 계산기 (오너클랜 등) | 공급가·공급사 배송비·반품률·스마트스토어 수수료(주문관리+판매)·부가세를 반영한 실질 순이익·마진율 |
| 상품 저장 목록 · CSV 내보내기 | 브라우저 `localStorage`에 저장, 해외·위탁 항목을 한 표에서 비교 후 CSV 즉시 다운로드 |
| AI 상세페이지 카피 · SEO 태그 | ① 무료 Gemini API 키(BYOK)를 넣으면 브라우저에서 직접 호출 ② 키가 없으면 스마트스토어 SEO 기본 템플릿으로 즉시 생성 |
| 초보 셀러 필수 준비물 · 광고 슬롯 | 설정 파일만 채우면 켜지는 수익화 영역 (`src/config/monetization.ts`, 아래 설명) |

## 국내 위탁 계산기 (오너클랜·도매매)

해외구매대행과 계산 구조가 다르기 때문에 **`국내 위탁` 탭**으로 따로 만들었습니다(`src/utils/consignmentCalculator.ts`).

| 입력 | 설명 |
| --- | --- |
| 공급가(도매가) · 공급사 배송비 · 기타 원가 | 부가세 포함 금액 기준. 오너클랜 도매가는 VAT 포함입니다 |
| 판매가 또는 목표 마진 | 판매가 직접 입력, 또는 반품 리스크까지 반영한 목표 실질 마진으로 판매가 역산 |
| 무료배송 / 고객 부담 배송비 | 무료배송이면 고객 배송비 0원으로 계산 |
| 네이버페이 주문관리 수수료 | 결제금액(상품+배송비) 기준, 매출 등급별 1.947~3.63% (VAT 포함) 프리셋 |
| 스마트스토어 판매수수료 | 상품금액 기준, 네이버 유입 3% / 마케팅 링크 유입 1% (VAT 포함) 프리셋 |
| 부가세 | 간이과세자(소매업 부가가치율 15% → 매출의 1.5%) / 일반과세자((결제금액−매입)÷11) |
| 반품률 · 반품 왕복 배송비 | 반품 1건당 손실(왕복 배송비 + 공급사 출고 배송비)을 반품률만큼 기대값으로 차감 |

- 계산 결과는 **반품 반영 전 순수익**과 **실질 순수익(반품 반영)** 을 함께 보여주고, 손익분기 판매가·ROI·목표 마진별 판매가 시뮬레이션을 같이 계산합니다.
- `무제소품`에서 실제 판매 중인 오너클랜 국내 위탁 5종(도매가·배송비·판매가)을 프리셋 버튼으로 불러올 수 있습니다.
- 수수료율은 모두 VAT 포함 요율입니다. 반품 시 수수료·부가세가 일부 환급되는 효과는 넣지 않아 실제보다 조금 보수적으로 계산됩니다.

## AI 카피 사용법 (BYOK)

1. [Google AI Studio](https://aistudio.google.com/apikey)에서 무료 Gemini API 키를 발급받습니다.
2. 앱의 **AI 연결 (선택)** 칸에 키를 붙여넣고 `키 저장`을 누릅니다.
3. 키는 이 브라우저의 `localStorage`(`sellermargin_gemini_api_key_v1`)에만 저장되며, 어느 서버로도 전송되지 않습니다.
4. 키가 없어도 `상품명 · 상세 카피 · 태그 10개 생성` 버튼은 기본 SEO 템플릿으로 동작합니다.

> 저장소에는 어떤 API 키도 포함되어 있지 않습니다. 정적 호스팅에서는 서버 프록시가 없으므로 키는 항상 사용자 브라우저에서만 사용됩니다.

## 수익화 구조 (광고 · 제휴 링크)

설정은 `src/config/monetization.ts` 한 파일에 모여 있습니다. ID만 채우면 코드 수정 없이 켜집니다.

| 요소 | 파일 | 켜는 방법 |
| --- | --- | --- |
| 초보 셀러 필수 준비물 (쿠팡 파트너스) | `src/config/monetization.ts` → `AFFILIATE_CONFIG` | 상품별 `link`에 파트너스 deeplink를 넣으면 그 링크가 우선 사용되고, 비어 있으면 `keyword`로 쿠팡 검색 링크가 자동 생성됩니다. `enabled: false`면 섹션이 통째로 사라집니다. |
| 반응형 광고 슬롯 | `src/components/AdSlot.tsx` | `ADSENSE_CONFIG`에 `enabled: true` + `client`(ca-pub-…) + 배치별 `slots`, 또는 `ADFIT_CONFIG`에 `enabled: true` + `units`(DAN-…)를 넣습니다. 둘 다 켜지면 AdSense가 우선입니다. |
| 대가성 문구 | `AFFILIATE_CONFIG.disclosure` | 공정위 심사지침 문구가 제휴 섹션 하단에 작게 표시됩니다. |

광고 배치 키는 `workbench-inline`(계산기 아래), `ai-inline`(AI 카피 화면 하단), `saved-inline`(저장 목록 하단) 세 곳입니다. **설정이 비어 있으면 `AdSlot`은 아무것도 렌더링하지 않아** 빈 박스나 어색한 여백이 생기지 않습니다.

## 로컬 실행

```bash
npm install
npm run dev        # Vite 개발 서버
npm run build      # 정적 빌드 → dist/
npm run preview    # 빌드 결과 미리보기 (http://localhost:4173/sellermargin-kr/)
```

`vite.config.ts`의 `base`는 GitHub Pages 프로젝트 경로(`/sellermargin-kr/`)로 설정되어 있습니다.

## 선택: 서버 모드 (Express + Gemini)

원한다면 서버에서 Gemini를 호출하는 기존 방식을 그대로 쓸 수 있습니다.

```bash
cp .env.example .env.local   # GEMINI_API_KEY 입력
npm run dev
```

## 배포 구조 (현재 적용된 방식)

- GitHub Pages 소스: **`gh-pages` 브랜치 / (root)** — 저장소 Settings → Pages에서 확인
- `main` 브랜치: 소스 코드
- `gh-pages` 브랜치: 빌드 결과물(`dist/`)만 올린 배포 브랜치 (`.nojekyll` 포함)

빌드를 갱신해 다시 배포할 때:

```bash
npm run build
tmp=$(mktemp -d) && cp -r dist/. "$tmp"/
cd "$tmp" && git init -b gh-pages && git add -A && git commit -m "deploy" \
  && git push --force https://github.com/appl3juic2/sellermargin-kr.git gh-pages:gh-pages
```

> `gh-pages`는 빌드 산출물만 담는 브랜치라 이력은 `main`이 기준입니다. 그래서 매번 새 커밋으로 force 푸시합니다.

> 참고: 이 저장소의 Pickle GitHub App에는 `workflows` 권한이 없어 `.github/workflows/*` 파일은 푸시할 수 없습니다.
> Actions 기반 자동 배포를 쓰려면 `deploy/github-pages-workflow.yml`을 `.github/workflows/deploy.yml`로 옮긴 뒤
> GitHub 웹에서 커밋하고 Settings → Pages → Source를 **GitHub Actions**로 바꾸면 됩니다.
