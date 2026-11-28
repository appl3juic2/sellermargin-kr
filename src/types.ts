export type SourcingPlatform = 'taobao' | 'pinduoduo';
export type TaxType = 'simplified' | 'general';
export type CalcMode = 'targetMargin' | 'directPrice';
export type RoundingUnit = 'exact' | '100' | '900';
export type CopyTone = 'trust' | 'lifestyle' | 'value';
export type WorkspaceTab = 'workbench' | 'calculator' | 'ai' | 'saved';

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

export interface SavedProductItem {
  id: string;
  savedAt: string;
  inputs: MarginInputs;
  result: MarginResult;
  generatedCopy: GeneratedCopy | null;
}
