export interface PageEntry {
  href: string
  title: string
  /** One short line on what is there. */
  about?: string
  /** Other words people look for it by, with commas between them. They are not shown. */
  words: string
}

/**
 * Every page that search can open, besides the texts, stories, themes, lessons and festivals, which it finds by themselves.
 * A test fails when a new page is missing here.
 */
export const pages: PageEntry[] = [
  { href: '#/ekadashi', title: 'Ekadashi', about: 'The next dates, and when to break the fast', words: 'ekadashi dates, ekadasi, gyaras, next ekadashi, fasting days, calendar, parana, break the fast time, smarta, vaishnava, iskcon' },
  { href: '#/ekadashi-day', title: 'Guide for the day', about: 'From the evening before to breaking the fast', words: 'ekadashi, ekadashi guide, fast, fasting, vrat, vrata, upavasa, how to fast, what to eat, rice, grains, dvadashi, dwadashi, sankalpa, intention, parana, custom' },
  { href: '#/ekadashi/read', title: 'The full reading', about: 'The whole Vishnu Sahasranama, for reading aloud', words: 'start the full reading, ekadashi reading, read aloud, recite, recitation, parayana, parayanam' },
  { href: '#/ekadashi/city', title: 'Choose your city', about: 'For the right dates and times', words: 'change city, place, location, time zone' },
  { href: '#/ekadashi/calendar', title: 'Add to my calendar', about: 'The Ekadashi dates, for the calendar on your device', words: 'ekadashi calendar, reminder, google calendar, ics' },
  { href: '#/festivals', title: 'Festival days', about: 'Rāma Navamī, Janmāṣṭamī and others, and what to read.', words: 'festival dates, holiday, utsava, jayanti, puja days' },
  { href: '#/vow', title: 'A reading vow', about: 'Read a text in daily parts, or a number of times', words: 'sankalpa, daily reading, mandala, 48 days, promise' },
  { href: '#/vow/family', title: 'Share out a reading', words: 'family reading, read together, group, relay, split a reading, share a reading' },
  { href: '#/birth-star', title: 'Your birth star', about: 'Find it from your date, time and place of birth, with its verse.', words: 'nakshatra, nakshatram, janma nakshatra, birthday, birthday verse, star sign, rashi, pada, horoscope, astrology' },
  { href: '#/names', title: 'Names by theme', about: 'The thousand names, grouped by what they mean', words: 'themes, topics, groups of names, thousand names' },
  { href: '#/names/repeats', title: 'Names that repeat', words: 'repeated names, same name twice, duplicate' },
  { href: '#/names/commentaries', title: 'Two commentaries, side by side', words: 'commentary, bhashya, shankara, sankara, parashara bhattar, compare' },
  { href: '#/names/questions', title: 'Five gentle questions', words: 'names quiz, test yourself' },
  { href: '#/stories', title: 'Stories behind the names', words: 'story, stories, tales, katha, kahani, children, kids' },
  { href: '#/library', title: 'Library', about: 'Every book, with filters for kind, language and chanting', words: 'books, all texts, choose a book, favourite books, my books, filter, catalogue, puranas, stotrams, suktams' },
  { href: '#/saved', title: 'Saved verses and notes', about: 'The verses and names you kept', words: 'favourites, favorites, saved, bookmarks, hearts, my notes' },
  { href: '#/my-verses', title: 'Your own verses', words: 'read your own verse, paste a verse, add a text, my verse, type a verse' },
  { href: '#/download', title: 'Download or print', words: 'booklet, paper, printing, save, pdf, epub, e-book, ebook, kindle' },
  { href: '#/list', title: 'All verses', about: 'Every verse of a text on one line each, to find the one you want', words: 'list of verses, contents, index, go to a verse' },
  { href: '#/listen', title: 'Listen', about: 'Hear the chanting', words: 'audio, play, sound, chanting, recording, music, mp3, speed, repeat' },
  { href: '#/drive', title: 'Drive mode', about: 'Sound only, with one large button', words: 'driving, car' },
  { href: '#/voice', title: 'A voice you know', about: 'Record or bring in a voice, and hear it in Listen', words: 'record my voice, recording, microphone, family voice, own recording' },
  { href: '#/practise', title: 'Practise', about: 'Learn the verses in short lessons', words: 'practice, learn, lessons, levels, course' },
  { href: '#/practise/review', title: 'Review', about: 'Words that are due today', words: 'words due, difficult words, revise' },
  { href: '#/progress', title: 'How far you have come', words: 'my progress, streak, statistics, days practised' },
  { href: '#/sounds', title: 'Sounds and rhythm', about: 'A short course in saying Sanskrit, from the first vowel to a whole verse.', words: 'pronunciation, pronounce, how to say, sandhi, metre, meter, chandas, anushtubh, syllables, sanskrit course' },
  { href: '#/learn-script', title: 'Learn a script', about: 'Read Devanagari or Odia in twenty short lessons, with names from the Sahasranama.', words: 'alphabet, letters, aksharamala, devanagari, odia, learn to read, hindi letters' },
  { href: '#/by-heart', title: 'Learn by heart', about: 'Hide the words of a verse, a few at a time', words: 'memorise, memorize, memory, from memory' },
  { href: '#/what-next', title: 'What comes next?', words: 'next verse, order of verses, practise the order' },
  { href: '#/japa', title: 'Japa', about: 'Repeat a name or a line 108 times.', words: 'mala, beads, counter, count, 108, chant a name, mantra' },
  { href: '#/japa/sit', title: 'Quiet sitting', words: 'meditation, meditate, silence, bell, dhyana' },
  { href: '#/offering', title: 'The names, one by one', about: 'Say all thousand in order, each with “namaḥ”, a bow.', words: 'archana, namavali, offering, puja, flowers, tulasi, namah' },
  { href: '#/today', title: 'Today', words: 'home, start, name of the day' },
  { href: '#/settings', title: 'Settings', about: 'Language, script, text size, light or dark, and copying between devices', words: 'language, hindi, bengali, gujarati, kannada, malayalam, tamil, telugu, script, second script, text size, bigger letters, font, dark mode, light mode, night, theme, colours, colors, sync, sign in, account, backup, export, import, copy my progress, delete my data, offline, download audio, privacy' },
  { href: '#/devices', title: 'Using the app on each device', words: 'phone, tablet, ipad, android, laptop, computer, windows, mac' },
  { href: '#/help', title: 'Help', words: 'how it works, support, questions' },
  { href: '#/help/features', title: 'What you can do here', words: 'features, everything in the app, list of pages' },
  { href: '#/help/marks', title: 'Reading the marks', words: 'hyphens, dots, vowel marks, breaks, reading marks, symbols' },
  { href: '#/help/letters', title: 'Saying the letters', words: 'pronunciation, pronounce, diacritics, accents, sounds of letters' },
  { href: '#/help/scripts', title: 'Reading in other scripts', words: 'devanagari, telugu, kannada, tamil, malayalam, bengali, gujarati, odia, roman' },
  { href: '#/help/keys', title: 'Using the keyboard', words: 'keyboard shortcuts, keys' },
  { href: '#/help/install', title: 'Installing the app', words: 'install, download the app, home screen, app store, play store' },
  { href: '#/help/unreviewed', title: 'What “unreviewed” means', words: 'unreviewed, checked, mistakes, report a mistake, errors, accuracy' },
  { href: '#/review', title: 'Check breaks and audio', words: 'reviewer, approve, corrections' },
  { href: '#/credits', title: 'Credits', words: 'sources, licence, license, copyright, thanks' },
  { href: '#/status', title: 'What is new and next', words: 'news, updates, roadmap, changes, version' },
]

