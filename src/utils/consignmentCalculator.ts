/**
 * 셀러마진 — 국내 위탁판매(오너클랜·도매매 등) 마진 계산 엔진
 * ------------------------------------------------------------------
 * 해외구매대행 모델과 계산 구조가 다릅니다.
 *  - 공급가가 원화이고, 매입 금액에 이미 부가세가 포함되어 있습니다.
 *  - 매출(고객 결제금액) 전액이 과세 대상입니다. (수수료 매출이 아님)
 *  - 스마트스토어 수수료는 두 가지가 따로 붙습니다.
 *      ① 네이버페이 주문관리(결제) 수수료 : 결제금액(상품+배송비) × 요율, VAT 포함
 *      ② 스마트스토어 판매수수료 : 상품금액에만 부과, VAT 포함
 *     (2025-06-02 수수료 체계 개편 이후: 네이버 유입 2.73%+VAT = 3%, 마케팅 링크 유입 0.91%+VAT = 1%)
 *  - 반품이 나면 매출과 마진이 사라지고, 공급사 출고 배송비와 반품 배송비는 남습니다.
 *    그래서 반품률을 반영한 "실질 순이익"을 따로 계산합니다.
 */

import type {
  ConsignmentInputs,
  ConsignmentResult,
  ConsignmentSimulationRow,
  RoundingUnit,
  TaxType,
} from '../types';
import { applyPriceRounding } from './marginCalculator';

/** 간이과세자 소매업 부가가치율 15% × 10% = 1.5% */
export const SIMPLIFIED_VAT_RATE = 0.015;
/** 일반과세자 부가세 (공급대가 ÷ 11) */
const GENERAL_VAT_DIVISOR = 11;

export const DEFAULT_CONSIGNMENT_INPUTS: ConsignmentInputs = {
  productName: '무드등 고속무선충전기(LED) 스마트폰 거치대',
  supplierLabel: '오너클랜',
  supplierCode: 'W5DD16E',
  supplyPriceKrw: 24500,
  supplierShippingKrw: 3000,
  extraCostKrw: 0,
  calcMode: 'directPrice',
  sellingPriceKrw: 34900,
  freeShipping: true,
  customerShippingKrw: 3000,
  paymentFeePercent: 3.63,
  salesFeePercent: 3.0,
  taxType: 'simplified',
  returnRatePercent: 3,
  returnRoundTripShippingKrw: 7000,
  targetMarginPercent: 20,
  roundingUnit: '900',
};

export interface ConsignmentPreset {
  id: string;
  label: string;
  code: string;
  inputs: Partial<ConsignmentInputs>;
}

/**
 * 무제소품에서 실제로 등록·판매 중인 오너클랜 국내 위탁 5종 (2026-11-28 소싱표 기준).
 * 도매가는 부가세 포함, 1개 낱개 위탁배송 기준입니다.
 */
