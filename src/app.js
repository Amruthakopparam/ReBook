import { createDataLayer } from './data.js';
import { searchOpenLibrary, SUBJECT_QUERIES } from './catalog.js';
import { calculatePdfRenderMetrics, readLocalBookFile, readRemoteBookPdf } from './reader.js';
import { DIGITAL_BOOKS, DIGITAL_SUBJECTS, filterDigitalBooks } from './digital-library.js';

const app = document.querySelector('#app');
const state = {
  store: null, user: null, profile: null, page: 'dashboard', lang: 'en', publicLibrary: false,
  books: [], requests: [], wishlists: [], loading: false, error: '',
  discoverTab: 'campus', physicalSearch: '', physicalCategory: 'All',
  catalogQuery: '', catalogPage: 1, catalogResults: [], catalogTotal: 0,
  catalogLoading: false, catalogError: '', catalogCached: false,
  modal: null, prefillBook: null, selectedBook: null, requestTab: 'incoming',
  reader: null, readerIndex: 0, readerTurning: false, readerZoom: 1,
  digitalQuery: '', digitalSubject: 'All subjects', digitalReadError: null,
  authMode: 'login', authMessage: '', authEmail: '', toast: '', busy: false, passwordRecovery: new URLSearchParams(location.search).has('password-reset')
};

