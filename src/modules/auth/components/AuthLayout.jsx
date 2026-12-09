import React from 'react';
import { Activity, ScrollText, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../../shared/ui/BrandMark';
import { DemoNotice } from '../../shared/ui/DemoNotice';

const HIGHLIGHTS = [
  { icon: ShieldCheck, text: 'Risk-guarded strategy control with a global Kill Switch' },
  { icon: Activity, text: 'Live positions, orders and intraday P&L in one terminal' },
  { icon: ScrollText, text: 'Complete audit trail of every trading action' },
];

/** Split auth layout: institutional brand panel + compact form card. Single column on mobile. */
export function AuthLayout({ title, subtitle, children, widthClass = 'max-w-[420px]' }) {
  return (
    <div className="min-h-screen bg-[#0E1116] text-[#E6E9EF] flex flex-col lg:flex-row">
      <aside className="lg:w-[46%] xl:w-[520px] shrink-0 bg-[#12161D] border-b lg:border-b-0 lg:border-r border-[#232833] px-5 py-5 sm:px-8 sm:py-7 lg:px-10 lg:py-10 flex flex-col justify-between gap-8">
        <div className="flex items-center justify-between gap-4">
          <BrandMark />
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9AA3B2] border border-[#232833] rounded-[4px] px-2 py-1 whitespace-nowrap">
            Owner access
          </span>
        </div>

        <div className="hidden lg:block">
          <h1 className="text-[28px] leading-[34px] font-bold tracking-tight text-[#E6E9EF]">
            Personal Algo Trading
          </h1>
          <p className="mt-1.5 text-[15px] text-[#9AA3B2]">Control Terminal</p>

          <ul className="mt-8 space-y-3.5">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-[13px] leading-[19px] text-[#E6E9EF]">
                <span className="w-8 h-8 rounded-[8px] bg-[#0E1116] border border-[#232833] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 text-[#4C8DFF]" aria-hidden="true" />
                </span>
                <span className="pt-1.5">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="hidden lg:block">
          <DemoNotice title="Frontend demo">
            Authentication, KYC and security settings run against in-browser mock services. No real
            authentication, identity verification or email delivery takes place.
          </DemoNotice>
        </div>
      </aside>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6 lg:px-10">
        <div className={`w-full ${widthClass}`}>
          <div className="lg:hidden mb-6">
            <h1 className="text-[22px] leading-[28px] font-bold tracking-tight text-[#E6E9EF]">
              Personal Algo Trading
            </h1>
            <p className="text-[13px] text-[#9AA3B2]">Control Terminal</p>
          </div>

          <section
            aria-labelledby="auth-screen-title"
            className="bg-[#12161D] border border-[#232833] rounded-[8px] p-5 sm:p-6"
          >
            <div className="mb-5">
              <h2 id="auth-screen-title" className="text-[18px] font-bold text-[#E6E9EF] leading-tight">
                {title}
              </h2>
              {subtitle && <p className="mt-1 text-[13px] leading-[19px] text-[#9AA3B2]">{subtitle}</p>}
            </div>
            {children}
          </section>

          <p className="mt-5 lg:hidden text-[11px] leading-[15px] text-[#9AA3B2]">
            Frontend demo — authentication, KYC and security settings run against in-browser mock services.
          </p>
        </div>
      </main>
    </div>
  );
}
