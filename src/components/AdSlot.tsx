import { useEffect, useRef } from 'react';
import {
  ADFIT_CONFIG,
  ADSENSE_CONFIG,
  getActiveAdProvider,
  type AdPlacement,
} from '../config/monetization';

/**
 * 반응형 광고 슬롯
 * ------------------------------------------------------------
 * - AdSense / AdFit ID가 `src/config/monetization.ts`에 설정되어 있으면 실제 광고를 그립니다.
 * - 아직 설정이 없으면 아무것도 렌더링하지 않아 빈 박스나 어색한 여백이 생기지 않습니다.
 *   (심사 통과 후 ID만 넣으면 이 컴포넌트를 쓰는 모든 위치에서 바로 켜집니다.)
 */

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    __sellermarginAdfitLoaded?: boolean;
  }
}

interface AdSlotProps {
  placement: AdPlacement;
  /** 광고임을 알리는 문구 */
  label?: string;
  className?: string;
}

let adsenseScriptRequested = false;

function ensureAdsenseScript(client: string) {
  if (adsenseScriptRequested) return;
  adsenseScriptRequested = true;
  if (document.querySelector('script[data-sellermargin-adsense]')) return;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    client
  )}`;
  script.dataset.sellermarginAdsense = 'true';
  document.head.appendChild(script);
}

function ensureAdfitScript(src: string) {
  if (window.__sellermarginAdfitLoaded) return;
  if (document.querySelector('script[data-sellermargin-adfit]')) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = src;
  script.dataset.sellermarginAdfit = 'true';
  document.body.appendChild(script);
  window.__sellermarginAdfitLoaded = true;
}

export function AdSlot({ placement, label = '광고', className = '' }: AdSlotProps) {
  const provider = getActiveAdProvider(placement);
  const adsenseRef = useRef<HTMLModElement | null>(null);

  useEffect(() => {
    if (provider === 'adsense' && adsenseRef.current) {
      ensureAdsenseScript(ADSENSE_CONFIG.client);
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // 광고 스크립트가 아직 준비되지 않은 경우입니다. 다음 방문에서 다시 시도됩니다.
      }
    }
  }, [provider]);

  useEffect(() => {
    if (provider === 'adfit') {
      ensureAdfitScript(ADFIT_CONFIG.scriptSrc);
    }
  }, [provider]);

  if (!provider) return null;

  const wrapperClass = `w-full overflow-hidden ${className}`.trim();

  if (provider === 'adsense') {
    return (
      <section aria-label={label} className={wrapperClass} data-ad-placement={placement}>
        <p className="mb-1 text-right text-[10px] uppercase tracking-wide text-slate-300">
          {label}
        </p>
        <ins
          ref={adsenseRef}
          className="adsbygoogle block w-full"
          style={{ display: 'block', minHeight: 90 }}
          data-ad-client={ADSENSE_CONFIG.client}
          data-ad-slot={ADSENSE_CONFIG.slots[placement]}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </section>
    );
  }

  const size = ADFIT_CONFIG.sizes[placement];
  return (
    <section aria-label={label} className={wrapperClass} data-ad-placement={placement}>
      <div className="mx-auto" style={{ maxWidth: size.width }}>
        <p className="mb-1 text-right text-[10px] uppercase tracking-wide text-slate-300">
          {label}
        </p>
        <ins
          className="kakao_ad_area"
          style={{ display: 'none' }}
          data-ad-unit={ADFIT_CONFIG.units[placement]}
          data-ad-width={String(size.width)}
          data-ad-height={String(size.height)}
        />
      </div>
    </section>
  );
}
