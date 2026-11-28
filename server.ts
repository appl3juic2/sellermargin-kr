import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const TONE_LABELS: Record<string, string> = {
  trust: '신뢰·정보 중심 (깔끔하고 객관적이며 스펙과 사용 가치를 명확히 전달)',
  lifestyle: '감성·라이프스타일 중심 (일상의 변화, 공간의 분위기, 편안한 경험을 부드럽게 묘사)',
  value: '가성비·실용 강조 (가격 대비 뛰어난 품질, 합리적 소비, 실생활 문제 해결에 집중)',
};

const PLATFORM_LABELS: Record<string, string> = {
  taobao: '타오바오(Taobao)',
  pinduoduo: '핀둬둬(Pinduoduo)',
};

const copyResponseSchema = {
  type: Type.OBJECT,
  properties: {
    recommendedTitles: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '네이버 스마트스토어 SEO 규칙(50자 이내, 핵심 키워드 앞배치, 중복 단어 및 특수문자 남발 금지)을 준수한 추천 상품명 3개',
    },
    hookHeadline: {
      type: Type.STRING,
      description: '상세페이지 최상단에서 모바일 쇼핑객의 시선을 멈추게 하는 임팩트 있는 메인 헤드라인 1문장 (28자 이내)',
    },
    hookSubcopy: {
      type: Type.STRING,
      description: '메인 헤드라인을 자연스럽게 받쳐주는 공감형 서브 카피 1~2문장 (65자 이내)',
    },
    sellingPoints: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: '핵심 셀링 포인트 소제목 (20자 이내)',
          },
          description: {
            type: Type.STRING,
            description: '고객 혜택 중심의 간결하고 설득력 있는 한국어 상세 설명 (2~3문장)',
          },
        },
        required: ['title', 'description'],
      },
      description: '상세페이지 본문에 바로 쓸 수 있는 핵심 소구 포인트 5개',
    },
    shippingNotice: {
      type: Type.STRING,
      description:
        '해외구매대행 상품 특성을 자연스럽고 신뢰감 있게 안내하는 배송·개인통관고유부호 안내 문구 (3~4문장)',
    },
    seoTags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '네이버 스마트스토어 셀러센터 태그 입력란에 바로 등록 가능한 고전환 추천 검색 태그 정확히 10개 (# 기호 제외, 공백 최소화, 중복 금지)',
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/generate-copy', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const productQuery = typeof body.productQuery === 'string' ? body.productQuery.trim() : '';
      const category = typeof body.category === 'string' ? body.category.trim() : '생활/주방';
      const features = typeof body.features === 'string' ? body.features.trim() : '';
      const tone = typeof body.tone === 'string' && TONE_LABELS[body.tone] ? body.tone : 'trust';
      const platform =
        typeof body.platform === 'string' && PLATFORM_LABELS[body.platform]
          ? body.platform
          : 'taobao';
      const recommendedPriceKrw =
        typeof body.recommendedPriceKrw === 'number' && Number.isFinite(body.recommendedPriceKrw)
          ? Math.max(0, Math.round(body.recommendedPriceKrw))
          : 0;

      if (!productQuery || productQuery.length < 2) {
        res.status(400).json({
          error: '상품명 또는 중국어 원문 키워드를 2글자 이상 입력해주세요.',
        });
        return;
      }

      if (productQuery.length > 300 || features.length > 600) {
        res.status(400).json({
          error: '입력 내용이 너무 깁니다. 핵심 정보 위주로 간결하게 입력해주세요.',
        });
        return;
      }

      const ai = createGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API 키가 아직 설정되지 않았습니다. Settings > Secrets 패널에서 GEMINI_API_KEY를 확인해주세요.',
        });
        return;
      }

      const priceContext =
        recommendedPriceKrw > 0
          ? `${recommendedPriceKrw.toLocaleString('ko-KR')}원`
          : '미정 (합리적 가격대)';

      const prompt = [
        '다음 해외구매대행 상품 정보를 바탕으로 네이버 스마트스토어 상위 노출 SEO 상품명, 상세페이지 카피, 추천 검색 태그 10개를 작성하세요.',
        '',
        `- 상품명/원문(중국어 가능): ${productQuery}`,
        `- 카테고리: ${category}`,
        `- 소싱 플랫폼: ${PLATFORM_LABELS[platform]}`,
        `- 예상 판매가: ${priceContext}`,
        `- 추가 특장점/타겟 메모: ${features || '별도 메모 없음 (상품 특성에서 핵심 장점 도출)'}`,
        `- 카피 톤앤매너: ${TONE_LABELS[tone]}`,
        '',
        '작성 필수 기준:',
        '1. 원문이 중국어인 경우 자연스러운 한국 쇼핑몰 용어로 완벽히 현지화하세요.',
        '2. recommendedTitles는 정확히 3개를 작성하며, 각 상품명은 공백 포함 50자 이하, 핵심 검색어를 앞쪽에 배치하고 동일 단어 반복·이모지·특수문자([], ★, ! 등)를 절대 사용하지 마세요.',
        '3. sellingPoints는 정확히 5개를 작성하며, 단순 스펙 나열이 아니라 구매자가 체감하는 혜택 중심으로 작성하세요.',
        '4. seoTags는 정확히 10개를 작성하며, # 기호 없이 네이버 쇼핑 실제 검색량이 높은 메인 키워드(3개) + 세부/롱테일 키워드(5개) + 용도/타겟 키워드(2개)로 구성하세요.',
        '5. 과장 광고(최고, 100% 보장, 의학적 효능 단정)나 타사 유명 브랜드명 도용을 절대 금지합니다.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            '당신은 대한민국 네이버 스마트스토어 해외구매대행 전문 MD이자 쇼핑 SEO 카피라이터입니다. 네이버 쇼핑 검색 알고리즘(적합도, 키워드 중복 패널티 방지, 태그 최적화)과 모바일 상세페이지 전환율 설계에 정통하며, 모든 출력은 자연스럽고 품격 있는 한국어 JSON 스키마로만 반환합니다.',
          responseMimeType: 'application/json',
          responseSchema: copyResponseSchema,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'AI 응답이 비어 있습니다. 잠시 후 다시 시도해주세요.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);

      // Normalize array lengths safely without fabricating data
      const recommendedTitles = Array.isArray(parsed.recommendedTitles)
        ? parsed.recommendedTitles
            .map((t: unknown) => String(t ?? '').trim())
            .filter(Boolean)
            .slice(0, 3)
        : [];
      const sellingPoints = Array.isArray(parsed.sellingPoints)
        ? parsed.sellingPoints
            .map((pt: Record<string, unknown>) => ({
              title: String(pt?.title ?? '').trim(),
              description: String(pt?.description ?? '').trim(),
            }))
            .filter((pt: { title: string; description: string }) => pt.title && pt.description)
            .slice(0, 5)
        : [];
      const seoTags = Array.isArray(parsed.seoTags)
        ? Array.from(
            new Set(
              parsed.seoTags
                .map((tag: unknown) => String(tag ?? '').replace(/^#+/, '').trim())
                .filter(Boolean)
            )
          ).slice(0, 10)
        : [];

      res.json({
        recommendedTitles,
        hookHeadline: String(parsed.hookHeadline ?? '').trim(),
        hookSubcopy: String(parsed.hookSubcopy ?? '').trim(),
        sellingPoints,
        shippingNotice: String(parsed.shippingNotice ?? '').trim(),
        seoTags,
      });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('[api/generate-copy] Gemini API error:', errorObj?.message || err);

      const status = typeof errorObj?.status === 'number' ? errorObj.status : 500;
      if (status === 400 || status === 403) {
        res.status(status).json({
          error:
            'Gemini API 인증에 실패했습니다. Settings > Secrets 패널에서 API 키 상태를 확인해주세요.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error:
            '요청 한도를 초과했습니다. 잠시 후 다시 시도하거나 Settings > Secrets 패널에서 결제 연동 키를 확인해주세요.',
        });
        return;
      }

      res.status(500).json({
        error: 'AI 카피 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
