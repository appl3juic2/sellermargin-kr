import React from 'react';
import { RotateCcw } from 'lucide-react';
import type {
  CalcMode,
  MarginInputs,
  RoundingUnit,
  SourcingPlatform,
  TaxType,
} from '../types';
import { SAMPLE_PRESETS, type SamplePreset } from '../utils/marginCalculator';

interface MarginCalculatorPanelProps {
  inputs: MarginInputs;
  onChange: <K extends keyof MarginInputs>(key: K, value: MarginInputs[K]) => void;
  onApplyPreset: (preset: SamplePreset) => void;
  onReset: () => void;
}

interface NumberFieldProps {
  id: string;
  label: string;
  unit: string;
  value: number;
  step?: string;
  min?: number;
  helperText?: string;
  onChange: (value: number) => void;
}

function NumberField({
  id,
  label,
  unit,
  value,
  step = '1',
  min = 0,
  helperText,
  onChange,
}: NumberFieldProps) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[13px] font-medium text-slate-700 mb-1.5"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          value={Number.isNaN(value) ? '' : value}
          onChange={(e) => {
            const raw = e.target.value;
            onChange(raw === '' ? 0 : parseFloat(raw));
          }}
          className="w-full h-10 pl-3 pr-12 text-right font-mono tabular-nums text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
        />
        <span className="pointer-events-none absolute right-3 text-xs font-medium text-slate-400">
          {unit}
        </span>
      </div>
      {helperText && (
        <p className="mt-1 text-xs text-slate-500">{helperText}</p>
      )}
    </div>
  );
}

