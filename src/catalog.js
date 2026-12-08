const CACHE_PREFIX = 'rebook.openlibrary.cache.v1.';
const CACHE_MS = 6 * 60 * 60 * 1000;

export function normalizeBookResult(doc) {
  return {
    key: doc.key || '',
    title: doc.title || 'Untitled book',
    authors: Array.isArray(doc.author_name) ? doc.author_name : [],
    year: doc.first_publish_year || null,
    cover: doc.cover_i ? `https://covers.openlibrary.org/b/id/${Number(doc.cover_i)}-M.jpg` : '',
    isbn: Array.isArray(doc.isbn) ? doc.isbn[0] : '',
    editions: Number(doc.edition_count || 0),
    languages: Array.isArray(doc.language) ? doc.language.slice(0, 4) : [],
    subjects: Array.isArray(doc.subject) ? doc.subject.slice(0, 4) : [],
    hasFullText: doc.has_fulltext === true,
    recordUrl: doc.key ? `https://openlibrary.org${doc.key}` : 'https://openlibrary.org'
  };
}

function cacheGet(query) {
  try {
    const value = JSON.parse(localStorage.getItem(CACHE_PREFIX + query) || 'null');
    if (value && Date.now() - value.savedAt < CACHE_MS) return value.data;
  } catch { /* Ignore malformed or blocked cache entries. */ }
  return null;
}

function cacheSet(query, data) {
  try { localStorage.setItem(CACHE_PREFIX + query, JSON.stringify({ savedAt: Date.now(), data })); }
  catch { /* Caching is optional; search should still work if storage is full. */ }
}

export async function searchOpenLibrary(query, page = 1) {
  const clean = String(query || '').trim();
  if (clean.length < 2) throw new Error('Enter at least two characters to search the catalogue.');
  const cacheKey = `${clean.toLowerCase()}::${page}`;
  const cached = cacheGet(cacheKey);
  if (cached) return { ...cached, cached: true };
  const params = new URLSearchParams({
    q: clean,
    page: String(page),
    limit: '18',
    fields: 'key,title,author_name,first_publish_year,cover_i,isbn,edition_count,language,subject,has_fulltext'
  });
  const response = await fetch(`https://openlibrary.org/search.json?${params.toString()}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined
  });
  if (!response.ok) throw new Error(`Open Library search returned ${response.status}. Please try again shortly.`);
  const json = await response.json();
  const result = {
    total: Number(json.numFound || 0),
    page,
    docs: (json.docs || []).map(normalizeBookResult),
    cached: false
  };
  cacheSet(cacheKey, result);
  return result;
}

export const SUBJECT_QUERIES = [
  { label: 'Computer science', query: 'computer science' },
  { label: 'Mathematics', query: 'mathematics textbook' },
  { label: 'Engineering', query: 'engineering' },
  { label: 'Literature', query: 'classic literature' },
  { label: 'Economics', query: 'economics' },
  { label: 'Science', query: 'science' }
];
