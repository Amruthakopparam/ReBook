/*
 * Curated collection of real, full-text digital books and open educational resources.
 * These records contain bibliographic metadata plus links to the authors' / publishers'
 * official reading pages and downloads. The book files are not copied into this project.
 * ReBook only renders remote PDFs in the page-flip reader when the source permits CORS;
 * otherwise readers can download from the official source and open the file locally.
 */
export const DIGITAL_BOOKS = [
  {
    id: 'think-python-3e',
    title: 'Think Python',
    subtitle: 'How to Think Like a Computer Scientist',
    authors: ['Allen B. Downey'],
    edition: '3rd edition',
    subject: 'Computer Science',
    topics: ['Python', 'Programming', 'Problem solving'],
    description: 'A beginner-friendly introduction to programming, presented as interactive Jupyter notebooks with exercises and examples.',
    publisher: 'Green Tea Press',
    license: 'CC BY-NC-SA 4.0',
    readUrl: 'https://allendowney.github.io/ThinkPython/',
    sourceUrl: 'https://greenteapress.com/wp/think-python-3rd-edition/',
    format: 'Online HTML / notebooks',
    coverLabel: 'PROGRAMMING',
    coverTitle: 'Think\nPython',
    accent: 'sage'
  },
  {
    id: 'think-python-2e',
    title: 'Think Python',
    subtitle: 'How to Think Like a Computer Scientist',
    authors: ['Allen B. Downey'],
    edition: '2nd edition · Version 2.4.1',
    subject: 'Computer Science',
    topics: ['Python', 'Programming', 'Algorithms', 'Data structures'],
    description: 'A complete introductory Python textbook with chapters on variables, functions, recursion, iteration, data structures, files and classes.',
    publisher: 'Green Tea Press',
    license: 'CC BY-NC 3.0',
    readUrl: 'https://greenteapress.com/thinkpython2/html/index.html',
    pdfUrl: 'https://greenteapress.com/thinkpython2/thinkpython2.pdf',
    sourceUrl: 'https://greenteapress.com/wp/think-python-2e/',
    format: 'Online HTML + PDF',
    coverLabel: 'PROGRAMMING',
    coverTitle: 'Think Python\n2e',
    accent: 'olive'
  },
  {
    id: 'python-for-everybody',
    title: 'Python for Everybody',
    subtitle: 'Exploring Data Using Python 3',
    authors: ['Charles R. Severance'],
    edition: 'Online edition',
    subject: 'Computer Science',
    topics: ['Python', 'Programming', 'Data', 'Databases'],
    description: 'An open introductory text on programming with Python, data structures, web data, databases and data visualisation.',
    publisher: 'Charles Severance / University of Michigan',
    license: 'CC BY 4.0',
    readUrl: 'https://umsi.py4e.com/html3/',
    pdfUrl: 'https://do1.dr-chuck.com/pythonlearn/EN_us/pythonlearn.pdf',
    sourceUrl: 'https://umsi.py4e.com/book',
    format: 'Online HTML + PDF',
    coverLabel: 'COMPUTER SCIENCE',
    coverTitle: 'Python for\nEverybody',
    accent: 'olive'
  },
  {
    id: 'calculus-volume-1',
    title: 'Calculus Volume 1',
    subtitle: 'Functions, limits, derivatives and integration',
    authors: ['Gilbert Strang', 'Edwin “Jed” Herman'],
    edition: 'OpenStax edition',
    subject: 'Mathematics',
    topics: ['Calculus', 'Engineering mathematics'],
    description: 'A college-level calculus textbook covering functions, limits, derivatives and integration, with worked examples and exercises.',
    publisher: 'OpenStax, Rice University',
    license: 'CC BY-NC-SA 4.0',
    readUrl: 'https://openstax.org/books/calculus-volume-1/pages/preface',
    pdfUrl: 'https://assets.openstax.org/oscms-prodcms/media/documents/calculus-volume-1_-_WEB.pdf',
    sourceUrl: 'https://openstax.org/details/books/calculus-volume-1',
    format: 'Online webbook + PDF',
    coverLabel: 'MATHEMATICS',
    coverTitle: 'Calculus\nVolume 1',
    accent: 'tan'
  },
  {
    id: 'college-physics-2e',
    title: 'College Physics 2e',
    subtitle: 'Algebra-based introductory physics',
    authors: ['Paul Peter Urone', 'Roger Hinrichs'],
    edition: '2nd edition',
    subject: 'Science',
    topics: ['Physics', 'Engineering', 'Mechanics', 'Electricity'],
    description: 'A peer-reviewed introductory physics textbook covering mechanics, electricity and magnetism, waves, optics and modern physics.',
    publisher: 'OpenStax, Rice University',
    license: 'CC BY-NC-SA 4.0',
    readUrl: 'https://openstax.org/books/college-physics-2e/pages/preface',
    sourceUrl: 'https://openstax.org/details/books/college-physics-2e',
    format: 'Online webbook + PDF',
    coverLabel: 'SCIENCE',
    coverTitle: 'College\nPhysics 2e',
    accent: 'moss'
  },
  {
    id: 'biology-2e',
    title: 'Biology 2e',
    subtitle: 'Foundations of modern biology',
    authors: ['Mary Ann Clark', 'Jung Choi', 'Matthew Douglas'],
    edition: '2nd edition',
    subject: 'Science',
    topics: ['Biology', 'Life sciences', 'Genetics'],
    description: 'A two-semester introductory biology textbook with coverage of core concepts, scientific inquiry and biological systems.',
    publisher: 'OpenStax, Rice University',
    license: 'CC BY-NC-SA 4.0',
    readUrl: 'https://openstax.org/books/biology-2e/pages/preface',
    sourceUrl: 'https://openstax.org/details/books/biology-2e',
    format: 'Online webbook + PDF',
    coverLabel: 'LIFE SCIENCES',
    coverTitle: 'Biology\n2e',
    accent: 'green'
  },
  {
    id: 'prealgebra-2e',
    title: 'Prealgebra 2e',
    subtitle: 'A foundation for college mathematics',
    authors: ['Lynn Marecek', 'MaryAnne Anthony-Smith', 'Andrea Honeycutt Mathis'],
    edition: '2nd edition',
    subject: 'Mathematics',
    topics: ['Prealgebra', 'Mathematics'],
    description: 'A structured introduction to foundational mathematics, with worked examples, practice problems and chapter reviews.',
    publisher: 'OpenStax, Rice University',
    license: 'CC BY-NC-SA 4.0',
    readUrl: 'https://openstax.org/books/prealgebra-2e/pages/preface',
    sourceUrl: 'https://openstax.org/details/books/prealgebra-2e',
    format: 'Online webbook + PDF',
    coverLabel: 'MATHEMATICS',
    coverTitle: 'Prealgebra\n2e',
    accent: 'bone'
  },
  {
    id: 'intro-sociology-3e',
    title: 'Introduction to Sociology 3e',
    subtitle: 'Society, culture and human interaction',
    authors: ['Tonja R. Conerly', 'Kathleen Holmes', 'Asha Lal Tamang'],
    edition: '3rd edition',
    subject: 'Social Sciences',
    topics: ['Sociology', 'Society', 'Culture'],
    description: 'An introductory social-sciences textbook with foundational theory, research discussions and real-world examples.',
    publisher: 'OpenStax, Rice University',
    license: 'CC BY-NC-SA 4.0',
    readUrl: 'https://openstax.org/books/introduction-sociology-3e/pages/preface',
    pdfUrl: 'https://assets.openstax.org/oscms-prodcms/media/documents/introduction-sociology-3e_-_WEB.pdf',
    sourceUrl: 'https://openstax.org/details/books/introduction-sociology-3e',
    format: 'Online webbook + PDF',
    coverLabel: 'SOCIAL SCIENCES',
    coverTitle: 'Introduction\nto Sociology',
    accent: 'cafe'
  },
  {
    id: 'key-concepts-computer-studies',
    title: 'Key Concepts of Computer Studies',
    subtitle: 'A concise introduction to computer studies',
    authors: ['Meizhong Wang'],
    edition: '2020 edition',
    subject: 'Computer Science',
    topics: ['Computer basics', 'Operating systems', 'Internet', 'Digital literacy'],
    description: 'A compact open textbook covering computer fundamentals, operating systems, file management, web search and electronic communication.',
    publisher: 'BCcampus Open Education',
    license: 'CC BY 4.0',
    readUrl: 'https://opentextbc.ca/computerstudies/',
    pdfUrl: 'https://opentextbc.ca/computerstudies/open/download?type=pdf',
    sourceUrl: 'https://opentextbc.ca/computerstudies/',
    format: 'Online webbook + PDF',
    coverLabel: 'COMPUTER STUDIES',
    coverTitle: 'Key Concepts\nof Computing',
    accent: 'sage'
  },
  {
    id: 'current-emerging-computing-technology',
    title: 'Current & Emerging Computing Technology',
    subtitle: 'Software, networks, privacy and emerging technologies',
    authors: ['Don Bentley'],
    edition: '2022 edition',
    subject: 'Computer Science',
    topics: ['Cybersecurity', 'Cloud computing', 'Networking', 'Privacy'],
    description: 'An open textbook covering software updates, malware, privacy, cloud computing, Wi-Fi, networks and related technology concepts.',
    publisher: 'BCcampus Open Education',
    license: 'CC BY 4.0',
    readUrl: 'https://opentextbc.ca/comptech/',
    pdfUrl: 'https://opentextbc.ca/comptech/open/download?type=pdf',
    sourceUrl: 'https://opentextbc.ca/comptech/',
    format: 'Online webbook + PDF',
    coverLabel: 'COMPUTING',
    coverTitle: 'Emerging\nTechnology',
    accent: 'moss'
  }
];

export const DIGITAL_SUBJECTS = ['All subjects', ...new Set(DIGITAL_BOOKS.map(book => book.subject))];

export function filterDigitalBooks(query = '', subject = 'All subjects') {
  const clean = String(query).trim().toLowerCase();
  return DIGITAL_BOOKS.filter(book => {
    const matchesSubject = subject === 'All subjects' || book.subject === subject;
    const searchable = [book.title, book.subtitle, book.authors.join(' '), book.subject, book.topics.join(' '), book.publisher].join(' ').toLowerCase();
    return matchesSubject && (!clean || searchable.includes(clean));
  });
}

export function isTrustedDigitalBookPdfUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return false;
    return ['assets.openstax.org', 'greenteapress.com', 'opentextbc.ca', 'do1.dr-chuck.com'].includes(url.hostname);
  } catch {
    return false;
  }
}
