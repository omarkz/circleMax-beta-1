
export const TMDB_API_KEY = "a5eb018e0e463ec6f3641d4e81e7292e";
export const TMDB_BASE_URL = "https://api.themoviedb.org/3";
export const IMAGE_BASE_URL_BACKDROP = "https://image.tmdb.org/t/p/w1280"; // High res for wide cards
export const IMAGE_BASE_URL_POSTER = "https://image.tmdb.org/t/p/w500";
export const OMDB_API_KEY = "188dfc1e";

export const TRAKT_CLIENT_ID = "74b7c189b7546a9c47cdad68201636a45d203e9231c576b292ae4ef9cb7eea2b";
export const TRAKT_BASE_URL = "https://api.trakt.tv";

// Specific IDs requested for Home Page Hero Rotation
export const HERO_LIST: { id: number; type: 'movie' | 'tv' }[] = [
  { id: 85552, type: 'tv' },      // Euphoria
  { id: 78191, type: 'tv' },      // YOU
  { id: 94997, type: 'tv' },      // House of the Dragon
  { id: 1399, type: 'tv' },       // Game of Thrones
  { id: 111803, type: 'tv' },     // The White Lotus
  { id: 475557, type: 'movie' },  // Joker
];
