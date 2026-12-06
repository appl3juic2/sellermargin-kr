/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BookmarkPlus, Check } from 'lucide-react';
import type {
  ConsignmentInputs,
  ConsignmentSimulationRow,
  CopyGenerationInput,
  CopyTone,
  GeneratedCopy,
  MarginInputs,
  SavedProductItem,
  SimulationRow,
  WorkspaceTab,
} from './types';
import {
  calculateMargin,
  DEFAULT_MARGIN_INPUTS,
  generateSimulations,
  type SamplePreset,
} from './utils/marginCalculator';
import {
  calculateConsignment,
  DEFAULT_CONSIGNMENT_INPUTS,
  generateConsignmentSimulations,
  type ConsignmentPreset,
} from './utils/consignmentCalculator';
import {
  buildTemplateCopy,
  generateCopyWithGemini,
  loadGeminiApiKey,
  saveGeminiApiKey,
} from './utils/copyGenerator';
import { MarginCalculatorPanel } from './components/MarginCalculatorPanel';
import { MarginResultPanel } from './components/MarginResultPanel';
import { ConsignmentCalculatorPanel } from './components/ConsignmentCalculatorPanel';
import { ConsignmentResultPanel } from './components/ConsignmentResultPanel';
import { AiCopyGeneratorPanel } from './components/AiCopyGeneratorPanel';
import { SavedItemsView } from './components/SavedItemsView';
import { AffiliateToolsSection } from './components/AffiliateToolsSection';
import { AdSlot } from './components/AdSlot';

const STORAGE_KEY = 'sellermargin_saved_products_v1';

