export type SourcingPlatform = 'taobao' | 'pinduoduo';
export type TaxType = 'simplified' | 'general';
export type CalcMode = 'targetMargin' | 'directPrice';
export type RoundingUnit = 'exact' | '100' | '900';
export type CopyTone = 'trust' | 'lifestyle' | 'value';
export type WorkspaceTab = 'workbench' | 'calculator' | 'consignment' | 'ai' | 'saved';

export interface MarginInputs {
  productName: string;
  platform: SourcingPlatform;
  costCny: number;
  chinaShippingCny: number;
  exchangeRate: number;
  cardFeePercent: number;
  intlShippingKrw: number;
  agencyFeeKrw: number;
  extraCostKrw: number;
  customerShippingKrw: number;
  naverFeePercent: number;
  taxType: TaxType;
  calcMode: CalcMode;
  targetMarginPercent: number;
  directPriceKrw: number;
  roundingUnit: RoundingUnit;
}

export interface MarginResult {
  isValid: boolean;
  errorMessage?: string;
  productCostKrw: number;
  chinaShippingKrw: number;
  cardFeeKrw: number;
  totalSourcingCostKrw: number;
  totalLogisticsCostKrw: number;
  totalOverseasCostKrw: number;
  recommendedPriceKrw: number;
  unroundedPriceKrw: number;
  totalCustomerPaymentKrw: number;
  naverFeeKrw: number;
  vatBaseKrw: number;
  vatKrw: number;
  netProfitKrw: number;
  actualMarginPercent: number;
  roiPercent: number;
  breakEvenPriceKrw: number;
  isCustomsWarning: boolean;
  healthStatus: 'profit' | 'caution' | 'loss';
  healthLabel: string;
}

export interface SimulationRow {
  marginTarget: number;
  recommendedPriceKrw: number;
  naverFeeKrw: number;
  vatKrw: number;
  netProfitKrw: number;
  actualMarginPercent: number;
  roiPercent: number;
}

export interface CopyGenerationInput {
  productQuery: string;
  category: string;
  features: string;
  tone: CopyTone;
  platform: SourcingPlatform;
  recommendedPriceKrw: number;
}

export interface SellingPoint {
  title: string;
  description: string;
}

export type CopySource = 'ai' | 'template';

export interface GeneratedCopy {
  recommendedTitles: string[];
  hookHeadline: string;
  hookSubcopy: string;
  sellingPoints: SellingPoint[];
  shippingNotice: string;
  seoTags: string[];
  /** 'ai' = Gemini 생성, 'template' = 키 없이 만든 SEO 기본 템플릿 */
  source?: CopySource;
}

/* ------------------------------------------------------------------ */
/* 국내 위탁판매(오너클랜 등) 계산 모델                                   */
/* ------------------------------------------------------------------ */

export type ConsignmentCalcMode = 'directPrice' | 'targetMargin';

/**
 * 국내 위탁 판매 조건.
 * 해외구매대행 모델(위안화 원가·배대지·관부가세)과 달리 공급가가 원화이고,
 * 매출 전액이 과세 대상이며, 반품 배송비 리스크가 실질 마진에 직접 영향을 줍니다.
 */
export interface ConsignmentInputs {
  productName: string;
  /** 공급처 이름 (예: 오너클랜) */
  supplierLabel: string;
  /** 공급사 상품코드 (예: W5DD16E) */
  supplierCode: string;
  /** 공급가(도매가) — 부가세 포함 금액 */
  supplyPriceKrw: number;
  /** 공급사 배송비 — 위탁 출고 시 건당 부과 */
  supplierShippingKrw: number;
  /** 포장·라벨 등 기타 원가 */
  extraCostKrw: number;
  calcMode: ConsignmentCalcMode;
  /** 직접 입력 판매가 */
  sellingPriceKrw: number;
  /** 무료배송 여부 (true면 고객 배송비 0원) */
  freeShipping: boolean;
  /** 고객 부담 배송비 (freeShipping=false일 때만 적용) */
  customerShippingKrw: number;
  /** 네이버페이 주문관리(결제) 수수료 % — VAT 포함 요율 */
  paymentFeePercent: number;
  /** 스마트스토어 판매수수료 % — 상품금액에만 부과, VAT 포함 요율 */
  salesFeePercent: number;
  taxType: TaxType;
  /** 예상 반품률 % */
  returnRatePercent: number;
  /** 반품 1건당 당사 부담 배송비(왕복) */
  returnRoundTripShippingKrw: number;
  targetMarginPercent: number;
  roundingUnit: RoundingUnit;
}

export interface ConsignmentResult {
  isValid: boolean;
  errorMessage?: string;
  sellingPriceKrw: number;
  customerShippingKrw: number;
  /** 고객 총 결제금액 (판매가 + 고객배송비) */
  totalPaymentKrw: number;
  /** 매입 총액 (공급가 + 공급사 배송비 + 기타) */
  supplyTotalKrw: number;
  paymentFeeKrw: number;
  salesFeeKrw: number;
  totalFeeKrw: number;
  /** 매출 대비 실효 수수료율 % */
  totalFeePercent: number;
  vatBaseKrw: number;
  vatKrw: number;
  /** 반품 반영 전 순수익 */
  netProfitKrw: number;
  netMarginPercent: number;
  returnRatePercent: number;
  /** 반품 1건당 손실액 */
  perReturnLossKrw: number;
  /** 주문 1건당 기대 반품 차감액 */
  returnRiskCostKrw: number;
  /** 반품 리스크를 반영한 실질 순수익 */
  adjustedProfitKrw: number;
  adjustedMarginPercent: number;
  roiPercent: number;
  breakEvenPriceKrw: number;
  maxMarginPercent: number;
  healthStatus: 'profit' | 'caution' | 'loss';
  healthLabel: string;
}

export interface ConsignmentSimulationRow {
  marginTarget: number;
  sellingPriceKrw: number;
  totalFeeKrw: number;
  vatKrw: number;
  adjustedProfitKrw: number;
  adjustedMarginPercent: number;
}

export type SavedItemKind = 'overseas' | 'consignment';

export interface SavedOverseasItem {
  /** 예전에 저장된 항목에는 kind가 없으므로 undefined를 해외구매대행으로 해석합니다. */
  kind?: 'overseas';
  id: string;
  savedAt: string;
  inputs: MarginInputs;
  result: MarginResult;
  generatedCopy: GeneratedCopy | null;
}

export interface SavedConsignmentItem {
  kind: 'consignment';
  id: string;
  savedAt: string;
  inputs: ConsignmentInputs;
  result: ConsignmentResult;
  generatedCopy: GeneratedCopy | null;
}

export type SavedProductItem = SavedOverseasItem | SavedConsignmentItem;
