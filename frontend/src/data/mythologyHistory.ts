
export type MythologyHistoryTitle = {
  title: string;
  year: number;
  type: 'movie' | 'series';
  imdb?: string;
  category:
    | 'ramayana'
    | 'mahabharata'
    | 'mythology'
    | 'historical'
    | 'folklore'
    | 'mythology-inspired';
};

export const mythologyHistory: MythologyHistoryTitle[] = [
  // Ramayana
  {
    title: 'Ramayan',
    year: 1987,
    type: 'series',
    imdb: 'tt0268093',
    category: 'ramayana',
  },
  {
    title: 'Uttar Ramayan',
    year: 1988,
    type: 'series',
    category: 'ramayana',
  },
  {
    title: 'Ramayana: The Legend of Prince Rama',
    year: 1993,
    type: 'movie',
    imdb: 'tt0259534',
    category: 'ramayana',
  },
  {
    title: 'Siya Ke Ram',
    year: 2015,
    type: 'series',
    category: 'ramayana',
  },
  {
    title: 'Ramayan',
    year: 2008,
    type: 'series',
    category: 'ramayana',
  },

  // Mahabharata
  {
    title: 'Mahabharat',
    year: 1988,
    type: 'series',
    category: 'mahabharata',
  },
  {
    title: 'Mahabharat',
    year: 2013,
    type: 'series',
    category: 'mahabharata',
  },
  {
    title: 'Kurukshetra',
    year: 2025,
    type: 'series',
    category: 'mahabharata',
  },
  {
    title: 'Suryaputra Karn',
    year: 2015,
    type: 'series',
    category: 'mahabharata',
  },

  // Mythology & Gods
  {
    title: 'Mahavatar Narsimha',
    year: 2025,
    type: 'movie',
    category: 'mythology',
  },
  {
    title: 'Hanuman',
    year: 2005,
    type: 'movie',
    category: 'mythology',
  },
  {
    title: 'Little Krishna',
    year: 2009,
    type: 'series',
    category: 'mythology',
  },
  {
    title: 'Devon Ke Dev...Mahadev',
    year: 2011,
    type: 'series',
    category: 'mythology',
  },
  {
    title: 'Shri Krishna',
    year: 1993,
    type: 'series',
    category: 'mythology',
  },
  {
    title: 'Vishnu Puran',
    year: 2000,
    type: 'series',
    category: 'mythology',
  },
  {
    title: 'Upanishad Ganga',
    year: 2012,
    type: 'series',
    category: 'mythology',
  },

  // Historical & Epic
  {
    title: 'Bharat Ek Khoj',
    year: 1988,
    type: 'series',
    category: 'historical',
  },
  {
    title: 'The Legend of Bhagat Singh',
    year: 2002,
    type: 'movie',
    category: 'historical',
  },
  {
    title: 'Jodhaa Akbar',
    year: 2008,
    type: 'movie',
    category: 'historical',
  },
  {
    title: 'Mughal-e-Azam',
    year: 1960,
    type: 'movie',
    category: 'historical',
  },
  {
    title: 'Tanhaji',
    year: 2020,
    type: 'movie',
    category: 'historical',
  },
  {
    title: 'Chhaava',
    year: 2025,
    type: 'movie',
    category: 'historical',
  },
  {
    title: 'Samrat Prithviraj',
    year: 2022,
    type: 'movie',
    category: 'historical',
  },

  // Mythology-inspired / modern fantasy
  {
    title: 'Kalki 2898 AD',
    year: 2024,
    type: 'movie',
    category: 'mythology-inspired',
  },
  {
    title: 'Hanu-Man',
    year: 2024,
    type: 'movie',
    category: 'mythology-inspired',
  },
  {
    title: 'Brahmastra: Part One – Shiva',
    year: 2022,
    type: 'movie',
    category: 'mythology-inspired',
  },
  {
    title: 'Karthikeya 2',
    year: 2022,
    type: 'movie',
    category: 'mythology-inspired',
  },
  {
    title: 'Tumbbad',
    year: 2018,
    type: 'movie',
    category: 'folklore',
  },
  {
    title: 'Kantara',
    year: 2022,
    type: 'movie',
    category: 'folklore',
  },
];
