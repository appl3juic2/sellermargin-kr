/**
 * 수익화 설정 (단일 관리 지점)
 * ------------------------------------------------------------------
 * 광고·제휴 링크를 켜고 끄거나 ID만 바꾸고 싶을 때 이 파일만 수정하면 됩니다.
 * - 쿠팡 파트너스: 상품별 `link`에 파트너스 링크(deeplink)를 넣으면 그 링크가 우선 사용되고,
 *   비어 있으면 `keyword`로 쿠팡 검색 링크가 자동 생성됩니다.
 * - Google AdSense: 심사 통과 후 `enabled: true`, `client`(ca-pub-…)와 슬롯 ID를 채우면 켜집니다.
 * - Kakao AdFit: 심사 통과 후 `enabled: true`와 광고 단위 ID를 채우면 켜집니다.
 *   (AdSense와 AdFit이 모두 켜져 있으면 AdSense가 우선 표시됩니다.)
 * 설정이 비어 있으면 광고 영역은 화면에서 완전히 숨겨져 레이아웃에 빈 공간이 생기지 않습니다.
 */

/** 광고를 배치할 위치 키 */
export type AdPlacement = 'workbench-inline' | 'ai-inline' | 'saved-inline';

export interface AffiliateProduct {
  /** 안정적인 식별자 (React key) */
  id: string;
  name: string;
  /** 구매대행 셀러에게 왜 필요한지 한 줄 설명 */
  reason: string;
  /** 고를 때 확인할 기준 (스펙·호환) */
  specHint: string;
  /** 파트너스 링크가 없을 때 사용할 쿠팡 검색어 */
  keyword: string;
  /** 쿠팡 파트너스 deeplink. 비어 있으면 검색 링크로 대체됩니다. */
  link: string;
  /** 카드 상단 짧은 라벨 */
  tag: string;
}

export interface AffiliateConfig {
  /** false 로 두면 제휴 도구 섹션 전체가 렌더링되지 않습니다. */
  enabled: boolean;
  providerLabel: string;
  /** 공정거래위원회 추천·보증 심사지침에 따른 대가성 문구 */
  disclosure: string;
  /** 파트너스 링크가 비어 있을 때 쓰는 쿠팡 검색 URL */
  searchUrlBase: string;
  products: AffiliateProduct[];
}

export const AFFILIATE_CONFIG: AffiliateConfig = {
  enabled: true,
  providerLabel: '쿠팡 파트너스',
  disclosure:
    '이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.',
  searchUrlBase: 'https://www.coupang.com/np/search',
  products: [
    {
      id: 'thermal-label-printer',
      name: '감열식 라벨 프린터',
      reason:
        '운송장 라벨을 잉크 없이 바로 출력합니다. 하루 10건만 넘어도 손으로 붙이는 것보다 훨씬 빠릅니다.',
      specHint:
        'A6(100×150mm) 라벨 지원 · USB 또는 무선 연결 · 쓰는 택배사 운송장 양식 호환 확인',
      keyword: '감열식 라벨 프린터 운송장',
      link: 'https://link.coupang.com/a/jbtak5AXUy',
      tag: '입문 필수',
    },
    {
      id: 'thermal-label-paper',
      name: '감열 라벨지 (운송장 용지)',
      reason:
        '프린터를 사면 계속 쓰는 소모품입니다. 규격이 안 맞으면 출력이 밀리므로 함께 준비하세요.',
      specHint: '100×150mm · 1롤 250~500매 · 프린터 권장 규격과 같은지 확인',
      keyword: '감열 라벨지 100x150 운송장',
      link: 'https://link.coupang.com/a/jbtcclSaCO',
      tag: '소모품',
    },
    {
      id: 'opp-bags',
      name: 'OPP 포장 봉투',
      reason:
        '의류·잡화 구매대행은 박스보다 비닐 포장이 배송비와 파손 모두 유리합니다.',
      specHint: '접착 스트립(양면 테이프) 있는 타입 · 상품 크기별 2~3가지 사이즈',
      keyword: 'OPP 포장 봉투 접착',
      link: 'https://link.coupang.com/a/jbtdPN2BSm',
      tag: '소모품',
    },
    {
      id: 'tape-dispenser',
      name: '박스 테이프 · 디스펜서',
      reason:
        '박스 포장 시간을 줄여 주고, 테이프가 들러붙어 상품이 찌그러지는 일을 막습니다.',
      specHint: '48mm 테이프 호환 디스펜서 · 투명 테이프 5~10롤 묶음',
      keyword: '박스 테이프 디스펜서',
      link: 'https://link.coupang.com/a/jbtfmY2jaS',
      tag: '소모품',
    },
    {
      id: 'digital-scale',
      name: '전자저울 (배송 무게 측정)',
      reason:
        '무게를 모르면 배송비를 잘못 받습니다. 실측 무게로 배송비를 계산하면 마진이 새지 않습니다.',
      specHint: '최대 5~10kg · 1g 단위 · 상품을 올려도 화면이 가려지지 않는 분리형 표시창',
      keyword: '전자저울 5kg 1g',
      link: 'https://link.coupang.com/a/jbtg2z4Qfs',
      tag: '입문 필수',
    },
    {
      id: 'air-cushion',
      name: '에어캡 · 완충재',
      reason:
        '파손 클레임 한 건이면 그 달 마진이 사라집니다. 깨지기 쉬운 카테고리는 필수입니다.',
      specHint: '에어캡 롤 또는 개별 에어백 · 박스 크기에 맞춰 1~2종',
      keyword: '에어캡 완충재 롤',
      link: 'https://link.coupang.com/a/jbtiw8qn00',
      tag: '파손 방지',
    },
  ],
};

