import type {
  MarginInputs,
  MarginResult,
  RoundingUnit,
  SimulationRow,
} from '../types';

export const DEFAULT_MARGIN_INPUTS: MarginInputs = {
  productName: '초경량 접이식 알루미늄 캠핑 테이블 60cm 수납가방 포함',
  platform: 'taobao',
  costCny: 48,
  chinaShippingCny: 0,
  exchangeRate: 195,
  cardFeePercent: 3.0,
  intlShippingKrw: 7500,
  agencyFeeKrw: 1500,
  extraCostKrw: 0,
  customerShippingKrw: 0,
  naverFeePercent: 5.8,
  taxType: 'simplified',
  calcMode: 'targetMargin',
  targetMarginPercent: 25,
  directPriceKrw: 29900,
  roundingUnit: '900',
};

export interface SamplePreset {
  id: string;
  label: string;
  category: string;
  features: string;
  inputs: Partial<MarginInputs>;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'camping-table',
    label: '초경량 캠핑 테이블',
    category: '캠핑/레저',
    features: '무게 920g 초경량 알루미늄 합금, 10초 원터치 폴딩, 전용 파우치 증정, 백패킹·차박 추천',
    inputs: {
      productName: '초경량 접이식 알루미늄 캠핑 테이블 60cm 수납가방 포함',
      platform: 'taobao',
      costCny: 48,
      chinaShippingCny: 0,
      exchangeRate: 195,
      cardFeePercent: 3.0,
      intlShippingKrw: 7500,
      agencyFeeKrw: 1500,
      extraCostKrw: 0,
      customerShippingKrw: 0,
      naverFeePercent: 5.8,
      targetMarginPercent: 25,
    },
  },
  {
    id: 'ceramic-tea',
    label: '세라믹 찻잔 세트',
    category: '생활/주방',
    features: '무광 매트 유약 마감, 250ml 적정 용량, 홈카페·집들이 선물용 패키지, 전자레인지·식기세척기 사용 가능',
    inputs: {
      productName: '북유럽 무광 세라믹 찻잔 소서 세트 2인 홈카페 머그컵',
      platform: 'pinduoduo',
      costCny: 36,
      chinaShippingCny: 0,
      exchangeRate: 195,
      cardFeePercent: 3.0,
      intlShippingKrw: 8200,
      agencyFeeKrw: 2000,
      extraCostKrw: 500,
      customerShippingKrw: 0,
      naverFeePercent: 5.8,
      targetMarginPercent: 30,
    },
  },
  {
    id: 'magsafe-stand',
    label: '접이식 맥세이프 거치대',
    category: '디지털/가전',
    features: '강력 네오디뮴 자석, 360도 각도 조절, 알루미늄 바디 발열 분산, 출장·카페 휴대용 초슬림 디자인',
    inputs: {
      productName: '알루미늄 접이식 맥세이프 스마트폰 탁상 거치대 휴대용',
      platform: 'taobao',
      costCny: 29,
      chinaShippingCny: 5,
      exchangeRate: 195,
      cardFeePercent: 3.0,
      intlShippingKrw: 5900,
      agencyFeeKrw: 1000,
      extraCostKrw: 0,
      customerShippingKrw: 0,
      naverFeePercent: 5.8,
      targetMarginPercent: 28,
    },
  },
];

// Customs duty threshold warning (~USD 150 equivalent in KRW)
const CUSTOMS_WARNING_THRESHOLD_KRW = 205000;

export function applyPriceRounding(rawPrice: number, unit: RoundingUnit): number {
  const safe = Math.max(0, rawPrice);
  if (unit === 'exact') {
    return Math.ceil(safe / 10) * 10;
  }
  if (unit === '100') {
    return Math.ceil(safe / 100) * 100;
  }
  // '900': psychological pricing ending in 900 KRW (e.g., 28,900)
  if (safe <= 900) return 900;
  const thousands = Math.floor(safe / 1000);
  const candidate = thousands * 1000 + 900;
  return candidate >= safe ? candidate : (thousands + 1) * 1000 + 900;
}

function safeNonNegative(n: number): number {
  return Number.isFinite(n) ? Math.max(0, n) : 0;
}

/**
 * Computes exact Naver SmartStore overseas purchasing agency profit & pricing.
 *
 * Tax Basis (해외구매대행 소명 기준 - 순수수료 매출 과세):
 * - Total Customer Payment R = SellingPrice + CustomerShipping
 * - Total Overseas Disbursement C = SourcingCostKRW + IntlShipping + AgencyFee + ExtraCost
 * - Naver SmartStore Fee F = R * (naverFeePercent / 100)
 * - 일반과세자 (General):
 *     VAT = max(0, (R - C - F) / 11)  (매출세액 (R-C)/11 - 네이버 수수료 매입세액 F/11)
 *     NetProfit = R - C - F - VAT
 * - 간이과세자 (Simplified, 소매업/구매대행 부가가치율 15% × 10% = 1.5%):
 *     VAT = max(0, (R - C) * 0.015)
 *     NetProfit = R - C - F - VAT
 */
