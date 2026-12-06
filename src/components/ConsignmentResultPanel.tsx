import React from 'react';
import { AlertTriangle, Check, Copy, Info } from 'lucide-react';
import type {
  ConsignmentInputs,
  ConsignmentResult,
  ConsignmentSimulationRow,
} from '../types';
import {
  describeReturnCycle,
  formatRoundingLabel,
} from '../utils/consignmentCalculator';
import { formatKRW, formatPercent } from '../utils/marginCalculator';

interface ConsignmentResultPanelProps {
  inputs: ConsignmentInputs;
  result: ConsignmentResult;
  simulations: ConsignmentSimulationRow[];
  copiedKey: string | null;
  onCopyText: (key: string, text: string, label: string) => void;
  onSelectSimulation: (row: ConsignmentSimulationRow) => void;
}

export function ConsignmentResultPanel({
  inputs,
  result,
  simulations,
  copiedKey,
  onCopyText,
  onSelectSimulation,
}: ConsignmentResultPanelProps) {
  const totalBase = Math.max(1, result.totalPaymentKrw);
  const supplyPct = Math.min(100, (result.supplyTotalKrw / totalBase) * 100);
  const feePct = Math.min(100, (result.totalFeeKrw / totalBase) * 100);
  const vatPct = Math.min(100, (result.vatKrw / totalBase) * 100);
  const returnPct = Math.min(100, (Math.max(0, result.returnRiskCostKrw) / totalBase) * 100);
  const profitPct = Math.max(0, (result.adjustedProfitKrw / totalBase) * 100);
  const surplusPct = Math.max(0, 100 - supplyPct - feePct - vatPct - returnPct - profitPct);

  const healthColorClass =
    result.healthStatus === 'loss'
      ? 'text-red-700'
      : result.healthStatus === 'caution'
      ? 'text-amber-700'
      : 'text-emerald-700';

  const supplierText = [inputs.supplierLabel || '공급처', inputs.supplierCode]
    .filter(Boolean)
    .join(' ');

  const summaryCopyText = [
    `[${inputs.productName || '국내 위탁 상품'}] 위탁 마진 정산 요약`,
    `- 공급: ${supplierText} · 도매 ${formatKRW(inputs.supplyPriceKrw)} + 배송 ${formatKRW(
      inputs.supplierShippingKrw
    )}${inputs.extraCostKrw > 0 ? ` + 기타 ${formatKRW(inputs.extraCostKrw)}` : ''}`,
    `- 판매가: ${formatKRW(result.sellingPriceKrw)}${
      result.customerShippingKrw > 0
        ? ` + 고객배송비 ${formatKRW(result.customerShippingKrw)}`
        : ' (무료배송)'
    }`,
    `- 고객 결제금액: ${formatKRW(result.totalPaymentKrw)}`,
    `- 스마트스토어 수수료: ${formatKRW(result.totalFeeKrw)} (결제 ${formatKRW(
      result.paymentFeeKrw
    )} + 판매 ${formatKRW(result.salesFeeKrw)})`,
    `- 부가세 (${inputs.taxType === 'simplified' ? '간이 1.5%' : '일반 1/11'}): ${formatKRW(
      result.vatKrw
    )}`,
    `- 반품 리스크 (반품률 ${formatPercent(result.returnRatePercent, 0)}, 1건당 손실 ${formatKRW(
      result.perReturnLossKrw
    )}): -${formatKRW(result.returnRiskCostKrw)}`,
    `- 실질 순수익: ${formatKRW(result.adjustedProfitKrw)} (실질 마진 ${formatPercent(
      result.adjustedMarginPercent
    )} · ROI ${formatPercent(result.roiPercent)})`,
    `- 반품 반영 전 순수익: ${formatKRW(result.netProfitKrw)} (${formatPercent(
      result.netMarginPercent
    )}) · 손익분기 판매가: ${formatKRW(result.breakEvenPriceKrw)}`,
  ].join('\n');

  return (
    <div className="space-y-6">
      <section
        aria-label="국내 위탁 실시간 마진 계산 결과"
        className="bg-white border border-slate-200 rounded-xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <span className="font-semibold text-slate-900 text-sm whitespace-nowrap">
              실시간 정산 결과
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {inputs.supplierLabel || '국내 위탁'} /{' '}
              {inputs.taxType === 'simplified' ? '간이과세자' : '일반과세자'}
            </span>
          </div>

          <button
            type="button"
            disabled={!result.isValid}
            onClick={() => onCopyText('consignment-summary', summaryCopyText, '위탁 정산 요약')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'consignment-summary' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                복사됨
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                정산 요약 복사
              </>
            )}
          </button>
        </div>

        {!result.isValid ? (
          <div className="p-6">
            <div className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <p>{result.errorMessage}</p>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {inputs.calcMode === 'targetMargin' ? '권장 판매가' : '입력 판매가'}
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-950">
                    {formatKRW(result.sellingPriceKrw)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {result.customerShippingKrw > 0
                    ? `+ 고객배송비 ${formatKRW(result.customerShippingKrw)}`
                    : '무료배송'}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">실질 순수익 (반품 반영)</p>
                <div className="mt-1.5">
                  <span
                    className={`text-3xl font-bold font-mono tabular-nums tracking-tight ${
                      result.adjustedProfitKrw <= 0 ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {result.adjustedProfitKrw > 0 ? '+' : ''}
                    {formatKRW(result.adjustedProfitKrw)}
                  </span>
                </div>
                <p className={`mt-1 text-xs font-medium ${healthColorClass}`}>
                  {result.healthLabel}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">실질 마진율</p>
                <div className="mt-1.5">
                  <span className="text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                    {formatPercent(result.adjustedMarginPercent)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  반품 반영 전 {formatPercent(result.netMarginPercent)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">손익분기 판매가</p>
                <div className="mt-1.5">
                  <span className="text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                    {formatKRW(result.breakEvenPriceKrw)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  원가 대비 수익률(ROI) {formatPercent(result.roiPercent)}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 leading-relaxed">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
              <div>
                <span className="font-semibold">
                  반품 1건이면 순익 {formatKRW(result.netProfitKrw)}이 사라지고 배송비{' '}
                  {formatKRW(result.perReturnLossKrw)}이 그대로 나갑니다.
                </span>{' '}
                {describeReturnCycle(result.returnRatePercent)}이면 주문 1건당 평균{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {formatKRW(result.returnRiskCostKrw)}
                </span>
                을 반품 비용으로 미리 빼고 봐야 합니다. 100건 판매 시 예상 실질 순이익은{' '}
                <span className="font-mono tabular-nums font-semibold">
                  {formatKRW(result.adjustedProfitKrw * 100)}
                </span>
                입니다.
              </div>
            </div>

            {/* 비용 구성 바 */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">결제금액 구성 비중</span>
                <span className="font-mono tabular-nums text-slate-500">
                  총 결제금액 {formatKRW(result.totalPaymentKrw)}
                </span>
              </div>

              <div
                className="w-full h-3 rounded-md overflow-hidden bg-slate-100 flex"
                role="img"
                aria-label={`매입 ${supplyPct.toFixed(1)}%, 수수료 ${feePct.toFixed(
                  1
                )}%, 부가세 ${vatPct.toFixed(1)}%, 반품 리스크 ${returnPct.toFixed(
                  1
                )}%, 실질 순수익 ${profitPct.toFixed(1)}%`}
              >
                <div style={{ width: `${supplyPct}%` }} className="bg-slate-800 h-full" />
                <div style={{ width: `${feePct}%` }} className="bg-amber-500 h-full" />
                <div style={{ width: `${vatPct}%` }} className="bg-sky-600 h-full" />
                <div style={{ width: `${returnPct}%` }} className="bg-red-400/80 h-full" />
                {profitPct > 0 && (
                  <div style={{ width: `${profitPct}%` }} className="bg-emerald-600 h-full" />
                )}
                {surplusPct > 0 && (
                  <div style={{ width: `${surplusPct}%` }} className="bg-slate-200 h-full" />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-800 shrink-0" aria-hidden="true" />
                  매입 <span className="font-mono tabular-nums text-slate-900">{formatPercent(supplyPct)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 shrink-0" aria-hidden="true" />
                  수수료 <span className="font-mono tabular-nums text-slate-900">{formatPercent(feePct)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-600 shrink-0" aria-hidden="true" />
                  부가세 <span className="font-mono tabular-nums text-slate-900">{formatPercent(vatPct)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-red-400/80 shrink-0" aria-hidden="true" />
                  반품 리스크 <span className="font-mono tabular-nums text-slate-900">{formatPercent(returnPct)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 shrink-0" aria-hidden="true" />
                  실질 순수익{' '}
                  <span className="font-mono tabular-nums font-medium text-emerald-700">
                    {formatPercent(profitPct)}
                  </span>
                </span>
              </div>
            </div>

            {/* 정산 상세 */}
            <div className="pt-2 border-t border-slate-100 overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 text-left font-medium">정산 항목</th>
                    <th className="py-2 text-left font-medium">산출 근거</th>
                    <th className="py-2 text-right font-medium">금액</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[13px]">
                  <tr className="h-9">
                    <td className="text-slate-800 font-medium">고객 총 결제금액</td>
                    <td className="text-slate-500 text-xs">
                      판매가 {formatKRW(result.sellingPriceKrw)}
                      {result.customerShippingKrw > 0
                        ? ` + 고객배송비 ${formatKRW(result.customerShippingKrw)}`
                        : ' (무료배송)'}
                    </td>
                    <td className="text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatKRW(result.totalPaymentKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">공급가 (도매가)</td>
                    <td className="text-slate-500 text-xs">VAT 포함 도매가</td>
                    <td className="text-right font-mono tabular-nums text-slate-700">
                      -{formatKRW(inputs.supplyPriceKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">공급사 배송비</td>
                    <td className="text-slate-500 text-xs">위탁 출고 건당</td>
                    <td className="text-right font-mono tabular-nums text-slate-700">
                      -{formatKRW(inputs.supplierShippingKrw)}
                    </td>
                  </tr>
                  {inputs.extraCostKrw > 0 && (
                    <tr className="h-9">
                      <td className="text-slate-700">기타 원가</td>
                      <td className="text-slate-500 text-xs">포장·라벨 등</td>
                      <td className="text-right font-mono tabular-nums text-slate-700">
                        -{formatKRW(inputs.extraCostKrw)}
                      </td>
                    </tr>
                  )}
                  <tr className="h-9">
                    <td className="text-slate-700">네이버페이 주문관리 수수료</td>
                    <td className="text-slate-500 text-xs font-mono tabular-nums">
                      결제금액 × {formatPercent(inputs.paymentFeePercent, 2)}
                    </td>
                    <td className="text-right font-mono tabular-nums text-amber-700">
                      -{formatKRW(result.paymentFeeKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">스마트스토어 판매수수료</td>
                    <td className="text-slate-500 text-xs font-mono tabular-nums">
                      상품금액 × {formatPercent(inputs.salesFeePercent, 2)}
                    </td>
                    <td className="text-right font-mono tabular-nums text-amber-700">
                      -{formatKRW(result.salesFeeKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">
                      부가세 ({inputs.taxType === 'simplified' ? '간이 1.5%' : '일반 1/11'})
                    </td>
                    <td className="text-slate-500 text-xs font-mono tabular-nums">
                      {inputs.taxType === 'simplified'
                        ? `결제금액 ${formatKRW(result.vatBaseKrw)} × 1.5%`
                        : `(결제금액 − 매입) ${formatKRW(result.vatBaseKrw)} ÷ 11`}
                    </td>
                    <td className="text-right font-mono tabular-nums text-sky-700">
                      -{formatKRW(result.vatKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">반품 리스크 차감</td>
                    <td className="text-slate-500 text-xs font-mono tabular-nums">
                      반품률 {formatPercent(result.returnRatePercent, 0)} × (순익 + 1건당 손실{' '}
                      {formatKRW(result.perReturnLossKrw)})
                    </td>
                    <td className="text-right font-mono tabular-nums text-red-600">
                      -{formatKRW(result.returnRiskCostKrw)}
                    </td>
                  </tr>
                  <tr className="h-10 bg-slate-50/80">
                    <td className="font-semibold text-slate-900">실질 순수익</td>
                    <td className="text-xs text-slate-500">
                      반품 반영 전 {formatKRW(result.netProfitKrw)} · 손익분기{' '}
                      <span className="font-mono tabular-nums text-slate-700">
                        {formatKRW(result.breakEvenPriceKrw)}
                      </span>
                    </td>
                    <td
                      className={`text-right font-mono tabular-nums font-bold ${
                        result.adjustedProfitKrw <= 0 ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {result.adjustedProfitKrw > 0 ? '+' : ''}
                      {formatKRW(result.adjustedProfitKrw)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex items-start gap-2.5 text-[11px] text-slate-500 leading-relaxed">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
              <p>
                수수료율은 모두 VAT 포함 요율입니다. 반품 시 수수료·부가세가 일부 환급되는 효과는
                넣지 않았으므로 실제보다 조금 보수적으로 나옵니다. 부가세·수수료 등급은
                스마트스토어센터와 국세청 신고 기준으로 확인하세요.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 목표 마진 시뮬레이션 */}
      <section
        aria-label="목표 마진율별 판매가 시뮬레이션"
        className="bg-white border border-slate-200 rounded-xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              목표 실질 마진별 판매가 시뮬레이션
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              반품 리스크까지 반영한 마진입니다. 행을 클릭하면 그 목표로 바로 적용됩니다
            </p>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            {formatRoundingLabel(inputs.roundingUnit)} 기준
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="px-6 py-2.5 text-left font-medium">목표 마진</th>
                <th className="px-4 py-2.5 text-right font-medium">권장 판매가</th>
                <th className="px-4 py-2.5 text-right font-medium">수수료 합계</th>
                <th className="px-4 py-2.5 text-right font-medium">부가세</th>
                <th className="px-4 py-2.5 text-right font-medium">실질 순수익</th>
                <th className="px-6 py-2.5 text-right font-medium">실제 마진율</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {simulations.map((row) => {
                const isSelected =
                  inputs.calcMode === 'targetMargin' &&
                  inputs.targetMarginPercent === row.marginTarget;
                const reachable = row.sellingPriceKrw > 0;
                return (
                  <tr
                    key={row.marginTarget}
                    onClick={() => reachable && onSelectSimulation(row)}
                    className={`h-10 transition-colors ${
                      reachable ? 'cursor-pointer' : 'opacity-50'
                    } ${isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'}`}
                  >
                    <td className="px-6 font-mono tabular-nums font-medium text-slate-900">
                      {row.marginTarget}%
                      {isSelected && (
                        <span className="ml-2 text-[11px] font-sans font-medium text-emerald-700">
                          선택됨
                        </span>
                      )}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {reachable ? formatKRW(row.sellingPriceKrw) : '도달 불가'}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-600">
                      {reachable ? formatKRW(row.totalFeeKrw) : '-'}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-600">
                      {reachable ? formatKRW(row.vatKrw) : '-'}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      {reachable ? `+${formatKRW(row.adjustedProfitKrw)}` : '-'}
                    </td>
                    <td className="px-6 text-right font-mono tabular-nums text-slate-700">
                      {reachable ? formatPercent(row.adjustedMarginPercent) : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
