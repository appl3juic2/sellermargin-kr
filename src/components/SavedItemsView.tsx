import React, { useMemo, useState } from 'react';
import { Download, FolderOpen, Search, Trash2 } from 'lucide-react';
import type { SavedProductItem } from '../types';
import { formatCNY, formatKRW, formatPercent } from '../utils/marginCalculator';

interface SavedItemsViewProps {
  items: SavedProductItem[];
  onLoadItem: (item: SavedProductItem) => void;
  onDeleteItem: (id: string) => void;
  onGoToWorkbench: () => void;
}

type SourceFilter = 'all' | 'taobao' | 'pinduoduo' | 'consignment';

/** 해외구매대행 · 국내 위탁 두 모델을 같은 표에서 비교할 수 있게 정리합니다. */
function itemSourceLabel(item: SavedProductItem): string {
  if (item.kind === 'consignment') {
    const supplier = item.inputs.supplierLabel || '국내 위탁';
    return item.inputs.supplierCode ? `${supplier} ${item.inputs.supplierCode}` : supplier;
  }
  return item.inputs.platform === 'taobao' ? '타오바오' : '핀둬둬';
}

function itemKindLabel(item: SavedProductItem): string {
  return item.kind === 'consignment' ? '국내 위탁' : '해외구매대행';
}

function itemTaxLabel(item: SavedProductItem): string {
  return item.inputs.taxType === 'simplified' ? '간이과세' : '일반과세';
}

function itemCostText(item: SavedProductItem): string {
  return item.kind === 'consignment'
    ? formatKRW(item.inputs.supplyPriceKrw)
    : formatCNY(item.inputs.costCny);
}

function itemTotalCostKrw(item: SavedProductItem): number {
  return item.kind === 'consignment'
    ? item.result.supplyTotalKrw
    : item.result.totalOverseasCostKrw;
}

function itemPriceKrw(item: SavedProductItem): number {
  return item.kind === 'consignment'
    ? item.result.sellingPriceKrw
    : item.result.recommendedPriceKrw;
}

function itemProfitKrw(item: SavedProductItem): number {
  return item.kind === 'consignment' ? item.result.adjustedProfitKrw : item.result.netProfitKrw;
}

function itemMarginPercent(item: SavedProductItem): number {
  return item.kind === 'consignment'
    ? item.result.adjustedMarginPercent
    : item.result.actualMarginPercent;
}

function itemReturnRate(item: SavedProductItem): number | null {
  return item.kind === 'consignment' ? item.result.returnRatePercent : null;
}

function itemMonthlyNote(item: SavedProductItem): string {
  return item.kind === 'consignment'
    ? `${item.inputs.supplierLabel || '국내 위탁'} · 반품 ${formatPercent(
        item.result.returnRatePercent,
        0
      )} · ${new Date(item.savedAt).toLocaleDateString('ko-KR')}`
    : `${item.inputs.platform === 'taobao' ? '타오바오' : '핀둬둬'} · ${
        item.inputs.taxType === 'simplified' ? '간이과세' : '일반과세'
      } · ${new Date(item.savedAt).toLocaleDateString('ko-KR')}`;
}

