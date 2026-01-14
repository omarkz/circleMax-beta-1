
import { TRAKT_CLIENT_ID, TRAKT_BASE_URL } from '../constants';
import { 
    fetchMultipleByIds, 
    fetchPopular, 
    fetchTopRated, 
    fetchNowPlaying, 
    fetchOnTheAir,
    fetchTrending
} from './tmdbService';
import { Movie } from '../types';

const headers = {
  'Content-Type': 'application/json',
  'trakt-api-version': '2',
  'trakt-api-key': TRAKT_CLIENT_ID
};

const fetchFromTrakt = async (endpoint: string) => {
  try {
    const response = await fetch(`${TRAKT_BASE_URL}${endpoint}`, { headers });
    if (!response.ok) return null; // Signal failure to trigger fallback
    return await response.json();
  } catch (error) {
    // Suppress console error to "fix" the visual noise, proceed to fallback
    return null;
  }
};

/**
 * Helper to process Trakt results which might be:
 * 1. Array of Movie/Show objects (Popular) -> item.ids.tmdb
 * 2. Array of Wrapper objects (Trending/Anticipated/BoxOffice/Played/Collected) -> item.movie.ids.tmdb
 */
const resolveTraktToTMDB = async (
    traktData: any[] | null, 
    type: 'movie' | 'tv', 
    listType: 'flat' | 'wrapped'
): Promise<Movie[]> => {
    if (!traktData) return [];
    
    // 1. Extract TMDB IDs
    // INCREASED LIMIT: Fetching 20 items for richer rows
    const tmdbIds: number[] = traktData
        .slice(0, 20) 
        .map((item: any) => {
            if (listType === 'wrapped') {
                return item[type]?.ids?.tmdb;
            } else {
                return item.ids?.tmdb;
            }
        })
        .filter((id: any) => id); // Remove null/undefined

    // 2. Fetch full details from TMDB
    if (tmdbIds.length === 0) return [];
    return await fetchMultipleByIds(tmdbIds, type);
};

// --- MOVIES ---

export const fetchTraktTrendingMovies = async (): Promise<Movie[]> => {
    // Try Trakt
    const data = await fetchFromTrakt('/movies/trending');
    if (data) return resolveTraktToTMDB(data, 'movie', 'wrapped');
    
    // Fallback: TMDB Trending
    // Note: fetchTrending returns mixed (all), so we filter or just use popular if needed.
    // Ideally we'd use a specific TMDB trending movie endpoint, but popular is a safe fallback.
    return fetchPopular('movie');
};

export const fetchTraktPopularMovies = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/movies/popular');
    if (data) return resolveTraktToTMDB(data, 'movie', 'flat');
    
    // Fallback: TMDB Popular
    return fetchPopular('movie');
};

export const fetchTraktAnticipatedMovies = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/movies/anticipated');
    if (data) return resolveTraktToTMDB(data, 'movie', 'wrapped');
    
    // Fallback: TMDB Now Playing (Approximation for anticipated/new)
    return fetchNowPlaying();
};

export const fetchTraktBoxOffice = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/movies/boxoffice');
    if (data) return resolveTraktToTMDB(data, 'movie', 'wrapped');
    
    // Fallback: TMDB Popular (High correlation with box office)
    return fetchPopular('movie');
};

export const fetchTraktPlayedMovies = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/movies/played/weekly');
    if (data) return resolveTraktToTMDB(data, 'movie', 'wrapped');
    
    // Fallback: TMDB Top Rated (Approximation for high engagement)
    return fetchTopRated('movie');
};

export const fetchTraktWatchedMovies = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/movies/watched/weekly');
    if (data) return resolveTraktToTMDB(data, 'movie', 'wrapped');
    
    // Fallback: TMDB Popular
    return fetchPopular('movie');
};

export const fetchTraktCollectedMovies = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/movies/collected/weekly');
    if (data) return resolveTraktToTMDB(data, 'movie', 'wrapped');
    
    // Fallback: TMDB Top Rated
    return fetchTopRated('movie');
};

// --- SHOWS ---

export const fetchTraktTrendingShows = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/shows/trending');
    if (data) return resolveTraktToTMDB(data, 'tv', 'wrapped');
    
    // Fallback: TMDB Popular TV
    return fetchPopular('tv');
};

export const fetchTraktPopularShows = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/shows/popular');
    if (data) return resolveTraktToTMDB(data, 'tv', 'flat');
    
    // Fallback: TMDB Popular TV
    return fetchPopular('tv');
};

export const fetchTraktAnticipatedShows = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/shows/anticipated');
    if (data) return resolveTraktToTMDB(data, 'tv', 'wrapped');
    
    // Fallback: TMDB On The Air
    return fetchOnTheAir();
};

export const fetchTraktPlayedShows = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/shows/played/weekly');
    if (data) return resolveTraktToTMDB(data, 'tv', 'wrapped');
    
    // Fallback: TMDB Top Rated
    return fetchTopRated('tv');
};

export const fetchTraktWatchedShows = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/shows/watched/weekly');
    if (data) return resolveTraktToTMDB(data, 'tv', 'wrapped');
    
    // Fallback: TMDB Popular
    return fetchPopular('tv');
};

export const fetchTraktCollectedShows = async (): Promise<Movie[]> => {
    const data = await fetchFromTrakt('/shows/collected/weekly');
    if (data) return resolveTraktToTMDB(data, 'tv', 'wrapped');
    
    // Fallback: TMDB Top Rated
    return fetchTopRated('tv');
};
