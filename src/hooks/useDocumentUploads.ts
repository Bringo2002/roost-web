import { useState } from 'react';
import { checkDocument, rejectionReason, uploadPropertyDocument, type DocCheck, type DocType } from '../services/documents';
import type { ListingDraft } from '../types/listing';

type UpdateDraft = (change: (draft: ListingDraft) => ListingDraft) => void;

/**
 * Lives with the whole form, not the step, so an upload in progress and the
 * check results survive moving between steps.
 */
export function useDocumentUploads(updateDraft: UpdateDraft, notify: (message: string, durationMs?: number) => void) {
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [checks, setChecks] = useState<Record<string, DocCheck>>({});

  const attach = async (file: File, type: DocType) => {
    setUploading(true);
    try {
      let bytes: Uint8Array;
      try {
        bytes = new Uint8Array(await file.arrayBuffer());
      } catch {
        bytes = new Uint8Array();
      }
      if (bytes.length === 0) {
        notify('Unable to read selected file. Please pick a valid image or PDF.');
        return;
      }
      const reason = rejectionReason(bytes, file.name);
      if (reason) {
        notify(`Document rejected: ${reason}`, 5000);
        return;
      }
      const ref = await uploadPropertyDocument(file, type);
      setLabels(current => ({ ...current, [ref]: type.label }));
      updateDraft(d => ({ ...d, documentUrls: [...d.documentUrls, ref] }));
      setUploading(false);
      setAnalyzing(true);
      const check = await checkDocument(bytes, type);
      setChecks(current => ({ ...current, [ref]: check }));
    } catch (e) {
      notify(`Upload failed: ${e instanceof Error ? e.message : 'Please try again.'}`, 5000);
    } finally {
      setUploading(false);
      setAnalyzing(false);
    }
  };

  const remove = (ref: string) =>
    updateDraft(d => ({ ...d, documentUrls: d.documentUrls.filter(entry => entry !== ref) }));

  return { uploading, analyzing, labels, checks, attach, remove };
}

export type DocumentUploads = ReturnType<typeof useDocumentUploads>;
