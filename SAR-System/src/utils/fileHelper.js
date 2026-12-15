export const MAX_INLINE_FILE_BYTES = 150 * 1024; // 150 KB per inline file
export const MAX_TOTAL_INLINE_BYTES = 650 * 1024; // 650 KB total inline per Firestore doc

export function createEmptyAttachment() {
  return {
    mode: 'none', // 'none' | 'file' | 'link' | 'ref'
    fileName: '',
    fileType: '',
    fileSize: 0,
    dataUrl: '',
    url: '',
    refNo: '',
    note: '',
  };
}

export function hasAttachmentContent(att) {
  if (!att) return false;
  if (att.mode === 'file' && att.dataUrl) return true;
  if (att.mode === 'link' && att.url?.trim()) return true;
  if (att.mode === 'ref' && att.refNo?.trim()) return true;
  return Boolean(att.dataUrl || att.url?.trim() || att.refNo?.trim());
}

export function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  return `${(n / 1024).toFixed(1)} KB`;
}

export function getAttachmentSummary(att) {
  if (!att || !hasAttachmentContent(att)) return 'None';
  if (att.mode === 'file' && att.fileName) {
    return `${att.fileName} (${formatBytes(att.fileSize)})`;
  }
  if (att.mode === 'link' && att.url) {
    return `Cloud Link: ${att.url}`;
  }
  if (att.mode === 'ref' && att.refNo) {
    return `Ref: ${att.refNo}${att.note ? ` — ${att.note}` : ''}`;
  }
  return 'Attached';
}

export function collectInlineBytes(report) {
  if (!report) return 0;
  let total = 0;
  const addAtt = (att) => {
    if (att && att.mode === 'file' && att.dataUrl) {
      total += Number(att.fileSize) || Math.ceil((att.dataUrl.length * 3) / 4);
    }
  };

  addAtt(report.auditRequest?.supportingDoc);
  (report.checklist || []).forEach((row) => addAtt(row.evidence));
  (report.observations || []).forEach((row) => addAtt(row.evidence));
  (report.documents || []).forEach((docItem) => addAtt(docItem.attachment));

  return total;
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export function openOrDownloadAttachment(att, download = false) {
  if (!att) return;
  if (att.mode === 'link' && att.url) {
    window.open(att.url, '_blank', 'noopener,noreferrer');
    return;
  }
  if (att.mode === 'file' && att.dataUrl) {
    if (download) {
      const a = document.createElement('a');
      a.href = att.dataUrl;
      a.download = att.fileName || 'sar-attachment';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      return;
    }
    const win = window.open('', '_blank', 'noopener,noreferrer');
    if (win) {
      if (att.fileType?.startsWith('image/') || att.fileType === 'application/pdf' || att.fileType?.startsWith('text/')) {
        win.document.write(
          `<!doctype html><html><head><title>${att.fileName || 'Attachment Preview'}</title><style>body{margin:0;background:#0B0F19;color:#F8FAFC;font-family:sans-serif;display:grid;place-items:center;min-height:100vh}iframe,img{max-width:100%;max-height:100vh;border:0}</style></head><body>`
        );
        if (att.fileType?.startsWith('image/')) {
          win.document.write(`<img src="${att.dataUrl}" alt="${att.fileName || 'Attachment'}" />`);
        } else {
          win.document.write(`<iframe src="${att.dataUrl}" style="width:100vw;height:100vh"></iframe>`);
        }
        win.document.write('</body></html>');
        win.document.close();
      } else {
        win.location.href = att.dataUrl;
      }
    }
  }
}
