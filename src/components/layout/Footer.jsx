import React from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { Sprout, PhoneCall, ShieldCheck, Globe } from 'lucide-react';

export const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer className="bg-forest text-paper border-t border-forest-light/60 mt-auto">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-10 pb-24 lg:pb-8 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-harvest-amber text-forest-dark flex items-center justify-center shrink-0">
                <Sprout className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xl font-extrabold text-paper tracking-tight leading-none">
                  {t('brandName')}
                </p>
                <p className="text-[11px] font-medium text-paper/70 mt-0.5">
                  {t('brandTagline')}
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-paper/80 leading-relaxed max-w-md">
              {t('footerDesc')}
            </p>

            <a
              href="tel:18001801551"
              className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-forest-light hover:bg-forest-subtle border border-paper/10 transition-colors"
            >
              <PhoneCall className="w-4 h-4 text-harvest-amber shrink-0" />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-harvest-amber leading-none">
                  {t('footerHelplineTitle')}
                </p>
                <p className="text-sm font-extrabold text-paper mt-1 leading-none">
                  {t('footerHelplineNum')}
                </p>
              </div>
            </a>
          </div>

          {/* Partners Column */}
          <div className="md:col-span-4 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-harvest-amber">
              {t('footerPartnersTitle')}
            </p>
            <ul className="space-y-2 text-xs text-paper/80 font-medium">
              <li>{t('footerPartner1')}</li>
              <li>{t('footerPartner2')}</li>
              <li>{t('footerPartner3')}</li>
              <li>{t('footerPartner4')}</li>
            </ul>
          </div>

          {/* Languages Column */}
          <div className="md:col-span-3 space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-harvest-amber flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>{t('footerDialectsTitle')}</span>
            </p>
            <ul className="space-y-2 text-xs text-paper/80 font-medium">
              <li>{t('footerDialect1')}</li>
              <li>{t('footerDialect2')}</li>
              <li>{t('footerDialect3')}</li>
              <li>{t('footerDialect4')}</li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Strip */}
        <div className="pt-5 border-t border-paper/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-paper/70">
          <p>{t('footerCopyright')}</p>
          <div className="inline-flex items-center gap-1.5 text-harvest-amber font-bold">
            <ShieldCheck className="w-4 h-4" />
            <span>{t('footerSafety')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
