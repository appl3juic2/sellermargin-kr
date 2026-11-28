/**
 * 셀러마진 — 상세페이지 카피 생성 유틸 (정적 호스팅 호환)
 *
 * GitHub Pages처럼 서버가 없는 환경에서도 AI 카피 기능이 동작하도록 두 갈래를 제공합니다.
 *  1) BYOK: 사용자가 브라우저에 저장한 자신의 무료 Gemini API 키로 직접 호출
 *  2) 템플릿: 키가 없거나 호출이 실패해도 즉시 쓸 수 있는 스마트스토어 SEO 기본 템플릿
 *
 * 어떤 API 키도 코드에 하드코딩되지 않습니다. 키는 사용자 브라우저의 localStorage에만 저장됩니다.
 */

import type {
  CopyGenerationInput,
  CopyTone,
  GeneratedCopy,
  SellingPoint,
  SourcingPlatform,
} from '../types';

export const GEMINI_KEY_STORAGE = 'sellermargin_gemini_api_key_v1';

const TONE_LABELS: Record<CopyTone, string> = {
  trust: '신뢰·정보 중심 (깔끔하고 객관적이며 스펙과 사용 가치를 명확히 전달)',
  lifestyle: '감성·라이프스타일 중심 (일상의 변화, 공간의 분위기, 편안한 경험을 부드럽게 묘사)',
  value: '가성비·실용 강조 (가격 대비 뛰어난 품질, 합리적 소비, 실생활 문제 해결에 집중)',
};

const PLATFORM_LABELS: Record<SourcingPlatform, string> = {
  taobao: '타오바오(Taobao)',
  pinduoduo: '핀둬둬(Pinduoduo)',
};

/* ------------------------------------------------------------------ */
/* API 키 보관 (브라우저 localStorage 전용)                            */
/* ------------------------------------------------------------------ */

export function loadGeminiApiKey(): string {
  try {
    return (window.localStorage.getItem(GEMINI_KEY_STORAGE) ?? '').trim();
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    } else {
      window.localStorage.removeItem(GEMINI_KEY_STORAGE);
    }
  } catch {
    // 저장 공간이 막힌 브라우저에서는 조용히 무시 (세션 내 사용은 가능)
  }
}

export function clearGeminiApiKey(): void {
  try {
    window.localStorage.removeItem(GEMINI_KEY_STORAGE);
  } catch {
    // ignore
  }
}

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 4) return '••••';
  return `••••••••${trimmed.slice(-4)}`;
}

/* ------------------------------------------------------------------ */
/* 공통 정규화                                                         */
/* ------------------------------------------------------------------ */