/** Other names of the texts. */
/** Words for the long books. The title and the line on what a book is are found without them. */
export const bookWords: Record<string, string> = {
  mahabharata: 'mahabharat, mahabharatam, mahabharatha, vyasa, epic, pandava, kaurava, kurukshetra, bhishma, arjuna, krishna, complete',
  bhagavata: 'srimad bhagavatam, shrimad bhagavata, bhagavatam, bhagwat, bhagavata mahapurana, krishna, shuka, parikshit, purana, complete',
  'padma-purana': 'padma puran, purana, complete',
  ramayana: 'ramayan, valmiki, rama, sita, hanuman, epic, complete',
  'ramcharitmanas/sundara': 'sundara kanda, sundar kand, sunderkand, sundarkand path, hanuman, lanka, ramcharitmanas, tulsidas, awadhi, hindi',
  'ramayana/5': 'sundarakanda, sundara kand, sundar kand, hanuman, lanka, ramayana, ramayan, valmiki',
  ramcharitmanas: 'ramcharitamanas, ramacharitamanasa, ramayan, tulsidas, tulasidasa, manas, sundar kand, chaupai, awadhi, hindi',
  'hanuman-chalisa': 'chalisa, hanuman chalisa, tulsidas, tulasidasa, bajrangbali, anjaneya, awadhi, hindi',
  'devi-mahatmyam': 'chandi, chandi path, durga saptashati, saptasati, durga, devi, markandeya purana, navaratri',
  'gita-govinda': 'geeta govinda, gita govindam, ashtapadi, jayadeva, jayadev, radha, krishna, dashavatara, dasavatara, ten avatars, pralaya payodhi jale, jagannath, odisha',
  'odia-bhagabata': 'bhagavata, bhagavatam, bhagwat, bhagabat, jagannatha dasa, jagannath das, bhagabata tungi, krishna, odisha',
  'lakshmi-purana': 'laxmi purana, lakshmi puran, mahalakshmi, manabasa gurubar, balarama dasa, jagannath, odisha',
  salabega: 'salabega, salbeg, bhajan, songs, jagannath, ahe nila saila, odisha',
  'purusha-suktam': 'purusha sukta, purusha suktam, veda, vedic hymn, rigveda, yajurveda',
  'sri-suktam': 'sri sukta, shree suktam, sri suktam, lakshmi, veda, vedic hymn',
  'bhagya-suktam': 'bhagya sukta, bhagya suktam, bhaga, morning, veda, vedic hymn, rigveda, good fortune',
  'devi-suktam': 'devi sukta, devi suktam, ratri suktam, ratri sukta, durga, goddess, night, veda, vedic hymn, rigveda, vak, aham rudrebhih',
  'mantra-pushpam': 'mantra pushpam, mantrapushpam, yopam pushpam veda, puja, arati, flowers, veda, vedic hymn, mantra pushpa, flower of the waters',
  'sri-rudram': 'rudram, rudra, namakam, chamakam, shatarudriya, shiva, veda, vedic hymn, yajurveda',
  'narayana-suktam': 'narayana sukta, narayana suktam, sahasra shirsham devam, vishnu, taittiriya aranyaka, veda, vedic hymn, yajurveda',
  'durga-suktam': 'durga sukta, durga suktam, jatavedase sunavama somam, agni, goddess, taittiriya aranyaka, veda, vedic hymn, yajurveda',
  'medha-suktam': 'medha sukta, medha suktam, medha devi, learning, memory, study, saraswati, taittiriya aranyaka, veda, vedic hymn, yajurveda',
  'shanti-mantras': 'shanti mantra, peace chants, peace mantra, sahana vavatu, om purnamadah, asato ma, veda, upanishad',
  'isha-upanishad': 'isavasya, ishavasya, isha upanishad, isopanishad, upanishads, veda, vedanta',
  'kena-upanishad': 'kena upanishad, kenopanishad, upanishads, veda, vedanta',
  'katha-upanishad': 'katha upanishad, kathopanishad, nachiketa, nachiketas, yama, upanishads, veda, vedanta',
  'ganapati-atharvashirsha': 'ganapati atharvashirsha, ganesha, ganesh, atharvasirsa, upanishad, veda',
}

