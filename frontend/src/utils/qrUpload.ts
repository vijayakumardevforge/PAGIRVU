import { trText } from '../context/LanguageContext';

export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const MAX_UPLOAD_MB_LABEL = '2 MB';

const ALLOWED_QR_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
]);

const ALLOWED_DOC_MIME_TYPES = new Set<'application/pdf' | 'image/jpeg' | 'image/png'>([
  'application/pdf',
  'image/jpeg',
  'image/png',
]);

export interface QrUploadResult {
  dataUrl: string;
  fileName: string;
  rawFile?: File;
}

export interface UploadedPreviewFile {
  dataUrl: string;
  fileName: string;
  contentType: 'application/pdf' | 'image/jpeg' | 'image/png';
  fileSizeBytes: number;
  rawFile?: File;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
        resolve(reader.result);
      } else {
        reject(new Error(trText('Could not read the selected file.', 'தேர்ந்தெடுக்கப்பட்ட கோப்பைப் படிக்க முடியவில்லை.')));
      }
    };
    reader.onerror = () =>
      reject(new Error(trText('Failed to read the selected file.', 'தேர்ந்தெடுக்கப்பட்ட கோப்பைப் படிக்கத் தவறியது.')));
    reader.readAsDataURL(file);
  });
}

export async function readQrImageAsDataUrl(file: File): Promise<QrUploadResult> {
  if (!ALLOWED_QR_MIME_TYPES.has(file.type)) {
    throw new Error(
      trText(
        'Please upload a PNG, JPG, or WEBP QR code image.',
        'PNG, JPG அல்லது WEBP QR Code படத்தை upload செய்யவும்.',
      ),
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      trText(
        `QR code image must be smaller than ${MAX_UPLOAD_MB_LABEL}.`,
        `QR Code படம் ${MAX_UPLOAD_MB_LABEL}-ஐ விட சிறியதாக இருக்க வேண்டும்.`,
      ),
    );
  }
  const dataUrl = await readFileAsDataUrl(file);
  return { dataUrl, fileName: file.name, rawFile: file };
}

export async function readVerificationFileAsDataUrl(file: File): Promise<UploadedPreviewFile> {
  if (!ALLOWED_DOC_MIME_TYPES.has(file.type as 'application/pdf' | 'image/jpeg' | 'image/png')) {
    throw new Error(
      trText(
        'Only JPG, PNG, or PDF files are accepted.',
        'JPG, PNG அல்லது PDF கோப்புகள் மட்டுமே ஏற்கப்படும்.',
      ),
    );
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      trText(
        `File must be smaller than ${MAX_UPLOAD_MB_LABEL}.`,
        `கோப்பு ${MAX_UPLOAD_MB_LABEL}-ஐ விட சிறியதாக இருக்க வேண்டும்.`,
      ),
    );
  }
  const contentType = file.type as 'application/pdf' | 'image/jpeg' | 'image/png';
  const dataUrl = await readFileAsDataUrl(file);
  return {
    dataUrl,
    fileName: file.name,
    contentType,
    fileSizeBytes: file.size,
    rawFile: file,
  };
}

/** Creates a genuine minimal PDF File so sample/test attachments pass server magic-byte validation. */
export function createSamplePdfFile(fileName: string): File {
  const bytes = new TextEncoder().encode(`%PDF-1.4\n%Pagirvu Verification Document: ${fileName}\n%%EOF\n`);
  return new File([bytes], fileName, { type: 'application/pdf' });
}

/** Creates a genuine minimal PNG File so sample/test image attachments pass server magic-byte validation. */
export function createSamplePngFile(fileName: string): File {
  const pngBytes = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
    0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41,
    0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00,
    0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xdd, 0x8d,
    0xb0, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
    0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
  return new File([pngBytes], fileName, { type: 'image/png' });
}