export function calculateMargin(inputs: MarginInputs): MarginResult {
  const costCny = safeNonNegative(inputs.costCny);
  const chinaShippingCny = safeNonNegative(inputs.chinaShippingCny);
  const exchangeRate = safeNonNegative(inputs.exchangeRate);
  const cardFeeRate = safeNonNegative(inputs.cardFeePercent) / 100;
  const intlShippingKrw = safeNonNegative(inputs.intlShippingKrw);
  const agencyFeeKrw = safeNonNegative(inputs.agencyFeeKrw);
  const extraCostKrw = safeNonNegative(inputs.extraCostKrw);
  const customerShippingKrw = safeNonNegative(inputs.customerShippingKrw);
  const naverFeeRate = safeNonNegative(inputs.naverFeePercent) / 100;
  const targetMarginRate = safeNonNegative(inputs.targetMarginPercent) / 100;

  const productCostKrw = Math.round(costCny * exchangeRate);
  const chinaShippingKrw = Math.round(chinaShippingCny * exchangeRate);
  const cardFeeKrw = Math.round((productCostKrw + chinaShippingKrw) * cardFeeRate);
  const totalSourcingCostKrw = productCostKrw + chinaShippingKrw + cardFeeKrw;
  const totalLogisticsCostKrw = Math.round(intlShippingKrw + agencyFeeKrw + extraCostKrw);
  const totalOverseasCostKrw = totalSourcingCostKrw + totalLogisticsCostKrw;

  const isCustomsWarning = productCostKrw + chinaShippingKrw >= CUSTOMS_WARNING_THRESHOLD_KRW;

  // Break-even Total Payment (Net Profit = 0)
  // For both general & simplified (when R - C - F = 0 => R = C / (1 - f) for general;
  // for simplified R(1 - f - 0.015) = 0.985 C => R = 0.985 C / (0.985 - f))
  const bepDenom =
    inputs.taxType === 'general' ? 1 - naverFeeRate : 0.985 - naverFeeRate;
  const breakEvenTotalPayment =
    bepDenom > 0
      ? inputs.taxType === 'general'
        ? totalOverseasCostKrw / bepDenom
        : (0.985 * totalOverseasCostKrw) / bepDenom
      : 0;
  const breakEvenPriceKrw = Math.max(0, Math.ceil(breakEvenTotalPayment - customerShippingKrw));

  let unroundedPriceKrw = 0;
  let recommendedPriceKrw = 0;

  if (inputs.calcMode === 'targetMargin') {
    const maxPossibleMargin =
      inputs.taxType === 'general'
        ? ((1 - naverFeeRate) / 1.1) * 100
        : (0.985 - naverFeeRate) * 100;

    if (naverFeeRate >= 0.95) {
      return invalidResult(
        '스마트스토어 수수료율이 너무 높습니다. (95% 미만으로 입력하세요)',
        productCostKrw,
        chinaShippingKrw,
        cardFeeKrw,
        totalSourcingCostKrw,
        totalLogisticsCostKrw,
        totalOverseasCostKrw,
        breakEvenPriceKrw,
        isCustomsWarning
      );
    }

    const denominator =
      inputs.taxType === 'general'
        ? 1 - naverFeeRate - 1.1 * targetMarginRate
        : 0.985 - naverFeeRate - targetMarginRate;

    if (denominator <= 0.0001) {
      return invalidResult(
        `현재 수수료·세율 조건에서 설정 가능한 최대 마진율은 ${Math.max(0, Math.floor(maxPossibleMargin - 1))}% 미만입니다.`,
        productCostKrw,
        chinaShippingKrw,
        cardFeeKrw,
        totalSourcingCostKrw,
        totalLogisticsCostKrw,
        totalOverseasCostKrw,
        breakEvenPriceKrw,
        isCustomsWarning
      );
    }

    const requiredTotalPayment =
      inputs.taxType === 'general'
        ? totalOverseasCostKrw / denominator
        : (0.985 * totalOverseasCostKrw) / denominator;

    unroundedPriceKrw = Math.max(0, requiredTotalPayment - customerShippingKrw);
    recommendedPriceKrw =
      totalOverseasCostKrw === 0
        ? 0
        : applyPriceRounding(unroundedPriceKrw, inputs.roundingUnit);
  } else {
    recommendedPriceKrw = Math.round(safeNonNegative(inputs.directPriceKrw));
    unroundedPriceKrw = recommendedPriceKrw;
  }

  const totalCustomerPaymentKrw = recommendedPriceKrw + customerShippingKrw;
  const naverFeeKrw = Math.round(totalCustomerPaymentKrw * naverFeeRate);

  const agencyCommissionGross = Math.max(0, totalCustomerPaymentKrw - totalOverseasCostKrw);
  let vatBaseKrw = agencyCommissionGross;
  let vatKrw = 0;

  if (inputs.taxType === 'general') {
    const preTaxProfit = totalCustomerPaymentKrw - totalOverseasCostKrw - naverFeeKrw;
    vatBaseKrw = Math.max(0, preTaxProfit);
    vatKrw = Math.round(vatBaseKrw / 11);
  } else {
    vatBaseKrw = agencyCommissionGross;
    vatKrw = Math.round(vatBaseKrw * 0.015);
  }

  const netProfitKrw =
    totalCustomerPaymentKrw - totalOverseasCostKrw - naverFeeKrw - vatKrw;

  const actualMarginPercent =
    totalCustomerPaymentKrw > 0 ? (netProfitKrw / totalCustomerPaymentKrw) * 100 : 0;

  const roiPercent =
    totalOverseasCostKrw > 0 ? (netProfitKrw / totalOverseasCostKrw) * 100 : 0;

  let healthStatus: 'profit' | 'caution' | 'loss' = 'profit';
  let healthLabel = '안정 마진';

  if (netProfitKrw <= 0) {
    healthStatus = 'loss';
    healthLabel = '적자 구간';
  } else if (actualMarginPercent < 15) {
    healthStatus = 'caution';
    healthLabel = '저마진 주의';
  } else if (actualMarginPercent >= 30) {
    healthStatus = 'profit';
    healthLabel = '고마진 우수';
  }

  return {
    isValid: true,
    productCostKrw,
    chinaShippingKrw,
    cardFeeKrw,
    totalSourcingCostKrw,
    totalLogisticsCostKrw,
    totalOverseasCostKrw,
    recommendedPriceKrw,
    unroundedPriceKrw: Math.round(unroundedPriceKrw),
    totalCustomerPaymentKrw,
    naverFeeKrw,
    vatBaseKrw,
    vatKrw,
    netProfitKrw,
    actualMarginPercent,
    roiPercent,
    breakEvenPriceKrw,
    isCustomsWarning,
    healthStatus,
    healthLabel,
  };
}

