import { api } from './api';

/** The document types a lister can attach, in the app's order. */
export const DOC_TYPES = [
  { label: 'Title Deed / Ownership', backend: 'TITLE_DEED' },
  { label: 'Utility Bill (Water/Power)', backend: 'UTILITY_BILL' },
  { label: 'Letter of Authority', backend: 'LETTER_OF_AUTHORITY' },
] as const;

export type DocType = (typeof DOC_TYPES)[number];

export interface DocCheck {
  riskLevel: 'flagged' | 'verified' | 'pendingReview';
  flags?: string[];
  extractedName?: string | null;
}

/** The backend refuses anything larger. */
const MAX_BYTES = 5 * 1024 * 1024;

const SIGNATURES: Record<string, number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46],
  jpg: [0xff, 0xd8, 0xff],
  jpeg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47],
};

/** Why the file can't be sent, or null if it can. */
export function rejectionReason(bytes: Uint8Array, fileName: string): string | null {
  if (bytes.length > MAX_BYTES) return 'File exceeds 5 MB. Please compress or use a different format.';
  const ext = fileName.split('.').pop()!.toLowerCase();
  const signature = SIGNATURES[ext];
  if (signature && !signature.every((byte, i) => bytes[i] === byte)) {
    return `File does not appear to be a valid ${ext}. It may be corrupted or renamed.`;
  }
  return null;
}

/** Stores the file privately and returns the reference a listing keeps. */
export async function uploadPropertyDocument(file: File, type: DocType): Promise<string> {
  const form = new FormData();
  form.append('docType', type.backend);
  form.append('file', file, file.name);
  const { id } = await api.upload<{ id: number }>('/api/verification/property-documents', form);
  return `private-doc:${id}`;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** The automated check. It is advice only, so a failure just means "review by hand". */
export async function checkDocument(bytes: Uint8Array, type: DocType): Promise<DocCheck> {
  try {
    return await api.post<DocCheck>(
      '/api/documents/verify',
      { data: toBase64(bytes), declaredDocType: type.label },
      60_000,
    );
  } catch {
    return { riskLevel: 'pendingReview', flags: ['AI_UNAVAILABLE'] };
  }
}

/** A reference carries no name, so show the type picked, or a plain fallback. */
export function documentTitle(entry: string, label?: string): string {
  if (/^private-doc:[1-9][0-9]{0,17}$/.test(entry)) return label ?? 'Uploaded document';
  return entry.split('/').pop()!.replace(/_/g, ' ');
}