const palette = { cafe: '#4C3D19', kombu: '#354024', moss: '#889063', tan: '#CFBB99', bone: '#E5D7C4' };
const copy = {
  en: {
    dashboard: 'Overview', digital: 'Digital library', digitalKicker: 'OPEN EDUCATIONAL RESOURCES', digitalTitle: 'Digital Library', digitalIntro: 'Browse full-text books that are free to read online from their authors or official publishers. This collection is separate from physical campus listings.', digitalShelfKicker: 'A REAL DIGITAL SHELF', digitalShelfTitle: 'Read. Learn. Keep exploring.', digitalShelfBody: 'Curated open educational books with direct access to the original reading websites. No sample titles, scraped book files or unauthorised copies are hosted here.', digitalSearchPlaceholder: 'Search books, authors or subjects', digitalSearchButton: 'Search', digitalResultsNote: 'Full text from official sources · selected PDFs support page-flip reading in ReBook', freeToRead: 'FREE TO READ', readOnline: 'Read online', sourceLicense: 'Source & licence', digitalEmptyTitle: 'No matching digital books', digitalEmptyBody: 'Try another title, author or subject.', flipPromoKicker: 'IN-APP PAGE-TURN READER', flipPromoTitle: 'Prefer the feel of a printed book?', flipPromoBody: 'Selected open-textbook PDFs can open directly in ReBook’s page-flip reader. Other titles open in their publisher’s web reader; download an official PDF and import it here to turn its pages. Files stay in your browser.', openFlipReader: 'Open page-flip reader', digitalLegal: 'Copyright and access: each title remains hosted by its author or publisher. ReBook displays bibliographic details and links to the original full-text source. Licence labels are reproduced from the relevant source pages; always review the current title-specific terms before redistributing or adapting content.', discover: 'Book exchange', shelf: 'My shelf', requests: 'Requests', wishlist: 'Book requests', reader: 'Reading room', settings: 'Profile & settings',
    welcome: 'A book can travel further.', subwelcome: 'Read open-access digital books and share physical copies — one campus at a time.',
    addBook: 'List a book', explore: 'Explore books', browse: 'Browse community shelf',
    booksListed: 'Books listed', available: 'Available now', activeRequests: 'Active requests', reused: 'Completed cycles',
    recent: 'Recently listed', seeAll: 'See all', yourMatches: 'Possible wishlist matches',
    noListings: 'No books listed yet', noListingsText: 'Start the campus shelf by listing a book you can lend, donate or exchange.',
    campusShelf: 'Campus shelf', externalCatalog: 'Global catalogue', searchBooks: 'Search title, author, ISBN or subject', search: 'Search',
    physicalNote: 'Books listed by members of this campus workspace. Only listings marked available can be requested.',
    catalogNote: 'Bibliographic metadata from Open Library. A catalogue record does not mean a physical copy is available on campus or that a digital copy is free to read.',
    myShelf: 'Your listings', allBooks: 'All books', noRequests: 'No requests yet', noRequestsText: 'When someone requests one of your books, it will appear here. Requests you send will also be tracked here.',
    incoming: 'Incoming', outgoing: 'Sent by me', noWishlist: 'No book requests posted', noWishlistText: 'Tell the community what you are looking for. Matching listings will be highlighted when available.',
    addNeed: 'Post a book request', digitalRoom: 'Your private reading room', readerText: 'Open a legally obtained text file from your device. It stays in this browser and is not uploaded.',
    importBook: 'Open a text / Markdown book', readerFormats: 'Supported: .txt, .md and .html · Up to 8 MB · No files are uploaded',
    localMode: 'Local workspace', sharedMode: 'Shared campus workspace', localMessage: 'Your records are saved only in this browser on this device. Add Supabase configuration to enable a shared, multi-user deployment.',
    sharedMessage: 'Signed-in workspace connected to Supabase. Listings are shared with authenticated members under database access policies.',
    profile: 'Profile', account: 'Account type', individual: 'Individual', institution: 'Institution', institutionName: 'Institution name', language: 'Language', english: 'English', kannada: 'Kannada', save: 'Save changes', signOut: 'Sign out',
    availableTag: 'Available', reserved: 'Reserved', borrowed: 'Borrowed', transferred: 'Transferred', completed: 'Completed', pending: 'Pending', accepted: 'Accepted', rejected: 'Declined', issued: 'On loan', return_requested: 'Return requested',
    donate: 'Donate', lend: 'Lend', exchange: 'Exchange', condition: 'Condition', author: 'Author', title: 'Book title', category: 'Subject / category', languageLabel: 'Book language', edition: 'Edition / year', isbn: 'ISBN (optional)', description: 'Notes about the copy', handover: 'Handover arrangement', campusHandover: 'Campus handover',
    likeNew: 'Like new', good: 'Good', acceptable: 'Acceptable', heavilyUsed: 'Heavily used', listTitle: 'Add a physical book', listIntro: 'List one physical copy you own or manage. This creates a campus listing — not an e-book.',
    sendRequest: 'Request this book', requestIntro: 'Send a request to the listing owner. Agree on the handover separately through your institution.', message: 'Message (optional)', offeredBook: 'Book you can offer in exchange',
    request: 'Request', approve: 'Accept', decline: 'Decline', markHandover: 'Confirm handover', requestReturn: 'Request return', confirmReturn: 'Confirm return', remove: 'Remove listing', removeWishlist: 'Remove request', cancel: 'Cancel', close: 'Close',
    openRecord: 'Open catalogue record', checkAccess: 'Check digital access', listCopy: 'List a physical copy', metadataOnly: 'Metadata only', noResults: 'No matching records found', noResultsText: 'Try another title, author or subject.',
    searchHint: 'Try “computer science”, “mathematics” or a book title.', matches: 'Potential matches', by: 'by', from: 'Listed by', conditionGood: 'Condition',
    status: 'Status', type: 'Type', created: 'Listed', notes: 'Additional details', needTitle: 'Book you are looking for', needAuthor: 'Preferred author (optional)', needCategory: 'Subject (optional)',
    saveRequest: 'Post request', listSubmit: 'Publish listing', signedIn: 'Welcome back', register: 'Create account', login: 'Sign in', displayName: 'Your name', email: 'Email address', password: 'Password',
    createLocal: 'Continue in this browser', localIntro: 'This is a private local workspace. No password or account is created. Your data stays in this browser.', authIntro: 'Sign in to your campus workspace or create an account. New accounts may require email confirmation.',
    noData: 'Nothing here yet', noDataHint: 'Your activity will appear here as you use the platform.', 
    catalogueBy: 'Open Library catalogue', resultCount: 'catalogue results',
    importSuccess: 'Book opened in your private reading room.', copied: 'Saved successfully.',
    deleteConfirm: 'Remove this listing? This cannot be undone.',
    institutionHelp: 'Institution accounts are self-declared in this MVP. Verify institutional representatives manually before treating their listings as officially endorsed.',
    campusOnly: 'Campus-first pilot',
    safety: 'For safety, do not publish personal addresses or phone numbers. Arrange handovers through an agreed campus location.',
    startSearch: 'Search the live global catalogue',
    noBookTitle: 'Untitled book', page: 'Page', of: 'of', previous: 'Previous', next: 'Next', backToShelf: 'Back to reading room',
    readerLegal: 'Only open content you are legally entitled to use. This tool does not verify a file’s copyright status.',
    statsHint: 'Counts are calculated from real listings and transactions in this workspace. No sample records are preloaded.',
    wishlistPublic: 'Community requests', yourWishlist: 'Your requests',
    emptyPhysical: 'No community listings match this search.', emptyMyShelf: 'You have not listed any physical books yet.',
    loading: 'Loading…', retry: 'Try again',
    signUpSuccess: 'Account created. Check your email if confirmation is enabled, then sign in.',
    noFullText: 'Open Library has bibliographic information. Reading / lending availability must be checked on its own record.',
    localProfileNote: 'Local mode is intended for development and single-device evaluation, not as a shared public service.'
  },
  kn: {
    dashboard: 'ಅವಲೋಕನ', digital: 'ಡಿಜಿಟಲ್ ಗ್ರಂಥಾಲಯ', digitalKicker: 'ಮುಕ್ತ ಶೈಕ್ಷಣಿಕ ಸಂಪನ್ಮೂಲಗಳು', digitalTitle: 'ಡಿಜಿಟಲ್ ಗ್ರಂಥಾಲಯ', digitalIntro: 'ಲೇಖಕರು ಅಥವಾ ಅಧಿಕೃತ ಪ್ರಕಾಶಕರು ಉಚಿತವಾಗಿ ಓದಲು ಒದಗಿಸಿರುವ ಪೂರ್ಣ ಪಠ್ಯದ ಪುಸ್ತಕಗಳನ್ನು ಇಲ್ಲಿ ಹುಡುಕಿ. ಈ ಸಂಗ್ರಹವು ಭೌತಿಕ ಕ್ಯಾಂಪಸ್ ಪುಸ್ತಕಗಳಿಂದ ಪ್ರತ್ಯೇಕವಾಗಿದೆ.', digitalShelfKicker: 'ಡಿಜಿಟಲ್ ಪುಸ್ತಕ ಸಂಗ್ರಹ', digitalShelfTitle: 'ಓದಿ. ಕಲಿಯಿರಿ. ಅನ್ವೇಷಿಸಿ.', digitalShelfBody: 'ಮೂಲ ಓದುವ ವೆಬ್‌ಸೈಟ್‌ಗಳಿಗೆ ನೇರ ಸಂಪರ್ಕ ಹೊಂದಿರುವ ಮುಕ್ತ ಶೈಕ್ಷಣಿಕ ಪುಸ್ತಕಗಳು. ಅನುಮತಿಯಿಲ್ಲದ ಪುಸ್ತಕ ಪ್ರತಿಗಳನ್ನು ಇಲ್ಲಿ ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ.', digitalSearchPlaceholder: 'ಪುಸ್ತಕ, ಲೇಖಕ ಅಥವಾ ವಿಷಯ ಹುಡುಕಿ', digitalSearchButton: 'ಹುಡುಕಿ', digitalResultsNote: 'ಅಧಿಕೃತ ಮೂಲಗಳಲ್ಲಿ ಪೂರ್ಣ ಪಠ್ಯ · ಆಯ್ದ PDF ಗಳಿಗೆ ReBook ಪುಟ ತಿರುಗಿಸುವ ಓದುಗ', freeToRead: 'ಉಚಿತ ಓದು', readOnline: 'ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಓದಿ', sourceLicense: 'ಮೂಲ ಮತ್ತು ಪರವಾನಗಿ', digitalEmptyTitle: 'ಹೊಂದುವ ಡಿಜಿಟಲ್ ಪುಸ್ತಕಗಳಿಲ್ಲ', digitalEmptyBody: 'ಬೇರೆ ಶೀರ್ಷಿಕೆ, ಲೇಖಕ ಅಥವಾ ವಿಷಯವನ್ನು ಪ್ರಯತ್ನಿಸಿ.', flipPromoKicker: 'ಪುಟ ತಿರುಗಿಸುವ ಓದುಗ', flipPromoTitle: 'ಮುದ್ರಿತ ಪುಸ್ತಕದ ಅನುಭವ ಬೇಕೇ?', flipPromoBody: 'ಆಯ್ದ ಮುಕ್ತ ಪಠ್ಯಪುಸ್ತಕಗಳ PDF ಗಳನ್ನು ReBook ನಲ್ಲೇ ಪುಟ ತಿರುಗಿಸುವ ಓದುಗದಲ್ಲಿ ತೆರೆಯಬಹುದು. ಉಳಿದ ಪುಸ್ತಕಗಳನ್ನು ಪ್ರಕಾಶಕರ ವೆಬ್‌ರೀಡರ್‌ನಲ್ಲಿ ಓದಿ ಅಥವಾ ಅಧಿಕೃತ PDF ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ ಇಲ್ಲಿ ತೆರೆಯಿರಿ. ಫೈಲ್ ನಿಮ್ಮ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಇರುತ್ತದೆ.', openFlipReader: 'ಪುಟ ತಿರುಗಿಸುವ ಓದುಗ ತೆರೆಯಿರಿ', digitalLegal: 'ಹಕ್ಕುಸ್ವಾಮ್ಯ ಮತ್ತು ಪ್ರವೇಶ: ಪ್ರತಿಯೊಂದು ಪುಸ್ತಕವೂ ಅದರ ಲೇಖಕ ಅಥವಾ ಪ್ರಕಾಶಕರ ಮೂಲ ವೆಬ್‌ಸೈಟ್‌ನಲ್ಲೇ ಇರುತ್ತದೆ. ಮರುಹಂಚಿಕೆ ಅಥವಾ ರೂಪಾಂತರ ಮಾಡುವ ಮೊದಲು ಪ್ರಸ್ತುತ ಪರವಾನಗಿ ನಿಯಮಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.', discover: 'ಪುಸ್ತಕ ವಿನಿಮಯ', shelf: 'ನನ್ನ ಸಂಗ್ರಹ', requests: 'ವಿನಂತಿಗಳು', wishlist: 'ಪುಸ್ತಕ ಬೇಡಿಕೆಗಳು', reader: 'ಓದುವ ಕೊಠಡಿ', settings: 'ಪ್ರೊಫೈಲ್ ಮತ್ತು ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
    welcome: 'ಒಂದು ಪುಸ್ತಕ ಇನ್ನಷ್ಟು ದೂರ ಪ್ರಯಾಣಿಸಬಹುದು.', subwelcome: 'ಮುಕ್ತ ಡಿಜಿಟಲ್ ಪುಸ್ತಕಗಳನ್ನು ಓದಿ, ಭೌತಿಕ ಪುಸ್ತಕಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಿ.', addBook: 'ಪುಸ್ತಕ ಸೇರಿಸಿ', explore: 'ಪುಸ್ತಕಗಳನ್ನು ಅನ್ವೇಷಿಸಿ', browse: 'ಸಮುದಾಯ ಸಂಗ್ರಹ ನೋಡಿ',
    booksListed: 'ಪಟ್ಟಿಯಲ್ಲಿರುವ ಪುಸ್ತಕಗಳು', available: 'ಲಭ್ಯವಿವೆ', activeRequests: 'ಸಕ್ರಿಯ ವಿನಂತಿಗಳು', reused: 'ಹಂಚಿದ ಪುಸ್ತಕಗಳು', recent: 'ಇತ್ತೀಚೆಗೆ ಸೇರಿಸಿದವು', seeAll: 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ', yourMatches: 'ನಿಮ್ಮ ಬೇಡಿಕೆಗೆ ಹೊಂದಿಕೆಗಳು',
    noListings: 'ಇನ್ನೂ ಪುಸ್ತಕಗಳನ್ನು ಸೇರಿಸಿಲ್ಲ', noListingsText: 'ನೀವು ಸಾಲವಾಗಿ ನೀಡಲು, ದಾನ ಮಾಡಲು ಅಥವಾ ವಿನಿಮಯ ಮಾಡಲು ಬಯಸುವ ಪುಸ್ತಕವನ್ನು ಸೇರಿಸಿ.',
    campusShelf: 'ಕ್ಯಾಂಪಸ್ ಸಂಗ್ರಹ', externalCatalog: 'ಜಾಗತಿಕ ಕ್ಯಾಟಲಾಗ್', searchBooks: 'ಶೀರ್ಷಿಕೆ, ಲೇಖಕ, ISBN ಅಥವಾ ವಿಷಯ ಹುಡುಕಿ', search: 'ಹುಡುಕಿ',
    catalogNote: 'Open Library ಯಿಂದ ಪುಸ್ತಕದ ವಿವರಗಳು. ಕ್ಯಾಟಲಾಗ್ ದಾಖಲೆ ಎಂದರೆ ಕ್ಯಾಂಪಸ್‌ನಲ್ಲಿ ಭೌತಿಕ ಪುಸ್ತಕ ಲಭ್ಯವಿದೆ ಅಥವಾ ಡಿಜಿಟಲ್ ಪ್ರತಿಯನ್ನು ಉಚಿತವಾಗಿ ಓದಬಹುದು ಎಂದಲ್ಲ.',
    myShelf: 'ನಿಮ್ಮ ಪಟ್ಟಿಗಳು', allBooks: 'ಎಲ್ಲಾ ಪುಸ್ತಕಗಳು', noRequests: 'ಇನ್ನೂ ವಿನಂತಿಗಳಿಲ್ಲ', noRequestsText: 'ಯಾರಾದರೂ ನಿಮ್ಮ ಪುಸ್ತಕವನ್ನು ಕೇಳಿದಾಗ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.', incoming: 'ಬಂದಿರುವವು', outgoing: 'ನಾನು ಕಳುಹಿಸಿದವು',
    noWishlist: 'ಪುಸ್ತಕ ಬೇಡಿಕೆಗಳಿಲ್ಲ', noWishlistText: 'ನಿಮಗೆ ಬೇಕಾದ ಪುಸ್ತಕದ ವಿವರವನ್ನು ಸಮುದಾಯದೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಿ.', addNeed: 'ಪುಸ್ತಕ ಬೇಡಿಕೆ ಸೇರಿಸಿ', digitalRoom: 'ನಿಮ್ಮ ಖಾಸಗಿ ಓದುವ ಕೊಠಡಿ', readerText: 'ನಿಮ್ಮ ಸಾಧನದಲ್ಲಿರುವ ಕಾನೂನುಬದ್ಧ ಪಠ್ಯ ಕಡತವನ್ನು ತೆರೆಯಿರಿ. ಅದು ಈ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಉಳಿಯುತ್ತದೆ.',
    importBook: 'ಪಠ್ಯ / Markdown ಪುಸ್ತಕ ತೆರೆಯಿರಿ', readerFormats: 'ಬೆಂಬಲಿತ: .txt, .md ಮತ್ತು .html · ಗರಿಷ್ಠ 8 MB · ಕಡತ ಅಪ್‌ಲೋಡ್ ಆಗುವುದಿಲ್ಲ', localMode: 'ಸ್ಥಳೀಯ ಕಾರ್ಯಸ್ಥಳ', sharedMode: 'ಹಂಚಿದ ಕ್ಯಾಂಪಸ್ ಕಾರ್ಯಸ್ಥಳ',
    localMessage: 'ನಿಮ್ಮ ದಾಖಲೆಗಳು ಈ ಬ್ರೌಸರ್‌ನಲ್ಲೇ ಉಳಿಯುತ್ತವೆ. ಅನೇಕ ಬಳಕೆದಾರರಿಗಾಗಿ Supabase ಸಂಪರ್ಕಿಸಿ.', sharedMessage: 'Supabase ಗೆ ಸಂಪರ್ಕಗೊಂಡಿರುವ ಹಂಚಿದ ಕಾರ್ಯಸ್ಥಳ.', profile: 'ಪ್ರೊಫೈಲ್', account: 'ಖಾತೆ ಪ್ರಕಾರ', individual: 'ವೈಯಕ್ತಿಕ', institution: 'ಸಂಸ್ಥೆ', institutionName: 'ಸಂಸ್ಥೆಯ ಹೆಸರು', language: 'ಭಾಷೆ', english: 'ಇಂಗ್ಲಿಷ್', kannada: 'ಕನ್ನಡ', save: 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ', signOut: 'ಸೈನ್ ಔಟ್',
    donate: 'ದಾನ', lend: 'ಸಾಲ', exchange: 'ವಿನಿಮಯ', condition: 'ಪುಸ್ತಕದ ಸ್ಥಿತಿ', author: 'ಲೇಖಕರು', title: 'ಪುಸ್ತಕದ ಶೀರ್ಷಿಕೆ', category: 'ವಿಷಯ / ವಿಭಾಗ', languageLabel: 'ಪುಸ್ತಕದ ಭಾಷೆ', edition: 'ಆವೃತ್ತಿ / ವರ್ಷ', isbn: 'ISBN (ಐಚ್ಛಿಕ)', description: 'ಹೆಚ್ಚುವರಿ ವಿವರಗಳು',
    likeNew: 'ಹೊಸದಂತಿದೆ', good: 'ಉತ್ತಮ', acceptable: 'ಪರವಾಗಿಲ್ಲ', heavilyUsed: 'ಹೆಚ್ಚು ಬಳಸಲಾಗಿದೆ', listTitle: 'ಭೌತಿಕ ಪುಸ್ತಕ ಸೇರಿಸಿ', listIntro: 'ನಿಮ್ಮ ಬಳಿ ಇರುವ ಒಂದು ಭೌತಿಕ ಪ್ರತಿಯನ್ನು ಸೇರಿಸಿ.', sendRequest: 'ಪುಸ್ತಕ ಕೇಳಿ', request: 'ವಿನಂತಿ', approve: 'ಅಂಗೀಕರಿಸಿ', decline: 'ತಿರಸ್ಕರಿಸಿ', markHandover: 'ಹಸ್ತಾಂತರ ದೃಢೀಕರಿಸಿ', requestReturn: 'ಹಿಂತಿರುಗಿಸಲು ಕೇಳಿ', confirmReturn: 'ಹಿಂತಿರುಗಿದುದನ್ನು ದೃಢೀಕರಿಸಿ', remove: 'ಪಟ್ಟಿಯಿಂದ ತೆಗೆದುಹಾಕಿ', removeWishlist: 'ಬೇಡಿಕೆ ತೆಗೆದುಹಾಕಿ', cancel: 'ರದ್ದುಮಾಡಿ', close: 'ಮುಚ್ಚಿ',
    openRecord: 'ಕ್ಯಾಟಲಾಗ್ ದಾಖಲೆ ತೆರೆಯಿರಿ', checkAccess: 'ಡಿಜಿಟಲ್ ಪ್ರವೇಶ ಪರಿಶೀಲಿಸಿ', listCopy: 'ಭೌತಿಕ ಪ್ರತಿ ಸೇರಿಸಿ', metadataOnly: 'ವಿವರಗಳು ಮಾತ್ರ', noResults: 'ಹೊಂದಾಣಿಕೆಯ ದಾಖಲೆಗಳಿಲ್ಲ', noResultsText: 'ಬೇರೆ ಶೀರ್ಷಿಕೆ, ಲೇಖಕ ಅಥವಾ ವಿಷಯ ಪ್ರಯತ್ನಿಸಿ.', searchHint: 'ಉದಾಹರಣೆ: ಕಂಪ್ಯೂಟರ್ ಸೈನ್ಸ್, ಗಣಿತ ಅಥವಾ ಪುಸ್ತಕದ ಶೀರ್ಷಿಕೆ.',
    by: 'ಲೇಖಕರು', from: 'ಸೇರಿಸಿದವರು', status: 'ಸ್ಥಿತಿ', type: 'ಪ್ರಕಾರ', created: 'ಸೇರಿಸಿದ ದಿನ', notes: 'ಹೆಚ್ಚುವರಿ ವಿವರಗಳು', needTitle: 'ನಿಮಗೆ ಬೇಕಾದ ಪುಸ್ತಕ', needAuthor: 'ಲೇಖಕರು (ಐಚ್ಛಿಕ)', needCategory: 'ವಿಷಯ (ಐಚ್ಛಿಕ)', saveRequest: 'ಬೇಡಿಕೆ ಪ್ರಕಟಿಸಿ', listSubmit: 'ಪುಸ್ತಕ ಪ್ರಕಟಿಸಿ', signedIn: 'ಮತ್ತೆ ಸ್ವಾಗತ', register: 'ಖಾತೆ ರಚಿಸಿ', login: 'ಸೈನ್ ಇನ್', displayName: 'ನಿಮ್ಮ ಹೆಸರು', email: 'ಇಮೇಲ್', password: 'ಪಾಸ್‌ವರ್ಡ್',
    createLocal: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಮುಂದುವರಿಸಿ', localIntro: 'ಇದು ಖಾಸಗಿ ಸ್ಥಳೀಯ ಕಾರ್ಯಸ್ಥಳ. ಪಾಸ್‌ವರ್ಡ್ ಅಥವಾ ಆನ್‌ಲೈನ್ ಖಾತೆ ರಚಿಸಲಾಗುವುದಿಲ್ಲ.', authIntro: 'ನಿಮ್ಮ ಕ್ಯಾಂಪಸ್ ಖಾತೆಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ ಅಥವಾ ಹೊಸ ಖಾತೆ ರಚಿಸಿ.', noData: 'ಇನ್ನೂ ಮಾಹಿತಿ ಇಲ್ಲ', noDataHint: 'ನೀವು ಬಳಸಲು ಪ್ರಾರಂಭಿಸಿದಾಗ ನಿಮ್ಮ ಚಟುವಟಿಕೆ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.',
    page: 'ಪುಟ', of: '/', previous: 'ಹಿಂದಿನದು', next: 'ಮುಂದಿನದು', backToShelf: 'ಓದುವ ಕೊಠಡಿಗೆ ಹಿಂತಿರುಗಿ', readerLegal: 'ನೀವು ಕಾನೂನುಬದ್ಧವಾಗಿ ಬಳಸಬಹುದಾದ ವಿಷಯವನ್ನು ಮಾತ್ರ ತೆರೆಯಿರಿ. ಕಡತದ ಹಕ್ಕುಸ್ವಾಮ್ಯ ಸ್ಥಿತಿಯನ್ನು ಈ ಸಾಧನ ಪರಿಶೀಲಿಸುವುದಿಲ್ಲ.',
    safety: 'ಸುರಕ್ಷತೆಗಾಗಿ ವೈಯಕ್ತಿಕ ವಿಳಾಸ ಅಥವಾ ದೂರವಾಣಿ ಸಂಖ್ಯೆ ಪ್ರಕಟಿಸಬೇಡಿ. ಕ್ಯಾಂಪಸ್ ಸ್ಥಳದಲ್ಲಿ ಪುಸ್ತಕ ಹಸ್ತಾಂತರಿಸಿ.'
  }
};

