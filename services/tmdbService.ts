
import { TMDB_API_KEY, TMDB_BASE_URL } from '../constants';
import { TMDBResponse, Movie, MovieDetails, SeasonDetails, EpisodeDetails, Collection, PersonDetails } from '../types';

const fetchFromTMDB = async (endpoint: string): Promise<Movie[]> => {
  try {
    const separator = endpoint.includes('?') ? '&' : '?';
    const response = await fetch(
      `${TMDB_BASE_URL}${endpoint}${separator}api_key=${TMDB_API_KEY}&language=en-US&include_adult=false`
    );
    if (!response.ok) throw new Error(`Failed to fetch ${endpoint}`);
    const data: TMDBResponse = await response.json();
    return data.results.filter(m => m.backdrop_path);
  } catch (error) {
    console.error(error);
    return [];
  }
};

export const getLogo = async (type: 'movie' | 'tv', id: number): Promise<string | null> => {
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/${type}/${id}/images?api_key=${TMDB_API_KEY}&include_image_language=en,null`
    );
    if (!response.ok) return null;
    const data = await response.json();
    const logos = data.logos;
    
    if (logos && logos.length > 0) {
      const enLogo = logos.find((l: any) => l.iso_639_1 === 'en');
      return enLogo ? enLogo.file_path : logos[0].file_path;
    }
    return null;
  } catch (error) {
    return null;
  }
};

export const fetchMovieDetails = async (type: 'movie' | 'tv', id: number): Promise<MovieDetails | null> => {
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/${type}/${id}?api_key=${TMDB_API_KEY}&language=en-US&append_to_response=credits,similar,recommendations,videos`
    );
    if (!response.ok) return null;
    const data = await response.json();
    // Ensure media_type is set correctly as it might be missing in direct detail fetch
    return { ...data, media_type: type };
  } catch (error) {
    console.error(error);
    return null;
  }
};

export const fetchCollectionDetails = async (collectionId: number): Promise<Collection | null> => {
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/collection/${collectionId}?api_key=${TMDB_API_KEY}&language=en-US`
    );
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.error(error);
    return null;
  }
};

export const fetchSeasonDetails = async (tvId: number, seasonNumber: number): Promise<SeasonDetails | null> => {
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/tv/${tvId}/season/${seasonNumber}?api_key=${TMDB_API_KEY}&language=en-US`
    );
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.error(error);
    return null;
  }
};

export const fetchEpisodeDetails = async (tvId: number, seasonNumber: number, episodeNumber: number): Promise<EpisodeDetails | null> => {
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/tv/${tvId}/season/${seasonNumber}/episode/${episodeNumber}?api_key=${TMDB_API_KEY}&language=en-US&append_to_response=credits`
    );
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.error(error);
    return null;
  }
};

export const fetchPersonDetails = async (personId: number): Promise<PersonDetails | null> => {
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/person/${personId}?api_key=${TMDB_API_KEY}&language=en-US&append_to_response=images`
    );
    if (!response.ok) return null;
    return await response.json();
  } catch (error) {
    console.error(error);
    return null;
  }
};

