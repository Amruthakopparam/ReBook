const DB_NAME = 'rebook-campus-mvp';
const DB_VERSION = 1;
const LOCAL_PROFILE_KEY = 'rebook.local.profile.v1';
const LOCAL_PROFILES_KEY = 'rebook.local.profiles.v1';
const STORES = ['books', 'requests', 'wishlists'];

const uid = () => globalThis.crypto?.randomUUID?.() || `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
const now = () => new Date().toISOString();

function openLocalDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) {
      reject(new Error('This browser does not support IndexedDB. Please use a current version of Chrome, Edge, Firefox or Safari.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const store of STORES) {
        if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open the local database.'));
  });
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('A local database request failed.'));
  });
}

export class LocalStore {
  constructor(db) { this.db = db; this.mode = 'local'; }

  async all(store) {
    const tx = this.db.transaction(store, 'readonly');
    return requestResult(tx.objectStore(store).getAll());
  }
  async add(store, record) {
    const tx = this.db.transaction(store, 'readwrite');
    const result = requestResult(tx.objectStore(store).add(record));
    await result;
    return record;
  }
  async put(store, record) {
    const tx = this.db.transaction(store, 'readwrite');
    const result = requestResult(tx.objectStore(store).put(record));
    await result;
    return record;
  }
  async get(store, id) {
    const tx = this.db.transaction(store, 'readonly');
    return requestResult(tx.objectStore(store).get(id));
  }
  async remove(store, id) {
    const tx = this.db.transaction(store, 'readwrite');
    await requestResult(tx.objectStore(store).delete(id));
  }
  getStoredProfile() {
    try { return JSON.parse(localStorage.getItem(LOCAL_PROFILE_KEY) || 'null'); }
    catch { return null; }
  }
  listLocalProfiles() {
    try { return JSON.parse(localStorage.getItem(LOCAL_PROFILES_KEY) || '[]'); }
    catch { return []; }
  }
  getLocalProfile(id) { return this.listLocalProfiles().find(profile => profile.id === id) || null; }
  activateLocalProfile(id) {
    const profile = this.getLocalProfile(id);
    if (!profile) throw new Error('That local profile could not be found.');
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
    return profile;
  }
  storeProfile(profile) {
    const profiles = this.listLocalProfiles();
    const index = profiles.findIndex(item => item.id === profile.id);
    if (index >= 0) profiles[index] = profile; else profiles.push(profile);
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(profiles));
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
    return profile;
  }
  async signInLocal(profile) { return this.storeProfile(profile); }
  async signOut() { localStorage.removeItem(LOCAL_PROFILE_KEY); }
  async getProfile(user) { return user; }
  async saveProfile(profile) { return this.storeProfile(profile); }

  async listBooks() {
    const books = await this.all('books');
    return books.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async createBook(input, profile) {
    const record = {
      id: uid(), owner_id: profile.id, owner_name: profile.display_name,
      owner_type: profile.account_type, institution_name: profile.institution_name || '',
      ...input, status: 'available', created_at: now(), updated_at: now()
    };
    await this.add('books', record);
    return record;
  }
  async updateBook(id, patch) {
    const old = await this.get('books', id);
    if (!old) throw new Error('This book listing could not be found.');
    const updated = { ...old, ...patch, updated_at: now() };
    await this.put('books', updated);
    return updated;
  }
  async deleteBook(id, profile) {
    const book = await this.get('books', id);
    if (!book || book.owner_id !== profile.id) throw new Error('Only the listing owner can remove this book.');
    if (['reserved', 'borrowed'].includes(book.status)) throw new Error('This book has an active transaction and cannot be removed yet.');
    await this.put('books', { ...book, status: 'withdrawn', updated_at: now() });
  }
  async listRequests() {
    const requests = await this.all('requests');
    return requests.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async createRequest(input, profile) {
    const tx = this.db.transaction(['books', 'requests'], 'readwrite');
    const books = tx.objectStore('books');
    const reqs = tx.objectStore('requests');
    let result;
    let failure;
    const bookReq = books.get(input.book_id);
    bookReq.onsuccess = () => {
      const book = bookReq.result;
      if (!book) { failure = new Error('This book listing no longer exists.'); tx.abort(); return; }
      if (book.owner_id === profile.id) { failure = new Error('You cannot request your own listing.'); tx.abort(); return; }
      if (book.status !== 'available') { failure = new Error('This book is no longer available.'); tx.abort(); return; }
      const priorReq = reqs.getAll();
      priorReq.onsuccess = () => {
        const duplicate = (priorReq.result || []).some(row => row.book_id === book.id && row.requester_id === profile.id && ['pending', 'accepted', 'issued', 'return_requested'].includes(row.status));
        if (duplicate) { failure = new Error('You already have an active request for this book.'); tx.abort(); return; }
        const request = {
          id: uid(), book_id: book.id, book_title: book.title, book_type: book.exchange_type,
          owner_id: book.owner_id, owner_name: book.owner_name,
          requester_id: profile.id, requester_name: profile.display_name,
          request_type: book.exchange_type, offered_book_title: input.offered_book_title || '',
          message: input.message || '', status: 'pending', created_at: now(), updated_at: now()
        };
        reqs.add(request);
        result = request;
      };
    };
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(failure || tx.error || new Error('Could not create the request.'));
      tx.onabort = () => reject(failure || tx.error || new Error('The request was cancelled.'));
    });
  }
  async transitionRequest(id, action, profile) {
    const tx = this.db.transaction(['books', 'requests'], 'readwrite');
    const requests = tx.objectStore('requests');
    const books = tx.objectStore('books');
    let result;
    let failure;
    const requestReq = requests.get(id);
    requestReq.onsuccess = () => {
      const request = requestReq.result;
      if (!request) { failure = new Error('Request not found.'); tx.abort(); return; }
      const isOwner = request.owner_id === profile.id;
      const isRequester = request.requester_id === profile.id;
      const update = (patch) => {
        result = { ...request, ...patch, updated_at: now() };
        requests.put(result);
      };
      if (action === 'accept' || action === 'decline') {
        if (!isOwner || request.status !== 'pending') { failure = new Error('Only the listing owner can respond to a pending request.'); tx.abort(); return; }
        const next = action === 'accept' ? 'accepted' : 'rejected';
        update({ status: next });
        if (action === 'accept') {
          const b = books.get(request.book_id);
          b.onsuccess = () => {
            if (!b.result || b.result.status !== 'available') { failure = new Error('This book has already been reserved.'); tx.abort(); return; }
            books.put({ ...b.result, status: 'reserved', updated_at: now() });
          };
        }
      } else if (action === 'issue') {
        if (!isOwner || request.status !== 'accepted') { failure = new Error('Only the owner can confirm handover after accepting.'); tx.abort(); return; }
        update({ status: request.request_type === 'lend' ? 'issued' : 'completed', completed_at: request.request_type === 'lend' ? null : now() });
        const b = books.get(request.book_id);
        b.onsuccess = () => { if (b.result) books.put({ ...b.result, status: request.request_type === 'lend' ? 'borrowed' : 'transferred', updated_at: now() }); };
      } else if (action === 'request-return') {
        if (!isRequester || request.status !== 'issued' || request.request_type !== 'lend') { failure = new Error('Only the borrower can request a return for an issued loan.'); tx.abort(); return; }
        update({ status: 'return_requested' });
      } else if (action === 'complete-return') {
        if (!isOwner || request.status !== 'return_requested') { failure = new Error('Only the owner can confirm the returned book.'); tx.abort(); return; }
        update({ status: 'completed', completed_at: now() });
        const b = books.get(request.book_id);
        b.onsuccess = () => { if (b.result) books.put({ ...b.result, status: 'available', updated_at: now() }); };
      } else {
        failure = new Error('Unsupported request action.'); tx.abort(); return;
      }
    };
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(failure || tx.error || new Error('Could not update the request.'));
      tx.onabort = () => reject(failure || tx.error || new Error('The update was cancelled.'));
    });
  }
  async listWishlists() {
    const rows = await this.all('wishlists');
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  async createWishlist(input, profile) {
    const row = {
      id: uid(), user_id: profile.id, user_name: profile.display_name,
      title: input.title, author: input.author || '', category: input.category || '',
      notes: input.notes || '', is_active: true, created_at: now()
    };
    await this.add('wishlists', row);
    return row;
  }
  async deleteWishlist(id, profile) {
    const row = await this.get('wishlists', id);
    if (!row || row.user_id !== profile.id) throw new Error('You can only remove your own wishlist request.');
    await this.remove('wishlists', id);
  }
  async close() { this.db.close(); }
}

class SupabaseStore {
  constructor(client) { this.client = client; this.mode = 'supabase'; }
  async getSession() {
    const { data, error } = await this.client.auth.getSession();
    if (error) throw error;
    return data.session;
  }
  async signIn(email, password) {
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data.user?.email_confirmed_at) { await this.client.auth.signOut(); throw new Error('Please verify your email address before signing in. Check your inbox for the confirmation link.'); }
    return data.user;
  }
  async signInWithGoogle() {
    const { data, error } = await this.client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/` } });
    if (error) throw error;
    return data;
  }
  async resetPassword(email) {
    const { error } = await this.client.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/?password-reset=1` });
    if (error) throw error;
  }
  async updatePassword(password) {
    const { error } = await this.client.auth.updateUser({ password });
    if (error) throw error;
  }
  async resendVerification(email) {
    const { error } = await this.client.auth.resend({ type: 'signup', email });
    if (error) throw error;
  }
  async verifyCollegeDomain() {
    const { data, error } = await this.client.rpc('verify_my_college_domain');
    if (error) throw error;
    return data;
  }
  async signUp(email, password, meta) {
    const { data, error } = await this.client.auth.signUp({ email, password, options: { data: meta, emailRedirectTo: `${window.location.origin}/` } });
    if (error) throw error;
    return data;
  }
  async signOut() {
    const { error } = await this.client.auth.signOut();
    if (error) throw error;
  }
  onAuthChange(callback) {
    const { data } = this.client.auth.onAuthStateChange((event, session) => callback(session, event));
    return () => data.subscription.unsubscribe();
  }
  async getProfile(user) {
    if (!user) return null;
    const { data, error } = await this.client.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (error) throw error;
    return data;
  }
  async saveProfile(profile) {
    const row = { id: profile.id, display_name: profile.display_name, account_type: profile.account_type, institution_name: profile.institution_name || '', preferred_language: profile.preferred_language || 'en' };
    const { data, error } = await this.client.from('profiles').upsert(row).select().single();
    if (error) throw error;
    return data;
  }
  async listBooks() {
    const { data, error } = await this.client.from('books').select('*').order('created_at', { ascending: false }).limit(300);
    if (error) throw error;
    const owners = [...new Set((data || []).map(x => x.owner_id))];
    let profiles = [];
    if (owners.length) {
      const response = await this.client.from('profiles').select('id,display_name,account_type,institution_name').in('id', owners);
      if (response.error) throw response.error;
      profiles = response.data || [];
    }
    const byId = new Map(profiles.map(x => [x.id, x]));
    return (data || []).map(book => ({ ...book, owner_name: byId.get(book.owner_id)?.display_name || 'Community member', owner_type: byId.get(book.owner_id)?.account_type || 'individual', institution_name: byId.get(book.owner_id)?.institution_name || '' }));
  }
  async createBook(input, profile) {
    const { data, error } = await this.client.from('books').insert({ ...input, owner_id: profile.id }).select().single();
    if (error) throw error;
    return { ...data, owner_name: profile.display_name, owner_type: profile.account_type, institution_name: profile.institution_name || '' };
  }
  async updateBook(id, patch) {
    const { data, error } = await this.client.from('books').update(patch).eq('id', id).select().single();
    if (error) throw error;
    return data;
  }
  async deleteBook(id) {
    const { error } = await this.client.rpc('withdraw_book_listing', { p_book_id: id });
    if (error) throw error;
  }
  async listRequests() {
    const { data, error } = await this.client.from('book_requests').select('*').order('created_at', { ascending: false }).limit(300);
    if (error) throw error;
    const ids = [...new Set((data || []).flatMap(x => [x.owner_id, x.requester_id]))];
    const bookIds = [...new Set((data || []).map(x => x.book_id))];
    let profiles = [];
    let books = [];
    if (ids.length) {
      const response = await this.client.from('profiles').select('id,display_name').in('id', ids);
      if (response.error) throw response.error;
      profiles = response.data || [];
    }
    if (bookIds.length) {
      const response = await this.client.from('books').select('id,title').in('id', bookIds);
      if (response.error) throw response.error;
      books = response.data || [];
    }
    const byId = new Map(profiles.map(x => [x.id, x.display_name]));
    const bookById = new Map(books.map(x => [x.id, x.title]));
    return (data || []).map(x => ({ ...x, book_title: bookById.get(x.book_id) || 'Book request', owner_name: byId.get(x.owner_id) || 'Community member', requester_name: byId.get(x.requester_id) || 'Community member' }));
  }
  async createRequest(input) {
    const { data, error } = await this.client.rpc('create_book_request', {
      p_book_id: input.book_id, p_message: input.message || '', p_offered_book_title: input.offered_book_title || ''
    });
    if (error) throw error;
    return data;
  }
  async transitionRequest(id, action) {
    const rpcMap = {
      accept: ['respond_to_book_request', { p_request_id: id, p_accept: true }],
      decline: ['respond_to_book_request', { p_request_id: id, p_accept: false }],
      issue: ['mark_book_handed_over', { p_request_id: id }],
      'request-return': ['request_book_return', { p_request_id: id }],
      'complete-return': ['confirm_book_return', { p_request_id: id }]
    };
    const entry = rpcMap[action];
    if (!entry) throw new Error('Unsupported request action.');
    const { data, error } = await this.client.rpc(entry[0], entry[1]);
    if (error) throw error;
    return data;
  }
  async listWishlists() {
    const { data, error } = await this.client.from('wishlists').select('*').eq('is_active', true).order('created_at', { ascending: false }).limit(300);
    if (error) throw error;
    const ids = [...new Set((data || []).map(x => x.user_id))];
    let profiles = [];
    if (ids.length) {
      const response = await this.client.from('profiles').select('id,display_name').in('id', ids);
      if (response.error) throw response.error;
      profiles = response.data || [];
    }
    const byId = new Map(profiles.map(x => [x.id, x.display_name]));
    return (data || []).map(x => ({ ...x, user_name: byId.get(x.user_id) || 'Community member' }));
  }
  async createWishlist(input) {
    const { data, error } = await this.client.from('wishlists').insert(input).select().single();
    if (error) throw error;
    return data;
  }
  async deleteWishlist(id) {
    const { error } = await this.client.from('wishlists').delete().eq('id', id);
    if (error) throw error;
  }
}

export async function createDataLayer() {
  const config = window.REBOOK_CONFIG || {};
  const url = (config.supabaseUrl || '').trim();
  const key = (config.supabaseAnonKey || '').trim();
  if (url && key) {
    try {
      const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
      const client = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
      return new SupabaseStore(client);
    } catch (error) {
      throw new Error(`Supabase could not be loaded. Check the network connection and configuration. ${error.message || ''}`);
    }
  }
  if (url || key) throw new Error('Both Supabase Project URL and anon/publishable key are required.');
  const db = await openLocalDB();
  return new LocalStore(db);
}
