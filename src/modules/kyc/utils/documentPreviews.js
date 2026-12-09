/**
 * Session-scoped object-URL registry for document previews.
 * Object URLs are kept OUT of the persisted profile/store shape; they live here and are
 * revoked on remove, replace and demo reset so no blob handles leak.
 */
const previews = new Map();

export function setPreviewUrl(documentId, url) {
  const previous = previews.get(documentId);
  if (previous) {
    try {
      URL.revokeObjectURL(previous);
    } catch {
      /* ignore */
    }
  }
  previews.set(documentId, url);
}

export function getPreviewUrl(documentId) {
  return previews.get(documentId) || null;
}

export function revokePreviewUrl(documentId) {
  const url = previews.get(documentId);
  if (url) {
    try {
      URL.revokeObjectURL(url);
    } catch {
      /* ignore */
    }
    previews.delete(documentId);
  }
}

export function revokeAllPreviewUrls() {
  for (const id of Array.from(previews.keys())) revokePreviewUrl(id);
}

/** Generates a clearly-labelled synthetic PNG so testers never need a real document. */
export function createSyntheticSampleFile(documentTypeLabel = 'DOCUMENT') {
  return new Promise((resolve, reject) => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 600;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#12161D';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#4C8DFF';
      ctx.lineWidth = 6;
      ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
      ctx.fillStyle = '#4C8DFF';
      ctx.font = 'bold 44px Inter, Arial, sans-serif';
      ctx.fillText('SYNTHETIC SAMPLE DOCUMENT', 72, 150);
      ctx.fillStyle = '#F5A524';
      ctx.font = 'bold 36px Inter, Arial, sans-serif';
      ctx.fillText('NOT A REAL IDENTITY DOCUMENT', 72, 215);
      ctx.fillStyle = '#E6E9EF';
      ctx.font = '32px Inter, Arial, sans-serif';
      ctx.fillText(`Type: ${documentTypeLabel}`, 72, 310);
      ctx.fillText('Generated in-browser for frontend demo testing.', 72, 365);
      ctx.fillStyle = '#9AA3B2';
      ctx.font = '26px "JetBrains Mono", monospace';
      ctx.fillText(`Generated ${new Date().toISOString()}`, 72, 430);
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Could not generate synthetic sample file.'));
          return;
        }
        const slug = String(documentTypeLabel).toUpperCase().replace(/[^A-Z0-9]+/g, '_').slice(0, 32);
        resolve(new File([blob], `SYNTHETIC_SAMPLE_${slug || 'DOCUMENT'}.png`, { type: 'image/png' }));
      }, 'image/png');
    } catch (error) {
      reject(error);
    }
  });
}
