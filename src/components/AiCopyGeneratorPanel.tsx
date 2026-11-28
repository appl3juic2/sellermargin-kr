import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Hash,
  KeyRound,
  Loader2,
  RefreshCw,
  Wand2,
} from 'lucide-react';
import type { CopyTone, GeneratedCopy, SourcingPlatform } from '../types';
import { formatKRW } from '../utils/marginCalculator';
import { maskApiKey } from '../utils/copyGenerator';

interface AiCopyGeneratorPanelProps {
  productQuery: string;
  category: string;
  features: string;
  tone: CopyTone;
  platform: SourcingPlatform;
  recommendedPriceKrw: number;
  generatedCopy: GeneratedCopy | null;
  isLoading: boolean;
  error: string | null;
  notice: string | null;
  geminiKey: string;
  copiedKey: string | null;
  onProductQueryChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
  onFeaturesChange: (v: string) => void;
  onToneChange: (v: CopyTone) => void;
  onSaveGeminiKey: (key: string) => void;
  onClearGeminiKey: () => void;
  onGenerate: () => void;
  onCopyText: (key: string, text: string, label: string) => void;
}

const CATEGORIES = [
  '생활/주방',
  '캠핑/레저',
  '디지털/가전',
  '인테리어/가구',
  '패션/잡화',
  '반려동물',
  '뷰티/헬스',
  '자동차용품',
];

const TONES: { value: CopyTone; label: string }[] = [
  { value: 'trust', label: '신뢰 · 정보형' },
  { value: 'lifestyle', label: '감성 · 라이프스타일' },
  { value: 'value', label: '가성비 · 실용 강조' },
];

