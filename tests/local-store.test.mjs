import test from 'node:test';
import assert from 'node:assert/strict';
import { LocalStore } from '../src/data.js';

class FakeRequest {
  constructor(tx, operation) {
    this.result = undefined;
    this.error = null;
    this.onsuccess = null;
    this.onerror = null;
    tx.pending += 1;
    queueMicrotask(() => {
      if (tx.aborted) return;
      try {
        this.result = operation();
        this.onsuccess?.({ target: this });
      } catch (error) {
        this.error = error;
        this.onerror?.({ target: this });
      } finally {
        tx.pending -= 1;
        tx.maybeComplete();
      }
    });
  }
}

class FakeTransaction {
  constructor(db, names) {
    this.db = db; this.names = names; this.pending = 0; this.aborted = false; this.completed = false;
    this.oncomplete = null; this.onerror = null; this.onabort = null;
  }
  objectStore(name) {
    if (!this.names.includes(name)) throw new Error(`Store ${name} not in transaction`);
    const map = this.db.stores.get(name);
    return {
      getAll: () => new FakeRequest(this, () => [...map.values()]),
      get: id => new FakeRequest(this, () => map.get(id)),
      add: record => new FakeRequest(this, () => { if (map.has(record.id)) throw new Error('duplicate key'); map.set(record.id, structuredClone(record)); return record.id; }),
      put: record => new FakeRequest(this, () => { map.set(record.id, structuredClone(record)); return record.id; }),
      delete: id => new FakeRequest(this, () => map.delete(id))
    };
  }
  abort() { this.aborted = true; queueMicrotask(() => this.onabort?.()); }
  maybeComplete() {
    queueMicrotask(() => {
      if (!this.aborted && !this.completed && this.pending === 0) { this.completed = true; this.oncomplete?.(); }
    });
  }
}
class FakeDB {
  constructor() { this.stores = new Map(['books', 'requests', 'wishlists'].map(name => [name, new Map()])); }
  transaction(names) { return new FakeTransaction(this, Array.isArray(names) ? names : [names]); }
}

function makeStore() { return new LocalStore(new FakeDB()); }

const owner = { id: 'owner-1', display_name: 'Owner', account_type: 'individual', institution_name: '' };
const borrower = { id: 'borrower-1', display_name: 'Borrower', account_type: 'individual', institution_name: '' };

function bookInput(type = 'lend') {
  return { title: 'Data Structures', author: 'A. Author', isbn: '', category: 'Computer Science', language: 'English', edition: '2025', book_condition: 'Good', exchange_type: type, description: '', cover_url: '', handover_note: 'Campus handover' };
}

test('local circulation follows pending → accepted → issued → return requested → completed', async () => {
  const store = makeStore();
  const book = await store.createBook(bookInput('lend'), owner);
  const request = await store.createRequest({ book_id: book.id, message: 'I need this for class.' }, borrower);
  assert.equal(request.status, 'pending');
  assert.equal((await store.get('books', book.id)).status, 'available');

  await store.transitionRequest(request.id, 'accept', owner);
  assert.equal((await store.get('requests', request.id)).status, 'accepted');
  assert.equal((await store.get('books', book.id)).status, 'reserved');

  await store.transitionRequest(request.id, 'issue', owner);
  assert.equal((await store.get('requests', request.id)).status, 'issued');
  assert.equal((await store.get('books', book.id)).status, 'borrowed');

  await store.transitionRequest(request.id, 'request-return', borrower);
  assert.equal((await store.get('requests', request.id)).status, 'return_requested');
  await store.transitionRequest(request.id, 'complete-return', owner);
  assert.equal((await store.get('requests', request.id)).status, 'completed');
  assert.equal((await store.get('books', book.id)).status, 'available');
});

test('local circulation rejects self-requests and a second request after reservation', async () => {
  const store = makeStore();
  const book = await store.createBook(bookInput(), owner);
  await assert.rejects(store.createRequest({ book_id: book.id }, owner), /own listing/);
  const request = await store.createRequest({ book_id: book.id }, borrower);
  await store.transitionRequest(request.id, 'accept', owner);
  await assert.rejects(store.createRequest({ book_id: book.id }, { ...borrower, id: 'borrower-2' }), /no longer available/);
});

test('local owner cannot remove a reserved or borrowed copy; available copies are withdrawn, not erased', async () => {
  const store = makeStore();
  const book = await store.createBook(bookInput(), owner);
  const request = await store.createRequest({ book_id: book.id }, borrower);
  await store.transitionRequest(request.id, 'accept', owner);
  await assert.rejects(store.deleteBook(book.id, owner), /active transaction/);
  await store.transitionRequest(request.id, 'issue', owner);
  await assert.rejects(store.deleteBook(book.id, owner), /active transaction/);
  await store.transitionRequest(request.id, 'request-return', borrower);
  await store.transitionRequest(request.id, 'complete-return', owner);
  await store.deleteBook(book.id, owner);
  assert.equal((await store.get('books', book.id)).status, 'withdrawn');
});

test('donation handover marks the book transferred and closes the request', async () => {
  const store = makeStore();
  const book = await store.createBook(bookInput('donate'), owner);
  const request = await store.createRequest({ book_id: book.id }, borrower);
  await store.transitionRequest(request.id, 'accept', owner);
  await store.transitionRequest(request.id, 'issue', owner);
  assert.equal((await store.get('requests', request.id)).status, 'completed');
  assert.equal((await store.get('books', book.id)).status, 'transferred');
});


test('local workspace blocks duplicate active requests from the same member', async () => {
  const store = makeStore();
  const book = await store.createBook(bookInput(), owner);
  await store.createRequest({ book_id: book.id }, borrower);
  await assert.rejects(store.createRequest({ book_id: book.id }, borrower), /already have an active request/);
});

test('declined request leaves the physical copy available', async () => {
  const store = makeStore();
  const book = await store.createBook(bookInput(), owner);
  const request = await store.createRequest({ book_id: book.id }, borrower);
  await store.transitionRequest(request.id, 'decline', owner);
  assert.equal((await store.get('requests', request.id)).status, 'rejected');
  assert.equal((await store.get('books', book.id)).status, 'available');
});