export const CONSIGNMENT_PRESETS: ConsignmentPreset[] = [
  {
    id: 'wireless-charger-lamp',
    label: '무드등 무선충전기',
    code: 'W5DD16E',
    inputs: {
      productName: '무드등 고속무선충전기(LED) 스마트폰 거치대',
      supplierCode: 'W5DD16E',
      supplyPriceKrw: 24500,
      supplierShippingKrw: 3000,
      sellingPriceKrw: 34900,
      returnRoundTripShippingKrw: 7000,
    },
  },
  {
    id: 'mini-humidifier',
    label: '미니 가습기',
    code: 'WFLJYYH',
    inputs: {
      productName: '탁상용 무드등 USB 미니 저소음 가습기',
      supplierCode: 'WFLJYYH',
      supplyPriceKrw: 16690,
      supplierShippingKrw: 3000,
      sellingPriceKrw: 26900,
      returnRoundTripShippingKrw: 8000,
    },
  },
  {
    id: 'cedar-monitor-stand',
    label: '삼나무 모니터받침대',
    code: 'WC18FF8',
    inputs: {
      productName: '우드나인 삼나무 모니터받침대 2단 52cm',
      supplierCode: 'WC18FF8',
      supplyPriceKrw: 10700,
      supplierShippingKrw: 3500,
      sellingPriceKrw: 18900,
      returnRoundTripShippingKrw: 8000,
    },
  },
  {
    id: 'acrylic-wave-light',
    label: '아크릴 물결 무드등',
    code: 'WFFH41J',
    inputs: {
      productName: '아크릴 물결 무드등 원목 베이스 충전식',
      supplierCode: 'WFFH41J',
      supplyPriceKrw: 7350,
      supplierShippingKrw: 3000,
      sellingPriceKrw: 12900,
      returnRoundTripShippingKrw: 8000,
    },
  },
  {
    id: 'wood-tray',
    label: '원목 트레이',
    code: 'WFMNLJE',
    inputs: {
      productName: '원목 트레이 중형 사각 손잡이 카페쟁반',
      supplierCode: 'WFMNLJE',
      supplyPriceKrw: 12530,
      supplierShippingKrw: 3000,
      sellingPriceKrw: 19900,
      returnRoundTripShippingKrw: 6000,
    },
  },
];

/** 네이버페이 주문관리(결제) 수수료 — 매출 등급별, VAT 포함 요율 */
export const PAYMENT_FEE_PRESETS: { label: string; value: number; desc: string }[] = [
  { label: '영세 1.95%', value: 1.947, desc: '연매출 3억 원 이하' },
  { label: '중소1 2.56%', value: 2.563, desc: '연매출 3억~5억' },
  { label: '중소2 2.73%', value: 2.728, desc: '연매출 5억~10억' },
  { label: '중소3 3.00%', value: 3.003, desc: '연매출 10억~30억' },
  { label: '일반 3.63%', value: 3.63, desc: '연매출 30억 초과·신규 사업자 기본' },
];

/** 스마트스토어 판매수수료 — 상품금액에만 부과, VAT 포함 요율 */
export const SALES_FEE_PRESETS: { label: string; value: number; desc: string }[] = [
  { label: '네이버 유입 3%', value: 3.0, desc: '쇼핑 검색·플러스스토어 유입 주문' },
  { label: '마케팅 링크 1%', value: 1.0, desc: '내 블로그·SNS 마케팅 링크 유입' },
];

export const RETURN_RATE_PRESETS = [0, 2, 3, 5, 10];

