import { useEffect, useState } from 'react';

/**
 * Local draft state for one KYC section: initialised from the saved profile section,
 * re-initialised only when that section is saved (reference changes), and submitted
 * through the store action which returns `{ ok, errors? }`.
 */
export function useSectionDraft({ profile, sectionKey, toDraft, saveAction }) {
  const savedSection = profile?.[sectionKey];
  const [draft, setDraft] = useState(() => toDraft(savedSection));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(toDraft(savedSection));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedSection]);

  const update = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!(field in prev) && !prev.form) return prev;
      const copy = { ...prev };
      delete copy[field];
      delete copy.document;
      return copy;
    });
  };

  const submit = async () => {
    setSaving(true);
    const res = await saveAction(draft);
    setSaving(false);
    if (!res.ok) {
      setErrors(res.errors || { form: res.message || 'Could not save this section.' });
    } else {
      setErrors({});
    }
    return res;
  };

  const clearError = (key) => {
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  return { draft, setDraft, update, errors, setErrors, clearError, saving, submit };
}
