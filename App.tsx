
import React, { useState, useEffect, useRef } from 'react';
import { SearchBar } from './components/SearchBar';
import { TopNavBar } from './components/TopNavBar';
import { MovieCard } from './components/MovieCard';
import { VideoPlayer } from './components/VideoPlayer';
import { MovieDetailModal } from './components/MovieDetailModal';
import { PersonDetailModal } from './components/PersonDetailModal';
import { EpisodeDetailModal } from './components/EpisodeDetailModal';
import { MovieResumeModal } from './components/MovieResumeModal'; 
import { HomeContinueWatching } from './components/HomeContinueWatching'; 
import { LoadingBar } from './components/LoadingBar'; // Import LoadingBar
import { Flare } from './components/utils/Flare'; 
import { IMAGE_BASE_URL_BACKDROP, IMAGE_BASE_URL_POSTER, HERO_LIST } from './constants';
import { 
  fetchTopRated,
  fetchNowPlaying,
  fetchOnTheAir,
  discover,
  searchMovies,
  fetchMixedContent,
  fetchMovieDetails,
  getLogo,
  fetchPersonalizedRecommendations,
  fetchTrendingTV
} from './services/tmdbService';
import { 
  fetchTraktTrendingMovies, 
  fetchTraktAnticipatedMovies, 
  fetchTraktBoxOffice, 
  fetchTraktTrendingShows,
  fetchTraktAnticipatedShows,
  fetchTraktPopularMovies,
  fetchTraktPopularShows,
  fetchTraktPlayedMovies,
  fetchTraktWatchedMovies,
  fetchTraktCollectedMovies
} from './services/traktService';
import { Movie, VidFastProgressItem, Cast, MovieDetails } from './types';

// --- VIEW STACK TYPES ---
type ViewType = 'movie-detail' | 'person-detail' | 'episode-detail' | 'resume' | 'player';

interface ViewState {
  id: string;
  type: ViewType;
  props: any; 
}