export const textWords: Record<string, string> = {
  vsn: 'sahasranamam, thousand names of vishnu, 1000 names, vishnu sahasranamam, mahabharata, bhishma',
  lsn: 'sahasranamam, thousand names of lalita, 1000 names, lalitha, devi, tripurasundari, brahmanda purana',
  gita: 'geeta, geetha, bhagavadgita, krishna and arjuna',
  prayers: 'daily prayers, morning, evening, night, bedtime, lamp, food, meals, study, prarthana, shlokas for children',
  pancayudha: 'panchayudha, five weapons',
  'dvadasanama-panjara': 'dwadasa nama, twelve names',
  'apaduddharaka-rama': 'aapaduddharaka, rama',
  'venkatesha-suprabhatam': 'venkateswara, venkateshwara, balaji, tirupati, tirumala, srinivasa, morning, waking the lord',
  'venkatesha-stotram': 'venkateswara, venkateshwara, balaji, tirupati, tirumala, srinivasa',
  'venkatesha-prapatti': 'venkateswara, venkateshwara, balaji, tirupati, tirumala, srinivasa, surrender',
  'venkatesha-mangalashasanam': 'venkateswara, venkateshwara, balaji, tirupati, tirumala, srinivasa, mangalam, mangala',
  achyutashtakam: 'achyuta ashtakam, achyutam keshavam, krishna, shankara',
  madhurashtakam: 'madhura ashtakam, adharam madhuram, krishna, vallabhacharya, sweetness',
  jagannathashtakam: 'jagannatha ashtakam, jagannath, puri, odisha, krishna, shankara',
  'padma-purana-6-40': 'saphala, ekadashi story, purana',
}
