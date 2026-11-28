import {
  ArrowUpRight,
  FileText,
  Info,
  Layers,
  Package,
  Printer,
  Scale,
  ShoppingBag,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  AFFILIATE_CONFIG,
  resolveAffiliateUrl,
  type AffiliateProduct,
} from '../config/monetization';

/**
 * 초보 셀러 필수 준비물 · 추천 도구 섹션
 * ------------------------------------------------------------
 * 쿠팡 파트너스 수익 자리입니다. 상품 목록·링크·고지 문구는 모두
 * `src/config/monetization.ts` 한 곳에서 관리합니다.
 */

const PRODUCT_ICONS: Record<string, LucideIcon> = {
  'thermal-label-printer': Printer,
  'thermal-label-paper': FileText,
  'opp-bags': ShoppingBag,
  'tape-dispenser': Package,
  'digital-scale': Scale,
  'air-cushion': Layers,
};

function AffiliateCard({ product }: { product: AffiliateProduct }) {
  const Icon = PRODUCT_ICONS[product.id] ?? Package;
  const href = resolveAffiliateUrl(product);

  return (
    <article className="flex flex-col p-5 bg-white border border-slate-200 rounded-xl transition-colors hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 shrink-0">
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
        {product.tag && (
          <span className="px-2 py-0.5 text-[10px] font-semibold text-slate-600 bg-slate-100 rounded-full whitespace-nowrap">
            {product.tag}
          </span>
        )}
      </div>

      <h3 className="mt-3 text-sm font-semibold text-slate-950">{product.name}</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{product.reason}</p>

      <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
        <span className="font-semibold text-slate-600">고르는 기준</span> · {product.specHint}
      </p>

      <a
        href={href}
        target="_blank"
        rel="sponsored noopener noreferrer"
        className="mt-4 inline-flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
      >
        쿠팡에서 보기
        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
      </a>
    </article>
  );
}

export function AffiliateToolsSection() {
  if (!AFFILIATE_CONFIG.enabled) return null;

  return (
    <section aria-labelledby="seller-tools-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="seller-tools-heading"
            className="text-base font-bold tracking-tight text-slate-950"
          >
            초보 셀러 필수 준비물
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            구매대행 포장·출고에 실제로 쓰는 도구만 골랐습니다. 마진 계산 후 바로 준비할 수 있게
            정리했습니다.
          </p>
        </div>
        <p className="text-[11px] text-slate-400 whitespace-nowrap">
          판매처 · {AFFILIATE_CONFIG.providerLabel}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {AFFILIATE_CONFIG.products.map((product) => (
          <AffiliateCard key={product.id} product={product} />
        ))}
      </div>

      <div className="space-y-1.5 px-1">
        <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
          <Info className="w-3 h-3 mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>
            포장 소모품비는 마진 계산기의 <span className="font-semibold">기타 비용(KRW)</span>에
            넣으면 상품별 순수익이 더 정확해집니다. 가격·재고·배송 조건은 쿠팡 판매 페이지에서
            확인하세요.
          </span>
        </p>
        <p className="text-[11px] leading-relaxed text-slate-400">
          {AFFILIATE_CONFIG.disclosure}
        </p>
      </div>
    </section>
  );
}