const App: React.FC = () => {
  // --- STATE ---
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isSearchLoading, setIsSearchLoading] = useState(false); // Used for loading bar
  const [searchResults, setSearchResults] = useState<Movie[]>([]);
  
  // Search History State
  const [searchHistory, setSearchHistory] = useState<Movie[]>([]);

  // View Stack State
  const [viewStack, setViewStack] = useState<ViewState[]>([]);

  // Hero State
  const [featuredMovie, setFeaturedMovie] = useState<Movie | null>(null);
  const [featuredDetails, setFeaturedDetails] = useState<MovieDetails | null>(null);
  const [featuredLogo, setFeaturedLogo] = useState<string | null>(null);

  // My List
  const [myListMovies, setMyListMovies] = useState<Movie[]>([]);
  
  // Loading State for Bar
  const [globalLoading, setGlobalLoading] = useState(false);

  // Initialize Continue Watching from LocalStorage immediately to avoid flicker
  const [continueWatching, setContinueWatching] = useState<VidFastProgressItem[]>(() => {
    if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('continueWatching');
        if (saved) {
            try { return JSON.parse(saved); } catch (e) {}
        }
    }
    return [];
  });

  // Load Search History
  useEffect(() => {
    if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('searchHistory');
        if (saved) {
            try { setSearchHistory(JSON.parse(saved)); } catch (e) {}
        }
    }
  }, []);

  const addToSearchHistory = (movie: Movie) => {
      const newHistory = [movie, ...searchHistory.filter(m => m.id !== movie.id)].slice(0, 10);
      setSearchHistory(newHistory);
      localStorage.setItem('searchHistory', JSON.stringify(newHistory));
  };
  
  const clearSearchHistory = () => {
      setSearchHistory([]);
      localStorage.removeItem('searchHistory');
  };

  // Tabs State (Replacing Rows)
  // Modified to default to 'continue' if data exists
  const [activeTab, setActiveTab] = useState<string>(() => {
      if (typeof window !== 'undefined') {
          const saved = localStorage.getItem('continueWatching');
          if (saved) {
              try {
                  const parsed = JSON.parse(saved);
                  if (Array.isArray(parsed) && parsed.length > 0) return 'continue';
              } catch(e) {}
          }
      }
      return 'trending';
  });

  const [tabContent, setTabContent] = useState<Movie[]>([]);
  const [isLoadingTab, setIsLoadingTab] = useState(false);


  // --- INITIAL LOAD: HERO ROTATION ---
  useEffect(() => {
    // Initial Load - Random from HERO_LIST if on Home
    if (activeCategory === 'all' || activeCategory === 'editors_picks') {
        const initHero = async () => {
            const randomItem = HERO_LIST[Math.floor(Math.random() * HERO_LIST.length)];
            const heroData = await fetchMixedContent([randomItem]);
            
            if (heroData && heroData.length > 0) {
                const movie = heroData[0];
                setFeaturedMovie(movie);
                const type = movie.media_type as 'movie' | 'tv';
                const [details, logo] = await Promise.all([
                    fetchMovieDetails(type, movie.id),
                    getLogo(type, movie.id)
                ]);
                setFeaturedDetails(details);
                setFeaturedLogo(logo);
            }
        };
        initHero();
    }
  }, []); // Run once on mount

  // --- DYNAMIC HERO UPDATE LOGIC ---
  // When tab content changes (e.g. switching tabs), update the hero to the first item
  // MODIFIED: Exclude 'all' (Home) from this logic so it sticks to the Random Hero
  useEffect(() => {
      const updateHeroToFirstItem = async () => {
          if (tabContent.length > 0 && activeCategory !== 'editors_picks' && activeCategory !== 'all') {
              const newHero = tabContent[0];
              // Avoid re-fetching if it's the same
              if (featuredMovie?.id === newHero.id) return;

              setFeaturedMovie(newHero);
              
              // Determine type carefully. 
              // If we are in 'shows' category, force 'tv'.
              let type: 'movie' | 'tv' = newHero.media_type as 'movie' | 'tv';
              if (activeCategory === 'shows') type = 'tv';
              else if (activeCategory === 'movies') type = 'movie';
              else if (!type) type = newHero.title ? 'movie' : 'tv';

              const [details, logo] = await Promise.all([
                   fetchMovieDetails(type, newHero.id),
                   getLogo(type, newHero.id)
               ]);
               setFeaturedDetails(details);
               setFeaturedLogo(logo);
          }
      };
      
      updateHeroToFirstItem();
  }, [tabContent, activeCategory]);

  // --- DYNAMIC HERO UPDATE ON CATEGORY CHANGE ---
  useEffect(() => {
      const updateHeroForCategory = async () => {
          let newHero: Movie | null = null;
          
          if (activeCategory === 'all') {
              // Return to one of the main hero items
              const randomItem = HERO_LIST[Math.floor(Math.random() * HERO_LIST.length)];
              const heroData = await fetchMixedContent([randomItem]);
              if (heroData && heroData.length > 0) newHero = heroData[0];
          }
          else if (activeCategory === 'movies') {
              const trending = await fetchTraktTrendingMovies();
              if (trending && trending.length > 0) {
                  newHero = trending[Math.floor(Math.random() * Math.min(3, trending.length))];
              }
          } 
          else if (activeCategory === 'shows') {
              // Use Trending TV specifically
              const trending = await fetchTrendingTV();
              if (trending && trending.length > 0) {
                  newHero = trending[Math.floor(Math.random() * Math.min(3, trending.length))];
              }
          }

          if (newHero) {
               setFeaturedMovie(newHero);
               const type: 'movie' | 'tv' = (newHero.media_type === 'tv' || newHero.media_type === 'movie') 
                   ? newHero.media_type 
                   : (activeCategory === 'shows' ? 'tv' : 'movie');
                   
               const [details, logo] = await Promise.all([
                   fetchMovieDetails(type, newHero.id),
                   getLogo(type, newHero.id)
               ]);
               setFeaturedDetails(details);
               setFeaturedLogo(logo);
          }
      };
      
      // Update when category changes (including switching back to 'all')
      if (activeCategory === 'all' || activeCategory === 'movies' || activeCategory === 'shows') {
          updateHeroForCategory();
      }
  }, [activeCategory]);


  // --- LOAD TAB CONTENT ---
  useEffect(() => {
      // If My List Page, we don't use tabContent logic in the same way
      if (activeCategory === 'editors_picks') return;

      // Don't fetch grid content if we are on the 'continue' tab (handled by specialized component)
      if (activeTab === 'continue') {
          setTabContent([]); 
          setIsLoadingTab(false);
          return;
      }

      const loadContent = async () => {
          setIsLoadingTab(true);
          let data: Movie[] = [];

          if (activeCategory === 'all') {
              if (activeTab === 'trending') {
                  // Combine Trending & Popular for both Movies and Shows
                  const [tMovies, tShows, pMovies, pShows] = await Promise.all([
                      fetchTraktTrendingMovies(),
                      fetchTraktTrendingShows(),
                      fetchTraktPopularMovies(),
                      fetchTraktPopularShows()
                  ]);
                  // Merge Arrays
                  let combined = [...(tMovies||[]), ...(tShows||[]), ...(pMovies||[]), ...(pShows||[])];
                  // Deduplicate by ID
                  const seen = new Set();
                  const unique: Movie[] = [];
                  for(const m of combined) {
                      if(!seen.has(m.id)) {
                          seen.add(m.id);
                          unique.push(m);
                      }
                  }
                  // Shuffle mix
                  data = unique.sort(() => 0.5 - Math.random());
              }
              else if (activeTab === 'for_you') {
                  const historySeeds = continueWatching.map(i => ({ id: i.id, type: i.type }));
                  const listSeeds = myListMovies.map(m => ({ 
                      id: m.id, 
                      type: (m.media_type === 'tv' || m.media_type === 'movie' ? m.media_type : (m.title ? 'movie' : 'tv')) as 'movie'|'tv'
                  }));
                  data = await fetchPersonalizedRecommendations(historySeeds, listSeeds);
              }
          } 
          else if (activeCategory === 'movies') {
              if (activeTab === 'latest') data = await fetchNowPlaying();
              else if (activeTab === 'anticipated') data = await fetchTraktAnticipatedMovies();
              else if (activeTab === 'popular') data = await fetchTraktPopularMovies();
              else if (activeTab === 'a24') data = await discover('movie', { with_companies: '41077', sort_by: 'popularity.desc' });
              else if (activeTab === 'box_office') data = await fetchTraktBoxOffice();
          }
          else if (activeCategory === 'shows') {
              // Explicitly force media_type = 'tv' for these
              if (activeTab === 'trending') {
                  // FIXED: Use robust TMDB trending call instead of Trakt Wrapper
                  data = await fetchTrendingTV();
              }
              else if (activeTab === 'on_air') {
                  const res = await fetchOnTheAir();
                  data = res.map(m => ({...m, media_type: 'tv'}));
              }
              else if (activeTab === 'popular') {
                  const res = await fetchTraktPopularShows();
                  data = res.map(m => ({...m, media_type: 'tv'}));
              }
              else if (activeTab === 'top_rated') {
                  const res = await fetchTopRated('tv');
                  data = res.map(m => ({...m, media_type: 'tv'}));
              }
          }

          setTabContent(data);
          setIsLoadingTab(false);
      };

      loadContent();
  }, [activeTab, activeCategory, continueWatching.length, myListMovies.length]); 

  // --- TABS DEFINITION ---
  const getTabsForCategory = () => {
      let tabs: {id: string, label: string}[] = [];

      switch(activeCategory) {
          case 'all': 
              if (continueWatching.length > 0) {
                  tabs.push({ id: 'continue', label: 'Continue Watching' });
              }
              tabs.push(
                  { id: 'trending', label: 'Trending' },
                  { id: 'for_you', label: 'For You' }
              );
              break;
          case 'movies': 
              tabs = [
                  { id: 'latest', label: 'Latest' },
                  { id: 'anticipated', label: 'Anticipated' },
                  { id: 'popular', label: 'Popular' },
                  { id: 'a24', label: 'A24' },
                  { id: 'box_office', label: 'Box Office' }
              ];
              break;
          case 'shows': 
              tabs = [
                  { id: 'trending', label: 'Trending' },
                  { id: 'on_air', label: 'On Air' },
                  { id: 'popular', label: 'Popular' },
                  { id: 'top_rated', label: 'Top Rated' }
              ];
              break;
      }
      return tabs;
  };

  const currentTabs = getTabsForCategory();

  // Reset active tab when category changes (except My List)
  useEffect(() => {
      if (activeCategory === 'editors_picks') return;
      
      let defaultTab = currentTabs.length > 0 ? currentTabs[0].id : 'trending';
      
      if (activeCategory === 'all' && continueWatching.length > 0) {
           defaultTab = 'continue';
      }

      if (!currentTabs.find(t => t.id === activeTab)) {
          setActiveTab(defaultTab);
      }
  }, [activeCategory, currentTabs, continueWatching.length]);

  // --- DATA LOADING HELPERS ---
  useEffect(() => {
    const loadContinueWatching = () => {
        const saved = localStorage.getItem('continueWatching');
        if (saved) {
            try { 
                const data = JSON.parse(saved);
                setContinueWatching(data);
            } catch (e) {}
        }
    };
    loadContinueWatching();
    window.addEventListener('storage', loadContinueWatching);
    return () => window.removeEventListener('storage', loadContinueWatching);
  }, []);

  const handleRemoveContinueWatching = (item: VidFastProgressItem) => {
      const newList = continueWatching.filter(i => i.id !== item.id);
      setContinueWatching(newList);
      localStorage.setItem('continueWatching', JSON.stringify(newList));
      window.dispatchEvent(new Event('storage'));
      
      // If we are on the continue tab and list becomes empty, switch to trending
      if (activeTab === 'continue' && newList.length === 0) {
          setActiveTab('trending');
      }
  };

  useEffect(() => {
    const loadMyList = async () => {
        const saved = localStorage.getItem('myList');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                let items: {id: number, type: 'movie'|'tv'}[] = [];
                if (Array.isArray(parsed)) {
                     if (parsed.length > 0 && typeof parsed[0] === 'number') {
                         items = parsed.map((id: number) => ({ id, type: 'movie' }));
                     } else { items = parsed; }
                }
                if (items.length > 0) {
                     const data = await fetchMixedContent(items);
                     setMyListMovies(data);
                } else { setMyListMovies([]); }
            } catch (e) { console.error(e); }
        } else {
             setMyListMovies([]);
        }
    };
    loadMyList();
    window.addEventListener('storage', loadMyList);
    return () => window.removeEventListener('storage', loadMyList);
  }, [activeCategory]);

  // --- SEARCH ---
  useEffect(() => {
    let isCancelled = false;

    // Immediate feedback
    if (query.trim().length > 0) {
        setIsSearchLoading(true);
    } else {
        setIsSearchLoading(false);
    }

    const delayDebounceFn = setTimeout(async () => {
      if (query.trim().length > 0) {
        setIsSearching(true);
        const results = await searchMovies(query);
        if (!isCancelled) {
             setSearchResults(results);
             setIsSearchLoading(false); // Stop loading after results are fetched
        }
      } else {
        if (!isCancelled) {
             setIsSearching(false);
             setSearchResults([]);
             setIsSearchLoading(false);
        }
      }
    }, 500);
    
    return () => {
        isCancelled = true;
        clearTimeout(delayDebounceFn);
    };
  }, [query]);

  // --- NAVIGATION HELPERS ---
  const pushView = (type: ViewType, props: any) => {
      // Trigger a brief loading state for visual feedback when navigation "starts"
      setGlobalLoading(true);
      setTimeout(() => setGlobalLoading(false), 500);

      setViewStack(prev => [...prev, { id: crypto.randomUUID(), type, props }]);
  };
  
  const popView = () => {
      setViewStack(prev => prev.slice(0, -1));
  };

  const handlePlay = (movie: Movie, season: number = 1, episode: number = 1) => {
    pushView('player', { movie, season, episode, title: movie.title || movie.name || 'Untitled', onClose: popView });
    if (isSearchMode) addToSearchHistory(movie);
  };

  const handleContinuePlay = (item: VidFastProgressItem) => {
      if (item.type === 'tv') {
          // Open Episode Detail Modal for TV Series
          pushView('episode-detail', {
              tvId: item.id,
              season: item.last_season_watched || 1,
              episode: item.last_episode_watched || 1,
              showTitle: item.title,
              onClose: popView,
              onPlay: (m: Movie, s: number, e: number) => handlePlay(m, s, e),
              progress: item.progress
          });
      } else {
          // Open Movie Resume Modal for Movies
          const movie: Movie = {
              id: item.id,
              media_type: 'movie',
              title: item.title,
              name: item.title,
              poster_path: item.poster_path,
              backdrop_path: item.backdrop_path,
              overview: '',
              vote_average: 0
          };
          
          pushView('resume', {
              movie,
              progress: item.progress,
              onClose: popView,
              onPlay: (m: Movie) => {
                  handlePlay(m, 1, 1);
              }
          });
      }
  };

  const handleInfo = (movie: Movie) => {
    if (isSearchMode) addToSearchHistory(movie);

    // If we are in 'shows' mode, ensure media_type is tv
    if (activeCategory === 'shows' && !movie.media_type) {
        movie.media_type = 'tv';
    }

    const progress = continueWatching.find(i => i.id === movie.id);
    const pData = progress ? {
        watched: progress.progress.watched, duration: progress.progress.duration,
        last_season: progress.last_season_watched, last_episode: progress.last_episode_watched
    } : undefined;

    pushView('movie-detail', {
        movie,
        progress: pData,
        onClose: popView,
        onMovieClick: (m: Movie) => handleInfo(m),
        onPlay: handlePlay,
        onPersonClick: (person: Cast) => pushView('person-detail', { person, onClose: popView, onMovieClick: handleInfo }),
        onEpisodeClick: (tvId: number, season: number, episode: number, showTitle: string) => {
             const item = continueWatching.find(i => i.id === tvId);
             // Only pass progress if it matches the specific episode being clicked
             const epProgress = (item && item.last_season_watched === season && item.last_episode_watched === episode)
                ? item.progress 
                : undefined;
                
             pushView('episode-detail', {
                 tvId,
                 season,
                 episode,
                 showTitle,
                 onClose: popView,
                 onPlay: (m: Movie, s: number, e: number) => handlePlay(m, s, e),
                 progress: epProgress
             });
        }
    });
  };

  const toggleSearch = () => {
    setIsSearchMode(!isSearchMode);
    if (isSearchMode) { 
        setQuery(''); 
        setSearchResults([]); 
        setIsSearchLoading(false); // Reset loading state
    }
  };
  
  // New handler to close search when navigating categories
  const handleCategorySelect = (category: string) => {
      setActiveCategory(category);
      if (isSearchMode) {
          setIsSearchMode(false);
          setQuery('');
          setSearchResults([]);
          setIsSearchLoading(false); // Reset loading state
      }
  };

  // --- RENDER HELPERS ---
  // Ensure we don't show backdrop on My List page
  const backdrop = (activeCategory !== 'editors_picks' && (featuredDetails?.backdrop_path || featuredMovie?.backdrop_path)) 
      ? `${IMAGE_BASE_URL_BACKDROP}${featuredDetails?.backdrop_path || featuredMovie?.backdrop_path}` 
      : null;
      
  const year = (featuredDetails?.release_date || featuredDetails?.first_air_date || featuredMovie?.release_date || featuredMovie?.first_air_date || '').split('-')[0];
  const runtime = featuredDetails?.runtime ? `${Math.floor(featuredDetails.runtime / 60)}h ${featuredDetails.runtime % 60}m` : null;

  return (
    <div className="fixed inset-0 bg-black text-white font-sans overflow-hidden">
        
        {/* TOP LOADING BAR - Updated to use isSearchLoading */}
        <LoadingBar isLoading={isLoadingTab || isSearchLoading || globalLoading} />

        {/* VIEW STACK (Modals/Player) */}
        {viewStack.map((view, index) => {
          const isTop = index === viewStack.length - 1;
          const zIndex = 200 + index;
          const style: React.CSSProperties = { zIndex, pointerEvents: isTop ? 'auto' : 'none', display: index < viewStack.length - 2 ? 'none' : 'block' };
          
          if (view.type === 'player') return <div key={view.id} style={style} className="fixed inset-0"><VideoPlayer {...view.props} /></div>;
          if (view.type === 'movie-detail') return <div key={view.id} style={style} className="fixed inset-0"><MovieDetailModal {...view.props} /></div>;
          if (view.type === 'person-detail') return <div key={view.id} style={style} className="fixed inset-0"><PersonDetailModal {...view.props} /></div>;
          if (view.type === 'episode-detail') return <div key={view.id} style={style} className="fixed inset-0"><EpisodeDetailModal {...view.props} /></div>;
          if (view.type === 'resume') return <div key={view.id} style={style} className="fixed inset-0"><MovieResumeModal {...view.props} /></div>;
          return null;
        })}

        {/* --- MAIN PAGE LAYOUT --- */}
        
        {/* 1. Background Layer */}
        <div className="absolute inset-0 z-0 bg-black">
             {activeCategory === 'editors_picks' ? (
                 <div className="w-full h-full bg-[linear-gradient(135deg,_#000000_55%,_#771E87_100%)] animate-fadeIn" />
             ) : backdrop ? (
                 <img 
                    key={backdrop} // Triggers animation on change
                    src={backdrop} 
                    alt="Hero" 
                    className="w-full h-full object-cover animate-slideRight transition-all duration-1000 ease-in-out"
                 />
             ) : (
                 <div className="w-full h-full bg-black" />
             )}
             
             {/* Gradient Overlays for Readability - Only for non-editors picks (standard pages) */}
             {activeCategory !== 'editors_picks' && (
                 <>
                     <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/60 to-transparent"></div>
                     <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                 </>
             )}
             
             <Flare.Light 
                flareSize={1200}
                cssColorVar="--color-purple-silver"
                backgroundClass="bg-transparent"
                className="opacity-30 top-0 left-0"
                enabled={true}
                gradientOpacity={0.5}
             />
        </div>

        {/* 2. Top Nav (Absolute) */}
        <TopNavBar 
             activeCategory={activeCategory} 
             onSelectCategory={handleCategorySelect}
             isSearchActive={isSearchMode}
             onToggleSearch={toggleSearch}
        />

        {/* 3. Search Overlay - Z-INDEX FIXED to be below NavBar (90 vs 100) - UPDATED BACKGROUND */}
        {isSearchMode && (
              <div className="absolute inset-0 z-[90] bg-[linear-gradient(135deg,_#000000_55%,_#771E87_100%)] backdrop-blur-xl flex flex-col pt-32 px-4 md:px-12 animate-fadeIn">
                <div className="w-full max-w-4xl mx-auto">
                   <SearchBar value={query} onChange={setQuery} onSubmit={() => {}} />
                </div>
                <div className="flex-1 overflow-y-auto mt-8 w-full max-w-7xl mx-auto no-scrollbar pb-20">
                     {isSearching && searchResults.length > 0 && (
                         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                            {searchResults.map(m => (
                                <MovieCard 
                                    key={m.id} 
                                    movie={m} 
                                    variant="landscape-minimal"
                                    onPlay={handlePlay}
                                    onInfo={handleInfo}
                                />
                            ))}
                         </div>
                     )}
                     
                     {!isSearching && !query && (
                         <div className="flex flex-col items-center justify-start h-full pt-10">
                            {searchHistory.length > 0 ? (
                                <div className="w-full max-w-7xl">
                                    <div className="flex items-center justify-between mb-8">
                                        <div className="flex items-center gap-4">
                                            <span className="h-[1px] w-6 md:w-10 bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] shadow-[0_0_8px_#a332ff]"></span>
                                            <h2 className="text-sm font-bold tracking-[0.2em] uppercase text-white/80">
                                                Recent Searches
                                            </h2>
                                        </div>
                                        <button 
                                            onClick={clearSearchHistory}
                                            className="text-[10px] uppercase tracking-widest text-white/40 hover:text-white transition-colors"
                                        >
                                            Clear History
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                                        {searchHistory.map(m => (
                                            <MovieCard 
                                                key={m.id} 
                                                movie={m} 
                                                variant="landscape-minimal"
                                                onPlay={handlePlay}
                                                onInfo={handleInfo}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="text-white/30 text-sm tracking-widest uppercase">Start typing to search...</div>
                            )}
                         </div>
                     )}
                </div>
              </div>
        )}

        {/* 4. MAIN LAYOUT SWITCH */}
        
        {activeCategory === 'editors_picks' ? (
            // --- MY LIST PAGE LAYOUT ---
            <div className="relative z-20 w-full h-full flex flex-col px-6 md:px-16 lg:px-24 pt-40 overflow-y-auto no-scrollbar">
                <div className="max-w-7xl mx-auto w-full pb-24">
                    
                    {/* Header REMOVED based on request ("cleaner without my library text header") */}

                    {/* Section 1: Continue Watching (Horizontal) */}
                    {continueWatching.length > 0 && (
                        <div className="mb-12 animate-slideUp">
                             <div className="flex items-center gap-4 mb-6">
                                <span className="h-[1px] w-6 md:w-10 bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] shadow-[0_0_8px_#a332ff]"></span>
                                <h2 className="text-sm font-bold tracking-[0.2em] uppercase text-white/80">
                                    Continue Watching
                                </h2>
                             </div>
                             <HomeContinueWatching 
                                items={continueWatching}
                                onPlay={handleContinuePlay}
                                onRemove={handleRemoveContinueWatching}
                             />
                        </div>
                    )}

                    {/* Section 2: My List Grid - Minimal & Clean */}
                    <div className="animate-slideUp delay-100">
                        {myListMovies.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
                                {myListMovies.map(m => (
                                    <MovieCard 
                                        key={m.id} 
                                        movie={m} 
                                        variant="landscape-minimal"
                                        onPlay={handlePlay}
                                        onInfo={handleInfo}
                                        onRemove={() => {
                                            // Handle removal from list
                                            const saved = localStorage.getItem('myList');
                                            let list: any[] = saved ? JSON.parse(saved) : [];
                                            list = list.filter((item: any) => (typeof item === 'number' ? item !== m.id : item.id !== m.id));
                                            localStorage.setItem('myList', JSON.stringify(list));
                                            // Trigger reload via custom event or state update
                                            window.dispatchEvent(new Event('storage'));
                                        }}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="mt-32 text-center text-white/10 text-xs uppercase tracking-[0.3em]">
                                List is empty
                            </div>
                        )}
                    </div>
                </div>
            </div>
        ) : (
            // --- HOME / MOVIES / SERIES LAYOUT ---
            <div className="relative z-20 w-full h-full flex flex-col lg:flex-row px-6 md:px-16 lg:px-24 pt-24 lg:pt-0">
                 
                 <div className="flex-1 h-full overflow-y-auto no-scrollbar lg:flex lg:flex-col lg:justify-center">
                    <div className="max-w-6xl flex flex-col gap-8 pb-24 lg:py-24 pt-12">
                        
                        {/* Header Info */}
                        <div className="flex flex-col gap-4 mt-40 md:mt-24 lg:mt-20">
                            <div className="mb-2 origin-left transform transition-transform">
                                {featuredLogo ? (
                                   <img src={`${IMAGE_BASE_URL_POSTER}${featuredLogo}`} alt="Title" className="max-h-24 md:max-h-40 object-contain drop-shadow-2xl" />
                                ) : (
                                   <h1 className="text-4xl lg:text-7xl font-serif font-bold leading-tight drop-shadow-2xl">
                                       {featuredMovie?.title || featuredMovie?.name || 'Loading...'}
                                   </h1>
                                )}
                            </div>

                            {featuredDetails?.tagline && (
                                <p className="text-white/60 italic text-lg font-light">"{featuredDetails.tagline}"</p>
                            )}

                            <div className="flex flex-wrap items-center gap-4 text-xs font-bold tracking-[0.15em] uppercase text-white/60">
                                {year && <span>{year}</span>}
                                {runtime && (
                                    <>
                                        <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                                        <span>{runtime}</span>
                                    </>
                                )}
                                <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                                <span className="bg-white/10 px-2 py-1 rounded text-white border border-white/5 shadow-[0_0_10px_rgba(255,255,255,0.1)]">
                                    {featuredMovie?.vote_average?.toFixed(1) || 'NR'}
                                </span>
                            </div>
                        </div>

                        {/* TABS - Pushed Down (mt-24) */}
                        <div className="flex items-center gap-8 border-b border-white/10 pb-0 mt-24 overflow-x-auto no-scrollbar sticky top-0 bg-transparent z-30">
                             {currentTabs.map((tab) => (
                                 <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`pb-4 text-xs font-bold uppercase tracking-[0.2em] transition-all relative shrink-0 ${
                                        activeTab === tab.id ? 'text-white' : 'text-white/40 hover:text-white/70'
                                    }`}
                                 >
                                     {tab.label}
                                     {activeTab === tab.id && (
                                         <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] shadow-[0_0_10px_#a332ff]"></span>
                                     )}
                                 </button>
                             ))}
                        </div>

                        {/* CONTENT AREA */}
                        <div className="min-h-[35vh] animate-fadeIn">
                            {activeTab === 'continue' ? (
                                 <HomeContinueWatching 
                                    items={continueWatching}
                                    onPlay={handleContinuePlay}
                                    onRemove={handleRemoveContinueWatching}
                                 />
                            ) : (
                                <>
                                    {isLoadingTab ? (
                                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-6">
                                            {Array(6).fill(0).map((_, i) => (
                                                <div key={i} className="flex-shrink-0 w-[150px] aspect-square bg-white/5 animate-pulse rounded-full"></div>
                                            ))}
                                        </div>
                                    ) : tabContent.length > 0 ? (
                                        <div className="flex gap-10 overflow-x-auto no-scrollbar pb-12 pt-4 items-start mask-image-gradient-right">
                                            {tabContent.map(m => (
                                                <div key={m.id} className="flex-shrink-0 w-[180px]">
                                                    <MovieCard 
                                                        movie={m}
                                                        variant="poster"
                                                        onPlay={handlePlay}
                                                        onInfo={handleInfo}
                                                    />
                                                </div>
                                            ))}
                                            {/* Right padding spacer */}
                                            <div className="w-12 flex-shrink-0" />
                                        </div>
                                    ) : (
                                        <div className="py-20 text-white/30 text-xs uppercase tracking-widest text-center">
                                            {activeTab === 'for_you' ? 'Start watching movies to get recommendations' : 'No content available.'}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                 </div>

                 {/* Right Column: Fixed Play Button (Decorative) */}
                 <div className="hidden lg:flex w-1/3 h-full items-center justify-center shrink-0 pointer-events-none">
                     <div className="group relative w-32 h-32 rounded-full flex items-center justify-center pointer-events-auto cursor-pointer transition-transform hover:scale-110" onClick={() => featuredMovie && handlePlay(featuredMovie)}>
                         <div className="absolute inset-0 rounded-full border border-white/20 animate-ping opacity-20 duration-[2000ms]"></div>
                         <div className="absolute inset-0 rounded-full border border-white/10 animate-ping opacity-10 duration-[3000ms] delay-500"></div>
                         <div className="absolute inset-0 rounded-full bg-white/10 backdrop-blur-md border border-white/20 group-hover:bg-white/20 group-hover:border-[#a332ff]/50 transition-colors shadow-[0_0_50px_rgba(0,0,0,0.5)]"></div>
                         <svg className="w-12 h-12 text-white fill-current ml-2 drop-shadow-lg group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                             <path d="M8 5v14l11-7z" />
                         </svg>
                     </div>
                 </div>

            </div>
        )}
    </div>
  );
};

export default App;