function normalizeCopy(input: GeneratedCopy): GeneratedCopy {
  const recommendedTitles = Array.from(
    new Set(
      (Array.isArray(input.recommendedTitles) ? input.recommendedTitles : [])
        .map((t) => String(t ?? '').replace(/\s+/g, ' ').trim())
        .filter(Boolean)
    )
  ).slice(0, 3);

  const sellingPoints = (Array.isArray(input.sellingPoints) ? input.sellingPoints : [])
    .map((pt) => ({
      title: String(pt?.title ?? '').replace(/\s+/g, ' ').trim(),
      description: String(pt?.description ?? '').replace(/\s+/g, ' ').trim(),
    }))
    .filter((pt) => pt.title && pt.description)
    .slice(0, 5);

  const seoTags = Array.from(
    new Set(
      (Array.isArray(input.seoTags) ? input.seoTags : [])
        .map((tag) => String(tag ?? '').replace(/^#+/, '').replace(/[,]+/g, '').trim())
        .filter(Boolean)
    )
  ).slice(0, 10);

  return {
    recommendedTitles,
    hookHeadline: String(input.hookHeadline ?? '').replace(/\s+/g, ' ').trim(),
    hookSubcopy: String(input.hookSubcopy ?? '').replace(/\s+/g, ' ').trim(),
    sellingPoints,
    shippingNotice: String(input.shippingNotice ?? '').replace(/\s+/g, ' ').trim(),
    seoTags,
    source: input.source ?? 'ai',
  };
}

/* ------------------------------------------------------------------ */
/* 1) BYOK — 브라우저에서 Gemini API 직접 호출                         */
/* ------------------------------------------------------------------ */

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-flash-latest', 'gemini-2.0-flash'];

const responseSchema = {
  type: 'OBJECT',
  properties: {
    recommendedTitles: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description:
        '네이버 스마트스토어 SEO 규칙(50자 이내, 핵심 키워드 앞배치, 중복 단어 및 특수문자 남발 금지)을 준수한 추천 상품명 3개',
    },
    hookHeadline: {
      type: 'STRING',
      description: '상세페이지 최상단 메인 헤드라인 1문장 (28자 이내)',
    },
    hookSubcopy: {
      type: 'STRING',
      description: '헤드라인을 받쳐주는 공감형 서브 카피 1~2문장 (65자 이내)',
    },
    sellingPoints: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING', description: '핵심 셀링 포인트 소제목 (20자 이내)' },
          description: {
            type: 'STRING',
            description: '고객 혜택 중심의 간결한 한국어 상세 설명 (2~3문장)',
          },
        },
        required: ['title', 'description'],
      },
      description: '상세페이지 본문에 바로 쓸 수 있는 핵심 소구 포인트 5개',
    },
    shippingNotice: {
      type: 'STRING',
      description: '해외구매대행 배송·개인통관고유부호·관부가세 안내 문구 (3~4문장)',
    },
    seoTags: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description:
        '스마트스토어 셀러센터 태그란에 바로 등록 가능한 고전환 검색 태그 정확히 10개 (# 기호 제외, 공백 최소화, 중복 금지)',
    },
  },
  required: [
    'recommendedTitles',
    'hookHeadline',
    'hookSubcopy',
    'sellingPoints',
    'shippingNotice',
    'seoTags',
  ],
};

function buildPrompt(input: CopyGenerationInput): string {
  const priceContext =
    input.recommendedPriceKrw > 0
      ? `${input.recommendedPriceKrw.toLocaleString('ko-KR')}원`
      : '미정 (합리적 가격대)';

  return [
    '다음 해외구매대행 상품 정보를 바탕으로 네이버 스마트스토어 상위 노출 SEO 상품명, 상세페이지 카피, 추천 검색 태그 10개를 작성하세요.',
    '',
    `- 상품명/원문(중국어 가능): ${input.productQuery}`,
    `- 카테고리: ${input.category}`,
    `- 소싱 플랫폼: ${PLATFORM_LABELS[input.platform]}`,
    `- 예상 판매가: ${priceContext}`,
    `- 추가 특장점/타겟 메모: ${input.features || '별도 메모 없음 (상품 특성에서 핵심 장점 도출)'}`,
    `- 카피 톤앤매너: ${TONE_LABELS[input.tone]}`,
    '',
    '작성 필수 기준:',
    '1. 원문이 중국어인 경우 자연스러운 한국 쇼핑몰 용어로 완벽히 현지화하세요.',
    '2. recommendedTitles는 정확히 3개, 각 상품명은 공백 포함 50자 이하, 핵심 검색어를 앞쪽에 배치하고 동일 단어 반복·이모지·특수문자([], ★, ! 등)를 절대 사용하지 마세요.',
    '3. sellingPoints는 정확히 5개, 단순 스펙 나열이 아니라 구매자가 체감하는 혜택 중심으로 작성하세요.',
    '4. seoTags는 정확히 10개, # 기호 없이 네이버 쇼핑 실제 검색량이 높은 메인 키워드(3개) + 세부/롱테일 키워드(5개) + 용도/타겟 키워드(2개)로 구성하세요.',
    '5. 과장 광고(최고, 100% 보장, 의학적 효능 단정)나 타사 유명 브랜드명 도용을 절대 금지합니다.',
  ].join('\n');
}