function safeNonNegative(n: number): number {
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

function roundKrw(n: number): number {
  return Math.round(n);
}

interface Evaluation {
  sellingPriceKrw: number;
  customerShippingKrw: number;
  totalPaymentKrw: number;
  supplyTotalKrw: number;
  paymentFeeKrw: number;
  salesFeeKrw: number;
  totalFeeKrw: number;
  totalFeePercent: number;
  vatBaseKrw: number;
  vatKrw: number;
  netProfitKrw: number;
  netMarginPercent: number;
  perReturnLossKrw: number;
  returnRiskCostKrw: number;
  adjustedProfitKrw: number;
  adjustedMarginPercent: number;
  roiPercent: number;
}

interface CostContext {
  supplyPriceKrw: number;
  supplierShippingKrw: number;
  extraCostKrw: number;
  supplyTotalKrw: number;
  customerShippingKrw: number;
  paymentFeeRate: number;
  salesFeeRate: number;
  taxType: TaxType;
  returnRate: number;
  returnRoundTripShippingKrw: number;
}

function buildContext(inputs: ConsignmentInputs): CostContext {
  const supplyPriceKrw = roundKrw(safeNonNegative(inputs.supplyPriceKrw));
  const supplierShippingKrw = roundKrw(safeNonNegative(inputs.supplierShippingKrw));
  const extraCostKrw = roundKrw(safeNonNegative(inputs.extraCostKrw));
  const supplyTotalKrw = supplyPriceKrw + supplierShippingKrw + extraCostKrw;

  return {
    supplyPriceKrw,
    supplierShippingKrw,
    extraCostKrw,
    supplyTotalKrw,
    customerShippingKrw: inputs.freeShipping
      ? 0
      : roundKrw(safeNonNegative(inputs.customerShippingKrw)),
    paymentFeeRate: safeNonNegative(inputs.paymentFeePercent) / 100,
    salesFeeRate: safeNonNegative(inputs.salesFeePercent) / 100,
    taxType: inputs.taxType,
    returnRate: Math.min(100, safeNonNegative(inputs.returnRatePercent)) / 100,
    returnRoundTripShippingKrw: roundKrw(safeNonNegative(inputs.returnRoundTripShippingKrw)),
  };
}

function evaluateAt(ctx: CostContext, sellingPriceKrw: number): Evaluation {
  const price = Math.max(0, roundKrw(sellingPriceKrw));
  const totalPaymentKrw = price + ctx.customerShippingKrw;

  // ① 네이버페이 주문관리 수수료: 결제금액(상품+배송비) 기준
  const paymentFeeKrw = roundKrw(totalPaymentKrw * ctx.paymentFeeRate);
  // ② 스마트스토어 판매수수료: 상품금액 기준 (배송비 제외)
  const salesFeeKrw = roundKrw(price * ctx.salesFeeRate);
  const totalFeeKrw = paymentFeeKrw + salesFeeKrw;

  let vatBaseKrw: number;
  let vatKrw: number;

  if (ctx.taxType === 'general') {
    // 매출세액(결제금액÷11) − 매입세액(공급가÷11) = 실납부 부가세
    vatBaseKrw = Math.max(0, totalPaymentKrw - ctx.supplyTotalKrw);
    vatKrw = roundKrw(vatBaseKrw / GENERAL_VAT_DIVISOR);
  } else {
    // 간이과세자: 공급대가 × 부가가치율 15% × 10% (매입세액 공제 없음)
    vatBaseKrw = totalPaymentKrw;
    vatKrw = roundKrw(vatBaseKrw * SIMPLIFIED_VAT_RATE);
  }

  const netProfitKrw = totalPaymentKrw - ctx.supplyTotalKrw - totalFeeKrw - vatKrw;
  const netMarginPercent = totalPaymentKrw > 0 ? (netProfitKrw / totalPaymentKrw) * 100 : 0;

  // 반품 1건이 나면: 매출·마진이 사라지고(공급가는 공급사로 회수),
  // 공급사 출고 배송비와 반품 배송비(당사 부담분)는 그대로 남습니다.
  const perReturnLossKrw = ctx.returnRoundTripShippingKrw + ctx.supplierShippingKrw;

  // 기대값 = (1−반품률) × 정상 순익 − 반품률 × 반품 손실
  const returnRiskCostKrw = roundKrw(ctx.returnRate * (netProfitKrw + perReturnLossKrw));
  const adjustedProfitKrw = netProfitKrw - returnRiskCostKrw;
  const adjustedMarginPercent = totalPaymentKrw > 0 ? (adjustedProfitKrw / totalPaymentKrw) * 100 : 0;
  const roiPercent = ctx.supplyTotalKrw > 0 ? (adjustedProfitKrw / ctx.supplyTotalKrw) * 100 : 0;

  return {
    sellingPriceKrw: price,
    customerShippingKrw: ctx.customerShippingKrw,
    totalPaymentKrw,
    supplyTotalKrw: ctx.supplyTotalKrw,
    paymentFeeKrw,
    salesFeeKrw,
    totalFeeKrw,
    totalFeePercent: totalPaymentKrw > 0 ? (totalFeeKrw / totalPaymentKrw) * 100 : 0,
    vatBaseKrw,
    vatKrw,
    netProfitKrw,
    netMarginPercent,
    perReturnLossKrw,
    returnRiskCostKrw,
    adjustedProfitKrw,
    adjustedMarginPercent,
    roiPercent,
  };
}

/** 단조 증가 함수에서 목표값을 만족하는 최소 x를 이분 탐색으로 구합니다. */
function solveMinPrice(fn: (price: number) => number, target: number): number {
  const HI = 50_000_000;
  if (fn(0) >= target) return 0;
  if (fn(HI) < target) return Number.POSITIVE_INFINITY;
  let lo = 0;
  let hi = HI;
  for (let i = 0; i < 80; i += 1) {
    const mid = (lo + hi) / 2;
    if (fn(mid) < target) lo = mid;
    else hi = mid;
  }
  return hi;
}

function healthOf(marginPercent: number): Pick<ConsignmentResult, 'healthStatus' | 'healthLabel'> {
  if (marginPercent <= 0) return { healthStatus: 'loss', healthLabel: '적자 구간' };
  if (marginPercent < 10) return { healthStatus: 'caution', healthLabel: '저마진 주의' };
  if (marginPercent < 18) return { healthStatus: 'profit', healthLabel: '보통 마진' };
  return { healthStatus: 'profit', healthLabel: '안정 마진' };
}

function emptyResult(ctx: CostContext, errorMessage: string): ConsignmentResult {
  const base = evaluateAt(ctx, 0);
  return {
    isValid: false,
    errorMessage,
    sellingPriceKrw: 0,
    customerShippingKrw: ctx.customerShippingKrw,
    totalPaymentKrw: 0,
    supplyTotalKrw: ctx.supplyTotalKrw,
    paymentFeeKrw: 0,
    salesFeeKrw: 0,
    totalFeeKrw: 0,
    totalFeePercent: 0,
    vatBaseKrw: 0,
    vatKrw: 0,
    netProfitKrw: 0,
    netMarginPercent: 0,
    returnRatePercent: ctx.returnRate * 100,
    perReturnLossKrw: base.perReturnLossKrw,
    returnRiskCostKrw: 0,
    adjustedProfitKrw: 0,
    adjustedMarginPercent: 0,
    roiPercent: 0,
    breakEvenPriceKrw: 0,
    maxMarginPercent: 0,
    healthStatus: 'loss',
    healthLabel: '계산 불가',
  };
}

/**
 * 국내 위탁 판매의 실질 순이익·마진율을 계산합니다.
 * 목표 마진 모드에서는 반품 리스크까지 반영한 마진이 목표치가 되는 판매가를 역산합니다.
 */
export function calculateConsignment(inputs: ConsignmentInputs): ConsignmentResult {
  const ctx = buildContext(inputs);

  const breakEvenRaw = solveMinPrice(
    (price) => evaluateAt(ctx, price).adjustedProfitKrw,
    0
  );
  const breakEvenPriceKrw = Number.isFinite(breakEvenRaw)
    ? applyPriceRounding(breakEvenRaw, inputs.roundingUnit)
    : 0;

  const marginAt = (price: number) => evaluateAt(ctx, price).adjustedMarginPercent;
  // 5천만 원까지 가격을 올렸을 때의 마진을 실질 상한으로 봅니다.
  const maxMarginPercent = marginAt(50_000_000);

  let sellingPriceKrw: number;

  if (inputs.calcMode === 'targetMargin') {
    const target = safeNonNegative(inputs.targetMarginPercent);
    if (ctx.supplyTotalKrw <= 0) {
      return emptyResult(ctx, '공급가(도매가)를 입력하면 목표 마진 기준 판매가를 계산할 수 있습니다.');
    }
    if (target >= maxMarginPercent) {
      return emptyResult(
        ctx,
        `현재 수수료·세율·반품률 조건에서는 목표 마진 ${target.toFixed(1)}%를 만들 수 없습니다. 반품 리스크까지 반영한 최대 마진은 약 ${Math.max(
          0,
          maxMarginPercent
        ).toFixed(1)}%입니다.`
      );
    }
    const solved = solveMinPrice(marginAt, target);
    if (!Number.isFinite(solved)) {
      return emptyResult(ctx, '목표 마진을 만족하는 판매가를 찾지 못했습니다. 조건을 다시 확인해주세요.');
    }
    sellingPriceKrw = applyPriceRounding(solved, inputs.roundingUnit);
  } else {
    sellingPriceKrw = roundKrw(safeNonNegative(inputs.sellingPriceKrw));
    if (sellingPriceKrw <= 0) {
      return emptyResult(ctx, '판매가를 1원 이상 입력해주세요.');
    }
  }

  const evalResult = evaluateAt(ctx, sellingPriceKrw);
  const health = healthOf(evalResult.adjustedMarginPercent);

  return {
    isValid: true,
    sellingPriceKrw: evalResult.sellingPriceKrw,
    customerShippingKrw: evalResult.customerShippingKrw,
    totalPaymentKrw: evalResult.totalPaymentKrw,
    supplyTotalKrw: evalResult.supplyTotalKrw,
    paymentFeeKrw: evalResult.paymentFeeKrw,
    salesFeeKrw: evalResult.salesFeeKrw,
    totalFeeKrw: evalResult.totalFeeKrw,
    totalFeePercent: evalResult.totalFeePercent,
    vatBaseKrw: evalResult.vatBaseKrw,
    vatKrw: evalResult.vatKrw,
    netProfitKrw: evalResult.netProfitKrw,
    netMarginPercent: evalResult.netMarginPercent,
    returnRatePercent: ctx.returnRate * 100,
    perReturnLossKrw: evalResult.perReturnLossKrw,
    returnRiskCostKrw: evalResult.returnRiskCostKrw,
    adjustedProfitKrw: evalResult.adjustedProfitKrw,
    adjustedMarginPercent: evalResult.adjustedMarginPercent,
    roiPercent: evalResult.roiPercent,
    breakEvenPriceKrw,
    maxMarginPercent,
    healthStatus: health.healthStatus,
    healthLabel: health.healthLabel,
  };
}

export function generateConsignmentSimulations(
  inputs: ConsignmentInputs
): ConsignmentSimulationRow[] {
  const tiers = [10, 15, 20, 25, 30, 35];
  const ctx = buildContext(inputs);
  const marginAt = (price: number) => evaluateAt(ctx, price).adjustedMarginPercent;

  return tiers.map((tier) => {
    const solved = solveMinPrice(marginAt, tier);
    if (!Number.isFinite(solved)) {
      return {
        marginTarget: tier,
        sellingPriceKrw: 0,
        totalFeeKrw: 0,
        vatKrw: 0,
        adjustedProfitKrw: 0,
        adjustedMarginPercent: 0,
      };
    }
    const price = applyPriceRounding(solved, inputs.roundingUnit);
    const row = evaluateAt(ctx, price);
    return {
      marginTarget: tier,
      sellingPriceKrw: row.sellingPriceKrw,
      totalFeeKrw: row.totalFeeKrw,
      vatKrw: row.vatKrw,
      adjustedProfitKrw: row.adjustedProfitKrw,
      adjustedMarginPercent: row.adjustedMarginPercent,
    };
  });
}

/** 반품률을 "판매 N건당 1건" 문장으로 바꿔 보여줄 때 사용합니다. */
export function describeReturnCycle(returnRatePercent: number): string {
  if (returnRatePercent <= 0) return '반품 없음 가정';
  const cycle = Math.round(100 / returnRatePercent);
  return `판매 ${cycle}건당 1건 반품`;
}

export function formatRoundingLabel(unit: RoundingUnit): string {
  if (unit === '900') return '900원 끝자리';
  if (unit === '100') return '100원 단위';
  return '10원 단위';
}
