import React, { useEffect, useId, useRef, useState } from 'react';
import { FileText, FlaskConical, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useKycStore } from '../store/useKycStore';
import { useAppToast } from '../../shared/feedback/useAppToast';
import { ProgressBar } from '../../shared/ui/ProgressBar';
import { Button } from '../../shared/ui/Button';
import { formatDateTimeCompact } from '../../../utils/formatters';
import { formatBytes } from '../utils/kycValidation';
import { DOCUMENT_RULES } from '../constants/kycConstants';
import { createSyntheticSampleFile, getPreviewUrl, setPreviewUrl } from '../utils/documentPreviews';

/**
 * Simulated document upload: type/size validation, progress, local preview (object URL,
 * revoked on remove/replace), replace/remove. Only metadata reaches the KYC store —
 * file contents are never stored or transmitted.
 */
export function DocumentUpload({
  category,
  documentType,
  documentTypeLabel,
  required = false,
  disabled = false,
  title = 'Document upload',
  hint,
  className = '',
  onUploaded = null,
  onRemoved = null,
}) {
  const documents = useKycStore((s) => s.profile?.documents);
  const uploadDocument = useKycStore((s) => s.uploadDocument);
  const removeDocument = useKycStore((s) => s.removeDocument);
  const toast = useAppToast();

  const inputId = useId();
  const inputRef = useRef(null);
  const existing = (documents || []).find((d) => d.category === category) || null;

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [previewUrl, setPreviewUrlState] = useState(() => (existing ? getPreviewUrl(existing.id) : null));
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    setPreviewUrlState(existing ? getPreviewUrl(existing.id) : null);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing?.id]);

  const handleFile = async (file) => {
    if (!file || uploading) return;
    setError(null);
    if (!documentType) {
      setError('Select the document type before uploading.');
      return;
    }
    setUploading(true);
    setProgress(0);
    const res = await uploadDocument(file, documentType, {
      category,
      onProgress: (value) => setProgress(value),
    });
    setUploading(false);
    setProgress(0);
    if (!res.ok) {
      setError(res.message || 'Upload failed.');
      return;
    }
    if (res.document && String(file.type).startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(res.document.id, url);
      setPreviewUrlState(url);
    }
    toast.success('Document uploaded (simulated)', `${res.document.documentTypeLabel} · ${file.name}. Nothing was transmitted.`);
    onUploaded?.(res.document);
  };

  const handleSynthetic = async () => {
    try {
      const file = await createSyntheticSampleFile(documentTypeLabel || 'DOCUMENT');
      await handleFile(file);
    } catch {
      setError('Could not generate the synthetic sample file in this browser.');
    }
  };

  const handleRemove = async () => {
    if (!existing) return;
    setRemoving(true);
    const res = await removeDocument(existing.id);
    setRemoving(false);
    if (res.ok) {
      setPreviewUrlState(null);
      toast.info('Document removed', `${existing.documentTypeLabel} · ${existing.fileName}`);
      onRemoved?.(existing);
    } else {
      setError(res.message || 'Could not remove the document.');
    }
  };

  const isError = Boolean(error);
  const describedBy = `${inputId}-hint`;

  return (
    <div className={`rounded-[8px] border border-[#232833] bg-[#0E1116] p-4 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-[#E6E9EF]">
            {title}
            {required && (
              <span aria-hidden="true" className="text-[#FF7A6E]">
                {' '}
                *
              </span>
            )}
          </p>
          <p id={describedBy} className="mt-0.5 text-[11px] leading-[15px] text-[#9AA3B2]">
            {hint ||
              `PDF, PNG or JPG up to ${DOCUMENT_RULES.maxFileSizeLabel}. Simulated upload — the file is previewed locally and never transmitted or stored.`}
          </p>
        </div>
        <FlaskConical className="w-4 h-4 text-[#4C8DFF] shrink-0 mt-0.5" aria-hidden="true" />
      </div>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={DOCUMENT_RULES.acceptedExtensions.join(',')}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          handleFile(file);
          e.target.value = '';
        }}
      />

      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !uploading) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (disabled || uploading) return;
          const file = e.dataTransfer.files?.[0];
          handleFile(file);
        }}
        className={`mt-3 rounded-[8px] border border-dashed px-3.5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
          dragging ? 'border-[#4C8DFF] bg-[#4C8DFF]/10' : isError ? 'border-[#FF7A6E]/60' : 'border-[#232833]'
        }`}
      >
        <div className="flex items-start gap-2.5 min-w-0">
          <Upload className={`w-4 h-4 mt-0.5 shrink-0 ${isError ? 'text-[#FF7A6E]' : 'text-[#9AA3B2]'}`} aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-[13px] text-[#E6E9EF]">
              {existing ? `Current file: ${existing.fileName}` : 'Drop a file here or choose one from this device.'}
            </p>
            {error ? (
              <p role="alert" className="mt-1 text-[12px] text-[#FF7A6E]">
                {error}
              </p>
            ) : (
              <p className="mt-0.5 text-[11px] text-[#9AA3B2]">
                {existing
                  ? `Uploaded ${formatDateTimeCompact(existing.uploadedAt)} · simulated — replace if a different file is needed.`
                  : 'No real identity documents should be used in this demo — a synthetic sample can be generated instead.'}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            icon={existing ? RefreshCw : Upload}
            disabled={disabled || uploading}
            aria-describedby={describedBy}
            onClick={() => inputRef.current?.click()}
          >
            {existing ? 'Replace' : 'Choose file'}
          </Button>
          {!existing && (
            <Button variant="ghost" size="sm" icon={FlaskConical} disabled={disabled || uploading} onClick={handleSynthetic}>
              Use synthetic sample
            </Button>
          )}
        </div>
      </div>

      {uploading && (
        <div className="mt-3" role="status" aria-live="polite">
          <ProgressBar label="Uploading (simulated)" value={progress} size="sm" />
        </div>
      )}

      {existing && previewUrl && (
        <div className="mt-3 flex items-start gap-3">
          {existing.previewKind === 'image' ? (
            <img
              src={previewUrl}
              alt={`Preview of ${existing.fileName}`}
              className="w-[132px] h-[88px] object-cover rounded-[6px] border border-[#232833] bg-[#12161D]"
            />
          ) : (
            <span className="w-[132px] h-[88px] rounded-[6px] border border-[#232833] bg-[#12161D] flex flex-col items-center justify-center gap-1 text-[#9AA3B2]">
              <FileText className="w-6 h-6" aria-hidden="true" />
              <span className="text-[10px]">PDF · preview not rendered</span>
            </span>
          )}
          <div className="min-w-0 flex-1 text-[12px] leading-[17px]">
            <p className="font-medium text-[#E6E9EF] break-words">{existing.fileName}</p>
            <p className="text-[#9AA3B2] tabular-nums-mono">{formatBytes(existing.fileSize)}</p>
            <p className="text-[#9AA3B2]">{existing.documentTypeLabel}</p>
            <span className="mt-1 inline-flex items-center gap-1 rounded-[4px] border border-[#4C8DFF]/40 bg-[#4C8DFF]/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em] text-[#4C8DFF]">
              Simulated upload · not verified
            </span>
          </div>
        </div>
      )}

      {existing && (
        <div className="mt-3 flex justify-end">
          <Button variant="dangerOutline" size="sm" icon={Trash2} loading={removing} disabled={disabled} onClick={handleRemove}>
            Remove document
          </Button>
        </div>
      )}
    </div>
  );
}
