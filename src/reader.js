const MAX_FILE_BYTES = 25 * 1024 * 1024;
const MAX_PDF_PAGES = 500;
const PDFJS_VERSION = '3.11.174';
const WORDS_PER_PAGE = 175;


export function calculatePdfRenderMetrics(pageWidth, pageHeight, containerWidth, containerHeight, zoom = 1, devicePixelRatio = 1) {
  if (![pageWidth, pageHeight, containerWidth, containerHeight].every(value => Number.isFinite(value) && value > 0)) {
    throw new TypeError('PDF page and reader dimensions must be positive numbers.');
  }
  const availableWidth = Math.max(180, containerWidth - 48);
  const availableHeight = Math.max(260, containerHeight - 104);
  const fitScale = Math.min(availableWidth / pageWidth, availableHeight / pageHeight);
  const safeZoom = Math.min(2, Math.max(0.8, Number(zoom) || 1));
  const outputScale = Math.min(3, Math.max(2, Number(devicePixelRatio) || 1));
  return { scale: fitScale * safeZoom, outputScale };
}

export function splitIntoPages(rawText, wordsPerPage = WORDS_PER_PAGE) {
  const normalized = String(rawText || '').replace(/\r\n/g, '\n').replace(/[\t ]+/g, ' ').trim();
  if (!normalized) return [];
  const paragraphs = normalized.split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
  const pages = [];
  let current = [];
  let count = 0;
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/);
    let cursor = 0;
    while (cursor < words.length) {
      const room = Math.max(1, wordsPerPage - count);
      const chunk = words.slice(cursor, cursor + room);
      current.push(chunk.join(' '));
      cursor += chunk.length;
      count += chunk.length;
      if (count >= wordsPerPage) {
        pages.push(current.join('\n\n'));
        current = [];
        count = 0;
      }
    }
    if (count > 0 && cursor >= words.length) {
      current.push('');
    }
  }
  if (current.join('').trim()) pages.push(current.join('\n\n').trim());
  return pages.length ? pages : [normalized];
}


let pdfJsPromise;

async function loadPdfJs() {
  if (globalThis.pdfjsLib) return globalThis.pdfjsLib;
  if (!pdfJsPromise) {
    pdfJsPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector('script[data-pdfjs="true"]');
      const script = existing || document.createElement('script');
      script.src = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`;
      script.dataset.pdfjs = 'true';
      script.onload = () => {
        if (!globalThis.pdfjsLib) return reject(new Error('The PDF reader library did not load. Check your internet connection and try again.'));
        globalThis.pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`;
        resolve(globalThis.pdfjsLib);
      };
      script.onerror = () => reject(new Error('Could not load the PDF reader. Check your internet connection and try again.'));
      if (!existing) document.head.append(script);
    }).catch(error => { pdfJsPromise = null; throw error; });
  }
  return pdfJsPromise;
}

export async function readRemoteBookPdf(url, book = {}) {
  const { isTrustedDigitalBookPdfUrl } = await import('./digital-library.js');
  if (!isTrustedDigitalBookPdfUrl(url)) throw new Error('This digital book PDF is not from an approved source. Open the publisher page instead.');
  const pdfjs = await loadPdfJs();
  let pdfDoc;
  try {
    pdfDoc = await pdfjs.getDocument({ url, withCredentials: false }).promise;
  } catch (error) {
    const detail = String(error?.message || '').toLowerCase();
    if (detail.includes('cors') || detail.includes('cross-origin') || detail.includes('fetch')) {
      throw new Error('The publisher blocks ReBook from fetching this PDF inside the browser (CORS). This is controlled by the publisher, so a frontend setting cannot override it. Open “Official PDF”, download the file, then go to Reading Room → Open a book from this device. Or use “Publisher reader” to read on the publisher’s website.');
    }
    throw new Error('The publisher PDF could not be opened. Use the official PDF download link or read the book on its publisher website.');
  }
  if (pdfDoc.numPages > 2400) {
    await pdfDoc.destroy();
    throw new Error('This remote PDF is too large for the page-flip reader. Open the publisher web edition instead.');
  }
  return {
    kind: 'pdf',
    name: book.title || 'Digital book',
    pdfDoc,
    pageCount: pdfDoc.numPages,
    remote: true,
    sourceUrl: book.readUrl || '',
    license: book.license || '',
    publisher: book.publisher || ''
  };
}

export async function readLocalBookFile(file) {
  if (!file) throw new Error('Choose a book file first.');
  if (file.size > MAX_FILE_BYTES) throw new Error('This reader accepts files up to 25 MB.');
  const extension = file.name.split('.').pop().toLowerCase();
  if (extension === 'pdf') {
    const pdfjs = await loadPdfJs();
    const data = new Uint8Array(await file.arrayBuffer());
    let pdfDoc;
    try { pdfDoc = await pdfjs.getDocument({ data }).promise; }
    catch { throw new Error('This PDF could not be opened. It may be damaged, encrypted or password protected.'); }
    if (pdfDoc.numPages > MAX_PDF_PAGES) {
      await pdfDoc.destroy();
      throw new Error(`This reader supports PDFs up to ${MAX_PDF_PAGES} pages in the MVP.`);
    }
    return { kind: 'pdf', name: file.name, pdfDoc, pageCount: pdfDoc.numPages, wordCount: null };
  }
  const result = await readLocalTextFile(file);
  return { ...result, kind: 'text' };
}

export async function readLocalTextFile(file) {
  if (!file) throw new Error('Choose a text or Markdown file first.');
  if (file.size > MAX_FILE_BYTES) throw new Error('This reader accepts files up to 25 MB.');
  const extension = file.name.split('.').pop().toLowerCase();
  if (!['txt', 'md', 'markdown', 'html', 'htm'].includes(extension)) {
    throw new Error('Supported formats are .txt, .md and .html. EPUB/PDF import is not included in this MVP.');
  }
  const raw = await file.text();
  let text = raw;
  if (['html', 'htm'].includes(extension)) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(raw, 'text/html');
    doc.querySelectorAll('script,style,noscript,nav,header,footer').forEach(node => node.remove());
    text = doc.body?.innerText || doc.body?.textContent || '';
  }
  if (extension === 'md' || extension === 'markdown') {
    text = text.replace(/^#{1,6}\s+/gm, '').replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  }
  const pages = splitIntoPages(text);
  if (!pages.length) throw new Error('The selected file does not contain readable text.');
  return { name: file.name, pages, wordCount: text.trim().split(/\s+/).length };
}