function t(key) { return copy[state.lang]?.[key] || copy.en[key] || key; }
function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function initials(value = '') { return String(value).trim().split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase() || 'R'; }
function fmtDate(value) { try { return new Intl.DateTimeFormat(state.lang === 'kn' ? 'kn-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)); } catch { return ''; } }
function slug(value = '') { return String(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function sameTitle(a, b) { const x = slug(a); const y = slug(b); return x && y && (x === y || x.includes(y) || y.includes(x)); }
function icon(name) {
  const paths = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20"/>',
    inbox: '<path d="M4 4h16l2 11h-6l-2 3h-4l-2-3H2z"/><path d="M2 15h6l2 3h4l2-3h6"/>',
    heart: '<path d="M20.8 8.6c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.4Z"/>',
    reader: '<path d="M3 5.5A2.5 2.5 0 0 1 5.5 3H12v18H5.5A2.5 2.5 0 0 0 3 23z"/><path d="M21 5.5A2.5 2.5 0 0 0 18.5 3H12v18h6.5A2.5 2.5 0 0 1 21 23z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    back: '<path d="m15 18-6-6 6-6"/>',
    close: '<path d="m18 6-12 12M6 6l12 12"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    leaf: '<path d="M20 4c-8 0-14 3-14 10a6 6 0 0 0 6 6c7 0 10-6 8-16Z"/><path d="M4 21c3-5 7-8 13-11"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
    upload: '<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v4h16v-4"/>',
    bookOpen: '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v18H4.5A2.5 2.5 0 0 0 2 23z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v18h7.5A2.5 2.5 0 0 1 22 23z"/>',
    logout: '<path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.book}</svg>`;
}
function toast(message, type = 'success') {
  state.toast = { message, type };
  renderToast();
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => { state.toast = ''; renderToast(); }, 3500);
}
function renderPublicLibraryShell() {
  const content = state.page === 'reader' ? renderReader() : renderDigitalLibrary();
  return `<div class="public-library-shell">
    <header class="public-library-header">
      <div class="brand"><span class="brand-mark">r.</span><span>rebook</span></div>
      <div class="public-library-tools"><nav class="public-library-nav" aria-label="Public library navigation">
        <button class="${state.page === 'digital' ? 'active' : ''}" data-action="public-digital">${t('digital')}</button>
        <button class="${state.page === 'reader' ? 'active' : ''}" data-action="public-reader">${t('reader')}</button>
      </nav><button class="language-toggle" data-action="toggle-language">${state.lang === 'en' ? 'ಕನ್ನಡ' : 'EN'}</button></div>
      <button class="btn primary" data-action="exit-public">Join book exchange ${icon('arrow')}</button>
    </header>
    <main class="public-library-main"><div class="page-content">${content}</div></main>
    <footer class="public-library-footer"><span>ReBook · Open reading, shared physical books.</span><span>Digital titles remain linked to their authors and publishers. Physical exchange requires a campus account.</span></footer>
    <div id="toast-holder" class="toast-holder"></div>
  </div>`;
}

function renderToast() {
  const holder = document.querySelector('#toast-holder');
  if (!holder) return;
  holder.innerHTML = state.toast ? `<div class="toast ${state.toast.type}"><span>${escapeHTML(state.toast.message)}</span><button data-action="dismiss-toast" aria-label="Dismiss">${icon('close')}</button></div>` : '';
}
function bookCover(book, small = false) {
  const cover = book.cover_url || book.cover || '';
  if (cover && /^https:\/\//i.test(cover)) return `<div class="book-cover ${small ? 'small' : ''}"><img src="${escapeHTML(cover)}" alt="Cover of ${escapeHTML(book.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.classList.add('cover-failed');this.remove()"><div class="cover-fallback"><span>${escapeHTML(initials(book.title))}</span><small>${escapeHTML(book.category || 'BOOK')}</small></div></div>`;
  return `<div class="book-cover ${small ? 'small' : ''}"><div class="cover-fallback"><span>${escapeHTML(initials(book.title))}</span><small>${escapeHTML(book.category || 'BOOK')}</small></div></div>`;
}
function statusLabel(status) {
  const map = { available: 'available', reserved: 'reserved', borrowed: 'borrowed', transferred: 'transferred', completed: 'completed', pending: 'pending', accepted: 'accepted', rejected: 'rejected', issued: 'issued', return_requested: 'return_requested' };
  return t(map[status] || status);
}
function typeLabel(type) { return t(type || 'lend'); }
function currentUserBooks() { return state.books.filter(book => book.owner_id === state.profile?.id); }
function currentUserRequests() { return state.requests.filter(row => row.requester_id === state.profile?.id || row.owner_id === state.profile?.id); }
function potentialMatches() {
  const own = state.wishlists.filter(row => row.user_id === state.profile?.id);
  return state.books.filter(book => book.status === 'available' && book.owner_id !== state.profile?.id && own.some(item => sameTitle(book.title, item.title) || (item.author && slug(book.author).includes(slug(item.author)))));
}

async function loadWorkspace() {
  if (!state.profile) return;
  state.loading = true;
  try {
    const [books, requests, wishlists] = await Promise.all([state.store.listBooks(), state.store.listRequests(), state.store.listWishlists()]);
    state.books = books || [];
    state.requests = requests || [];
    state.wishlists = wishlists || [];
    state.error = '';
  } catch (error) {
    state.error = error.message || 'Could not load workspace data.';
  } finally {
    state.loading = false;
    render();
  }
}

function renderWelcome() {
  if (state.store.mode === 'supabase') return renderAuth();
  return `
    <main class="welcome-screen">
      <div class="welcome-aside">
        <div class="brand brand-large"><span class="brand-mark">r.</span><span>rebook</span></div>
        <div class="welcome-copy"><p class="eyebrow">${t('campusOnly')}</p><h1>${t('welcome')}</h1><p>${t('subwelcome')}</p>
          <div class="welcome-points"><span>${icon('leaf')} Circular reading culture</span><span>${icon('book')} Physical book sharing</span><span>${icon('globe')} English · ಕನ್ನಡ</span></div>
          <button class="btn welcome-browse-btn" data-action="browse-public-library">Browse the digital library ${icon('arrow')}</button>
        </div>
        <div class="welcome-footer">A community shelf for books that deserve another reader.</div>
      </div>
      <section class="welcome-form-wrap"><div class="welcome-form-card">
        <div class="section-kicker">GET STARTED</div><h2>Create your local profile</h2><p class="muted">${t('localIntro')}</p>
        ${state.store.listLocalProfiles().length ? `<div class="local-profile-switch"><strong>Existing local profiles</strong><p>Switch profiles to test requests between different members on this device.</p>${state.store.listLocalProfiles().map(profile => `<button class="profile-switch-row" data-action="select-local-profile" data-id="${escapeHTML(profile.id)}"><span class="avatar">${escapeHTML(initials(profile.display_name))}</span><span><b>${escapeHTML(profile.display_name)}</b><small>${profile.account_type === 'institution' ? escapeHTML(profile.institution_name || 'Institution') : 'Individual'}</small></span>${icon('chevron')}</button>`).join('')}</div><div class="divider-label"><span>OR CREATE ANOTHER PROFILE</span></div>` : ''}
        <form data-form="local-profile" class="stack-form">
          <label>${t('displayName')}<input name="display_name" maxlength="80" required placeholder="Your name" autocomplete="name"></label>
          <label>${t('account')}<select name="account_type"><option value="individual">${t('individual')}</option><option value="institution">${t('institution')}</option></select></label>
          <label class="institution-field hidden">${t('institutionName')}<input name="institution_name" maxlength="120" placeholder="College / library name"></label>
          <label>${t('language')}<select name="preferred_language"><option value="en">English</option><option value="kn">ಕನ್ನಡ</option></select></label>
          <button class="btn primary full" type="submit">${t('createLocal')} ${icon('arrow')}</button>
        </form>
        <div class="notice soft-notice"><strong>Local mode</strong><br>${t('localProfileNote')}</div>
      </div></section>
    </main>`;
}

function renderAuth() {
  const isRegister = state.authMode === 'register';
  const isReset = state.authMode === 'reset';
  const isNewPassword = state.passwordRecovery;
  const title = isNewPassword ? 'Choose a new password' : isReset ? 'Reset your password' : isRegister ? t('register') : t('login');
  return `<main class="welcome-screen"><div class="welcome-aside"><div class="brand brand-large"><span class="brand-mark">r.</span><span>rebook</span></div><div class="welcome-copy"><p class="eyebrow">SHARED CAMPUS WORKSPACE</p><h1>${t('welcome')}</h1><p>${t('subwelcome')}</p><div class="welcome-points"><span>${icon('leaf')} Circular reading culture</span><span>${icon('book')} Physical book sharing</span><span>${icon('globe')} English · ಕನ್ನಡ</span></div><button class="btn welcome-browse-btn" data-action="browse-public-library">Browse the digital library ${icon('arrow')}</button></div><div class="welcome-footer">Secure shared records powered by Supabase.</div></div><section class="welcome-form-wrap"><div class="welcome-form-card"><div class="section-kicker">${isRegister ? 'JOIN THE COMMUNITY' : 'WELCOME BACK'}</div><h2>${title}</h2><p class="muted">${isReset ? 'Enter your account email and we will send a secure password-reset link.' : isNewPassword ? 'Use a strong new password for your ReBook account.' : t('authIntro')}</p>
    <form data-form="${isNewPassword ? 'new-password' : isReset ? 'password-reset' : 'auth'}" class="stack-form">
      ${isRegister ? `<label>${t('displayName')}<input name="display_name" maxlength="80" required autocomplete="name"></label><label>${t('account')}<select name="account_type"><option value="individual">${t('individual')}</option><option value="institution">${t('institution')}</option></select></label><label class="institution-field hidden">${t('institutionName')}<input name="institution_name" maxlength="120"></label><label>${t('language')}<select name="preferred_language"><option value="en">English</option><option value="kn">ಕನ್ನಡ</option></select></label><label>College email domain (optional)<input name="college_domain" type="text" placeholder="yourcollege.edu" autocomplete="off"><small class="muted">Only domains approved by ReBook administrators can receive a college-verified badge.</small></label>` : ''}
      ${!isNewPassword ? `<label>${t('email')}<input type="email" name="email" required autocomplete="email"></label>` : ''}
      ${!isReset ? `<label>${isNewPassword ? 'New password' : t('password')}<input type="password" name="password" minlength="10" required autocomplete="${isRegister || isNewPassword ? 'new-password' : 'current-password'}"></label>` : ''}
      <button class="btn primary full" type="submit">${isNewPassword ? 'Update password' : isReset ? 'Send reset link' : isRegister ? t('register') : t('login')} ${icon('arrow')}</button>
    </form>
    ${!isReset && !isNewPassword && !isRegister ? `<button class="text-button" data-action="forgot-password">Forgot password?</button><button class="btn outline full" data-action="google-sign-in">Continue with Google</button>` : ''}
    ${isRegister ? `<button class="btn outline full" data-action="google-sign-in">Sign up with Google</button>` : ''}
    ${!isReset && !isNewPassword ? `<p class="auth-switch">${isRegister ? 'Already have an account?' : 'New to the community?'} <button class="text-button" data-action="toggle-auth">${isRegister ? t('login') : t('register')}</button></p>` : `<p class="auth-switch"><button class="text-button" data-action="back-to-login">Back to sign in</button></p>`}
    ${state.authMessage ? `<div class="notice ${state.authMessage.type || 'soft-notice'}">${escapeHTML(state.authMessage.text)}</div>` : ''}
    ${state.authEmail && isRegister ? `<button class="text-button" data-action="resend-verification">Resend verification email</button>` : ''}
    </div></section></main>`;
}

function navItem(page, label, ico) {
  return `<button class="nav-item ${state.page === page ? 'active' : ''}" data-action="navigate" data-page="${page}">${icon(ico)}<span>${label}</span>${state.page === page ? '<i></i>' : ''}</button>`;
}
function renderShell() {
  const profileName = state.profile?.display_name || 'Reader';
  const isLocal = state.store.mode === 'local';
  const pages = {
    dashboard: renderDashboard,
    digital: renderDigitalLibrary,
    discover: renderDiscover,
    shelf: renderShelf,
    requests: renderRequests,
    wishlist: renderWishlist,
    reader: renderReader,
    settings: renderSettings
  };
  const body = (pages[state.page] || renderDashboard)();
  return `<div class="app-shell">
    <aside class="sidebar">
      <div class="brand"><span class="brand-mark">r.</span><span>rebook</span></div>
      <div class="workspace-label">YOUR CAMPUS</div>
      <nav class="side-nav">${navItem('dashboard', t('dashboard'), 'grid')}${navItem('digital', t('digital'), 'reader')}${navItem('discover', t('discover'), 'search')}${navItem('shelf', t('shelf'), 'book')}${navItem('requests', t('requests'), 'inbox')}${navItem('wishlist', t('wishlist'), 'heart')}</nav>
      <div class="workspace-label secondary-label">PERSONAL</div>
      <nav class="side-nav">${navItem('reader', t('reader'), 'reader')}${navItem('settings', t('settings'), 'user')}</nav>
      <div class="sidebar-bottom"><div class="mini-profile"><div class="avatar">${escapeHTML(initials(profileName))}</div><div class="profile-mini-copy"><strong>${escapeHTML(profileName)}</strong><span>${state.profile.account_type === 'institution' ? escapeHTML(state.profile.institution_name || 'Institution') : t('individual')}</span></div><button class="icon-btn tiny" data-action="navigate" data-page="settings" aria-label="Settings">${icon('chevron')}</button></div></div>
    </aside>
    <main class="main-area">
      <header class="topbar"><div class="mobile-brand"><span class="brand-mark">r.</span><b>rebook</b></div><div class="breadcrumb"><span>ReBook</span><span>/</span><strong>${t(state.page)}</strong></div><div class="topbar-actions"><span class="mode-chip ${isLocal ? 'local' : 'shared'}"><i></i>${isLocal ? t('localMode') : t('sharedMode')}</span><button class="language-toggle" data-action="toggle-language">${state.lang === 'en' ? 'ಕನ್ನಡ' : 'EN'}</button><button class="avatar top-avatar" data-action="navigate" data-page="settings" title="Profile">${escapeHTML(initials(profileName))}</button></div></header>
      ${isLocal ? `<div class="local-banner">${icon('leaf')}<span>${t('localMessage')}</span></div>` : ''}
      ${state.error ? `<div class="error-banner">${escapeHTML(state.error)} <button data-action="refresh">${t('retry')}</button></div>` : ''}
      <div class="page-content">${body}</div>
    </main>
    <nav class="mobile-nav">${navItem('dashboard', 'Home', 'grid')}${navItem('digital', 'Digital', 'reader')}${navItem('discover', 'Exchange', 'search')}${navItem('shelf', 'My shelf', 'book')}${navItem('requests', 'Requests', 'inbox')}${navItem('settings', 'Profile', 'user')}</nav>
    ${renderModal()}
    <div id="toast-holder" class="toast-holder"></div>
  </div>`;
}

function renderPageHeading(kicker, title, subtitle, action = '') {
  return `<div class="page-heading"><div><p class="eyebrow">${kicker}</p><h1>${title}</h1>${subtitle ? `<p class="muted heading-subtitle">${subtitle}</p>` : ''}</div>${action ? `<div class="heading-action">${action}</div>` : ''}</div>`;
}
function emptyState(title, text, action = '') {
  return `<div class="empty-state"><div class="empty-mark">${icon('bookOpen')}</div><h3>${title}</h3><p>${text}</p>${action}</div>`;
}
function statCard(label, value, note, ico) {
  return `<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon">${icon(ico)}</span></div><strong>${value}</strong><small>${note}</small></article>`;
}
function renderDashboard() {
  const mine = currentUserBooks();
  const activeReq = state.requests.filter(x => ['pending', 'accepted', 'issued', 'return_requested'].includes(x.status) && (x.owner_id === state.profile.id || x.requester_id === state.profile.id)).length;
  const passed = state.requests.filter(x => x.status === 'completed' && (x.owner_id === state.profile.id || x.requester_id === state.profile.id)).length;
  const matches = potentialMatches();
  const recent = state.books.filter(x => x.status === 'available').slice(0, 3);
  return `${renderPageHeading('YOUR READING COMMUNITY', `${t('welcome')} ${escapeHTML(state.profile.display_name.split(' ')[0])}.`, t('subwelcome'), `<button class="btn primary" data-action="open-modal" data-modal="book">${icon('plus')} ${t('addBook')}</button>`)}
    <section class="hero-banner"><div class="hero-text"><span class="hero-label">${t('campusOnly')}</span><h2>Pass a book.<br><em>Open a new chapter.</em></h2><p>Make the books already around you easier to find, share and reuse.</p><div class="hero-actions"><button class="btn bone-btn" data-action="navigate" data-page="digital">Explore digital library ${icon('arrow')}</button><button class="hero-link" data-action="navigate" data-page="discover">Browse physical exchange</button></div></div><div class="hero-art" aria-hidden="true"><div class="art-leaf leaf-one"></div><div class="art-leaf leaf-two"></div><div class="art-book book-one"><span>RE</span></div><div class="art-book book-two"><span>READ</span></div><div class="art-book book-three"><span>AGAIN</span></div><div class="art-circle"></div></div></section>
    <div class="stats-grid">${statCard(t('booksListed'), mine.length, 'Your physical listings', 'book')}${statCard(t('available'), mine.filter(x => x.status === 'available').length, 'Ready to be requested', 'leaf')}${statCard(t('activeRequests'), activeReq, 'Across your requests', 'inbox')}${statCard(t('reused'), passed, 'Returns and transfers recorded', 'check')}</div>
    ${matches.length ? `<section class="section-block"><div class="section-head"><div><p class="eyebrow">GOOD NEWS</p><h2>${t('yourMatches')}</h2></div><button class="text-button" data-action="navigate" data-page="wishlist">${t('seeAll')} ${icon('arrow')}</button></div><div class="book-grid compact-grid">${matches.slice(0, 3).map(bookCard).join('')}</div></section>` : ''}
    <section class="section-block"><div class="section-head"><div><p class="eyebrow">COMMUNITY SHELF</p><h2>${t('recent')}</h2></div><button class="text-button" data-action="navigate" data-page="discover">${t('seeAll')} ${icon('arrow')}</button></div>
      ${recent.length ? `<div class="book-grid">${recent.map(bookCard).join('')}</div>` : emptyState(t('noListings'), t('noListingsText'), `<button class="btn outline" data-action="open-modal" data-modal="book">${t('addBook')}</button>`)}
    </section><p class="data-footnote">${icon('leaf')} ${t('statsHint')}</p>`;
}

function bookCard(book, catalog = false) {
  if (catalog) {
    return `<article class="book-card catalog-card">${bookCover(book)}<div class="book-info"><div class="card-meta"><span>OPEN LIBRARY</span><span>${book.year || '—'}</span></div><h3>${escapeHTML(book.title)}</h3><p class="book-author">${escapeHTML((book.authors || []).slice(0, 2).join(', ') || 'Author not listed')}</p><div class="book-tags"><span>${book.editions ? `${book.editions} editions` : 'Edition details vary'}</span><span>${book.hasFullText ? 'Full-text flag' : 'Metadata record'}</span></div><div class="card-actions"><button class="btn small primary" data-action="catalog-use" data-key="${escapeHTML(book.key)}">${t('listCopy')}</button><a class="btn small ghost" href="${escapeHTML(book.recordUrl)}" target="_blank" rel="noopener noreferrer">${t('openRecord')} ${icon('arrow')}</a></div></div></article>`;
  }
  const own = book.owner_id === state.profile?.id;
  const coverBook = { ...book, cover: book.cover_url };
  return `<article class="book-card">${bookCover(coverBook)}<div class="book-info"><div class="card-meta"><span class="type-chip ${escapeHTML(book.exchange_type)}">${escapeHTML(typeLabel(book.exchange_type))}</span><span class="condition-label">${escapeHTML(book.book_condition || book.condition || 'Good')}</span></div><h3>${escapeHTML(book.title)}</h3><p class="book-author">${escapeHTML(book.author || 'Author not specified')}</p><div class="book-tags"><span>${escapeHTML(book.category || 'Other')}</span><span>${escapeHTML(book.edition || book.language || 'English')}</span></div><div class="book-owner"><span class="avatar tiny-avatar">${escapeHTML(initials(book.owner_name || 'Reader'))}</span><span>${own ? 'Listed by you' : `${t('from')} ${escapeHTML(book.owner_type === 'institution' ? (book.institution_name || book.owner_name || 'Institution') : (book.owner_name || 'Community member'))}`}</span></div><div class="card-actions">${own ? (book.status === 'available' ? `<button class="btn small outline" data-action="delete-book" data-id="${escapeHTML(book.id)}">${t('remove')}</button>` : `<span class="status-pill ${escapeHTML(book.status)}">${escapeHTML(statusLabel(book.status))}</span>`) : book.status === 'available' ? `<button class="btn small primary" data-action="request-book" data-id="${escapeHTML(book.id)}">${t('request')}</button>` : `<span class="status-pill ${escapeHTML(book.status)}">${escapeHTML(statusLabel(book.status))}</span>`}</div></div></article>`;
}

function digitalBookCard(book) {
  const accent = `cover-${book.accent}`;
  return `<article class="digital-book-card">
    <div class="digital-book-cover ${accent}" aria-label="${escapeHTML(book.title)} book cover">
      <span class="digital-cover-kicker">${escapeHTML(book.coverLabel)}</span>
      <strong>${escapeHTML(book.coverTitle).replace(/\n/g, '<br>')}</strong>
      <small>${escapeHTML(book.publisher)}</small>
    </div>
    <div class="digital-book-info">
      <div class="digital-card-meta"><span>${escapeHTML(book.subject)}</span><span class="open-access-pill">${t('freeToRead')}</span></div>
      <h3>${escapeHTML(book.title)}</h3>
      <p class="digital-subtitle">${escapeHTML(book.subtitle)}</p>
      <p class="digital-authors">${escapeHTML(book.authors.join(', '))} · ${escapeHTML(book.edition)}</p>
      <p class="digital-description">${escapeHTML(book.description)}</p>
      <div class="digital-tags"><span>${escapeHTML(book.license)}</span><span>${escapeHTML(book.publisher)}</span></div>
      <div class="digital-actions">
        ${book.pdfUrl ? `<button class="btn small primary flipbook-action" data-action="digital-read-flip" data-book-id="${escapeHTML(book.id)}">${icon('bookOpen')} Read in ReBook</button><a class="btn small ghost" href="${escapeHTML(book.readUrl)}" target="_blank" rel="noopener noreferrer">Publisher reader ${icon('arrow')}</a><a class="btn small ghost" href="${escapeHTML(book.pdfUrl)}" target="_blank" rel="noopener noreferrer">Official PDF</a>` : `<a class="btn small primary" href="${escapeHTML(book.readUrl)}" target="_blank" rel="noopener noreferrer">${t('readOnline')} ${icon('arrow')}</a>`}
        <a class="btn small ghost" href="${escapeHTML(book.sourceUrl)}" target="_blank" rel="noopener noreferrer">${t('sourceLicense')}</a>
      </div>
    </div>
  </article>`;
}

function renderDigitalReadFallback() {
  if (!state.digitalReadError) return '';
  const book = DIGITAL_BOOKS.find(item => item.id === state.digitalReadError);
  if (!book) return '';
  return `<section class="digital-read-fallback" role="status"><div><p class="eyebrow">PUBLISHER PDF ACCESS</p><h3>Open this book using its official source</h3><p>${escapeHTML(book.title)} could not be fetched inside ReBook because the publisher does not allow browser-based cross-origin PDF access. This is set by the publisher and cannot be switched off in ReBook.</p><ol><li>Choose <strong>Official PDF</strong> and download the file from the publisher.</li><li>Open the Reading Room and choose <strong>Open a book from this device</strong>.</li><li>Select the downloaded PDF to use ReBook's page-flip reader.</li></ol><div class="digital-actions"><a class="btn small primary" href="${escapeHTML(book.pdfUrl || book.readUrl)}" target="_blank" rel="noopener noreferrer">Official PDF ${icon('arrow')}</a><a class="btn small outline" href="${escapeHTML(book.readUrl)}" target="_blank" rel="noopener noreferrer">Publisher reader ${icon('arrow')}</a><button class="btn small ghost" data-action="navigate" data-page="reader">Open Reading Room ${icon('arrow')}</button></div></div><button class="icon-btn" data-action="clear-digital-read-error" aria-label="Dismiss message">${icon('close')}</button></section>`;
}

function renderDigitalLibrary() {
  const books = filterDigitalBooks(state.digitalQuery, state.digitalSubject);
  return `${renderPageHeading(t('digitalKicker'), t('digitalTitle'), t('digitalIntro'))}
    <section class="digital-library-hero">
      <div><p class="eyebrow">${t('digitalShelfKicker')}</p><h2>${t('digitalShelfTitle')}</h2><p>${t('digitalShelfBody')}</p><div class="digital-hero-pills"><span>${icon('bookOpen')} ${DIGITAL_BOOKS.length} full-text OER titles</span><span>${icon('globe')} Publisher-hosted reading</span><span>${icon('shield')} Source and licence shown</span></div></div>
      <div class="digital-hero-art" aria-hidden="true"><div class="digital-spine spine-a"></div><div class="digital-spine spine-b"></div><div class="digital-spine spine-c"></div></div>
    </section>
    <form class="search-bar digital-search" data-form="digital-search"><span>${icon('search')}</span><input name="query" value="${escapeHTML(state.digitalQuery)}" placeholder="${t('digitalSearchPlaceholder')}"><button class="btn primary" type="submit">${t('digitalSearchButton')}</button></form>
    <div class="filter-row digital-filters">${DIGITAL_SUBJECTS.map(subject => `<button class="filter-chip ${state.digitalSubject === subject ? 'active' : ''}" data-action="digital-filter" data-subject="${escapeHTML(subject)}">${escapeHTML(subject)}</button>`).join('')}</div>
    ${renderDigitalReadFallback()}
    <div class="digital-results-head"><strong>${books.length} ${books.length === 1 ? 'book' : 'books'}</strong><span>${t('digitalResultsNote')}</span></div>
    ${books.length ? `<div class="digital-book-grid">${books.map(digitalBookCard).join('')}</div>` : `<div class="empty-state"><div class="empty-mark">${icon('search')}</div><h3>${t('digitalEmptyTitle')}</h3><p>${t('digitalEmptyBody')}</p></div>`}
    <section class="flip-reader-promo"><div class="promo-book-icon">${icon('bookOpen')}</div><div><p class="eyebrow">${t('flipPromoKicker')}</p><h3>${t('flipPromoTitle')}</h3><p>${t('flipPromoBody')}</p></div><button class="btn primary" data-action="navigate" data-page="reader">${t('openFlipReader')} ${icon('arrow')}</button></section>
    <p class="digital-licence-note">${t('digitalLegal')}</p>`;
}

function renderDiscover() {
  const campus = state.discoverTab === 'campus';
  const q = state.physicalSearch.toLowerCase();
  const filtered = state.books.filter(book => book.status === 'available' && book.owner_id !== state.profile.id)
    .filter(book => state.physicalCategory === 'All' || book.category === state.physicalCategory)
    .filter(book => !q || [book.title, book.author, book.isbn, book.category, book.edition].some(x => String(x || '').toLowerCase().includes(q)));
  const categories = ['All', ...new Set(state.books.filter(x => x.status === 'available').map(x => x.category).filter(Boolean))].slice(0, 12);
  return `${renderPageHeading('PHYSICAL BOOK EXCHANGE', t('discover'), 'Find physical copies listed by campus members or search the global catalogue before listing a copy you own.')}
    <div class="tabs-bar"><button class="tab-button ${campus ? 'selected' : ''}" data-action="discover-tab" data-tab="campus">${t('campusShelf')}</button><button class="tab-button ${!campus ? 'selected' : ''}" data-action="discover-tab" data-tab="catalog">${t('externalCatalog')}</button></div>
    ${campus ? `<form class="search-bar" data-form="physical-search"><span>${icon('search')}</span><input name="query" value="${escapeHTML(state.physicalSearch)}" placeholder="${t('searchBooks')}"><button class="btn primary" type="submit">${t('search')}</button></form><p class="muted small-note">${t('physicalNote')}</p>
      <div class="filter-row">${categories.map(cat => `<button class="filter-chip ${state.physicalCategory === cat ? 'active' : ''}" data-action="category-filter" data-category="${escapeHTML(cat)}">${escapeHTML(cat)}</button>`).join('')}</div>
      ${filtered.length ? `<div class="book-grid">${filtered.map(bookCard).join('')}</div>` : emptyState(t('emptyPhysical'), state.books.length ? t('noResultsText') : t('noListingsText'), `<button class="btn outline" data-action="open-modal" data-modal="book">${t('addBook')}</button>`)}
    ` : `<form class="search-bar" data-form="catalog-search"><span>${icon('search')}</span><input name="query" value="${escapeHTML(state.catalogQuery)}" minlength="2" placeholder="${t('searchBooks')}" required><button class="btn primary" type="submit">${t('search')}</button></form><p class="muted small-note">${t('catalogNote')}</p>
      ${!state.catalogQuery ? `<div class="catalog-start"><div class="catalog-start-icon">${icon('globe')}</div><h3>${t('startSearch')}</h3><p class="muted">${t('searchHint')}</p><div class="suggestion-chips">${SUBJECT_QUERIES.map(item => `<button class="filter-chip" data-action="quick-catalog" data-query="${escapeHTML(item.query)}">${escapeHTML(item.label)}</button>`).join('')}</div></div>` : ''}
      ${state.catalogLoading ? `<div class="loading-state"><span class="spinner"></span> Searching Open Library…</div>` : ''}
      ${state.catalogError ? `<div class="error-banner">${escapeHTML(state.catalogError)} <button data-action="retry-catalog">${t('retry')}</button></div>` : ''}
      ${state.catalogResults.length ? `<div class="catalog-summary">${state.catalogTotal.toLocaleString()} ${t('resultCount')} · ${state.catalogCached ? 'cached result' : 'live search'}</div><div class="book-grid">${state.catalogResults.map(x => bookCard(x, true)).join('')}</div>${state.catalogTotal > state.catalogPage * 18 ? `<div class="pagination"><button class="btn outline" data-action="catalog-next">Load more results ${icon('arrow')}</button></div>` : ''}` : ''}
      <p class="api-attribution">Catalogue metadata and cover images are supplied by <a href="https://openlibrary.org" target="_blank" rel="noopener noreferrer">Open Library</a>. This app does not claim ownership of catalogue data.</p>
    `}`;
}

function renderShelf() {
  const mine = currentUserBooks();
  const active = mine.filter(x => !['transferred', 'completed', 'withdrawn'].includes(x.status));
  const archived = mine.filter(x => ['transferred', 'completed', 'withdrawn'].includes(x.status));
  return `${renderPageHeading('YOUR BOOKS', t('myShelf'), 'Manage the physical copies you have listed in this workspace.', `<button class="btn primary" data-action="open-modal" data-modal="book">${icon('plus')} ${t('addBook')}</button>`)}
    <div class="shelf-summary"><div><strong>${mine.length}</strong><span>Total listings</span></div><div><strong>${active.length}</strong><span>Active</span></div><div><strong>${archived.length}</strong><span>Passed on / closed</span></div></div>
    ${mine.length ? `<div class="book-grid">${mine.map(book => bookCard(book)).join('')}</div>` : emptyState(t('emptyMyShelf'), t('noListingsText'), `<button class="btn primary" data-action="open-modal" data-modal="book">${t('addBook')}</button>`)}
    <p class="data-footnote">${t('safety')}</p>`;
}

function requestActionButtons(row, owner) {
  if (owner && row.status === 'pending') return `<button class="btn small primary" data-action="request-transition" data-id="${escapeHTML(row.id)}" data-transition="accept">${t('approve')}</button><button class="btn small outline" data-action="request-transition" data-id="${escapeHTML(row.id)}" data-transition="decline">${t('decline')}</button>`;
  if (owner && row.status === 'accepted') return `<button class="btn small primary" data-action="request-transition" data-id="${escapeHTML(row.id)}" data-transition="issue">${t('markHandover')}</button>`;
  if (!owner && row.status === 'issued' && row.request_type === 'lend') return `<button class="btn small outline" data-action="request-transition" data-id="${escapeHTML(row.id)}" data-transition="request-return">${t('requestReturn')}</button>`;
  if (owner && row.status === 'return_requested') return `<button class="btn small primary" data-action="request-transition" data-id="${escapeHTML(row.id)}" data-transition="complete-return">${t('confirmReturn')}</button>`;
  return '';
}
function requestCard(row) {
  const owner = row.owner_id === state.profile.id;
  const other = owner ? row.requester_name : row.owner_name;
  return `<article class="request-card"><div class="request-leading"><span class="request-type-icon">${icon(row.request_type === 'lend' ? 'clock' : row.request_type === 'exchange' ? 'book' : 'leaf')}</span></div><div class="request-content"><div class="request-card-top"><div><span class="type-chip ${escapeHTML(row.request_type)}">${escapeHTML(typeLabel(row.request_type))}</span><h3>${escapeHTML(row.book_title || 'Book request')}</h3><p class="request-context">${owner ? 'Requested by' : 'Requested from'} <strong>${escapeHTML(other || 'Community member')}</strong></p></div><span class="status-pill ${escapeHTML(row.status)}">${escapeHTML(statusLabel(row.status))}</span></div>${row.offered_book_title ? `<p class="request-detail"><strong>Offering:</strong> ${escapeHTML(row.offered_book_title)}</p>` : ''}${row.message ? `<p class="request-detail">${escapeHTML(row.message)}</p>` : ''}<div class="request-footer"><span>${fmtDate(row.created_at)}</span><div class="card-actions">${requestActionButtons(row, owner)}</div></div></div></article>`;
}
function renderRequests() {
  const incoming = state.requests.filter(x => x.owner_id === state.profile.id);
  const outgoing = state.requests.filter(x => x.requester_id === state.profile.id);
  const rows = state.requestTab === 'outgoing' ? outgoing : incoming;
  return `${renderPageHeading('CIRCULATION', t('requests'), 'Follow each request from approval to handover and, for loans, return confirmation.')}
    <div class="tabs-bar"><button class="tab-button ${state.requestTab !== 'outgoing' ? 'selected' : ''}" data-action="request-tab" data-tab="incoming">${t('incoming')} <span>${incoming.length}</span></button><button class="tab-button ${state.requestTab === 'outgoing' ? 'selected' : ''}" data-action="request-tab" data-tab="outgoing">${t('outgoing')} <span>${outgoing.length}</span></button></div>
    ${rows.length ? `<div class="request-list">${rows.map(requestCard).join('')}</div>` : emptyState(t('noRequests'), t('noRequestsText'), `<button class="btn outline" data-action="navigate" data-page="discover">${t('discover')}</button>`)}
    <p class="data-footnote">Handover and return are confirmed by the involved users. This MVP does not provide courier, payment or identity-verification services.</p>`;
}

function renderWishlist() {
  const own = state.wishlists.filter(x => x.user_id === state.profile.id);
  const community = state.wishlists.filter(x => x.user_id !== state.profile.id);
  const matches = potentialMatches();
  return `${renderPageHeading('WANTED BOOKS', t('wishlist'), 'Post what you need. When a matching physical copy is listed, it appears as a possible match.', `<button class="btn primary" data-action="open-modal" data-modal="wishlist">${icon('plus')} ${t('addNeed')}</button>`)}
    ${matches.length ? `<section class="match-panel"><div class="match-panel-head"><span>${icon('check')}</span><div><strong>${t('matches')}</strong><p>Available listings that may match your book requests.</p></div></div><div class="match-list">${matches.slice(0, 5).map(book => `<div class="match-row">${bookCover({ ...book, cover: book.cover_url }, true)}<div><strong>${escapeHTML(book.title)}</strong><small>${escapeHTML(book.author || '')} · ${escapeHTML(book.owner_name || '')}</small></div><button class="btn small primary" data-action="request-book" data-id="${escapeHTML(book.id)}">${t('request')}</button></div>`).join('')}</div></section>` : ''}
    <section class="section-block"><div class="section-head"><div><p class="eyebrow">YOUR WISHLIST</p><h2>${t('yourWishlist')}</h2></div></div>${own.length ? `<div class="wishlist-grid">${own.map(w => `<article class="wishlist-card"><span class="wish-icon">${icon('heart')}</span><div><h3>${escapeHTML(w.title)}</h3><p>${escapeHTML([w.author, w.category].filter(Boolean).join(' · ') || 'No extra preferences')}</p><small>Posted ${fmtDate(w.created_at)}</small></div><button class="icon-btn" data-action="delete-wishlist" data-id="${escapeHTML(w.id)}" aria-label="Remove">${icon('close')}</button></article>`).join('')}</div>` : emptyState(t('noWishlist'), t('noWishlistText'), `<button class="btn outline" data-action="open-modal" data-modal="wishlist">${t('addNeed')}</button>`)}</section>
    ${community.length ? `<section class="section-block"><div class="section-head"><div><p class="eyebrow">COMMUNITY</p><h2>${t('wishlistPublic')}</h2></div></div><div class="wishlist-grid">${community.map(w => `<article class="wishlist-card"><span class="wish-icon">${icon('search')}</span><div><h3>${escapeHTML(w.title)}</h3><p>${escapeHTML([w.author, w.category].filter(Boolean).join(' · ') || 'No extra preferences')}</p><small>Requested by ${escapeHTML(w.user_name || 'Community member')}</small></div></article>`).join('')}</div></section>` : ''}`;
}

function isSinglePagePdfLayout() {
  return Boolean(window.matchMedia?.('(max-width: 700px)').matches);
}

function renderPdfReader() {
  const reader = state.reader;
  const total = reader.pageCount;
  const singlePage = isSinglePagePdfLayout();
  const pageNumber = Math.min(state.readerIndex + 1, total);
  const lastVisiblePage = Math.min(state.readerIndex + (singlePage ? 1 : 2), total);
  const zoom = Math.round((state.readerZoom || 1) * 100);
  const flipSheet = `<div class="flip-sheet ${singlePage ? 'single-flip-sheet' : ''} ${state.readerTurning ? 'turning' : ''}"><div class="flip-front"><canvas id="pdf-flip-front-canvas"></canvas></div><div class="flip-back"><canvas id="pdf-flip-back-canvas"></canvas></div></div>`;
  const pages = singlePage
    ? `<div class="paper-page pdf-paper single-pdf-paper"><span class="paper-folio">REBOOK · ${escapeHTML(reader.name)}</span><canvas id="pdf-single-canvas" aria-label="PDF page ${pageNumber}"></canvas><span class="paper-page-no">${pageNumber}</span></div>${flipSheet}`
    : `<div class="paper-page left-page pdf-paper"><span class="paper-folio">REBOOK · ${escapeHTML(reader.name)}</span><canvas id="pdf-left-canvas" aria-label="PDF page ${pageNumber}"></canvas><span class="paper-page-no">${pageNumber}</span></div><div class="paper-page right-page pdf-paper"><span class="paper-folio">${escapeHTML(reader.name)}</span><canvas id="pdf-right-canvas" aria-label="PDF page ${pageNumber + 1}"></canvas><span class="paper-page-no">${Math.min(pageNumber + 1, total)}</span></div>${flipSheet}`;
  return `${renderPageHeading('PRIVATE PAGE-FLIP READER', escapeHTML(reader.name), `PDF · ${total} pages · high-resolution browser rendering`, `<button class="btn outline" data-action="close-reader">${t('backToShelf')}</button>`)}
    <div class="reader-shell pdf-reader-shell">
      <div class="reader-toolbar pdf-reader-toolbar">
        <span>${icon('bookOpen')} ${escapeHTML(reader.name)}</span>
        <div class="pdf-toolbar-actions">
          <div class="pdf-page-nav"><button class="icon-btn" data-action="reader-prev" ${state.readerIndex <= 0 ? 'disabled' : ''} aria-label="Previous page">${icon('back')}</button><span class="page-counter">${t('page')} ${pageNumber}${singlePage ? '' : `–${lastVisiblePage}`} ${t('of')} ${total}</span><button class="icon-btn" data-action="reader-next" ${state.readerIndex + (singlePage ? 1 : 2) >= total ? 'disabled' : ''} aria-label="Next page">${icon('chevron')}</button></div>
          <div class="pdf-zoom-controls" aria-label="PDF zoom controls"><button class="icon-btn" data-action="reader-zoom-out" ${zoom <= 80 ? 'disabled' : ''} aria-label="Zoom out">−</button><button class="pdf-zoom-value" data-action="reader-zoom-reset" title="Fit page to reader">${zoom}%</button><button class="icon-btn" data-action="reader-zoom-in" ${zoom >= 200 ? 'disabled' : ''} aria-label="Zoom in">+</button></div>
        </div>
      </div>
      <div class="book-stage pdf-book-stage ${singlePage ? 'single-page-mode' : 'spread-page-mode'}">${pages}</div>
      <div class="reader-controls"><button class="btn outline" data-action="reader-prev" ${state.readerIndex <= 0 ? 'disabled' : ''}>${icon('back')} ${t('previous')}</button><button class="btn primary" data-action="reader-next" ${state.readerIndex + (singlePage ? 1 : 2) >= total ? 'disabled' : ''}>${t('next')} ${icon('arrow')}</button></div>
      <p class="reader-disclaimer">${reader.remote ? `Official source: <a href="${escapeHTML(reader.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHTML(reader.publisher || 'Publisher')}</a> · ${escapeHTML(reader.license)}. ` : ''}Rendered locally in your browser. If small text remains blurry at 200% zoom, the PDF may contain low-resolution scanned pages; the reader cannot restore detail that is not present in the source file. Use only material you are legally entitled to access.</p>
    </div>`;
}

function renderReader() {
  if (state.reader) {
    const isPdf = state.reader.kind === 'pdf';
    const total = isPdf ? state.reader.pageCount : state.reader.pages.length;
    const pageNumber = Math.min(state.readerIndex + 1, total);
    const meta = isPdf ? `PDF · ${total} pages · processed in this browser` : `${state.reader.wordCount.toLocaleString()} words · processed in this browser`;
    if (isPdf) return renderPdfReader();
    const leftText = state.reader.pages[state.readerIndex - 1] || '';
    const rightText = state.reader.pages[state.readerIndex] || '';
    return `${renderPageHeading('PRIVATE PAGE-FLIP READER', escapeHTML(state.reader.name), meta, `<button class="btn outline" data-action="close-reader">${t('backToShelf')}</button>`)}
      <div class="reader-shell"><div class="reader-toolbar"><span>${icon('bookOpen')} ${escapeHTML(state.reader.name)}</span><div><button class="icon-btn" data-action="reader-prev" ${state.readerIndex <= 0 ? 'disabled' : ''}>${icon('back')}</button><span class="page-counter">${t('page')} ${pageNumber} ${t('of')} ${total}</span><button class="icon-btn" data-action="reader-next" ${state.readerIndex + 2 >= total ? 'disabled' : ''}>${icon('chevron')}</button></div></div>
      <div class="book-stage"><div class="paper-page left-page"><span class="paper-folio">REBOOK · READING ROOM</span>${leftText ? `<p>${escapeHTML(leftText)}</p>` : `<div class="paper-blank">${escapeHTML(state.reader.name)}</div>`}<span class="paper-page-no">${Math.max(1, state.readerIndex)}</span></div><div class="paper-page right-page"><span class="paper-folio">${escapeHTML(state.reader.name)}</span><p>${escapeHTML(rightText)}</p><span class="paper-page-no">${pageNumber}</span></div><div class="flip-sheet ${state.readerTurning ? 'turning' : ''}"><div class="flip-front">${escapeHTML(rightText)}</div><div class="flip-back">${escapeHTML(state.reader.pages[state.readerIndex + 1] || '')}</div></div></div>
      <div class="reader-controls"><button class="btn outline" data-action="reader-prev" ${state.readerIndex <= 0 ? 'disabled' : ''}>${icon('back')} ${t('previous')}</button><button class="btn primary" data-action="reader-next" ${state.readerIndex + 2 >= total ? 'disabled' : ''}>${t('next')} ${icon('arrow')}</button></div><p class="reader-disclaimer">${t('readerLegal')}</p></div>`;
  }
  return `${renderPageHeading('READ AT YOUR OWN PACE', t('digitalRoom'), 'Read selected open textbooks with the page-flip reader, or open a legally obtained PDF / text book from your device.')}
    <section class="reader-intro"><div class="reader-illustration"><div class="reader-closed-book"><span>READ</span><small>AGAIN</small></div><div class="reader-sprig"></div></div><div class="reader-import"><p class="eyebrow">REBOOK READING ROOM</p><h2>Open a book. Turn the pages.</h2><p>Choose “Read with page flip” on supported digital-library titles to read their official PDFs here. You can also import a legally obtained PDF, text, Markdown or HTML book. Imported files stay in this browser and are never uploaded.</p><div class="reader-entry-actions"><button class="btn primary" data-action="navigate" data-page="digital">Browse digital library ${icon('arrow')}</button></div><label class="upload-drop" for="reader-file">${icon('upload')}<strong>Open a book from this device</strong><small>PDF up to 25 MB / 500 pages · TXT, MD, HTML up to 25 MB · No upload</small><input id="reader-file" type="file" accept=".pdf,.txt,.md,.markdown,.html,.htm,application/pdf,text/plain,text/markdown,text/html" hidden></label><p class="reader-disclaimer">${t('readerLegal')}</p></div></section>
    <div class="reader-note"><span>${icon('bookOpen')}</span><div><strong>How the ReBook reader works</strong><p>Some curated open textbooks offer an official PDF that can be opened directly in the page-flip reader. If a publisher blocks embedded PDF access, use its Official PDF link and import the downloaded file here. Other titles open in the publisher’s full-text web reader. ReBook does not mirror or claim ownership of those books.</p></div></div>`;
}

function renderSettings() {
  return `${renderPageHeading('YOUR ACCOUNT', t('settings'), 'Manage your profile, language and workspace connection.')}
    <div class="settings-layout"><section class="settings-card"><div class="settings-card-head"><span class="settings-avatar">${escapeHTML(initials(state.profile.display_name))}</span><div><h2>${escapeHTML(state.profile.display_name)}</h2><p>${state.store.mode === 'local' ? 'Local profile · This browser' : escapeHTML(state.user?.email || 'Authenticated account')}</p></div></div>
      <form class="stack-form settings-form" data-form="profile"><label>${t('displayName')}<input name="display_name" value="${escapeHTML(state.profile.display_name)}" maxlength="80" required></label><label>${t('account')}<select name="account_type"><option value="individual" ${state.profile.account_type === 'individual' ? 'selected' : ''}>${t('individual')}</option><option value="institution" ${state.profile.account_type === 'institution' ? 'selected' : ''}>${t('institution')}</option></select></label><label class="institution-field ${state.profile.account_type === 'institution' ? '' : 'hidden'}">${t('institutionName')}<input name="institution_name" value="${escapeHTML(state.profile.institution_name || '')}" maxlength="120"></label><label>${t('language')}<select name="preferred_language"><option value="en" ${state.lang === 'en' ? 'selected' : ''}>English</option><option value="kn" ${state.lang === 'kn' ? 'selected' : ''}>ಕನ್ನಡ</option></select></label><button class="btn primary" type="submit">${t('save')}</button></form>
    </section><aside class="settings-side"><div class="settings-info"><span class="settings-info-icon">${icon('leaf')}</span><h3>${state.store.mode === 'local' ? t('localMode') : t('sharedMode')}</h3><p>${state.store.mode === 'local' ? t('localProfileNote') : t('sharedMessage')}</p></div><div class="settings-info subtle"><h3>College verification</h3><p>${state.profile.college_verified ? `Verified: ${escapeHTML(state.profile.institution_name || state.profile.college_domain || 'Institution')}` : 'Your college email must use a domain approved by ReBook administrators.'}</p>${state.store.mode === 'supabase' ? `<button class="btn outline full" data-action="verify-college-domain">${state.profile.college_verified ? 'Refresh college verification' : 'Verify college email domain'}</button>` : ''}</div><div class="settings-info subtle"><h3>Account role</h3><p>${state.profile.role === 'admin' ? 'Administrator' : 'Member'} · Admin permissions are assigned by a trusted operator.</p></div><button class="btn danger-outline full" data-action="sign-out">${icon('logout')} ${t('signOut')}</button></aside></div>`;
}

function renderModal() {
  if (!state.modal) return '';
  if (state.modal === 'book') {
    const b = state.prefillBook || {};
    return `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><p class="eyebrow">COMMUNITY SHELF</p><h2 id="modal-title">${t('listTitle')}</h2><p>${t('listIntro')}</p></div><button class="icon-btn" data-action="close-modal">${icon('close')}</button></div><form data-form="book" class="stack-form modal-form">
      <label>${t('title')} *<input name="title" maxlength="180" required value="${escapeHTML(b.title || '')}" placeholder="e.g. Engineering Mathematics"></label><div class="form-two"><label>${t('author')}<input name="author" maxlength="160" value="${escapeHTML((b.authors || []).join(', ') || b.author || '')}"></label><label>${t('isbn')}<input name="isbn" maxlength="24" value="${escapeHTML(b.isbn || '')}"></label></div>
      <div class="form-two"><label>${t('category')}<select name="category"><option>Other</option>${['Computer Science','Engineering','Mathematics','Science','Literature','Economics','History','Language','Exam preparation'].map(x => `<option ${b.category === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>${t('languageLabel')}<select name="language"><option>English</option><option>Kannada</option><option>Hindi</option><option>Other</option></select></label></div>
      <div class="form-two"><label>${t('edition')}<input name="edition" maxlength="80" value="${escapeHTML(b.year || '')}"></label><label>${t('condition')}<select name="book_condition"><option value="Good">${t('good')}</option><option value="Like new">${t('likeNew')}</option><option value="Acceptable">${t('acceptable')}</option><option value="Heavily used">${t('heavilyUsed')}</option></select></label></div>
      <fieldset><legend>How can this copy be shared? *</legend><div class="choice-row"><label class="choice-card"><input type="radio" name="exchange_type" value="lend" checked><span><strong>${t('lend')}</strong><small>Borrow and return</small></span></label><label class="choice-card"><input type="radio" name="exchange_type" value="donate"><span><strong>${t('donate')}</strong><small>Pass it on</small></span></label><label class="choice-card"><input type="radio" name="exchange_type" value="exchange"><span><strong>${t('exchange')}</strong><small>Swap with another copy</small></span></label></div></fieldset>
      <label>${t('description')}<textarea name="description" rows="3" maxlength="1200" placeholder="Highlight missing pages, annotations or useful details."></textarea></label><label>${t('handover')}<input name="handover_note" maxlength="120" value="Campus handover"></label><label>Cover image URL (optional)<input name="cover_url" type="url" placeholder="https://…" value="${escapeHTML(b.cover || '')}"></label>
      <p class="form-hint">${t('safety')}</p><div class="modal-actions"><button type="button" class="btn outline" data-action="close-modal">${t('cancel')}</button><button class="btn primary" type="submit">${t('listSubmit')} ${icon('arrow')}</button></div></form></section></div>`;
  }
  if (state.modal === 'request') {
    const book = state.selectedBook || {};
    return `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal-card narrow" role="dialog" aria-modal="true"><div class="modal-head"><div><p class="eyebrow">BOOK REQUEST</p><h2>${t('sendRequest')}</h2><p>${escapeHTML(book.title || '')} · ${escapeHTML(typeLabel(book.exchange_type))}</p></div><button class="icon-btn" data-action="close-modal">${icon('close')}</button></div><form data-form="request" class="stack-form modal-form">${book.exchange_type === 'exchange' ? `<label>${t('offeredBook')} *<input name="offered_book_title" maxlength="180" required placeholder="Title of your book"></label>` : ''}<label>${t('message')}<textarea name="message" rows="4" maxlength="1000" placeholder="Introduce yourself or suggest a handover time."></textarea></label><p class="form-hint">A request does not guarantee the book. The owner must approve it first.</p><div class="modal-actions"><button type="button" class="btn outline" data-action="close-modal">${t('cancel')}</button><button class="btn primary" type="submit">${t('request')} ${icon('arrow')}</button></div></form></section></div>`;
  }
  if (state.modal === 'wishlist') return `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal-card narrow" role="dialog" aria-modal="true"><div class="modal-head"><div><p class="eyebrow">WANTED BOOKS</p><h2>${t('addNeed')}</h2><p>Let other members know which book you are looking for.</p></div><button class="icon-btn" data-action="close-modal">${icon('close')}</button></div><form data-form="wishlist" class="stack-form modal-form"><label>${t('needTitle')} *<input name="title" maxlength="180" required></label><label>${t('needAuthor')}<input name="author" maxlength="160"></label><label>${t('needCategory')}<input name="category" maxlength="80"></label><label>${t('notes')}<textarea name="notes" rows="3" maxlength="500"></textarea></label><div class="modal-actions"><button type="button" class="btn outline" data-action="close-modal">${t('cancel')}</button><button type="submit" class="btn primary">${t('saveRequest')}</button></div></form></section></div>`;
  return '';
}

let pdfRenderSequence = 0;
async function paintPdfCanvas(canvasId, pageNumber) {
  const canvas = document.getElementById(canvasId);
  const reader = state.reader;
  if (!canvas || !reader || reader.kind !== 'pdf' || pageNumber < 1 || pageNumber > reader.pageCount) return;
  const page = await reader.pdfDoc.getPage(pageNumber);
  if (!canvas.isConnected || state.reader !== reader) return;
  const host = canvas.parentElement;
  const base = page.getViewport({ scale: 1 });
  const metrics = calculatePdfRenderMetrics(
    base.width, base.height, host?.clientWidth || 420, host?.clientHeight || 680,
    state.readerZoom || 1, window.devicePixelRatio || 1
  );
  const viewport = page.getViewport({ scale: metrics.scale });
  // Use a high-resolution backing canvas even on standard-DPI displays.
  const outputScale = metrics.outputScale;
  canvas.width = Math.ceil(viewport.width * outputScale);
  canvas.height = Math.ceil(viewport.height * outputScale);
  canvas.style.width = `${Math.ceil(viewport.width)}px`;
  canvas.style.height = `${Math.ceil(viewport.height)}px`;
  const context = canvas.getContext('2d', { alpha: false });
  context.setTransform(outputScale, 0, 0, outputScale, 0, 0);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  await page.render({ canvasContext: context, viewport }).promise;
}

async function renderPdfSpread() {
  if (!state.reader || state.reader.kind !== 'pdf' || state.page !== 'reader') return;
  const sequence = ++pdfRenderSequence;
  const start = state.readerIndex + 1;
  const singlePage = isSinglePagePdfLayout();
  const tasks = singlePage
    ? [
        paintPdfCanvas('pdf-single-canvas', start),
        paintPdfCanvas('pdf-flip-front-canvas', start),
        paintPdfCanvas('pdf-flip-back-canvas', start + 1)
      ]
    : [
        paintPdfCanvas('pdf-left-canvas', start),
        paintPdfCanvas('pdf-right-canvas', start + 1),
        paintPdfCanvas('pdf-flip-front-canvas', start + 1),
        paintPdfCanvas('pdf-flip-back-canvas', start + 2)
      ];
  try { await Promise.all(tasks); } catch (error) {
    if (sequence === pdfRenderSequence) toast(error.message || 'A PDF page could not be rendered.', 'error');
  }
}

function render() {
  if (!state.store) return;
  app.innerHTML = state.profile ? renderShell() : (state.publicLibrary ? renderPublicLibraryShell() : renderWelcome());
  if ((state.profile || state.publicLibrary) && state.page === 'reader' && state.reader?.kind === 'pdf') {
    previousPdfLayout = isSinglePagePdfLayout();
    requestAnimationFrame(() => renderPdfSpread());
  } else previousPdfLayout = null;
  if (state.modal) document.body.classList.add('modal-open'); else document.body.classList.remove('modal-open');
  renderToast();
}

let previousPdfLayout = null;
window.addEventListener('resize', () => {
  if (!state.reader || state.reader.kind !== 'pdf' || state.page !== 'reader') return;
  const nextLayout = isSinglePagePdfLayout();
  if (nextLayout !== previousPdfLayout) {
    if (!nextLayout && state.readerIndex % 2 === 1) state.readerIndex -= 1;
    render();
  }
});

async function setProfileFromUser(user) {
  state.user = user;
  if (!user) { state.profile = null; state.books = []; state.requests = []; state.wishlists = []; state.page = 'dashboard'; render(); return; }
  let profile = await state.store.getProfile(user);
  if (!profile) {
    const meta = user.user_metadata || {};
    profile = await state.store.saveProfile({ id: user.id, display_name: meta.display_name || user.email?.split('@')[0] || 'Reader', account_type: meta.account_type || 'individual', institution_name: meta.institution_name || '', preferred_language: meta.preferred_language || 'en' });
  }
  state.profile = profile;
  state.lang = profile.preferred_language || 'en';
  await loadWorkspace();
}

async function bootstrap() {
  try {
    state.store = await createDataLayer();
    if (state.store.mode === 'local') {
      state.profile = state.store.getStoredProfile();
      if (state.profile) state.lang = state.profile.preferred_language || 'en';
      render();
      if (state.profile) await loadWorkspace();
    } else {
      const session = await state.store.getSession();
      if (state.passwordRecovery) render();
      else if (session?.user) await setProfileFromUser(session.user); else render();
      state.store.onAuthChange(async (sessionNow, authEvent) => {
        try { if (authEvent === 'PASSWORD_RECOVERY') { state.passwordRecovery = true; render(); } else if (!state.passwordRecovery) await setProfileFromUser(sessionNow?.user || null); }
        catch (error) { state.authMessage = { type: 'error', text: error.message }; render(); }
      });
    }
  } catch (error) {
    app.innerHTML = `<main class="fatal-error"><div class="brand"><span class="brand-mark">r.</span><span>rebook</span></div><h1>ReBook couldn't start</h1><p>${escapeHTML(error.message || 'Unknown startup error')}</p><p>Check the configuration and reload this page.</p></main>`;
  }
}

function formObject(form) { return Object.fromEntries(new FormData(form).entries()); }
async function withBusy(form, callback) {
  if (state.busy) return;
  state.busy = true;
  const submit = form.querySelector('[type="submit"]');
  if (submit) { submit.disabled = true; submit.dataset.original = submit.innerHTML; submit.innerHTML = '<span class="spinner mini"></span> Saving…'; }
  try { await callback(); }
  catch (error) { toast(error.message || 'Something went wrong.', 'error'); }
  finally { state.busy = false; if (submit) { submit.disabled = false; submit.innerHTML = submit.dataset.original || submit.innerHTML; } }
}

app.addEventListener('submit', async event => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  const values = formObject(form);
  const kind = form.dataset.form;
  await withBusy(form, async () => {
    if (kind === 'local-profile') {
      if (values.account_type === 'institution' && !values.institution_name?.trim()) throw new Error('Enter the institution name for an institutional profile.');
      const profile = { id: `local-${globalThis.crypto?.randomUUID?.() || Date.now()}`, display_name: values.display_name.trim(), account_type: values.account_type, institution_name: values.institution_name?.trim() || '', preferred_language: values.preferred_language || 'en' };
      await state.store.signInLocal(profile); state.profile = profile; state.lang = profile.preferred_language; await loadWorkspace();
    } else if (kind === 'password-reset') {
      await state.store.resetPassword(values.email); state.authMessage = { type: 'success', text: 'If an account exists for that address, a password-reset email has been sent.' }; render();
    } else if (kind === 'new-password') {
      await state.store.updatePassword(values.password); state.passwordRecovery = false; history.replaceState({}, '', location.pathname); state.authMode = 'login'; state.authMessage = { type: 'success', text: 'Password updated. You can now sign in with your new password.' }; render();
    } else if (kind === 'auth') {
      if (state.authMode === 'register') {
        if (values.account_type === 'institution' && !values.institution_name?.trim()) throw new Error('Enter the institution name for an institutional profile.');
        const result = await state.store.signUp(values.email, values.password, { display_name: values.display_name.trim(), account_type: values.account_type, institution_name: values.institution_name?.trim() || '', preferred_language: values.preferred_language || 'en', college_domain: values.college_domain?.trim().toLowerCase() || '' });
        if (!result.session) { state.authEmail = values.email; state.authMessage = { type: 'success', text: 'Account created. Check your inbox and verify your email before signing in. You can request another verification email below.' }; render(); }
        else await setProfileFromUser(result.user);
      } else {
        const user = await state.store.signIn(values.email, values.password);
        await setProfileFromUser(user);
      }
    } else if (kind === 'book') {
      const payload = {
        title: values.title.trim(), author: values.author.trim(), isbn: values.isbn.trim(), category: values.category,
        language: values.language, edition: values.edition.trim(), book_condition: values.book_condition,
        exchange_type: values.exchange_type, description: values.description.trim(), cover_url: values.cover_url.trim(),
        handover_note: values.handover_note.trim() || 'Campus handover'
      };
      if (payload.cover_url && !/^https:\/\//i.test(payload.cover_url)) throw new Error('Cover image URL must start with https://');
      await state.store.createBook(payload, state.profile);
      state.modal = null; state.prefillBook = null; await loadWorkspace(); toast('Your book listing has been published.');
    } else if (kind === 'request') {
      const book = state.selectedBook;
      if (!book) throw new Error('Choose a book before sending a request.');
      if (book.exchange_type === 'exchange' && !values.offered_book_title?.trim()) throw new Error('Add the title of the book you are offering.');
      await state.store.createRequest({ book_id: book.id, message: values.message?.trim() || '', offered_book_title: values.offered_book_title?.trim() || '' }, state.profile);
      state.modal = null; state.selectedBook = null; await loadWorkspace(); toast('Your request has been sent to the listing owner.');
    } else if (kind === 'wishlist') {
      const payload = { title: values.title.trim(), author: values.author.trim(), category: values.category.trim(), notes: values.notes.trim() };
      if (state.store.mode === 'supabase') await state.store.createWishlist({ ...payload, user_id: state.profile.id });
      else await state.store.createWishlist(payload, state.profile);
      state.modal = null; await loadWorkspace(); toast('Your book request has been posted.');
    } else if (kind === 'profile') {
      if (values.account_type === 'institution' && !values.institution_name?.trim()) throw new Error('Enter the institution name for an institutional profile.');
      const profile = { ...state.profile, display_name: values.display_name.trim(), account_type: values.account_type, institution_name: values.institution_name?.trim() || '', preferred_language: values.preferred_language || 'en' };
      state.profile = await state.store.saveProfile(profile); state.lang = profile.preferred_language; await loadWorkspace(); toast('Your profile has been updated.');
    } else if (kind === 'physical-search') {
      state.physicalSearch = values.query.trim(); render();
    } else if (kind === 'catalog-search') {
      state.catalogQuery = values.query.trim(); state.catalogPage = 1; await runCatalogSearch();
    } else if (kind === 'digital-search') {
      state.digitalQuery = values.query.trim(); render();
    }
  });
});

app.addEventListener('change', async event => {
  if (event.target.matches('[name="account_type"]')) {
    const form = event.target.closest('form');
    form?.querySelectorAll('.institution-field').forEach(node => node.classList.toggle('hidden', event.target.value !== 'institution'));
  }
  if (event.target.id === 'reader-file') {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      state.reader = await readLocalBookFile(file);
      state.readerIndex = 0; state.readerTurning = false; state.readerZoom = 1; state.page = 'reader'; render(); toast(t('importSuccess'));
    } catch (error) { toast(error.message, 'error'); event.target.value = ''; }
  }
});

app.addEventListener('click', async event => {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  if (action === 'browse-public-library') { state.publicLibrary = true; state.page = 'digital'; state.modal = null; render(); }
  else if (action === 'public-digital') { state.page = 'digital'; render(); }
  else if (action === 'public-reader') { state.page = 'reader'; render(); }
  else if (action === 'exit-public') { const opened = state.reader; state.reader = null; if (opened?.kind === 'pdf') { try { await opened.pdfDoc.destroy(); } catch {} } state.publicLibrary = false; state.page = 'dashboard'; render(); }
  else if (action === 'navigate') { state.page = target.dataset.page; state.modal = null; render(); }
  else if (action === 'toggle-language') { state.lang = state.lang === 'en' ? 'kn' : 'en'; if (state.profile) { state.profile.preferred_language = state.lang; await state.store.saveProfile(state.profile); } render(); }
  else if (action === 'open-modal') { state.modal = target.dataset.modal; state.prefillBook = null; state.selectedBook = null; render(); }
  else if (action === 'close-modal') { state.modal = null; state.prefillBook = null; state.selectedBook = null; render(); }
  else if (action === 'backdrop-close' && event.target === target) { state.modal = null; state.prefillBook = null; state.selectedBook = null; render(); }
  else if (action === 'dismiss-toast') { state.toast = ''; renderToast(); }
  else if (action === 'discover-tab') { state.discoverTab = target.dataset.tab; render(); }
  else if (action === 'digital-filter') { state.digitalSubject = target.dataset.subject; render(); }
  else if (action === 'digital-read-flip') {
    const book = DIGITAL_BOOKS.find(item => item.id === target.dataset.bookId);
    if (!book?.pdfUrl) return;
    state.digitalReadError = null;
    target.disabled = true;
    target.textContent = 'Opening book…';
    try {
      if (state.reader?.kind === 'pdf') { try { await state.reader.pdfDoc.destroy(); } catch {} }
      state.reader = await readRemoteBookPdf(book.pdfUrl, book);
      state.readerIndex = 0; state.readerTurning = false; state.readerZoom = 1; state.page = 'reader'; render();
    } catch (error) {
      if (/CORS|blocks ReBook|could not be opened|publisher PDF/i.test(String(error?.message || ''))) {
        state.digitalReadError = book.id;
        render();
      } else {
        toast(error.message || 'Could not open this book in the page-flip reader.', 'error');
        target.disabled = false;
        target.innerHTML = `${icon('bookOpen')} Read in ReBook`;
      }
    }
  }
  else if (action === 'clear-digital-read-error') { state.digitalReadError = null; render(); }
  else if (action === 'category-filter') { state.physicalCategory = target.dataset.category; render(); }
  else if (action === 'quick-catalog') { state.catalogQuery = target.dataset.query; state.catalogPage = 1; await runCatalogSearch(); }
  else if (action === 'retry-catalog') await runCatalogSearch();
  else if (action === 'catalog-next') { state.catalogPage += 1; await runCatalogSearch(true); }
  else if (action === 'catalog-use') {
    const found = state.catalogResults.find(item => item.key === target.dataset.key);
    if (found) { state.prefillBook = found; state.modal = 'book'; render(); }
  }
  else if (action === 'request-book') {
    const book = state.books.find(item => item.id === target.dataset.id);
    if (book) { state.selectedBook = book; state.modal = 'request'; render(); }
  }
  else if (action === 'delete-book') {
    if (!confirm(t('deleteConfirm'))) return;
    try { await state.store.deleteBook(target.dataset.id, state.profile); await loadWorkspace(); toast('Listing removed.'); }
    catch (error) { toast(error.message, 'error'); }
  }
  else if (action === 'request-tab') { state.requestTab = target.dataset.tab; render(); }
  else if (action === 'request-transition') {
    target.disabled = true;
    try { await state.store.transitionRequest(target.dataset.id, target.dataset.transition, state.profile); await loadWorkspace(); toast('Request status updated.'); }
    catch (error) { target.disabled = false; toast(error.message, 'error'); }
  }
  else if (action === 'delete-wishlist') {
    try { await state.store.deleteWishlist(target.dataset.id, state.profile); await loadWorkspace(); toast('Book request removed.'); }
    catch (error) { toast(error.message, 'error'); }
  }
  else if (action === 'sign-out') {
    if (state.store.mode === 'local') { await state.store.signOut(); state.profile = null; state.books = []; state.requests = []; state.wishlists = []; render(); }
    else { await state.store.signOut(); state.profile = null; state.user = null; render(); }
  }
  else if (action === 'select-local-profile') { try { state.profile = state.store.activateLocalProfile(target.dataset.id); state.lang = state.profile.preferred_language || 'en'; await loadWorkspace(); } catch (error) { toast(error.message, 'error'); } }
  else if (action === 'toggle-auth') { state.authMode = state.authMode === 'login' ? 'register' : 'login'; state.authMessage = ''; render(); }
  else if (action === 'resend-verification') { try { await state.store.resendVerification(state.authEmail); state.authMessage = { type: 'success', text: 'A new verification email has been requested. Check your inbox and spam folder.' }; render(); } catch (error) { state.authMessage = { type: 'error', text: error.message }; render(); } }
  else if (action === 'verify-college-domain') { try { const result = await state.store.verifyCollegeDomain(); await setProfileFromUser(state.user); toast(result.message || (result.verified ? `College verified: ${result.institution}` : 'This domain is not approved yet.'), result.verified ? 'success' : 'error'); } catch (error) { toast(error.message, 'error'); } }
  else if (action === 'forgot-password') { state.authMode = 'reset'; state.authMessage = ''; render(); }
  else if (action === 'back-to-login') { state.authMode = 'login'; state.passwordRecovery = false; state.authMessage = ''; history.replaceState({}, '', location.pathname); render(); }
  else if (action === 'google-sign-in') { try { await state.store.signInWithGoogle(); } catch (error) { state.authMessage = { type: 'error', text: error.message }; render(); } }
  else if (action === 'refresh') await loadWorkspace();
  else if (action === 'close-reader') { const opened = state.reader; state.reader = null; state.readerIndex = 0; state.readerZoom = 1; if (opened?.kind === 'pdf') { try { await opened.pdfDoc.destroy(); } catch {} } render(); }
  else if (action === 'reader-next') turnReader(1);
  else if (action === 'reader-prev') turnReader(-1);
  else if (action === 'reader-zoom-in') { state.readerZoom = Math.min(2, Math.round(((state.readerZoom || 1) + 0.1) * 10) / 10); render(); }
  else if (action === 'reader-zoom-out') { state.readerZoom = Math.max(0.8, Math.round(((state.readerZoom || 1) - 0.1) * 10) / 10); render(); }
  else if (action === 'reader-zoom-reset') { state.readerZoom = 1; render(); }
});

async function turnReader(direction) {
  if (!state.reader || state.readerTurning) return;
  const total = state.reader.kind === 'pdf' ? state.reader.pageCount : state.reader.pages.length;
  const step = state.reader.kind === 'pdf' && isSinglePagePdfLayout() ? 1 : 2;
  const next = state.readerIndex + (direction * step);
  if (next < 0 || next >= total) return;
  state.readerTurning = true; render();
  window.setTimeout(() => {
    state.readerIndex = next; state.readerTurning = false; render();
  }, 460);
}

async function runCatalogSearch(append = false) {
  if (!state.catalogQuery.trim()) return;
  state.catalogLoading = true; state.catalogError = ''; if (!append) state.catalogResults = []; render();
  try {
    const result = await searchOpenLibrary(state.catalogQuery, state.catalogPage);
    state.catalogTotal = result.total; state.catalogCached = result.cached;
    state.catalogResults = append ? [...state.catalogResults, ...result.docs] : result.docs;
  } catch (error) {
    state.catalogError = error.message || 'Catalogue search failed.';
    if (append) state.catalogPage = Math.max(1, state.catalogPage - 1);
  } finally { state.catalogLoading = false; render(); }
}

bootstrap();