export const fetchPersonCredits = async (personId: number): Promise<Movie[]> => {
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/person/${personId}/combined_credits?api_key=${TMDB_API_KEY}&language=en-US`
    );
    if (!response.ok) return [];
    const data = await response.json();
    
    const cast = data.cast || [];
    const seen = new Set();
    
    // Filter out duplicates and items without images
    const results = cast.filter((item: any) => {
        // We accept poster_path OR backdrop_path
        if ((!item.backdrop_path && !item.poster_path) || seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
    });

    // Sort by popularity
    return results.sort((a: any, b: any) => (b.popularity || 0) - (a.popularity || 0));
  } catch (error) {
    console.error(error);
    return [];
  }
};

export const fetchRelatedMixed = async (
    type: 'movie' | 'tv', 
    id: number, 
    genreIds: number[] = [], 
    castIds: number[] = [], 
    crew: any[] = []
): Promise<Movie[]> => {
    try {
        const promises = [];

        // 1. Similar (Native TMDB)
        promises.push(fetchFromTMDB(`/${type}/${id}/similar`));
        promises.push(fetchFromTMDB(`/${type}/${id}/recommendations`));

        // 2. By Genre (Discover)
        if (genreIds.length > 0) {
            promises.push(discover(type, { with_genres: genreIds.slice(0, 2).join(',') }));
        }

        // 3. By Cast (Lead Actors)
        if (castIds.length > 0) {
            // Fetch for first actor
            promises.push(discover(type, { with_people: castIds[0].toString() }));
            // Fetch for second actor if exists
            if (castIds.length > 1) {
                promises.push(discover(type, { with_people: castIds[1].toString() }));
            }
        }

        // 4. By Director (Movies) or Creator (TV)
        let directorId = null;
        if (type === 'movie') {
            const director = crew.find(c => c.job === 'Director');
            if (director) directorId = director.id;
        } 
        
        if (directorId) {
             promises.push(discover(type, { with_people: directorId.toString() }));
        }

        const results = await Promise.all(promises);
        
        // Flatten, Deduplicate and Shuffle
        const seen = new Set<number>();
        seen.add(id); // Exclude self
        
        const mixed: Movie[] = [];
        
        results.flat().forEach(movie => {
            if (movie && !seen.has(movie.id) && (movie.poster_path || movie.backdrop_path)) {
                seen.add(movie.id);
                mixed.push({ ...movie, media_type: type });
            }
        });

        // Simple shuffle
        return mixed.sort(() => 0.5 - Math.random());
    } catch (e) {
        console.error(e);
        return [];
    }
};

// --- CORE FETCHERS ---

export const fetchTrending = async (): Promise<Movie[]> => {
  return fetchFromTMDB('/trending/all/day');
};

export const fetchTrendingWeek = async (): Promise<Movie[]> => {
  return fetchFromTMDB('/trending/all/week');
};

// NEW: Trending specifically for TV (Fix for Series page)
export const fetchTrendingTV = async (): Promise<Movie[]> => {
  const movies = await fetchFromTMDB('/trending/tv/day');
  return movies.map(m => ({ ...m, media_type: 'tv' }));
};

export const fetchPopular = async (type: 'movie' | 'tv'): Promise<Movie[]> => {
  const movies = await fetchFromTMDB(`/${type}/popular?page=1`);
  return movies.map(m => ({ ...m, media_type: type }));
};

export const fetchTopRated = async (type: 'movie' | 'tv'): Promise<Movie[]> => {
  const movies = await fetchFromTMDB(`/${type}/top_rated?page=1`);
  return movies.map(m => ({ ...m, media_type: type }));
};

// --- SPECIFIC TABS LOGIC ---

// Movies: Latest (In Cinemas)
export const fetchNowPlaying = async (): Promise<Movie[]> => {
  const movies = await fetchFromTMDB('/movie/now_playing?page=1');
  return movies.map(m => ({ ...m, media_type: 'movie' }));
};

// TV: On The Air (Live)
export const fetchOnTheAir = async (): Promise<Movie[]> => {
  const movies = await fetchFromTMDB('/tv/on_the_air?page=1');
  return movies.map(m => ({ ...m, media_type: 'tv' }));
};

// Generic Discover (For Providers & Genres)
export const discover = async (
  type: 'movie' | 'tv', 
  params: Record<string, string | number>
): Promise<Movie[]> => {
  try {
    const queryParams = new URLSearchParams({
      api_key: TMDB_API_KEY,
      language: 'en-US',
      include_adult: 'false',
      sort_by: 'popularity.desc',
      watch_region: 'US',
      ...params
    }).toString();

    const response = await fetch(`${TMDB_BASE_URL}/discover/${type}?${queryParams}`);
    if (!response.ok) throw new Error('Discover failed');
    const data = await response.json();
    // Allow items with only poster_path as well for better discoverability
    return data.results.filter((m: Movie) => m.backdrop_path || m.poster_path).map((m: Movie) => ({ ...m, media_type: type }));
  } catch (error) {
    console.error(error);
    return [];
  }
};

// Editor's Picks (Fetch by Specific IDs)
export const fetchMultipleByIds = async (ids: number[], type: 'movie' | 'tv'): Promise<Movie[]> => {
  try {
    const promises = ids.map(id => 
      fetch(`${TMDB_BASE_URL}/${type}/${id}?api_key=${TMDB_API_KEY}&language=en-US`)
        .then(res => res.json())
    );
    const results = await Promise.all(promises);
    // Filter out errors (items with status_code) and missing images
    return results
      .filter((m: any) => !m.status_code && (m.backdrop_path || m.poster_path))
      .map((m: any) => ({ ...m, media_type: type }));
  } catch (error) {
    console.error(error);
    return [];
  }
};

// Fetch mixed content (Movie + TV) from list of {id, type} objects
export const fetchMixedContent = async (items: { id: number, type: 'movie' | 'tv' }[]): Promise<Movie[]> => {
  try {
    const promises = items.map(item =>
      fetch(`${TMDB_BASE_URL}/${item.type}/${item.id}?api_key=${TMDB_API_KEY}&language=en-US`)
        .then(res => res.json())
        .then(data => ({ ...data, media_type: item.type }))
        .catch(() => null)
    );
    
    const results = await Promise.all(promises);
    return results.filter((m: any) => m && !m.status_code && (m.backdrop_path || m.poster_path));
  } catch (error) {
    console.error(error);
    return [];
  }
};

export const searchMovies = async (query: string): Promise<Movie[]> => {
  if (!query) return [];
  try {
    const response = await fetch(
      `${TMDB_BASE_URL}/search/multi?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(query)}&include_adult=false`
    );
    if (!response.ok) throw new Error('Failed to search');
    const data: TMDBResponse = await response.json();
    return data.results.filter(m => (m.backdrop_path || m.poster_path) && m.media_type !== 'person');
  } catch (error) {
    console.error(error);
    return [];
  }
};

export const fetchRecommendations = async (type: 'movie' | 'tv', id: number): Promise<Movie[]> => {
  const movies = await fetchFromTMDB(`/${type}/${id}/recommendations?page=1`);
  return movies.map(m => ({ ...m, media_type: type }));
};

// --- NEW: PERSONALIZED RECOMMENDATIONS ---
export const fetchPersonalizedRecommendations = async (
  history: { id: number, type: 'movie'|'tv' }[], 
  list: { id: number, type: 'movie'|'tv' }[]
): Promise<Movie[]> => {
  try {
    const seeds = [...history, ...list];
    // Dedupe seeds based on ID
    const uniqueSeedsMap = new Map();
    seeds.forEach(s => uniqueSeedsMap.set(s.id, s));
    const uniqueSeeds = Array.from(uniqueSeedsMap.values());

    if (uniqueSeeds.length === 0) {
        // Fallback if no history: Mixed Top Rated
        const [m, t] = await Promise.all([fetchTopRated('movie'), fetchTopRated('tv')]);
        const mixed = [...m, ...t].sort(() => 0.5 - Math.random());
        return mixed;
    }

    // Take the most recent 5 items
    // Assuming the arrays passed are in order (most recent first)
    const recent = uniqueSeeds.slice(0, 5);

    const promises = recent.map(seed => 
        fetchFromTMDB(`/${seed.type}/${seed.id}/recommendations?page=1`)
            .then(res => res.map(m => ({ ...m, media_type: seed.type })))
    );

    const results = await Promise.all(promises);
    let allRecs = results.flat();

    // Remove items that are already in history/list
    const seenIds = new Set(uniqueSeeds.map(s => s.id));
    const final: Movie[] = [];
    for (const r of allRecs) {
        if (!seenIds.has(r.id)) {
            seenIds.add(r.id);
            final.push(r);
        }
    }

    return final.sort(() => 0.5 - Math.random());
  } catch (e) {
    console.error(e);
    return [];
  }
};
