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
  { href: '#/saved', title: 'Favourites and notes', about: 'The verses and names you kept', words: 'favorites, saved, bookmarks, hearts, my notes' },
  { href: '#/my-verses', title: 'Your own verses', words: 'read your own verse, paste a verse, add a text, my verse, type a verse' },
  { href: '#/download', title: 'Download or print', words: 'booklet, paper, printing, save, pdf, epub, e-book, ebook, kindle' },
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
  lingashtakam: 'linga ashtakam, brahma murari surarchita lingam, shiva',
  bilvashtakam: 'bilva ashtakam, bilwashtakam, vilvashtakam, tridalam trigunakaram, eka bilvam shivarpanam, bel leaf, shiva',
  'shiva-panchakshara': 'shiva panchakshari stotra, nagendra haraya, namah shivaya, five syllables, shankara',
  'shiva-shadakshara': 'shiva shadakshari stotra, omkaram bindu samyuktam, om namah shivaya, six syllables',
  rudrashtakam: 'rudra ashtakam, namamisham ishan nirvan roopam, tulsidas, ramcharitmanas, shiva',
  'shiva-mahimna': 'shiv mahimna stotra, shivmahimna, mahimnah param te, pushpadanta',
  shivashtakam: 'shiva ashtakam, prabhum prananatham vibhum vishvanatham',
  jyotirlinga: 'dvadasha jyotirlinga, twelve jyotirlingas, 12 jyotirling, saurashtre somanatham cha, somnath, kedarnath, rameshwaram',
  dakshinamurti: 'dakshinamurthy stotram, vishvam darpana, shiva as teacher, guru, shankara',
  chandrashekhara: 'chandrashekhara ashtakam, chandrasekharashtakam, markandeya, shiva',
  vishvanathashtakam: 'vishwanath ashtakam, kashi vishwanath, ganga taranga ramaniya, varanasi, shiva',
  kalabhairavashtakam: 'kalabhairava ashtakam, kaal bhairav, deva raja sevyamana, kashi, shiva, shankara',
  'shiva-manasa-puja': 'manas puja, worship in the mind, ratnaih kalpitam asanam, atma tvam girija matih, shankara',
  ardhanarishvara: 'ardhanareeswara stotram, ardhanarishwar, champeya gaurardha, half shiva half parvati, shankara',
  'vedasara-shiva': 'vedasara shiva stava, pashunam patim, shankara',
  'shiva-aparadha': 'shivaparadha kshamapana, asking forgiveness of shiva, kshantavyo me aparadhah, shankara',
  'nirvana-shatkam': 'atma shatkam, chidananda rupah shivoham, shivoham, nirvanashtakam, shankara',
  'daridrya-dahana': 'daridrya dahan shiv stotra, vishveshvaraya narakarnava, poverty, vasishtha',
  'uma-maheshvara': 'uma maheshwara stotram, namah shivabhyam, shiva and parvati, shankara',
  'shiva-raksha': 'shiv raksha stotra, protection, yajnavalkya, charitam devadevasya',
  'shiva-namavali': 'shiva namavalyashtakam, he chandrachuda madanantaka, names of shiva, shankara',
  'padma-purana-6-40': 'saphala, ekadashi story, purana',
}