const SYSTEM_INSTRUCTION =
  '당신은 대한민국 네이버 스마트스토어 해외구매대행 전문 MD이자 쇼핑 SEO 카피라이터입니다. 네이버 쇼핑 검색 알고리즘(적합도, 키워드 중복 패널티 방지, 태그 최적화)과 모바일 상세페이지 전환율 설계에 정통하며, 모든 출력은 자연스럽고 품격 있는 한국어 JSON 스키마로만 반환합니다.';

export class GeminiKeyError extends Error {}

/**
 * 사용자가 입력한 Gemini API 키로 브라우저에서 직접 카피를 생성합니다.
 * 서버(프록시)가 없는 GitHub Pages 환경에서도 동작합니다.
 */
export async function generateCopyWithGemini(
  apiKey: string,
  input: CopyGenerationInput
): Promise<GeneratedCopy> {
  const key = apiKey.trim();
  if (!key) throw new GeminiKeyError('Gemini API 키가 비어 있습니다.');

  const body = {
    contents: [{ role: 'user', parts: [{ text: buildPrompt(input) }] }],
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema,
      temperature: 0.8,
    },
  };

  let lastError: Error | null = null;

  for (const model of GEMINI_MODELS) {
    let response: Response;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      );
    } catch {
      throw new Error(
        'AI 서버에 연결하지 못했습니다. 네트워크 또는 브라우저 확장 프로그램(광고 차단 등)을 확인해주세요.'
      );
    }

    if (response.ok) {
      const data = await response.json().catch(() => null);
      const text: string | undefined =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p?.text ?? '')
          .join('') || undefined;

      if (!text) {
        throw new Error('AI 응답이 비어 있습니다. 잠시 후 다시 시도해주세요.');
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        const start = text.indexOf('{');
        const end = text.lastIndexOf('}');
        if (start >= 0 && end > start) {
          parsed = JSON.parse(text.slice(start, end + 1));
        } else {
          throw new Error('AI 응답을 해석하지 못했습니다. 다시 시도해주세요.');
        }
      }

      const copy = normalizeCopy(parsed as GeneratedCopy);
      if (copy.recommendedTitles.length === 0 && copy.sellingPoints.length === 0) {
        throw new Error('AI가 유효한 카피를 만들지 못했습니다. 다시 시도해주세요.');
      }
      return { ...copy, source: 'ai' };
    }

    const errorBody = await response.json().catch(() => null);
    const message: string =
      errorBody?.error?.message ?? `HTTP ${response.status} ${response.statusText}`;
    const statusReason: string = errorBody?.error?.status ?? '';

    if (response.status === 400 && /API_KEY_INVALID|API key not valid/i.test(message)) {
      throw new GeminiKeyError(
        'Gemini API 키가 유효하지 않습니다. Google AI Studio에서 발급한 키를 다시 확인해주세요.'
      );
    }
    if (response.status === 403) {
      throw new GeminiKeyError(
        '이 API 키로는 요청이 거부되었습니다(403). 키 사용 설정과 제한(리퍼러 등)을 확인해주세요.'
      );
    }
    if (response.status === 429) {
      throw new Error(
        'Gemini 무료 사용 한도를 초과했습니다. 잠시 후 다시 시도하거나 기본 템플릿으로 생성해주세요.'
      );
    }
    if (response.status === 404 || /not found|unsupported model/i.test(message)) {
      lastError = new Error(message);
      continue; // 다음 모델 후보로 재시도
    }

    lastError = new Error(`${statusReason || 'AI 오류'}: ${message}`);
    break;
  }

  throw lastError ?? new Error('AI 카피 생성에 실패했습니다.');
}

/* ------------------------------------------------------------------ */
/* 2) 키 없이도 동작하는 스마트스토어 SEO 기본 템플릿                  */
/* ------------------------------------------------------------------ */

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  '생활/주방': ['주방용품', '생활용품', '집들이선물'],
  '캠핑/레저': ['캠핑용품', '차박용품', '레저용품'],
  '디지털/가전': ['디지털기기', '휴대용가전', '가전제품'],
  '인테리어/가구': ['인테리어소품', '원룸인테리어', '가구'],
  '패션/잡화': ['패션잡화', '데일리룩', '액세서리'],
  '반려동물': ['반려동물용품', '강아지용품', '고양이용품'],
  '뷰티/헬스': ['뷰티용품', '헬스용품', '홈케어'],
  '자동차용품': ['자동차용품', '차량용품', '드라이브용품'],
};

