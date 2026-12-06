import React from 'react';
import { Info, RotateCcw, Undo2 } from 'lucide-react';
import type {
  ConsignmentCalcMode,
  ConsignmentInputs,
  RoundingUnit,
  TaxType,
} from '../types';
import {
  CONSIGNMENT_PRESETS,
  PAYMENT_FEE_PRESETS,
  RETURN_RATE_PRESETS,
  SALES_FEE_PRESETS,
  SIMPLIFIED_VAT_RATE,
  describeReturnCycle,
  formatRoundingLabel,
  type ConsignmentPreset,
} from '../utils/consignmentCalculator';
import { formatKRW } from '../utils/marginCalculator';

interface ConsignmentCalculatorPanelProps {
  inputs: ConsignmentInputs;
  onChange: <K extends keyof ConsignmentInputs>(key: K, value: ConsignmentInputs[K]) => void;
  onApplyPreset: (preset: ConsignmentPreset) => void;
  onReset: () => void;
}

interface NumberFieldProps {
  id: string;
  label: string;
  unit: string;
  value: number;
  step?: string;
  min?: number;
  max?: number;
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
  max,
  helperText,
  onChange,
}: NumberFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-[13px] font-medium text-slate-700 mb-1.5">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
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
      {helperText && <p className="mt-1 text-xs text-slate-500 leading-relaxed">{helperText}</p>}
    </div>
  );
}

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div>
      <span className="block text-[13px] font-medium text-slate-700 mb-1.5">{label}</span>
      <div
        className="grid gap-1 p-1 bg-slate-100 rounded-lg"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
        role="group"
        aria-label={label}
      >
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
            className={`h-8 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              value === option.value
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ConsignmentCalculatorPanel({
  inputs,
  onChange,
  onApplyPreset,
  onReset,
}: ConsignmentCalculatorPanelProps) {
  const taxTypes: { value: TaxType; label: string }[] = [
    { value: 'simplified', label: '간이과세자' },
    { value: 'general', label: '일반과세자' },
  ];

  const calcModes: { value: ConsignmentCalcMode; label: string }[] = [
    { value: 'directPrice', label: '판매가 직접 입력' },
    { value: 'targetMargin', label: '목표 마진으로 역산' },
  ];

  const roundingOptions: RoundingUnit[] = ['900', '100', 'exact'];
  const marginPresets = [10, 15, 20, 25, 30];

  const feeTotal = inputs.paymentFeePercent + inputs.salesFeePercent;
  const effectiveCustomerShipping = inputs.freeShipping ? 0 : inputs.customerShippingKrw;
  const perReturnLoss = inputs.returnRoundTripShippingKrw + inputs.supplierShippingKrw;

  return (
    <section
      aria-label="국내 위탁 공급 및 판매 조건 입력"
      className="bg-white border border-slate-200 rounded-xl"
    >
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">공급 · 판매 조건 입력</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            공급가와 반품률을 넣으면 실질 순이익까지 바로 나옵니다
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
        {/* 실제 판매 상품 프리셋 */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
            무제소품 판매 5종
          </span>
          {CONSIGNMENT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              title={`오너클랜 ${preset.code}`}
              onClick={() => onApplyPreset(preset)}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="consignment-product-name"
              className="block text-[13px] font-medium text-slate-700 mb-1.5"
            >
              상품명 (작업 메모)
            </label>
            <input
              id="consignment-product-name"
              type="text"
              value={inputs.productName}
              onChange={(e) => onChange('productName', e.target.value)}
              placeholder="예: 우드나인 삼나무 모니터받침대 2단 52cm"
              className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="consignment-supplier"
                className="block text-[13px] font-medium text-slate-700 mb-1.5"
              >
                공급처
              </label>
              <input
                id="consignment-supplier"
                type="text"
                value={inputs.supplierLabel}
                onChange={(e) => onChange('supplierLabel', e.target.value)}
                placeholder="예: 오너클랜"
                className="w-full h-10 px-3 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
              />
            </div>
            <div>
              <label
                htmlFor="consignment-code"
                className="block text-[13px] font-medium text-slate-700 mb-1.5"
              >
                공급사 상품코드 (선택)
              </label>
              <input
                id="consignment-code"
                type="text"
                value={inputs.supplierCode}
                onChange={(e) => onChange('supplierCode', e.target.value)}
                placeholder="예: W5DD16E"
                className="w-full h-10 px-3 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* 01. 공급 조건 */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
            01. 공급 조건 (매입)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberField
              id="consignment-supply-price"
              label="공급가 · 도매가"
              unit="원"
              step="10"
              value={inputs.supplyPriceKrw}
              onChange={(v) => onChange('supplyPriceKrw', v)}
              helperText="부가세 포함 금액으로 입력하세요 (오너클랜 도매가 기준)"
            />
            <NumberField
              id="consignment-supplier-shipping"
              label="공급사 배송비 (건당)"
              unit="원"
              step="500"
              value={inputs.supplierShippingKrw}
              onChange={(v) => onChange('supplierShippingKrw', v)}
              helperText="위탁 출고 시 공급사가 부과하는 배송비"
            />
            <NumberField
              id="consignment-extra-cost"
              label="기타 원가 (포장·라벨 등)"
              unit="원"
              step="100"
              value={inputs.extraCostKrw}
              onChange={(v) => onChange('extraCostKrw', v)}
              helperText="OPP 봉투·라벨지 등 건당 실비 (없으면 0원)"
            />
            <div className="flex flex-col justify-end">
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5">
                <p className="text-xs text-slate-500">건당 매입 합계</p>
                <p className="mt-0.5 text-lg font-bold font-mono tabular-nums text-slate-900">
                  {formatKRW(
                    inputs.supplyPriceKrw + inputs.supplierShippingKrw + inputs.extraCostKrw
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* 02. 판매 조건 */}
        <div className="space-y-4">
          <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
            02. 판매 조건 (매출)
          </h3>

          <Segmented
            label="판매가 산정 방식"
            options={calcModes}
            value={inputs.calcMode}
            onChange={(v) => onChange('calcMode', v)}
          />

          {inputs.calcMode === 'directPrice' ? (
            <NumberField
              id="consignment-selling-price"
              label="판매가"
              unit="원"
              step="100"
              value={inputs.sellingPriceKrw}
              onChange={(v) => onChange('sellingPriceKrw', v)}
              helperText="스토어에 등록할 상품 가격 (고객 배송비는 아래에서 따로 설정)"
            />
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="consignment-target-margin"
                  className="text-[13px] font-medium text-slate-700"
                >
                  목표 실질 마진율 (반품 반영)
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
                  max={45}
                  step={1}
                  value={Math.min(45, Math.max(5, inputs.targetMarginPercent))}
                  onChange={(e) => onChange('targetMarginPercent', parseFloat(e.target.value))}
                  className="flex-1 accent-emerald-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer"
                />
                <div className="relative w-24 shrink-0">
                  <input
                    id="consignment-target-margin"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={80}
                    step="0.5"
                    value={
                      Number.isNaN(inputs.targetMarginPercent) ? '' : inputs.targetMarginPercent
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
                  권장 판매가 끝자리
                </span>
                <div className="grid grid-cols-3 p-1 bg-slate-100 rounded-lg gap-1">
                  {roundingOptions.map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => onChange('roundingUnit', unit)}
                      className={`h-8 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        inputs.roundingUnit === unit
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {formatRoundingLabel(unit)}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  판매가를 반올림하므로 실제 마진은 목표보다 조금 높게 나옵니다.
                </p>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <Segmented
              label="배송비 부담"
              options={[
                { value: 'free', label: '무료배송' },
                { value: 'paid', label: '고객 부담 배송비' },
              ]}
              value={inputs.freeShipping ? 'free' : 'paid'}
              onChange={(v) => onChange('freeShipping', v === 'free')}
            />
            {inputs.freeShipping ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                판매가에 공급사 배송비를 흡수한 조건입니다. 저단가 소품은 무료배송이 전환율과
                노출에 유리합니다.
              </p>
            ) : (
              <NumberField
                id="consignment-customer-shipping"
                label="고객 부담 배송비"
                unit="원"
                step="500"
                value={inputs.customerShippingKrw}
                onChange={(v) => onChange('customerShippingKrw', v)}
                helperText="네이버페이 주문관리 수수료는 배송비에도 부과되지만, 판매수수료는 상품금액에만 부과됩니다"
              />
            )}
          </div>

          <p className="text-xs text-slate-500">
            {inputs.calcMode === 'directPrice' ? (
              <>
                고객 총 결제금액{' '}
                <span className="font-mono tabular-nums font-medium text-slate-800">
                  {formatKRW(inputs.sellingPriceKrw + effectiveCustomerShipping)}
                </span>
              </>
            ) : (
              '목표 마진을 만족하는 판매가는 오른쪽 결과의 권장 판매가에서 확인하세요.'
            )}
          </p>
        </div>

        <hr className="border-slate-100" />

        {/* 03. 수수료 · 부가세 */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
              03. 스마트스토어 수수료 · 부가세
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              합계 {feeTotal.toFixed(2)}%
            </span>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="consignment-payment-fee"
                className="text-[13px] font-medium text-slate-700"
              >
                네이버페이 주문관리 수수료
              </label>
              <div className="flex flex-wrap items-center gap-1">
                {PAYMENT_FEE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    title={preset.desc}
                    type="button"
                    onClick={() => onChange('paymentFeePercent', preset.value)}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      inputs.paymentFeePercent === preset.value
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
                id="consignment-payment-fee"
                type="number"
                inputMode="decimal"
                min={0}
                max={30}
                step="0.001"
                value={Number.isNaN(inputs.paymentFeePercent) ? '' : inputs.paymentFeePercent}
                onChange={(e) => {
                  const raw = e.target.value;
                  onChange('paymentFeePercent', raw === '' ? 0 : parseFloat(raw));
                }}
                className="w-full h-10 pl-3 pr-10 text-right font-mono tabular-nums text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
              />
              <span className="pointer-events-none absolute right-3 text-xs font-medium text-slate-400">
                %
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              결제금액(상품가+배송비) 기준 · 매출 등급별 1.947~3.63% (VAT 포함) · 내 요율은
              스마트스토어센터 정산관리 &gt; 나의 수수료 정보에서 확인
            </p>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="consignment-sales-fee"
                className="text-[13px] font-medium text-slate-700"
              >
                스마트스토어 판매수수료
              </label>
              <div className="flex flex-wrap items-center gap-1">
                {SALES_FEE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onChange('salesFeePercent', preset.value)}
                    className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      inputs.salesFeePercent === preset.value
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
                id="consignment-sales-fee"
                type="number"
                inputMode="decimal"
                min={0}
                max={30}
                step="0.01"
                value={Number.isNaN(inputs.salesFeePercent) ? '' : inputs.salesFeePercent}
                onChange={(e) => {
                  const raw = e.target.value;
                  onChange('salesFeePercent', raw === '' ? 0 : parseFloat(raw));
                }}
                className="w-full h-10 pl-3 pr-10 text-right font-mono tabular-nums text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
              />
              <span className="pointer-events-none absolute right-3 text-xs font-medium text-slate-400">
                %
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 leading-relaxed">
              상품금액에만 부과 · 네이버 유입 주문 3%(2.73%+VAT) · 내 마케팅 링크 유입 1%(0.91%+VAT)
            </p>
          </div>

          <Segmented
            label="과세 유형"
            options={taxTypes.map((t) => ({ value: t.value, label: t.label }))}
            value={inputs.taxType}
            onChange={(v) => onChange('taxType', v)}
          />
          <p className="text-xs text-slate-500 leading-relaxed">
            {inputs.taxType === 'simplified'
              ? `간이과세자(소매업): 매출 전액 × 부가가치율 15% × 10% = ${(
                  SIMPLIFIED_VAT_RATE * 100
                ).toFixed(1)}% · 매입세액 공제 없음`
              : '일반과세자: (결제금액 − 공급가) ÷ 11 · 공급사 세금계산서로 매입세액 공제 반영'}
          </p>
        </div>

        <hr className="border-slate-100" />

        {/* 04. 반품 리스크 */}
        <div className="space-y-4">
          <div className="flex items-center gap-1.5">
            <Undo2 className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <h3 className="text-xs font-semibold text-slate-900 tracking-tight">
              04. 반품 리스크
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="consignment-return-rate"
                  className="text-[13px] font-medium text-slate-700"
                >
                  예상 반품률
                </label>
                <div className="flex items-center gap-1">
                  {RETURN_RATE_PRESETS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => onChange('returnRatePercent', rate)}
                      className={`px-2 py-0.5 text-[11px] font-mono tabular-nums font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        inputs.returnRatePercent === rate
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {rate}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative flex items-center">
                <input
                  id="consignment-return-rate"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step="0.5"
                  value={Number.isNaN(inputs.returnRatePercent) ? '' : inputs.returnRatePercent}
                  onChange={(e) => {
                    const raw = e.target.value;
                    onChange('returnRatePercent', raw === '' ? 0 : parseFloat(raw));
                  }}
                  className="w-full h-10 pl-3 pr-10 text-right font-mono tabular-nums text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 transition-colors"
                />
                <span className="pointer-events-none absolute right-3 text-xs font-medium text-slate-400">
                  %
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">{describeReturnCycle(inputs.returnRatePercent)}</p>
            </div>

            <NumberField
              id="consignment-return-shipping"
              label="반품 왕복 배송비 (당사 부담)"
              unit="원"
              step="500"
              value={inputs.returnRoundTripShippingKrw}
              onChange={(v) => onChange('returnRoundTripShippingKrw', v)}
              helperText="단순변심이면 고객 부담이라 0원, 판매자 부담이면 편도×2로 입력"
            />
          </div>

          <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5">
            <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-500" aria-hidden="true" />
            <p className="text-xs text-slate-600 leading-relaxed">
              반품 1건당 손실은 <span className="font-medium text-slate-800">{formatKRW(perReturnLoss)}</span>
              (반품 왕복 배송비 + 공급사 출고 배송비)입니다. 공급가는 공급사로 회수되지만 두 배송비는
              남습니다.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
