import React from 'react';
import { ArrowLeft, ArrowRight, Save } from 'lucide-react';
import { CARD_CLASS } from '../../shared/ui/formStyles';
import { Button } from '../../shared/ui/Button';

/** Common card for KYC section forms: step label, title, body and Back / Save & Continue footer. */
export function KycSectionCard({
  stepIndex,
  stepCount,
  title,
  description,
  children,
  onBack,
  onSave,
  saving = false,
  saveLabel = 'Save and Continue',
  saveDisabled = false,
  backLabel = 'Back',
  saveIcon: SaveIcon = Save,
  lockedNotice = null,
}) {
  return (
    <section aria-labelledby={`kyc-section-${stepIndex}`} className={CARD_CLASS}>
      <header className="px-5 py-4 border-b border-[#232833]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4C8DFF] tabular-nums-mono">
          Step {stepIndex} of {stepCount}
        </p>
        <h2 id={`kyc-section-${stepIndex}`} className="mt-1 text-[16px] font-bold text-[#E6E9EF] leading-tight">
          {title}
        </h2>
        {description && <p className="mt-1 text-[12px] leading-[17px] text-[#9AA3B2]">{description}</p>}
      </header>

      <div className="p-5 space-y-4">
        {lockedNotice}
        {children}
      </div>

      <footer className="px-5 py-4 border-t border-[#232833] flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
        {onBack ? (
          <Button variant="secondary" icon={ArrowLeft} onClick={onBack} disabled={saving}>
            {backLabel}
          </Button>
        ) : (
          <span />
        )}
        {onSave && (
          <Button onClick={onSave} loading={saving} disabled={saveDisabled} icon={SaveIcon} iconRight={saving ? null : ArrowRight}>
            {saving ? 'Saving…' : saveLabel}
          </Button>
        )}
      </footer>
    </section>
  );
}