export function AiCopyGeneratorPanel({
  productQuery,
  category,
  features,
  tone,
  platform,
  recommendedPriceKrw,
  generatedCopy,
  isLoading,
  error,
  notice,
  geminiKey,
  copiedKey,
  onProductQueryChange,
  onCategoryChange,
  onFeaturesChange,
  onToneChange,
  onSaveGeminiKey,
  onClearGeminiKey,
  onGenerate,
  onCopyText,
}: AiCopyGeneratorPanelProps) {
  const [keyDraft, setKeyDraft] = useState('');
  const [isKeyEditorOpen, setIsKeyEditorOpen] = useState(false);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoading) {
      onGenerate();
    }
  };

  const handleSaveKey = () => {
    const trimmed = keyDraft.trim();
    if (!trimmed) return;
    onSaveGeminiKey(trimmed);
    setKeyDraft('');
    setIsKeyEditorOpen(false);
  };

  const buildFullCopyBundle = (copy: GeneratedCopy) => {
    const titlesBlock = copy.recommendedTitles
      .map((title, idx) => `${idx + 1}. ${title}`)
      .join('\n');
    const pointsBlock = copy.sellingPoints
      .map((pt, idx) => `0${idx + 1}. ${pt.title}\n${pt.description}`)
      .join('\n\n');
    const tagsComma = copy.seoTags.join(', ');

    return [
      '[추천 SEO 상품명]',
      titlesBlock,
      '',
      '[상세페이지 상단 헤드라인]',
      copy.hookHeadline,
      copy.hookSubcopy,
      '',
      '[상세페이지 핵심 포인트]',
      pointsBlock,
      '',
      '[해외구매대행 배송·통관 안내]',
      copy.shippingNotice,
      '',
      '[네이버 스마트스토어 추천 검색 태그 10개]',
      tagsComma,
    ].join('\n');
  };

  const buildSellingPointsText = (copy: GeneratedCopy) => {
    return [
      copy.hookHeadline,
      copy.hookSubcopy,
      '',
      ...copy.sellingPoints.map(
        (pt, idx) => `0${idx + 1}. ${pt.title}\n${pt.description}`
      ),
      '',
      copy.shippingNotice,
    ].join('\n');
  };

  return (
    <section
      aria-label="AI 상세페이지 카피 및 SEO 키워드 생성기"
      className="bg-white border border-slate-200 rounded-xl"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            AI 상세페이지 카피 · 네이버 SEO 키워드 생성기
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            중국어 원문이나 한국어 상품명을 입력하면 스마트스토어 상품명, 핵심 포인트, 검색 태그 10개를 생성합니다
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span>
            연동 판매가{' '}
            <strong className="font-mono tabular-nums text-slate-900">
              {recommendedPriceKrw > 0 ? formatKRW(recommendedPriceKrw) : '미산출'}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>{platform === 'taobao' ? '타오바오' : '핀둬둬'}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {/* Left: AI Prompt Form */}
        <form onSubmit={handleFormSubmit} className="lg:col-span-5 p-6 space-y-5">
          <div>
            <label
              htmlFor="ai-product-query"
              className="block text-[13px] font-medium text-slate-700 mb-1.5"
            >
              상품명 또는 타오바오·핀둬둬 원문 (중국어 가능)
            </label>
            <textarea
              id="ai-product-query"
              rows={2}
              value={productQuery}
              onChange={(e) => onProductQueryChange(e.target.value)}
              placeholder="예: 户外折叠桌子便携式铝合金露营桌 또는 초경량 접이식 알루미늄 캠핑 테이블"
              className="w-full p-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 resize-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ai-category"
                className="block text-[13px] font-medium text-slate-700 mb-1.5"
              >
                카테고리
              </label>
              <select
                id="ai-category"
                value={category}
                onChange={(e) => onCategoryChange(e.target.value)}
                className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-[13px] font-medium text-slate-700 mb-1.5">
                카피 톤앤매너
              </span>
              <select
                aria-label="카피 톤앤매너"
                value={tone}
                onChange={(e) => onToneChange(e.target.value as CopyTone)}
                className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
              >
                {TONES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="ai-features"
              className="block text-[13px] font-medium text-slate-700 mb-1.5"
            >
              핵심 스펙 · 타겟 고객 메모 (선택)
            </label>
            <textarea
              id="ai-features"
              rows={3}
              value={features}
              onChange={(e) => onFeaturesChange(e.target.value)}
              placeholder="예: 920g 초경량, 알루미늄 합금 상판, 1인 미니멀 캠핑 및 차박용, 전용 수납 파우치 포함"
              className="w-full p-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 resize-none transition-colors"
            />
          </div>

          {/* BYOK: 사용자 자신의 무료 Gemini API 키 (브라우저 localStorage에만 저장) */}
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[13px] font-medium text-slate-800">
                <KeyRound className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                AI 연결 (선택)
              </div>
              {geminiKey ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                  <Check className="w-3 h-3" aria-hidden="true" />
                  연결됨 · {maskApiKey(geminiKey)}
                </span>
              ) : (
                <span className="text-[11px] text-slate-500">키 없이 기본 템플릿 사용</span>
              )}
            </div>

            {geminiKey && !isKeyEditorOpen ? (
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] text-slate-600 flex-1 min-w-[180px] leading-relaxed">
                  이 브라우저에만 저장된 무료 Gemini 키로 상품명·카피·태그를 생성합니다.
                </p>
                <button
                  type="button"
                  onClick={() => setIsKeyEditorOpen(true)}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                >
                  키 변경
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearGeminiKey();
                    setKeyDraft('');
                    setIsKeyEditorOpen(false);
                  }}
                  className="px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                >
                  연결 해제
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[11px] leading-relaxed text-slate-600">
                  Google AI Studio에서 무료로 발급한 Gemini API 키를 넣으면 중국어 원문 현지화와
                  맞춤형 상세 카피를 만들 수 있습니다. 키는 서버로 보내지 않고 이 브라우저에만
                  저장되며, 키가 없어도 기본 SEO 템플릿으로 바로 생성됩니다.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    id="ai-gemini-key"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    value={keyDraft}
                    onChange={(e) => setKeyDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveKey();
                      }
                    }}
                    placeholder="AIza로 시작하는 Gemini API 키"
                    className="flex-1 min-w-0 h-9 px-3 text-xs text-slate-900 bg-white border border-slate-200 rounded-md focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                  />
                  <button
                    type="button"
                    onClick={handleSaveKey}
                    disabled={!keyDraft.trim()}
                    className="h-9 px-3 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    키 저장
                  </button>
                  {geminiKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsKeyEditorOpen(false);
                        setKeyDraft('');
                      }}
                      className="h-9 px-2.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      취소
                    </button>
                  )}
                </div>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block text-[11px] font-medium text-emerald-700 hover:text-emerald-800 underline underline-offset-2"
                >
                  무료 Gemini API 키 발급받기 ↗
                </a>
              </div>
            )}
          </div>

          <div className="pt-1 flex items-center gap-3">
            <button
              type="submit"
              disabled={isLoading || productQuery.trim().length < 2}
              className="flex-1 h-10 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  SEO 카피 생성 중...
                </>
              ) : generatedCopy ? (
                <>
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  AI 카피 · 태그 다시 생성
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" aria-hidden="true" />
                  상품명 · 상세 카피 · 태그 10개 생성
                </>
              )}
            </button>
          </div>

          {notice && !error && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs leading-relaxed"
            >
              <Check className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />
              <p>{notice}</p>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" aria-hidden="true" />
              <p>{error}</p>
            </div>
          )}
        </form>

        {/* Right: Generated Copy Output */}
        <div className="lg:col-span-7 p-6">
          {isLoading ? (
            <div className="space-y-6 animate-pulse" aria-busy="true">
              <div className="space-y-2.5">
                <div className="h-4 w-40 bg-slate-200 rounded" />
                <div className="h-11 w-full bg-slate-100 rounded-lg" />
                <div className="h-11 w-full bg-slate-100 rounded-lg" />
                <div className="h-11 w-full bg-slate-100 rounded-lg" />
              </div>
              <div className="space-y-2.5 pt-4 border-t border-slate-100">
                <div className="h-4 w-44 bg-slate-200 rounded" />
                <div className="h-6 w-3/4 bg-slate-100 rounded" />
                <div className="h-16 w-full bg-slate-100 rounded-lg" />
                <div className="h-16 w-full bg-slate-100 rounded-lg" />
              </div>
              <div className="space-y-2.5 pt-4 border-t border-slate-100">
                <div className="h-4 w-48 bg-slate-200 rounded" />
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {Array.from({ length: 10 }).map((_, idx) => (
                    <div key={idx} className="h-9 bg-slate-100 rounded-md" />
                  ))}
                </div>
              </div>
            </div>
          ) : !generatedCopy ? (
            <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center px-4 py-8">
              <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 mb-3">
                <Wand2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-slate-900">
                아직 생성된 카피가 없습니다
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 max-w-md leading-relaxed">
                왼쪽에 상품명이나 타오바오·핀둬둬 중국어 원문을 입력하고 생성 버튼을 누르면, 네이버 쇼핑 SEO 기준에 맞춘 상품명 3안과 상세페이지 핵심 포인트, 검색 태그 10개를 바로 복사할 수 있습니다.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Top Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      generatedCopy.source === 'ai'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {generatedCopy.source === 'ai' ? 'Gemini AI 생성' : '기본 SEO 템플릿'}
                  </span>
                  <span>생성 결과 · 원클릭으로 개별 또는 전체 복사</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onCopyText(
                      'ai-all',
                      buildFullCopyBundle(generatedCopy),
                      '전체 상품명·카피·태그'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedKey === 'ai-all' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      전체 복사 완료
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      전체 일괄 복사
                    </>
                  )}
                </button>
              </div>

              {/* 1. Recommended SEO Titles */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-900">
                    01. 네이버 SEO 최적화 상품명 추천
                  </h3>
                  <span className="text-xs text-slate-500">권장 50자 이내</span>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {generatedCopy.recommendedTitles.map((title, idx) => {
                    const key = `title-${idx}`;
                    const len = title.length;
                    const isOver = len > 50;
                    return (
                      <div
                        key={key}
                        className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-slate-900 break-keep">
                            {title}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                            안 {idx + 1} ·{' '}
                            <span className={isOver ? 'text-amber-700 font-medium' : ''}>
                              {len} / 50자
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCopyText(key, title, `추천 상품명 ${idx + 1}`)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {copiedKey === key ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                              복사됨
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              복사
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. Detail Page Copy */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xs font-semibold text-slate-900">
                    02. 상세페이지 상단 후킹 · 핵심 포인트
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      onCopyText(
                        'ai-detail-body',
                        buildSellingPointsText(generatedCopy),
                        '상세페이지 본문 카피'
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedKey === 'ai-detail-body' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        복사됨
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        상세 본문 복사
                      </>
                    )}
                  </button>
                </div>

                {/* Hook */}
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200/80">
                  <p className="text-base font-bold text-slate-950 tracking-tight break-keep">
                    {generatedCopy.hookHeadline}
                  </p>
                  <p className="mt-1 text-[13px] text-slate-600 leading-relaxed break-keep">
                    {generatedCopy.hookSubcopy}
                  </p>
                </div>

                {/* 5 Selling Points */}
                <ol className="divide-y divide-slate-100">
                  {generatedCopy.sellingPoints.map((pt, idx) => {
                    const key = `point-${idx}`;
                    return (
                      <li
                        key={key}
                        className="py-3 flex items-start justify-between gap-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-semibold text-slate-900">
                            <span className="font-mono text-emerald-700 mr-1.5">
                              0{idx + 1}.
                            </span>
                            {pt.title}
                          </div>
                          <p className="mt-1 text-[13px] text-slate-600 leading-relaxed break-keep">
                            {pt.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`포인트 ${idx + 1} 복사`}
                          onClick={() =>
                            onCopyText(
                              key,
                              `${pt.title}\n${pt.description}`,
                              `핵심 포인트 ${idx + 1}`
                            )
                          }
                          className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-md transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedKey === key ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>

                {/* Overseas Shipping Notice */}
                {generatedCopy.shippingNotice && (
                  <div className="pt-3 border-t border-slate-100 flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-700">
                        구매대행 배송 · 통관 안내 문구
                      </div>
                      <p className="mt-1 text-xs text-slate-600 leading-relaxed break-keep">
                        {generatedCopy.shippingNotice}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onCopyText(
                          'shipping-notice',
                          generatedCopy.shippingNotice,
                          '배송·통관 안내 문구'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'shipping-notice' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                          복사됨
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          복사
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* 3. 10 Recommended Naver Search Tags */}
              <div className="space-y-3 pt-4 border-t border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900">
                      03. 네이버 스마트스토어 추천 검색 태그 ({generatedCopy.seoTags.length}개)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      개별 태그 클릭 시 즉시 복사 · 쉼표(,) 형식으로 셀러센터에 바로 붙여넣으세요
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onCopyText(
                          'tags-comma',
                          generatedCopy.seoTags.join(', '),
                          '검색 태그 10개 (쉼표 구분)'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'tags-comma' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                          10개 복사됨
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          태그 10개 쉼표(,) 복사
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onCopyText(
                          'tags-hash',
                          generatedCopy.seoTags.map((t) => `#${t}`).join(' '),
                          '해시태그 10개'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'tags-hash' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                          복사됨
                        </>
                      ) : (
                        <>
                          <Hash className="w-3.5 h-3.5" aria-hidden="true" />
                          #형식 복사
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {generatedCopy.seoTags.map((tag, idx) => {
                    const key = `tag-${idx}`;
                    const isCopied = copiedKey === key;
                    return (
                      <button
                        key={`${tag}-${idx}`}
                        type="button"
                        onClick={() => onCopyText(key, tag, `태그 "${tag}"`)}
                        className={`h-9 px-3 flex items-center justify-between gap-1.5 text-xs font-medium rounded-md border transition-colors text-left cursor-pointer ${
                          isCopied
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{tag}</span>
                        {isCopied ? (
                          <Check className="w-3 h-3 text-emerald-600 shrink-0" aria-hidden="true" />
                        ) : (
                          <span className="text-[10px] font-mono text-slate-400 shrink-0">
                            {idx + 1}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