export function MarginCalculatorPanel({
  inputs,
  onChange,
  onApplyPreset,
  onReset,
}: MarginCalculatorPanelProps) {
  const platforms: { value: SourcingPlatform; label: string }[] = [
    { value: 'taobao', label: '타오바오' },
    { value: 'pinduoduo', label: '핀둬둬' },
  ];

  const taxTypes: { value: TaxType; label: string; desc: string }[] = [
    { value: 'simplified', label: '간이과세자', desc: '구매대행 수수료 기준 1.5%' },
    { value: 'general', label: '일반과세자', desc: '매출세액 공제 후 10% (1/11)' },
  ];

  const calcModes: { value: CalcMode; label: string }[] = [
    { value: 'targetMargin', label: '목표 마진율로 역산' },
    { value: 'directPrice', label: '판매가 직접 입력' },
  ];

  const roundingOptions: { value: RoundingUnit; label: string }[] = [
    { value: '900', label: '900원 끝자리' },
    { value: '100', label: '100원 단위' },
    { value: 'exact', label: '10원 단위' },
  ];

  const naverFeePresets = [
    { label: '5.8% 기본', value: 5.8 },
    { label: '3.8% 비연동', value: 3.8 },
    { label: '6.5% 보수적', value: 6.5 },
  ];

  const marginPresets = [15, 20, 25, 30, 35];

  return (
    <section
      aria-label="원가 및 수수료 입력"
      className="bg-white border border-slate-200 rounded-xl"
    >
      {/* Header */}
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            원가 · 수수료 조건 입력
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            중국 소싱 원가와 배대지·세금 조건을 입력하면 즉시 반영됩니다
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          초기화
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Sample Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
            예시 불러오기
          </span>
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Product Name & Platform */}
        <div className="space-y-4">
          <div>
            <label
              htmlFor="calc-product-name"
              className="block text-[13px] font-medium text-slate-700 mb-1.5"
            >
              상품명 (작업 메모 · AI 생성기 연동)
            </label>
            <input
              id="calc-product-name"
              type="text"
              value={inputs.productName}
              onChange={(e) => onChange('productName', e.target.value)}
              placeholder="예: 초경량 접이식 알루미늄 캠핑 테이블 60cm"
              className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-[13px] font-medium text-slate-700 mb-1.5">
                소싱 플랫폼
              </span>
              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg gap-1">
                {platforms.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onChange('platform', item.value)}
                    className={`h-8 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      inputs.platform === item.value
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-medium text-slate-700 mb-1.5">
                과세 유형
              </span>
              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg gap-1">
                {taxTypes.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => onChange('taxType', item.value)}
                    className={`h-8 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      inputs.taxType === item.value
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            {inputs.taxType === 'simplified'
              ? '간이과세자: 해외구매대행 소명(순수수료 매출) 기준 부가가치율 15% × 10% = 1.5% 적용'
              : '일반과세자: 순수수료 매출세액에서 스마트스토어 수수료 매입세액을 공제한 실납부 부가세(1/11) 적용'}
          </p>
        </div>

        <hr className="border-slate-100" />

        {/* Section 1: Overseas Sourcing */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
              01. 중국 현지 매입 원가
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              1 CNY = {inputs.exchangeRate.toLocaleString('ko-KR')}원
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberField
              id="cost-cny"
              label="상품 원가 (위안화)"
              unit="CNY"
              step="0.5"
              value={inputs.costCny}
              onChange={(v) => onChange('costCny', v)}
            />
            <NumberField
              id="china-shipping-cny"
              label="중국 내 배송비"
              unit="CNY"
              step="0.5"
              value={inputs.chinaShippingCny}
              onChange={(v) => onChange('chinaShippingCny', v)}
            />
            <NumberField
              id="exchange-rate"
              label="적용 환율 (매매기준·결제)"
              unit="원/¥"
              step="1"
              value={inputs.exchangeRate}
              onChange={(v) => onChange('exchangeRate', v)}
            />
            <NumberField
              id="card-fee"
              label="해외결제 · 카드 수수료"
              unit="%"
              step="0.1"
              value={inputs.cardFeePercent}
              onChange={(v) => onChange('cardFeePercent', v)}
              helperText="알리페이/해외카드 보통 3.0%"
            />
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Section 2: Logistics & Agency */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
            02. 국제배송 · 배대지 비용
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberField
              id="intl-shipping"
              label="국제배송비 (해운/항공)"
              unit="원"
              step="500"
              value={inputs.intlShippingKrw}
              onChange={(v) => onChange('intlShippingKrw', v)}
            />
            <NumberField
              id="agency-fee"
              label="배대지 수수료 · 검수비"
              unit="원"
              step="500"
              value={inputs.agencyFeeKrw}
              onChange={(v) => onChange('agencyFeeKrw', v)}
            />
            <NumberField
              id="extra-cost"
              label="관부가세 · 포장 등 기타"
              unit="원"
              step="500"
              value={inputs.extraCostKrw}
              onChange={(v) => onChange('extraCostKrw', v)}
            />
            <NumberField
              id="customer-shipping"
              label="고객 부담 배송비"
              unit="원"
              step="500"
              value={inputs.customerShippingKrw}
              onChange={(v) => onChange('customerShippingKrw', v)}
              helperText="무료배송 판매 시 0원"
            />
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Section 3: Naver Fee & Pricing Target */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
            03. 스마트스토어 수수료 및 목표 마진
          </h3>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="naver-fee"
                className="text-[13px] font-medium text-slate-700"
              >
                네이버 스마트스토어 수수료율
              </label>
              <div className="flex items-center gap-1.5">
                {naverFeePresets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onChange('naverFeePercent', preset.value)}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      inputs.naverFeePercent === preset.value
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative flex items-center">
              <input
                id="naver-fee"
                type="number"
                inputMode="decimal"
                min={0}
                max={90}
                step="0.1"
                value={Number.isNaN(inputs.naverFeePercent) ? '' : inputs.naverFeePercent}
                onChange={(e) => {
                  const raw = e.target.value;
                  onChange('naverFeePercent', raw === '' ? 0 : parseFloat(raw));
                }}
                className="w-full h-10 pl-3 pr-10 text-right font-mono tabular-nums text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
              />
              <span className="pointer-events-none absolute right-3 text-xs font-medium text-slate-400">
                %
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              네이버쇼핑 연동 2.0% + 결제수수료 약 3.8% 합산 기준 약 5.8%
            </p>
          </div>

          {/* Calculation Mode Toggle */}
          <div>
            <span className="block text-[13px] font-medium text-slate-700 mb-1.5">
              판매가 산정 방식
            </span>
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg gap-1">
              {calcModes.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => onChange('calcMode', mode.value)}
                  className={`h-8 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    inputs.calcMode === mode.value
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {inputs.calcMode === 'targetMargin' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="target-margin"
                  className="text-[13px] font-medium text-slate-700"
                >
                  목표 순마진율
                </label>
                <div className="flex items-center gap-1">
                  {marginPresets.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onChange('targetMarginPercent', m)}
                      className={`px-2 py-0.5 text-xs font-mono tabular-nums font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        inputs.targetMarginPercent === m
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {m}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  aria-label="목표 마진율 슬라이더"
                  min={5}
                  max={60}
                  step={1}
                  value={Math.min(60, Math.max(5, inputs.targetMarginPercent))}
                  onChange={(e) =>
                    onChange('targetMarginPercent', parseFloat(e.target.value))
                  }
                  className="flex-1 accent-emerald-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                />
                <div className="relative w-24 shrink-0">
                  <input
                    id="target-margin"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={80}
                    step="0.5"
                    value={
                      Number.isNaN(inputs.targetMarginPercent)
                        ? ''
                        : inputs.targetMarginPercent
                    }
                    onChange={(e) => {
                      const raw = e.target.value;
                      onChange('targetMarginPercent', raw === '' ? 0 : parseFloat(raw));
                    }}
                    className="w-full h-10 pl-3 pr-8 text-right font-mono tabular-nums text-sm font-semibold text-emerald-700 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
                    %
                  </span>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-600 mb-1.5">
                  권장 판매가 끝자리 반올림
                </span>
                <div className="grid grid-cols-3 p-1 bg-slate-100 rounded-lg gap-1">
                  {roundingOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChange('roundingUnit', opt.value)}
                      className={`h-8 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        inputs.roundingUnit === opt.value
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <NumberField
              id="direct-price"
              label="테스트 판매가 직접 입력"
              unit="원"
              step="100"
              value={inputs.directPriceKrw}
              onChange={(v) => onChange('directPriceKrw', v)}
              helperText="실제 스토어에 등록할 가격을 입력해 순수익과 마진율을 역검증합니다"
            />
          )}
        </div>
      </div>
    </section>
  );
}
