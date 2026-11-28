import React from 'react';
import { AlertTriangle, Check, Copy } from 'lucide-react';
import type { MarginInputs, MarginResult, SimulationRow } from '../types';
import { formatCNY, formatKRW, formatPercent } from '../utils/marginCalculator';

interface MarginResultPanelProps {
  inputs: MarginInputs;
  result: MarginResult;
  simulations: SimulationRow[];
  copiedKey: string | null;
  onCopyText: (key: string, text: string, label: string) => void;
  onSelectSimulation: (row: SimulationRow) => void;
}

export function MarginResultPanel({
  inputs,
  result,
  simulations,
  copiedKey,
  onCopyText,
  onSelectSimulation,
}: MarginResultPanelProps) {
  const totalBase = Math.max(1, result.totalCustomerPaymentKrw);
  const sourcingPct = Math.min(100, (result.totalSourcingCostKrw / totalBase) * 100);
  const logisticsPct = Math.min(100, (result.totalLogisticsCostKrw / totalBase) * 100);
  const naverFeePct = Math.min(100, (result.naverFeeKrw / totalBase) * 100);
  const vatPct = Math.min(100, (result.vatKrw / totalBase) * 100);
  const profitPct = Math.max(0, (result.netProfitKrw / totalBase) * 100);

  const healthColorClass =
    result.healthStatus === 'loss'
      ? 'text-red-700'
      : result.healthStatus === 'caution'
      ? 'text-amber-700'
      : 'text-emerald-700';

  const summaryCopyText = [
    `[${inputs.productName || '해외구매대행 상품'}] 마진 정산 요약`,
    `- 소싱: ${inputs.platform === 'taobao' ? '타오바오' : '핀둬둬'} (${formatCNY(inputs.costCny + inputs.chinaShippingCny)} × ${inputs.exchangeRate}원)`,
    `- 총 매입·배송 원가: ${formatKRW(result.totalOverseasCostKrw)}`,
    `- 권장 판매가: ${formatKRW(result.recommendedPriceKrw)}${inputs.customerShippingKrw > 0 ? ` (고객배송비 ${formatKRW(inputs.customerShippingKrw)} 별도)` : ' (무료배송)'}`,
    `- 스마트스토어 수수료 (${inputs.naverFeePercent}%): ${formatKRW(result.naverFeeKrw)}`,
    `- 예상 부가세 (${inputs.taxType === 'simplified' ? '간이과세 1.5%' : '일반과세 1/11'}): ${formatKRW(result.vatKrw)}`,
    `- 예상 순수익: ${formatKRW(result.netProfitKrw)} (실제 마진율 ${formatPercent(result.actualMarginPercent)} · ROI ${formatPercent(result.roiPercent)})`,
  ].join('\n');

  return (
    <div className="space-y-6">
      {/* Primary Focal Anchor: Recommended Price & KPI Strip */}
      <section
        aria-label="실시간 마진 계산 결과"
        className="bg-white border border-slate-200 rounded-xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <span className="font-semibold text-slate-900 text-sm whitespace-nowrap">
              실시간 정산 결과
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {inputs.platform === 'taobao' ? '타오바오' : '핀둬둬'} /{' '}
              {inputs.taxType === 'simplified' ? '간이과세자' : '일반과세자'}
            </span>
          </div>

          <button
            type="button"
            disabled={!result.isValid}
            onClick={() => onCopyText('margin-summary', summaryCopyText, '마진 정산 요약')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copiedKey === 'margin-summary' ? (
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
            {/* Hero KPI Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  {inputs.calcMode === 'targetMargin' ? '권장 판매가' : '입력 판매가'}
                </p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-950">
                    {formatKRW(result.recommendedPriceKrw)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {inputs.calcMode === 'targetMargin' &&
                  result.recommendedPriceKrw !== result.unroundedPriceKrw
                    ? `반올림 전 ${formatKRW(result.unroundedPriceKrw)}`
                    : `손익분기 ${formatKRW(result.breakEvenPriceKrw)}`}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">예상 순수익 (세후)</p>
                <div className="mt-1.5">
                  <span
                    className={`text-3xl font-bold font-mono tabular-nums tracking-tight ${
                      result.netProfitKrw <= 0 ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {result.netProfitKrw > 0 ? '+' : ''}
                    {formatKRW(result.netProfitKrw)}
                  </span>
                </div>
                <p className={`mt-1 text-xs font-medium ${healthColorClass}`}>
                  {result.healthLabel}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">실제 순마진율</p>
                <div className="mt-1.5">
                  <span className="text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                    {formatPercent(result.actualMarginPercent)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  {inputs.calcMode === 'targetMargin'
                    ? `목표 ${formatPercent(inputs.targetMarginPercent)}`
                    : '결제금액 대비 순수익'}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500">원가 대비 수익률 (ROI)</p>
                <div className="mt-1.5">
                  <span className="text-3xl font-bold font-mono tabular-nums tracking-tight text-slate-900">
                    {formatPercent(result.roiPercent)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                  총 원가 {formatKRW(result.totalOverseasCostKrw)}
                </p>
              </div>
            </div>

            {/* Customs Warning if over USD 150 equivalent */}
            {result.isCustomsWarning && (
              <div className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <span className="font-semibold">관부가세 발생 구간 주의:</span>{' '}
                  중국 상품가와 현지 배송비 합계가 약 미화 150달러(205,000원)를 초과합니다. 목록통관 면세 한도를 넘으므로 관세(약 8%) 및 수입 부가세(10%)를 기타 비용 항목에 반영하거나 상세페이지에 고객 부담 안내를 표기하세요.
                </div>
              </div>
            )}

            {/* Stacked Cost Structure Bar */}
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">판매가 구성 비중</span>
                <span className="font-mono tabular-nums text-slate-500">
                  총 결제금액 {formatKRW(result.totalCustomerPaymentKrw)}
                </span>
              </div>

              <div
                className="w-full h-3 rounded-md overflow-hidden bg-slate-100 flex"
                role="img"
                aria-label={`매입원가 ${sourcingPct.toFixed(1)}%, 배송·배대지 ${logisticsPct.toFixed(1)}%, 스토어수수료 ${naverFeePct.toFixed(1)}%, 부가세 ${vatPct.toFixed(1)}%, 순수익 ${profitPct.toFixed(1)}%`}
              >
                <div
                  style={{ width: `${sourcingPct}%` }}
                  className="bg-slate-800 h-full transition-all duration-150"
                />
                <div
                  style={{ width: `${logisticsPct}%` }}
                  className="bg-slate-500 h-full transition-all duration-150"
                />
                <div
                  style={{ width: `${naverFeePct}%` }}
                  className="bg-amber-500 h-full transition-all duration-150"
                />
                <div
                  style={{ width: `${vatPct}%` }}
                  className="bg-sky-600 h-full transition-all duration-150"
                />
                {profitPct > 0 && (
                  <div
                    style={{ width: `${profitPct}%` }}
                    className="bg-emerald-600 h-full transition-all duration-150"
                  />
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-800 shrink-0" aria-hidden="true" />
                  매입원가 <span className="font-mono tabular-nums text-slate-900">{formatPercent(sourcingPct)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-500 shrink-0" aria-hidden="true" />
                  국제배송·배대지 <span className="font-mono tabular-nums text-slate-900">{formatPercent(logisticsPct)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 shrink-0" aria-hidden="true" />
                  스토어 수수료 <span className="font-mono tabular-nums text-slate-900">{formatPercent(naverFeePct)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-sky-600 shrink-0" aria-hidden="true" />
                  예상 부가세 <span className="font-mono tabular-nums text-slate-900">{formatPercent(vatPct)}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 shrink-0" aria-hidden="true" />
                  순수익 <span className="font-mono tabular-nums font-medium text-emerald-700">{formatPercent(profitPct)}</span>
                </span>
              </div>
            </div>

            {/* Detailed Accounting Breakdown Table */}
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
                      판매가 {formatKRW(result.recommendedPriceKrw)}
                      {inputs.customerShippingKrw > 0
                        ? ` + 고객배송비 ${formatKRW(inputs.customerShippingKrw)}`
                        : ' (무료배송)'}
                    </td>
                    <td className="text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatKRW(result.totalCustomerPaymentKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">중국 상품 매입가</td>
                    <td className="text-slate-500 text-xs font-mono tabular-nums">
                      {formatCNY(inputs.costCny)} × {inputs.exchangeRate}원
                      {inputs.chinaShippingCny > 0
                        ? ` + 현지배송 ${formatCNY(inputs.chinaShippingCny)}`
                        : ''}
                    </td>
                    <td className="text-right font-mono tabular-nums text-slate-700">
                      -{formatKRW(result.productCostKrw + result.chinaShippingKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">해외결제 · 카드 수수료</td>
                    <td className="text-slate-500 text-xs font-mono tabular-nums">
                      매입가 × {formatPercent(inputs.cardFeePercent)}
                    </td>
                    <td className="text-right font-mono tabular-nums text-slate-700">
                      -{formatKRW(result.cardFeeKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">국제배송비 · 배대지 · 기타</td>
                    <td className="text-slate-500 text-xs font-mono tabular-nums">
                      배송 {formatKRW(inputs.intlShippingKrw)} + 배대지 {formatKRW(inputs.agencyFeeKrw)}
                      {inputs.extraCostKrw > 0 ? ` + 기타 ${formatKRW(inputs.extraCostKrw)}` : ''}
                    </td>
                    <td className="text-right font-mono tabular-nums text-slate-700">
                      -{formatKRW(result.totalLogisticsCostKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">스마트스토어 수수료</td>
                    <td className="text-slate-500 text-xs font-mono tabular-nums">
                      총 결제금액 × {formatPercent(inputs.naverFeePercent)}
                    </td>
                    <td className="text-right font-mono tabular-nums text-amber-700">
                      -{formatKRW(result.naverFeeKrw)}
                    </td>
                  </tr>
                  <tr className="h-9">
                    <td className="text-slate-700">
                      예상 부가가치세 ({inputs.taxType === 'simplified' ? '간이' : '일반'})
                    </td>
                    <td className="text-slate-500 text-xs font-mono tabular-nums">
                      {inputs.taxType === 'simplified'
                        ? `수수료매출 ${formatKRW(result.vatBaseKrw)} × 1.5%`
                        : `과세순이익 ${formatKRW(result.vatBaseKrw)} ÷ 11`}
                    </td>
                    <td className="text-right font-mono tabular-nums text-sky-700">
                      -{formatKRW(result.vatKrw)}
                    </td>
                  </tr>
                  <tr className="h-10 bg-slate-50/80">
                    <td className="font-semibold text-slate-900">최종 예상 순수익</td>
                    <td className="text-xs text-slate-500">
                      손익분기 판매가{' '}
                      <span className="font-mono tabular-nums text-slate-700">
                        {formatKRW(result.breakEvenPriceKrw)}
                      </span>
                    </td>
                    <td
                      className={`text-right font-mono tabular-nums font-bold ${
                        result.netProfitKrw <= 0 ? 'text-red-600' : 'text-emerald-700'
                      }`}
                    >
                      {result.netProfitKrw > 0 ? '+' : ''}
                      {formatKRW(result.netProfitKrw)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Price Tier Simulation Table */}
      <section
        aria-label="목표 마진율별 판매가 시뮬레이션"
        className="bg-white border border-slate-200 rounded-xl"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              목표 마진율별 판매가 시뮬레이션
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              원하는 마진 행을 클릭하면 즉시 판매가 조건으로 적용됩니다
            </p>
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
            {inputs.roundingUnit === '900'
              ? '900원 끝자리 기준'
              : inputs.roundingUnit === '100'
              ? '100원 단위 기준'
              : '10원 단위 기준'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="px-6 py-2.5 text-left font-medium">목표 마진</th>
                <th className="px-4 py-2.5 text-right font-medium">권장 판매가</th>
                <th className="px-4 py-2.5 text-right font-medium">스토어 수수료</th>
                <th className="px-4 py-2.5 text-right font-medium">예상 부가세</th>
                <th className="px-4 py-2.5 text-right font-medium">예상 순수익</th>
                <th className="px-6 py-2.5 text-right font-medium">실제 마진율</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {simulations.map((row) => {
                const isSelected =
                  inputs.calcMode === 'targetMargin' &&
                  inputs.targetMarginPercent === row.marginTarget;
                return (
                  <tr
                    key={row.marginTarget}
                    onClick={() => onSelectSimulation(row)}
                    className={`h-10 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-50/70'
                        : 'hover:bg-slate-50'
                    }`}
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
                      {formatKRW(row.recommendedPriceKrw)}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-600">
                      {formatKRW(row.naverFeeKrw)}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums text-slate-600">
                      {formatKRW(row.vatKrw)}
                    </td>
                    <td className="px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                      +{formatKRW(row.netProfitKrw)}
                    </td>
                    <td className="px-6 text-right font-mono tabular-nums text-slate-700">
                      {formatPercent(row.actualMarginPercent)}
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
