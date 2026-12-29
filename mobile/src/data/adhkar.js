// Short, well-known adhkar with their sources. One is shown per day on the home screen.
export const ADHKAR = [
  {
    ar: 'سُبْحَانَ اللهِ وَبِحَمْدِهِ',
    tr: 'SubhanAllahi wa bihamdihi',
    fr: 'Gloire et louange à Allah. Dit 100 fois par jour, les péchés sont effacés, même s’ils sont comme l’écume de la mer.',
    en: 'Glory and praise be to Allah. Said 100 times a day, sins are erased even if they are like the foam of the sea.',
    src: 'Bukhari 6405, Muslim 2691',
  },
  {
    ar: 'سُبْحَانَ اللهِ وَبِحَمْدِهِ، سُبْحَانَ اللهِ الْعَظِيمِ',
    tr: 'SubhanAllahi wa bihamdihi, SubhanAllahil-Azim',
    fr: 'Deux paroles légères sur la langue, lourdes dans la balance, aimées du Tout-Miséricordieux.',
    en: 'Two words light on the tongue, heavy on the scale, beloved to the Most Merciful.',
    src: 'Bukhari 6406, Muslim 2694',
  },
  {
    ar: 'لَا إِلَٰهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    tr: 'La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa ala kulli shay’in qadir',
    fr: 'Nul dieu sauf Allah, Seul, sans associé. À Lui la royauté et la louange, et Il est capable de toute chose.',
    en: 'None has the right to be worshipped but Allah alone, without partner. His is the dominion and the praise, and He is able to do all things.',
    src: 'Bukhari 6403, Muslim 2691',
  },
  {
    ar: 'أَسْتَغْفِرُ اللهَ وَأَتُوبُ إِلَيْهِ',
    tr: 'Astaghfirullaha wa atubu ilayh',
    fr: 'Je demande pardon à Allah et je me repens à Lui. Le Prophète ﷺ le disait plus de 70 fois par jour.',
    en: 'I seek Allah’s forgiveness and turn to Him in repentance. The Prophet ﷺ said it more than 70 times a day.',
    src: 'Bukhari 6307',
  },
  {
    ar: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ',
    tr: 'La hawla wa la quwwata illa billah',
    fr: 'Il n’y a de force ni de puissance qu’en Allah. Un trésor parmi les trésors du Paradis.',
    en: 'There is no might nor power except with Allah. A treasure from the treasures of Paradise.',
    src: 'Bukhari 4205, Muslim 2704',
  },
  {
    ar: 'سُبْحَانَ اللهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَٰهَ إِلَّا اللهُ، وَاللهُ أَكْبَرُ',
    tr: 'SubhanAllah, walhamdulillah, wa la ilaha illallah, wallahu akbar',
    fr: 'Les paroles les plus aimées d’Allah.',
    en: 'The most beloved words to Allah.',
    src: 'Muslim 2137',
  },
  {
    ar: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ',
    tr: 'Allahumma salli ala Muhammadin wa ala ali Muhammad',
    fr: 'Ô Allah, prie sur Muhammad et sur la famille de Muhammad.',
    en: 'O Allah, send prayers upon Muhammad and the family of Muhammad.',
    src: 'Bukhari 3370',
  },
  {
    ar: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    tr: 'Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina adhaban-nar',
    fr: 'Seigneur, accorde-nous une belle part ici-bas et une belle part dans l’au-delà, et protège-nous du châtiment du Feu.',
    en: 'Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
    src: 'Al-Baqara 2:201',
  },
  {
    ar: 'حَسْبِيَ اللهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    tr: 'Hasbiyallahu la ilaha illa huwa, alayhi tawakkaltu wa huwa rabbul-arshil-azim',
    fr: 'Allah me suffit. Nul dieu sauf Lui. En Lui je place ma confiance, et Il est le Seigneur du Trône immense.',
    en: 'Allah is sufficient for me. None is worthy of worship but Him. In Him I put my trust, and He is the Lord of the Mighty Throne.',
    src: 'At-Tawba 9:129',
  },
  {
    ar: 'رَبِّ زِدْنِي عِلْمًا',
    tr: 'Rabbi zidni ilma',
    fr: 'Seigneur, accrois ma science.',
    en: 'My Lord, increase me in knowledge.',
    src: 'Ta-Ha 20:114',
  },
];

export function dhikrOfTheDay(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  return ADHKAR[dayOfYear % ADHKAR.length];
}

// Counter presets for the Tasbih screen.
export const TASBIH_PRESETS = [
  { id: 'subhanallah', ar: 'سُبْحَانَ اللهِ', tr: 'SubhanAllah', target: 33 },
  { id: 'alhamdulillah', ar: 'الْحَمْدُ لِلَّهِ', tr: 'Alhamdulillah', target: 33 },
  { id: 'allahuakbar', ar: 'اللهُ أَكْبَرُ', tr: 'Allahu Akbar', target: 34 },
  { id: 'tahlil', ar: 'لَا إِلَٰهَ إِلَّا اللهُ', tr: 'La ilaha illallah', target: 100 },
  { id: 'istighfar', ar: 'أَسْتَغْفِرُ اللهَ', tr: 'Astaghfirullah', target: 100 },
  { id: 'salawat', ar: 'اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ', tr: 'Allahumma salli ala Muhammad', target: 100 },
];