export interface AdsenseConfig {
  /** 애드센스 승인 후 true 로 바꾸세요. */
  enabled: boolean;
  /** 예: 'ca-pub-1234567890123456' */
  client: string;
  /** 배치별 광고 단위(slot) ID. 예: '1234567890' */
  slots: Record<AdPlacement, string>;
}

export const ADSENSE_CONFIG: AdsenseConfig = {
  enabled: false,
  client: '',
  slots: {
    'workbench-inline': '',
    'ai-inline': '',
    'saved-inline': '',
  },
};

export interface AdfitConfig {
  /** 애드핏 승인 후 true 로 바꾸세요. (애드센스가 켜져 있으면 애드센스가 우선) */
  enabled: boolean;
  scriptSrc: string;
  /** 배치별 광고 단위 ID (DAN-xxxxxxx) */
  units: Record<AdPlacement, string>;
  /** 광고 단위 규격 */
  sizes: Record<AdPlacement, { width: number; height: number }>;
}

export const ADFIT_CONFIG: AdfitConfig = {
  enabled: false,
  scriptSrc: 'https://t1.daumcdn.net/kas/static/ba.min.js',
  units: {
    'workbench-inline': '',
    'ai-inline': '',
    'saved-inline': '',
  },
  sizes: {
    'workbench-inline': { width: 728, height: 90 },
    'ai-inline': { width: 728, height: 90 },
    'saved-inline': { width: 728, height: 90 },
  },
};

/** 특정 배치에 실제로 그릴 광고가 설정되어 있는지 */
export function getActiveAdProvider(placement: AdPlacement): 'adsense' | 'adfit' | null {
  if (ADSENSE_CONFIG.enabled && ADSENSE_CONFIG.client && ADSENSE_CONFIG.slots[placement]) {
    return 'adsense';
  }
  if (ADFIT_CONFIG.enabled && ADFIT_CONFIG.units[placement]) {
    return 'adfit';
  }
  return null;
}

/** 제휴 상품의 최종 이동 URL (파트너스 링크 우선, 없으면 쿠팡 검색) */
export function resolveAffiliateUrl(product: AffiliateProduct): string {
  const direct = product.link.trim();
  if (direct) return direct;
  const params = new URLSearchParams({ q: product.keyword });
  return `${AFFILIATE_CONFIG.searchUrlBase}?${params.toString()}`;
}