export function SavedItemsView({
  items,
  onLoadItem,
  onDeleteItem,
  onGoToWorkbench,
}: SavedItemsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSource = (() => {
        if (sourceFilter === 'all') return true;
        if (sourceFilter === 'consignment') return item.kind === 'consignment';
        return item.kind !== 'consignment' && item.inputs.platform === sourceFilter;
      })();
      const matchesQuery =
        !q ||
        item.inputs.productName.toLowerCase().includes(q) ||
        itemSourceLabel(item).toLowerCase().includes(q) ||
        (item.generatedCopy?.seoTags.some((t) => t.toLowerCase().includes(q)) ?? false);
      return matchesSource && matchesQuery;
    });
  }, [items, searchQuery, sourceFilter]);

  const handleExportCsv = () => {
    if (filteredItems.length === 0) return;

    const headers = [
      '구분',
      '저장일시',
      '상품명',
      '소싱/공급처',
      '과세유형',
      '위안화원가(CNY)',
      '적용환율',
      '매입원가(KRW)',
      '총원가(KRW)',
      '판매가(KRW)',
      '스토어수수료(KRW)',
      '예상부가세(KRW)',
      '예상순수익(KRW)',
      '실질마진율(%)',
      '반품률(%)',
      '추천상품명1',
      '추천검색태그10개',
    ];

    const escapeCell = (v: string | number) => {
      const s = String(v).replace(/"/g, '""');
      return `"${s}"`;
    };

    const rows = filteredItems.map((item) => [
      itemKindLabel(item),
      new Date(item.savedAt).toLocaleString('ko-KR'),
      item.inputs.productName || '미입력 상품',
      itemSourceLabel(item),
      item.inputs.taxType === 'simplified' ? '간이과세자' : '일반과세자',
      item.kind === 'consignment' ? '' : item.inputs.costCny,
      item.kind === 'consignment' ? '' : item.inputs.exchangeRate,
      item.kind === 'consignment'
        ? item.inputs.supplyPriceKrw
        : Math.round(item.result.totalSourcingCostKrw),
      itemTotalCostKrw(item),
      itemPriceKrw(item),
      item.kind === 'consignment' ? item.result.totalFeeKrw : item.result.naverFeeKrw,
      item.result.vatKrw,
      Math.round(itemProfitKrw(item)),
      itemMarginPercent(item).toFixed(1),
      itemReturnRate(item) ?? '',
      item.generatedCopy?.recommendedTitles[0] ?? '',
      item.generatedCopy?.seoTags.join(', ') ?? '',
    ]);

    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join(
        '\n'
      );

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `셀러마진_소싱목록_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="저장된 소싱 상품 목록"
      className="bg-white border border-slate-200 rounded-xl"
    >
      {/* Toolbar */}
      <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            저장된 소싱 상품 ({items.length}건)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            해외구매대행·국내 위탁 조건과 생성된 AI 카피·태그를 브라우저에 보관하고 엑셀(CSV)로
            내보냅니다
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="상품명 · 태그 · 공급처 검색"
              className="h-9 pl-8 pr-3 w-48 sm:w-56 text-xs text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
            />
          </div>

          <div className="flex items-center p-1 bg-slate-100 rounded-lg gap-1">
            {(
              [
                { value: 'all', label: '전체' },
                { value: 'taobao', label: '타오바오' },
                { value: 'pinduoduo', label: '핀둬둬' },
                { value: 'consignment', label: '국내 위탁' },
              ] as const
            ).map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => setSourceFilter(f.value)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sourceFilter === f.value
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={filteredItems.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            CSV 다운로드
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-16 px-6 text-center">
          <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 mx-auto mb-3">
            <FolderOpen className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">저장된 상품이 아직 없습니다</h3>
          <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
            마진 계산기(해외구매대행)나 국내 위탁 계산기에서 조건을 검토한 뒤 상단의 &ldquo;현재
            상품 저장&rdquo; 버튼을 누르면 이곳에 누적 정리됩니다.
          </p>
          <button
            type="button"
            onClick={onGoToWorkbench}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            워크벤치로 돌아가기
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-12 px-6 text-center text-xs text-slate-500">
          검색 조건에 일치하는 저장 상품이 없습니다.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="px-6 py-2.5 text-left font-medium">상품명 · 조건</th>
                <th className="px-4 py-2.5 text-right font-medium">원가 (위안화·공급가)</th>
                <th className="px-4 py-2.5 text-right font-medium">총 원가</th>
                <th className="px-4 py-2.5 text-right font-medium">판매가</th>
                <th className="px-4 py-2.5 text-right font-medium">순수익</th>
                <th className="px-4 py-2.5 text-right font-medium">마진율</th>
                <th className="px-4 py-2.5 text-left font-medium">AI 카피</th>
                <th className="px-6 py-2.5 text-right font-medium">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="px-6 py-3 max-w-xs">
                    <div className="font-medium text-slate-900 truncate">
                      {item.inputs.productName || '이름 없는 상품'}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap ${
                          item.kind === 'consignment'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {itemKindLabel(item)}
                      </span>
                      <span className="truncate">{itemMonthlyNote(item)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {itemCostText(item)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatKRW(itemTotalCostKrw(item))}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatKRW(itemPriceKrw(item))}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                      itemProfitKrw(item) <= 0 ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {itemProfitKrw(item) > 0 ? '+' : ''}
                    {formatKRW(itemProfitKrw(item))}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {formatPercent(itemMarginPercent(item))}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                    {item.generatedCopy
                      ? `태그 ${item.generatedCopy.seoTags.length}개 포함`
                      : '미생성'}
                  </td>
                  <td className="px-6 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onLoadItem(item)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors cursor-pointer"
                      >
                        불러오기
                      </button>
                      <button
                        type="button"
                        aria-label="저장 항목 삭제"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