function loadSavedItems(): SavedProductItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback for sandboxed iframes
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('workbench');
  const [inputs, setInputs] = useState<MarginInputs>(DEFAULT_MARGIN_INPUTS);
  const [consignmentInputs, setConsignmentInputs] =
    useState<ConsignmentInputs>(DEFAULT_CONSIGNMENT_INPUTS);

  // AI copy state (productQuery stays synced when user edits calculator product name unless manually diverged)
  const [aiProductQuery, setAiProductQuery] = useState<string>(
    DEFAULT_MARGIN_INPUTS.productName
  );
  const [aiCategory, setAiCategory] = useState<string>('캠핑/레저');
  const [aiFeatures, setAiFeatures] = useState<string>(
    '무게 920g 초경량 알루미늄 합금, 10초 원터치 폴딩, 전용 파우치 증정, 백패킹·차박 추천'
  );
  const [aiTone, setAiTone] = useState<CopyTone>('trust');
  const [generatedCopy, setGeneratedCopy] = useState<GeneratedCopy | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // 사용자가 자신의 무료 Gemini API 키(BYOK)를 브라우저에 저장했는지 여부
  const [geminiKey, setGeminiKey] = useState<string>(() => loadGeminiApiKey());

  // Saved history & UI feedback
  const [savedItems, setSavedItems] = useState<SavedProductItem[]>(() =>
    loadSavedItems()
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const copyTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedItems));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [savedItems]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  const result = useMemo(() => calculateMargin(inputs), [inputs]);
  const simulations = useMemo(() => generateSimulations(inputs), [inputs]);
  const consignmentResult = useMemo(
    () => calculateConsignment(consignmentInputs),
    [consignmentInputs]
  );
  const consignmentSimulations = useMemo(
    () => generateConsignmentSimulations(consignmentInputs),
    [consignmentInputs]
  );

  const handleInputChange = useCallback(
    <K extends keyof MarginInputs>(key: K, value: MarginInputs[K]) => {
      setInputs((prev) => {
        const next = { ...prev, [key]: value };
        if (key === 'productName' && typeof value === 'string') {
          setAiProductQuery(value);
        }
        return next;
      });
    },
    []
  );

  const handleApplyPreset = useCallback(
    (preset: SamplePreset) => {
      setInputs((prev) => ({
        ...prev,
        ...preset.inputs,
        calcMode: 'targetMargin',
      }));
      if (preset.inputs.productName) {
        setAiProductQuery(preset.inputs.productName);
      }
      setAiCategory(preset.category);
      setAiFeatures(preset.features);
      setGeneratedCopy(null);
      setAiError(null);
      setAiNotice(null);
      showToast(`"${preset.label}" 예시 조건을 불러왔습니다.`);
    },
    [showToast]
  );

  const handleReset = useCallback(() => {
    setInputs(DEFAULT_MARGIN_INPUTS);
    setAiProductQuery(DEFAULT_MARGIN_INPUTS.productName);
    setAiCategory('캠핑/레저');
    setAiFeatures(
      '무게 920g 초경량 알루미늄 합금, 10초 원터치 폴딩, 전용 파우치 증정, 백패킹·차박 추천'
    );
    setAiTone('trust');
    setGeneratedCopy(null);
    setAiError(null);
    setAiNotice(null);
    showToast('입력 조건을 기본값으로 초기화했습니다.');
  }, [showToast]);

  const handleSelectSimulation = useCallback((row: SimulationRow) => {
    setInputs((prev) => ({
      ...prev,
      calcMode: 'targetMargin',
      targetMarginPercent: row.marginTarget,
    }));
  }, []);

  /* ---------------- 국내 위탁판매 상태 · 핸들러 ---------------- */

  const handleConsignmentChange = useCallback(
    <K extends keyof ConsignmentInputs>(key: K, value: ConsignmentInputs[K]) => {
      setConsignmentInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleApplyConsignmentPreset = useCallback(
    (preset: ConsignmentPreset) => {
      setConsignmentInputs((prev) => ({ ...prev, ...preset.inputs }));
      showToast(`"${preset.label}" 공급 조건을 불러왔습니다. (${preset.code})`);
    },
    [showToast]
  );

  const handleResetConsignment = useCallback(() => {
    setConsignmentInputs(DEFAULT_CONSIGNMENT_INPUTS);
    showToast('위탁 계산 조건을 기본값으로 초기화했습니다.');
  }, [showToast]);

  const handleSelectConsignmentSimulation = useCallback((row: ConsignmentSimulationRow) => {
    setConsignmentInputs((prev) => ({
      ...prev,
      calcMode: 'targetMargin',
      targetMarginPercent: row.marginTarget,
    }));
  }, []);

  const handleCopyText = useCallback(
    async (key: string, text: string, label: string) => {
      const ok = await copyToClipboard(text);
      if (ok) {
        setCopiedKey(key);
        if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedKey(null);
        }, 1800);
        showToast(`${label} 복사 완료`);
      } else {
        showToast('클립보드 복사에 실패했습니다. 직접 선택해 복사해주세요.');
      }
    },
    [showToast]
  );

  const handleGenerateCopy = useCallback(async () => {
    const query = aiProductQuery.trim();
    if (query.length < 2) {
      setAiError('상품명 또는 중국어 원문을 2글자 이상 입력해주세요.');
      return;
    }

    const payload: CopyGenerationInput = {
      productQuery: query,
      category: aiCategory,
      features: aiFeatures,
      tone: aiTone,
      platform: inputs.platform,
      recommendedPriceKrw: result.isValid ? result.recommendedPriceKrw : 0,
    };

    setIsGenerating(true);
    setAiError(null);
    setAiNotice(null);

    const key = geminiKey.trim();
    let fallbackReason: string | null = null;

    // 1) 키가 등록돼 있으면 브라우저에서 Gemini API를 직접 호출 (서버 불필요)
    if (key) {
      try {
        const copy = await generateCopyWithGemini(key, payload);
        setGeneratedCopy(copy);
        setAiNotice(
          'Gemini AI가 생성한 카피입니다. API 키는 이 브라우저에서만 사용되었고 서버로 전송·저장되지 않았습니다.'
        );
        showToast('AI 상품명 · 상세 카피 · 검색 태그 10개 생성 완료');
        setIsGenerating(false);
        return;
      } catch (err: unknown) {
        fallbackReason =
          err instanceof Error
            ? err.message
            : 'AI 카피를 생성하지 못했습니다.';
      }
    }

    // 2) 키가 없거나 호출이 실패하면 즉시 쓸 수 있는 SEO 기본 템플릿으로 생성
    try {
      const template = buildTemplateCopy(payload);
      setGeneratedCopy(template);
      setAiNotice(
        key
          ? null
          : '키 없이도 바로 쓸 수 있는 스마트스토어 SEO 기본 템플릿으로 생성했습니다. 무료 Gemini API 키를 등록하면 중국어 원문 현지화와 맞춤 카피가 가능합니다.'
      );
      if (fallbackReason) {
        setAiError(`${fallbackReason} 기본 템플릿으로 대신 생성했습니다.`);
      }
      showToast(
        key
          ? '기본 템플릿으로 상품명 · 카피 · 태그를 생성했습니다'
          : '기본 템플릿으로 상품명 · 카피 · 태그를 생성했습니다'
      );
    } catch {
      setAiError(fallbackReason ?? '카피 생성에 실패했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsGenerating(false);
    }
  }, [
    aiProductQuery,
    aiCategory,
    aiFeatures,
    aiTone,
    inputs.platform,
    result.isValid,
    result.recommendedPriceKrw,
    geminiKey,
    showToast,
  ]);

  const handleSaveGeminiKey = useCallback(
    (key: string) => {
      saveGeminiApiKey(key);
      setGeminiKey(key.trim());
      setAiError(null);
      showToast(
        key.trim()
          ? 'Gemini API 키를 이 브라우저에 저장했습니다.'
          : '저장된 Gemini API 키를 삭제했습니다.'
      );
    },
    [showToast]
  );

  const handleClearGeminiKey = useCallback(() => {
    saveGeminiApiKey('');
    setGeminiKey('');
    showToast('저장된 Gemini API 키를 삭제했습니다. 기본 템플릿으로 생성됩니다.');
  }, [showToast]);

  const handleSaveCurrentProduct = useCallback(() => {
    if (activeTab === 'consignment') {
      if (!consignmentResult.isValid) {
        showToast('유효한 위탁 마진 조건을 입력한 뒤 저장할 수 있습니다.');
        return;
      }
      const newConsignmentItem: SavedProductItem = {
        kind: 'consignment',
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        savedAt: new Date().toISOString(),
        inputs: { ...consignmentInputs },
        result: { ...consignmentResult },
        generatedCopy: null,
      };
      setSavedItems((prev) => [newConsignmentItem, ...prev].slice(0, 100));
      showToast('현재 위탁 상품의 공급·판매 조건을 저장했습니다.');
      return;
    }

    if (!result.isValid) {
      showToast('유효한 마진 조건을 입력한 뒤 저장할 수 있습니다.');
      return;
    }

    const newItem: SavedProductItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      savedAt: new Date().toISOString(),
      inputs: { ...inputs },
      result: { ...result },
      generatedCopy: generatedCopy ? { ...generatedCopy } : null,
    };

    setSavedItems((prev) => [newItem, ...prev].slice(0, 100));
    showToast('현재 상품의 마진 조건과 AI 카피를 저장했습니다.');
  }, [
    activeTab,
    consignmentInputs,
    consignmentResult,
    inputs,
    result,
    generatedCopy,
    showToast,
  ]);

  const handleLoadSavedItem = useCallback(
    (item: SavedProductItem) => {
      if (item.kind === 'consignment') {
        setConsignmentInputs(item.inputs);
        setActiveTab('consignment');
        showToast(`"${item.inputs.productName || '저장 상품'}" 위탁 조건을 불러왔습니다.`);
        return;
      }
      setInputs(item.inputs);
      setAiProductQuery(item.inputs.productName);
      setGeneratedCopy(item.generatedCopy);
      setAiError(null);
      setActiveTab('workbench');
      showToast(`"${item.inputs.productName || '저장 상품'}" 조건을 불러왔습니다.`);
    },
    [showToast]
  );

  const handleDeleteSavedItem = useCallback(
    (id: string) => {
      setSavedItems((prev) => prev.filter((item) => item.id !== id));
      showToast('저장 목록에서 삭제했습니다.');
    },
    [showToast]
  );

  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'workbench', label: '통합 워크벤치' },
    { id: 'calculator', label: '마진 계산기' },
    { id: 'consignment', label: '국내 위탁' },
    { id: 'ai', label: 'AI 카피·SEO' },
    { id: 'saved', label: `저장 목록 (${savedItems.length})` },
  ];

  const pageMeta: Record<WorkspaceTab, { title: string; description: string; scope: string[] }> = {
    workbench: {
      title: '스마트스토어 해외구매대행 마진 계산기',
      description:
        '타오바오·핀둬둬 위안화 원가, 배대지 비용, 스마트스토어 수수료, 간이·일반과세를 반영해 권장 판매가와 세후 순수익을 실시간 산출합니다.',
      scope: ['타오바오 · 핀둬둬', '네이버 스마트스토어'],
    },
    calculator: {
      title: '스마트스토어 해외구매대행 마진 계산기',
      description:
        '타오바오·핀둬둬 위안화 원가, 배대지 비용, 스마트스토어 수수료, 간이·일반과세를 반영해 권장 판매가와 세후 순수익을 실시간 산출합니다.',
      scope: ['타오바오 · 핀둬둬', '네이버 스마트스토어'],
    },
    consignment: {
      title: '국내 위탁판매(오너클랜) 마진 계산기',
      description:
        '공급가·공급사 배송비·반품률과 스마트스토어 수수료(주문관리·판매), 부가세를 반영해 실질 순이익과 마진율을 계산합니다.',
      scope: ['오너클랜 · 도매매', '네이버 스마트스토어'],
    },
    ai: {
      title: 'AI 상세페이지 카피 · 네이버 SEO 스튜디오',
      description:
        '계산된 권장 판매가와 소싱 정보를 바탕으로 네이버 상위 노출 상품명과 검색 태그 10개를 생성합니다.',
      scope: ['타오바오 · 핀둬둬', '네이버 스마트스토어'],
    },
    saved: {
      title: '저장된 소싱 상품 목록',
      description:
        '검토를 마친 상품의 원가·판매가·SEO 태그를 한눈에 비교하고 CSV로 내보내세요.',
      scope: ['해외구매대행 · 국내 위탁'],
    },
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('workbench')}
            className="text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            셀러마진
          </button>

          {/* Zone 2: 5 clean single-line navigation links */}
          <nav
            aria-label="주요 작업 영역"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  className={`relative py-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-950 font-semibold'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {nav.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 bg-emerald-600"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleSaveCurrentProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
              현재 상품 저장
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Mobile Tab Selector (non-sticky so sticky height stays well under 15% cap) */}
        <div className="md:hidden flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
          {navItems.map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveTab(nav.id)}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === nav.id
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              {nav.label}
            </button>
          ))}
        </div>

        {/* Workspace Page Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 text-balance">
              {pageMeta[activeTab].title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{pageMeta[activeTab].description}</p>
          </div>

          <div className="text-xs text-slate-500 flex items-center gap-2 whitespace-nowrap">
            {pageMeta[activeTab].scope.map((item, index) => (
              <React.Fragment key={item}>
                {index > 0 && <span aria-hidden="true">/</span>}
                <span>{item}</span>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Active View Content */}
        {activeTab === 'saved' ? (
          <div className="space-y-6">
            <SavedItemsView
              items={savedItems}
              onLoadItem={handleLoadSavedItem}
              onDeleteItem={handleDeleteSavedItem}
              onGoToWorkbench={() => setActiveTab('workbench')}
            />
            <AdSlot placement="saved-inline" />
          </div>
        ) : activeTab === 'ai' ? (
          <div className="space-y-6">
            <AiCopyGeneratorPanel
              productQuery={aiProductQuery}
              category={aiCategory}
              features={aiFeatures}
              tone={aiTone}
              platform={inputs.platform}
              recommendedPriceKrw={result.isValid ? result.recommendedPriceKrw : 0}
              generatedCopy={generatedCopy}
              isLoading={isGenerating}
              error={aiError}
              notice={aiNotice}
              geminiKey={geminiKey}
              copiedKey={copiedKey}
              onProductQueryChange={setAiProductQuery}
              onCategoryChange={setAiCategory}
              onFeaturesChange={setAiFeatures}
              onToneChange={setAiTone}
              onSaveGeminiKey={handleSaveGeminiKey}
              onClearGeminiKey={handleClearGeminiKey}
              onGenerate={handleGenerateCopy}
              onCopyText={handleCopyText}
            />
            <AdSlot placement="ai-inline" />
          </div>
        ) : activeTab === 'consignment' ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5">
                <ConsignmentCalculatorPanel
                  inputs={consignmentInputs}
                  onChange={handleConsignmentChange}
                  onApplyPreset={handleApplyConsignmentPreset}
                  onReset={handleResetConsignment}
                />
              </div>
              <div className="lg:col-span-7">
                <ConsignmentResultPanel
                  inputs={consignmentInputs}
                  result={consignmentResult}
                  simulations={consignmentSimulations}
                  copiedKey={copiedKey}
                  onCopyText={handleCopyText}
                  onSelectSimulation={handleSelectConsignmentSimulation}
                />
              </div>
            </div>

            <AdSlot placement="workbench-inline" />

            <AffiliateToolsSection />
          </div>
        ) : (
          <div className="space-y-8">
            {activeTab === 'workbench' && (
              <section className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-emerald-50/70 border border-emerald-100 rounded-xl">
                <p className="text-xs text-emerald-900 leading-relaxed">
                  오너클랜 같은 <span className="font-semibold">국내 위탁 판매</span> 중이신가요? 공급가·반품률·스마트스토어 수수료를 따로 계산하는 위탁 전용 계산기가 있습니다.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('consignment')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  국내 위탁 계산기 열기
                  <span aria-hidden="true">→</span>
                </button>
              </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5">
                <MarginCalculatorPanel
                  inputs={inputs}
                  onChange={handleInputChange}
                  onApplyPreset={handleApplyPreset}
                  onReset={handleReset}
                />
              </div>
              <div className="lg:col-span-7">
                <MarginResultPanel
                  inputs={inputs}
                  result={result}
                  simulations={simulations}
                  copiedKey={copiedKey}
                  onCopyText={handleCopyText}
                  onSelectSimulation={handleSelectSimulation}
                />
              </div>
            </div>

            <AdSlot placement="workbench-inline" />

            <AffiliateToolsSection />

            {activeTab === 'workbench' && (
              <AiCopyGeneratorPanel
                productQuery={aiProductQuery}
                category={aiCategory}
                features={aiFeatures}
                tone={aiTone}
                platform={inputs.platform}
                recommendedPriceKrw={result.isValid ? result.recommendedPriceKrw : 0}
                generatedCopy={generatedCopy}
                isLoading={isGenerating}
                error={aiError}
                notice={aiNotice}
                geminiKey={geminiKey}
                copiedKey={copiedKey}
                onProductQueryChange={setAiProductQuery}
                onCategoryChange={setAiCategory}
                onFeaturesChange={setAiFeatures}
                onToneChange={setAiTone}
                onSaveGeminiKey={handleSaveGeminiKey}
                onClearGeminiKey={handleClearGeminiKey}
                onGenerate={handleGenerateCopy}
                onCopyText={handleCopyText}
              />
            )}
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            {activeTab === 'consignment'
              ? '국내 위탁 부가세는 매출 전액 기준입니다. 간이과세자(소매업 부가가치율 15%) 1.5%로 계산했으며, 실제 신고는 세무 대리인 기준을 확인하세요.'
              : '부가세 계산은 해외구매대행 소명(순수수료 매출) 기준 참고치이며, 실제 신고 시 세무 대리인 기준을 확인하세요.'}
          </p>
          <p className="whitespace-nowrap">셀러마진 · 스마트스토어 구매대행·위탁 워크벤치</p>
        </div>
      </footer>

      {/* Non-intrusive Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-lg shadow-lg"
        >
          <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