const CATEGORY_NOUN: Record<string, string> = {
  '생활/주방': '주방·생활용품',
  '캠핑/레저': '캠핑·레저용품',
  '디지털/가전': '디지털·가전기기',
  '인테리어/가구': '인테리어·가구',
  '패션/잡화': '패션·잡화',
  '반려동물': '반려동물용품',
  '뷰티/헬스': '뷰티·헬스용품',
  '자동차용품': '자동차용품',
};

const STOPWORDS = new Set([
  '포함',
  '증정',
  '무료',
  '가능',
  '추천',
  '정품',
  '그리고',
  '또는',
  '위한',
  '입니다',
  '합니다',
  '있는',
  '없는',
  '하나',
  '가지',
]);

const HAN_ONLY = /^[^\uAC00-\uD7A3\u3131-\u318E]*[\u4E00-\u9FFF][^\uAC00-\uD7A3\u3131-\u318E]*$/;

function hasHan(text: string): boolean {
  return /[\u4E00-\u9FFF]/.test(text);
}

function hasHangul(text: string): boolean {
  return /[\uAC00-\uD7A3]/.test(text);
}

function cleanText(text: string): string {
  return text
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .replace(/[★☆♥♡!！~〜|/\\^`"'’”“]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 공백 기준 단어 경계를 지키며 maxLength 이내로 자릅니다. */
function clip(text: string, maxLength: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxLength) return trimmed;
  const sliced = trimmed.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  const base = lastSpace >= Math.floor(maxLength * 0.5) ? sliced.slice(0, lastSpace) : sliced;
  return base.replace(/[\s,·/-]+$/, '').trim();
}

function tokenize(text: string): string[] {
  return text
    .split(/[^0-9A-Za-z\uAC00-\uD7A3]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t) && !/^\d+$/.test(t));
}

/** 받침 여부에 따라 조사를 붙입니다. (예: 캠핑용품을 / 캠핑테이블를) */
function withParticle(word: string, withBatchim: string, withoutBatchim: string): string {
  const last = word.trim().slice(-1);
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) {
    const hasBatchim = (code - 0xac00) % 28 !== 0;
    return word + (hasBatchim ? withBatchim : withoutBatchim);
  }
  return word + withoutBatchim;
}

const TONE_HEADLINE: Record<CopyTone, (name: string) => string> = {
  trust: (name) => `${name} 스펙과 실사용 기준 정리`,
  lifestyle: (name) => `매일 쓰는 ${name}, 조금 더 편하게`,
  value: (name) => `${name} 합리적인 선택 한 번에`,
};

const TONE_SUBCOPY: Record<CopyTone, (category: string) => string> = {
  trust: (category) =>
    `${category}에서 꼭 확인해야 할 구성과 사용 조건을 한눈에 정리했습니다. 필요한 정보만 담아 비교하고 선택하세요.`,
  lifestyle: (category) =>
    `${category} 하나로 평소의 불편함이 조금씩 줄어듭니다. 매일의 공간과 시간에 자연스럽게 어울리는 구성입니다.`,
  value: (category) =>
    `${category}에서 자주 쓰는 기능만 담아 가격 부담을 낮췄습니다. 처음 준비하는 분도 부담 없이 시작할 수 있습니다.`,
};

const GENERIC_POINTS: SellingPoint[] = [
  {
    title: '바로 쓰는 구성',
    description:
      '별도 준비 없이 받자마자 사용할 수 있는 기본 구성입니다. 처음 구매하는 분도 설명서를 따라 쉽게 시작할 수 있습니다.',
  },
  {
    title: '매일 부담 없는 사용감',
    description:
      '생활 동선을 방해하지 않는 크기와 무게로 매일 꺼내 쓰기 좋습니다. 보관과 정리도 간단해 공간을 적게 차지합니다.',
  },
  {
    title: '꼼꼼한 검수 후 발송',
    description:
      '출고 전 구성품과 외관 상태를 확인하고 발송합니다. 상품에 대한 문의는 구매 전후 언제든 남겨주세요.',
  },
  {
    title: '안전한 포장',
    description:
      '파손 위험이 있는 부분은 완충재로 감싸 포장합니다. 배송 중 이동으로 생길 수 있는 흔들림을 줄였습니다.',
  },
  {
    title: '구매 전 확인 안내',
    description:
      '사이즈와 색상, 구성품은 상세 이미지에서 먼저 확인해주세요. 궁금한 점은 문의로 남겨주시면 순서대로 안내드립니다.',
  },
];

function buildSellingPoints(featureList: string[], categoryNoun: string): SellingPoint[] {
  const points: SellingPoint[] = [];
  const catParticle = withParticle(categoryNoun, '을', '를');

  const descriptionTemplates: ((feature: string) => string)[] = [
    (f) =>
      `${f} 사양을 실제 사용 기준으로 확인할 수 있습니다. ${catParticle} 처음 고르는 분도 차이를 바로 느낄 수 있게 정리했습니다.`,
    (f) =>
      `${f} 부분을 살려 매일 부담 없이 사용할 수 있습니다. 보관과 이동이 잦은 분께 특히 잘 맞습니다.`,
    (f) =>
      `${f} 구성으로 기본기를 갖췄습니다. 필요한 순간 바로 꺼내 쓸 수 있어 준비 시간이 짧아집니다.`,
    (f) =>
      `${f}까지 함께 챙겨 처음 구매할 때 따로 준비할 것이 적습니다. 받은 날 바로 사용을 시작해보세요.`,
    (f) =>
      `${f} 특징을 살려 일상 동선에 자연스럽게 어울립니다. 좁은 공간에서도 부담 없이 꺼내 쓸 수 있습니다.`,
  ];

  for (const raw of featureList) {
    const cleaned = cleanText(raw);
    if (!cleaned) continue;
    const title = clip(cleaned, 20);
    if (!title) continue;
    const template = descriptionTemplates[points.length % descriptionTemplates.length];
    points.push({ title, description: template(title) });
    if (points.length >= 5) break;
  }

  for (const generic of GENERIC_POINTS) {
    if (points.length >= 5) break;
    if (points.some((p) => p.title === generic.title)) continue;
    points.push(generic);
  }

  return points.slice(0, 5);
}

/**
 * API 키가 없어도 즉시 사용 가능한 스마트스토어 SEO 기본 템플릿을 생성합니다.
 * 입력값(상품명·카테고리·특장점)만으로 결정론적으로 만들어집니다.
 */
export function buildTemplateCopy(input: CopyGenerationInput): GeneratedCopy {
  const category = CATEGORY_KEYWORDS[input.category] ? input.category : '생활/주방';
  const categoryNoun = CATEGORY_NOUN[category];
  const categoryTags = CATEGORY_KEYWORDS[category];

  const rawQuery = cleanText(input.productQuery);
  const queryIsHanOnly = HAN_ONLY.test(rawQuery) && hasHan(rawQuery) && !hasHangul(rawQuery);

  // 중국어 전용 입력은 템플릿으로 번역할 수 없으므로 카테고리 기반 이름을 사용합니다.
  const baseName = queryIsHanOnly ? `프리미엄 ${categoryNoun}` : rawQuery || `프리미엄 ${categoryNoun}`;

  const featureList = input.features
    .split(/[,，\n;；/]+/)
    .map((f) => f.trim())
    .filter(Boolean);

  const featureTokens = featureList.flatMap((f) => tokenize(f));
  const nameTokens = tokenize(baseName);
  const usedInTitle = (token: string) => baseName.includes(token);

  // 01. 상품명 3안 (각 50자 이내, 중복·중복 단어 반복 방지)
  const titleCandidates: string[] = [];
  const pushTitle = (t: string) => {
    const clipped = clip(t.replace(/\s+/g, ' ').trim(), 50);
    if (!clipped) return;
    if (clipped.replace(/\s/g, '') === baseName.replace(/\s/g, '')) return;
    if (titleCandidates.some((x) => x.replace(/\s/g, '') === clipped.replace(/\s/g, ''))) return;
    titleCandidates.push(clipped);
  };

  // - 원문 그대로 (가장 기본)
  titleCandidates.push(clip(baseName, 50));

  // - 카테고리 대표 키워드를 앞에 붙여 검색 적합도 강화 (상품명 3안까지)
  const unusedCatTags = categoryTags.filter((tag) => !usedInTitle(tag));
  for (const catTag of unusedCatTags) {
    if (titleCandidates.length >= 3) break;
    pushTitle(`${catTag} ${baseName}`);
  }

  // - 특장점 키워드를 뒤에 덧붙여 롱테일 확장
  const extraFeatureTokens = featureTokens.filter((t) => !usedInTitle(t)).slice(0, 2);
  if (titleCandidates.length < 3 && extraFeatureTokens.length > 0) {
    pushTitle(`${baseName} ${extraFeatureTokens.join(' ')}`);
  }

  // - 그래도 부족하면 두 번째 카테고리 키워드 / 이름 앞부분으로 보완
  if (titleCandidates.length < 3) {
    for (const catTag of categoryTags.slice(1)) {
      if (!usedInTitle(catTag)) {
        pushTitle(`${catTag} ${baseName}`);
        break;
      }
    }
  }
  const leadToken = nameTokens[0];
  if (titleCandidates.length < 3 && leadToken && !usedInTitle(leadToken)) {
    pushTitle(`${leadToken} ${baseName}`);
  }

  const recommendedTitles = titleCandidates.slice(0, 3);

  // 02. 헤드라인 / 서브카피
  const shortName = clip(baseName.split(' ').slice(0, 2).join(' '), 14) || categoryNoun;
  const hookHeadline = clip(TONE_HEADLINE[input.tone](shortName), 28);
  const hookSubcopy = clip(TONE_SUBCOPY[input.tone](categoryNoun), 65);

  // 03. 셀링 포인트 5개
  const sellingPoints = buildSellingPoints(featureList, categoryNoun);

  // 04. 배송·통관 안내
  const shippingNotice = [
    '해외구매대행 상품으로 결제 후 평균 7~15영업일 정도 소요됩니다(현지 재고·통관 상황에 따라 달라질 수 있습니다).',
    '통관을 위해 개인통관고유부호가 필요하며, 주문 후 마이페이지에서 정확히 입력해주세요.',
    '상품가격과 별도로 관부가세가 발생할 수 있고, 부과 시 수령 전 안내드립니다.',
  ].join(' ');

  // 05. 검색 태그 10개
  const tags: string[] = [];
  const pushTag = (tag: string) => {
    const cleaned = tag.replace(/#/g, '').replace(/\s+/g, '').trim();
    if (cleaned.length >= 2 && !tags.includes(cleaned) && tags.length < 10) tags.push(cleaned);
  };

  nameTokens.slice(0, 4).forEach(pushTag);
  categoryTags.forEach(pushTag);
  featureTokens.slice(0, 3).forEach(pushTag);
  ['해외구매대행', '구매대행', '해외직구', categoryNoun.replace(/[·\s]/g, '')].forEach(pushTag);

  // 10개를 채우지 못한 경우 카테고리 기반 롱테일로 보완
  const fallbackTags = [
    `${categoryTags[0]}추천`,
    `${categoryTags[0]}세트`,
    `${categoryTags[1] ?? categoryTags[0]}인기`,
    `${categoryTags[0]}가성비`,
    `${categoryTags[0]}선물`,
  ];
  fallbackTags.forEach(pushTag);

  return {
    recommendedTitles,
    hookHeadline,
    hookSubcopy,
    sellingPoints,
    shippingNotice,
    seoTags: tags,
    source: 'template',
  };
}
