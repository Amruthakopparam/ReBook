import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBookResult } from '../src/catalog.js';
import { calculatePdfRenderMetrics, splitIntoPages } from '../src/reader.js';
import { DIGITAL_BOOKS, DIGITAL_SUBJECTS, filterDigitalBooks, isTrustedDigitalBookPdfUrl } from '../src/digital-library.js';

test('Open Library records are normalized without fabricating missing fields', () => {
  const record = normalizeBookResult({ key: '/works/OL1W', title: 'A Real Book', author_name: ['A. Writer'], first_publish_year: 1910, cover_i: 123, edition_count: 2, has_fulltext: true });
  assert.equal(record.title, 'A Real Book');
  assert.deepEqual(record.authors, ['A. Writer']);
  assert.equal(record.year, 1910);
  assert.equal(record.cover, 'https://covers.openlibrary.org/b/id/123-M.jpg');
  assert.equal(record.recordUrl, 'https://openlibrary.org/works/OL1W');
  assert.equal(record.isbn, '');
});

test('Open Library normalization handles incomplete records', () => {
  const record = normalizeBookResult({});
  assert.equal(record.title, 'Untitled book');
  assert.equal(record.cover, '');
  assert.equal(record.authors.length, 0);
  assert.equal(record.recordUrl, 'https://openlibrary.org');
});

test('reader pagination preserves all words and produces multiple pages', () => {
  const words = Array.from({ length: 520 }, (_, i) => `word${i}`);
  const pages = splitIntoPages(words.join(' '), 100);
  assert.ok(pages.length >= 5);
  assert.equal(pages.join(' ').split(/\s+/).length, 520);
  assert.equal(pages[0].split(/\s+/)[0], 'word0');
  assert.equal(pages.at(-1).split(/\s+/).at(-1), 'word519');
});

test('reader pagination returns no pages for empty text and one for a short text', () => {
  assert.deepEqual(splitIntoPages('   '), []);
  assert.deepEqual(splitIntoPages('A short public-domain passage.'), ['A short public-domain passage.']);
});


test('digital library contains real source-linked open textbooks with licence metadata', () => {
  assert.ok(DIGITAL_BOOKS.length >= 9);
  for (const book of DIGITAL_BOOKS) {
    assert.ok(book.title);
    assert.ok(book.authors.length > 0);
    assert.ok(/^https:\/\//.test(book.readUrl));
    assert.ok(/^https:\/\//.test(book.sourceUrl));
    assert.ok(book.license);
    assert.ok(book.publisher);
  }
  assert.ok(DIGITAL_BOOKS.some(book => book.id === 'think-python-3e'));
  assert.ok(DIGITAL_BOOKS.some(book => book.id === 'think-python-2e' && book.pdfUrl));
  assert.ok(DIGITAL_BOOKS.some(book => book.id === 'college-physics-2e'));
  assert.ok(DIGITAL_BOOKS.some(book => book.id === 'current-emerging-computing-technology' && book.pdfUrl));
  assert.ok(DIGITAL_BOOKS.every(book => book.readUrl.startsWith('https://') && book.sourceUrl.startsWith('https://')));
  assert.equal(isTrustedDigitalBookPdfUrl('https://greenteapress.com/thinkpython2/thinkpython2.pdf'), true);
  assert.equal(isTrustedDigitalBookPdfUrl('https://untrusted.example/book.pdf'), false);
  assert.equal(isTrustedDigitalBookPdfUrl('http://greenteapress.com/book.pdf'), false);
});

test('digital library provides multiple source-hosted PDFs for the in-app page-flip reader', () => {
  const pdfBooks = DIGITAL_BOOKS.filter(book => Boolean(book.pdfUrl));
  assert.ok(pdfBooks.length >= 6, `Expected at least 6 page-flip-ready OER PDFs, found ${pdfBooks.length}`);
  for (const book of pdfBooks) {
    assert.ok(isTrustedDigitalBookPdfUrl(book.pdfUrl), `${book.title} should use an approved HTTPS PDF host`);
    assert.ok(book.readUrl && book.sourceUrl && book.license, `${book.title} must include reading, source and licence links`);
  }
});

test('digital library search and subject filters return only matching books', () => {
  const programming = filterDigitalBooks('python');
  assert.ok(programming.length >= 3);
  assert.ok(programming.every(book => book.subject === 'Computer Science'));
  const maths = filterDigitalBooks('', 'Mathematics');
  assert.deepEqual(maths.map(book => book.id).sort(), ['calculus-volume-1', 'prealgebra-2e']);
  assert.ok(DIGITAL_SUBJECTS.includes('Computer Science'));
});


test('PDF renderer fits a page to the reader while rendering at high pixel density', () => {
  const fit = calculatePdfRenderMetrics(612, 792, 560, 760, 1, 1);
  const zoomed = calculatePdfRenderMetrics(612, 792, 560, 760, 1.5, 2);
  assert.equal(fit.outputScale, 2);
  assert.equal(zoomed.outputScale, 2);
  assert.ok(zoomed.scale > fit.scale);
  assert.ok(fit.scale > 0);
});

test('PDF renderer clamps zoom and device pixel ratio to safe bounds', () => {
  const low = calculatePdfRenderMetrics(612, 792, 390, 600, 0.1, 0.5);
  const high = calculatePdfRenderMetrics(612, 792, 390, 600, 4, 8);
  assert.equal(low.outputScale, 2);
  assert.equal(high.outputScale, 3);
  const fit = calculatePdfRenderMetrics(612, 792, 390, 600, 1, 1);
  assert.ok(low.scale < fit.scale);
  assert.ok(high.scale > fit.scale);
  assert.throws(() => calculatePdfRenderMetrics(0, 792, 390, 600), /positive numbers/);
});