function invalidResult(
  errorMessage: string,
  productCostKrw: number,
  chinaShippingKrw: number,
  cardFeeKrw: number,
  totalSourcingCostKrw: number,
  totalLogisticsCostKrw: number,
  totalOverseasCostKrw: number,
  breakEvenPriceKrw: number,
  isCustomsWarning: boolean
): MarginResult {
  return {
    isValid: false,
    errorMessage,
    productCostKrw,
    chinaShippingKrw,
    cardFeeKrw,
    totalSourcingCostKrw,
    totalLogisticsCostKrw,
    totalOverseasCostKrw,
    recommendedPriceKrw: 0,
    unroundedPriceKrw: 0,
    totalCustomerPaymentKrw: 0,
    naverFeeKrw: 0,
    vatBaseKrw: 0,
    vatKrw: 0,
    netProfitKrw: 0,
    actualMarginPercent: 0,
    roiPercent: 0,
    breakEvenPriceKrw,
    isCustomsWarning,
    healthStatus: 'loss',
    healthLabel: '계산 불가',
  };
}

export function generateSimulations(inputs: MarginInputs): SimulationRow[] {
  const tiers = [15, 20, 25, 30, 35, 40];
  return tiers.map((tier) => {
    const sim = calculateMargin({
      ...inputs,
      calcMode: 'targetMargin',
      targetMarginPercent: tier,
    });
    return {
      marginTarget: tier,
      recommendedPriceKrw: sim.recommendedPriceKrw,
      naverFeeKrw: sim.naverFeeKrw,
      vatKrw: sim.vatKrw,
      netProfitKrw: sim.netProfitKrw,
      actualMarginPercent: sim.actualMarginPercent,
      roiPercent: sim.roiPercent,
    };
  });
}

export function formatKRW(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toLocaleString('ko-KR')}원`;
}

export function formatCNY(amount: number): string {
  return `¥${amount.toLocaleString('ko-KR', { maximumFractionDigits: 2 })}`;
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits)}%`;
}
