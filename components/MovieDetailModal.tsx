
import React, { useEffect, useState, useRef } from 'react';
import { Cast, Movie, MovieDetails, SeasonDetails, Collection } from '../types';
import { fetchMovieDetails, getLogo, fetchSeasonDetails, fetchRelatedMixed, fetchCollectionDetails } from '../services/tmdbService';
import { Flare } from './utils/Flare';
import { IMAGE_BASE_URL_BACKDROP, IMAGE_BASE_URL_POSTER } from '../constants';

interface MovieDetailModalProps {
  movie: Movie;
  onClose: () => void;
  onMovieClick: (movie: Movie) => void;
  onPlay: (movie: Movie, season?: number, episode?: number) => void;
  onEpisodeClick?: (tvId: number, season: number, episode: number, showTitle: string) => void;
  onPersonClick?: (person: Cast) => void;
  progress?: { watched: number; duration: number; last_season?: number; last_episode?: number };
}

type TabType = 'overview' | 'episodes' | 'cast' | 'collection' | 'related';

export const MovieDetailModal: React.FC<MovieDetailModalProps> = ({ 
    movie, 
    onClose, 
    onMovieClick, 
    onPlay,
    onEpisodeClick,
    onPersonClick,
    progress
}) => {
  const [details, setDetails] = useState<MovieDetails | null>(null);
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  
  // Bookmark State
  const [isBookmarked, setIsBookmarked] = useState(false);

  // TV Specific State
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [seasonData, setSeasonData] = useState<SeasonDetails | null>(null);
  const [seasonLoading, setSeasonLoading] = useState(false);

  // Collection State
  const [collectionData, setCollectionData] = useState<Collection | null>(null);
  const [collectionLoading, setCollectionLoading] = useState(false);

  // Related Content State
  const [relatedContent, setRelatedContent] = useState<Movie[]>([]);
  const [relatedLoading, setRelatedLoading] = useState(false);

  // Check Bookmark Status
  useEffect(() => {
    const checkBookmark = () => {
        const saved = localStorage.getItem('myList');
        if (saved) {
            try {
                const list = JSON.parse(saved);
                const exists = list.some((item: any) => (typeof item === 'number' ? item === movie.id : item.id === movie.id));
                setIsBookmarked(exists);
            } catch(e) {}
        } else {
            setIsBookmarked(false);
        }
    };
    checkBookmark();
  }, [movie.id]);

  const toggleBookmark = () => {
        const saved = localStorage.getItem('myList');
        let list: any[] = saved ? JSON.parse(saved) : [];
        
        if (isBookmarked) {
            list = list.filter((item: any) => (typeof item === 'number' ? item !== movie.id : item.id !== movie.id));
        } else {
            const type = movie.media_type || (movie.title ? 'movie' : 'tv');
            list.push({ id: movie.id, type });
        }
        
        localStorage.setItem('myList', JSON.stringify(list));
        setIsBookmarked(!isBookmarked);
        window.dispatchEvent(new Event('storage'));
  };

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      setLoading(true);
      
      const type = movie.media_type || (movie.title ? 'movie' : 'tv');
      
      const [detailsData, logo] = await Promise.all([
        fetchMovieDetails(type as 'movie'|'tv', movie.id),
        getLogo(type as 'movie'|'tv', movie.id)
      ]);

      if (isMounted) {
        setDetails(detailsData);
        setLogoPath(logo);
        
        if (progress?.last_season && detailsData?.media_type === 'tv') {
             setSelectedSeason(progress.last_season);
        } else if (detailsData?.seasons && detailsData.seasons.length > 0) {
             const hasSeason1 = detailsData.seasons.find(s => s.season_number === 1);
             setSelectedSeason(hasSeason1 ? 1 : detailsData.seasons[0].season_number);
        }
        
        setLoading(false);
      }
    };
    
    loadData();
    return () => { isMounted = false; };
  }, [movie, progress]);

  // Load Season Data
  useEffect(() => {
      if (!details || (details.media_type !== 'tv' && movie.media_type !== 'tv')) return;
      
      const loadSeason = async () => {
          setSeasonLoading(true);
          const data = await fetchSeasonDetails(movie.id, selectedSeason);
          setSeasonData(data);
          setSeasonLoading(false);
      };

      loadSeason();
  }, [details, selectedSeason, movie.id]);

  // Load Collection Data
  useEffect(() => {
      if (details?.belongs_to_collection && !collectionData) {
          const loadCollection = async () => {
              setCollectionLoading(true);
              const colData = await fetchCollectionDetails(details.belongs_to_collection!.id);
              // Sort by release date
              if (colData && colData.parts) {
                  colData.parts.sort((a, b) => {
                      const dateA = a.release_date || '0000';
                      const dateB = b.release_date || '0000';
                      return dateA.localeCompare(dateB);
                  });
              }
              setCollectionData(colData);
              setCollectionLoading(false);
          };
          loadCollection();
      }
  }, [details]);

  // Fetch Related Content when Tab Active
  useEffect(() => {
      if (activeTab === 'related' && details && relatedContent.length === 0) {
          const loadRelated = async () => {
              setRelatedLoading(true);
              const type = details.media_type as 'movie' | 'tv';
              const genreIds = details.genres?.map(g => g.id) || [];
              const castIds = details.credits?.cast?.slice(0, 2).map(c => c.id) || [];
              const crew = details.credits?.crew || [];

              const mixed = await fetchRelatedMixed(type, details.id, genreIds, castIds, crew);
              setRelatedContent(mixed);
              setRelatedLoading(false);
          };
          loadRelated();
      }
  }, [activeTab, details, relatedContent.length]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const year = (details?.release_date || details?.first_air_date || movie.release_date || movie.first_air_date || '').split('-')[0];
  const runtime = details?.runtime ? `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m` : null;
  const title = details?.title || details?.name || movie.title || movie.name || 'Untitled';
  const isTV = movie.media_type === 'tv' || details?.media_type === 'tv';

  const watched = progress?.watched || 0;
  const duration = progress?.duration || 0;
  const percentage = duration > 0 ? Math.min(Math.max((watched / duration) * 100, 0), 100) : 0;
  const timeLeft = duration - watched;
  const timeLeftMinutes = Math.max(0, Math.floor(timeLeft / 60));

  let playButtonText = isTV ? `Start Season ${selectedSeason}` : 'Play Movie';
  let playButtonSubtext = 'Watch Now';
  
  if (percentage > 0 && percentage < 95) {
      if (isTV && progress?.last_season && progress?.last_episode) {
          playButtonText = `S${progress.last_season}:E${progress.last_episode}`;
          playButtonSubtext = 'Resume Episode';
      } else {
          playButtonText = 'Resume';
          playButtonSubtext = 'Continue Watching';
      }
  }

  const handlePlayClick = () => {
      if (isTV && progress?.last_season && progress?.last_episode) {
           onPlay(movie, progress.last_season, progress.last_episode);
      } else {
           onPlay(movie, isTV ? selectedSeason : 1, 1);
      }
  };

  const backdrop = details?.backdrop_path || movie.backdrop_path 
      ? `${IMAGE_BASE_URL_BACKDROP}${details?.backdrop_path || movie.backdrop_path}` 
      : null;

  // Determine Tabs
  const tabs: TabType[] = ['overview'];
  if (isTV) tabs.push('episodes');
  tabs.push('cast');
  if (details?.belongs_to_collection) tabs.push('collection');
  tabs.push('related');

  return (
    <div className="fixed inset-0 z-[100] bg-black text-white font-sans animate-fadeIn">
      
      {/* 1. Background Layer */}
      <div className="absolute inset-0 z-0">
          {backdrop ? (
             <img 
                src={backdrop} 
                alt={title} 
                className="w-full h-full object-cover opacity-60 scale-105 animate-subtleZoom"
             />
          ) : (
             <div className="w-full h-full bg-zinc-900" />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/60 to-transparent"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
          
          <Flare.Light 
            flareSize={1200}
            cssColorVar="--color-purple-silver"
            backgroundClass="bg-transparent"
            className="opacity-30 top-0 left-0"
            enabled={true}
            gradientOpacity={0.5}
          />
      </div>

      {/* 2. Close Button */}
      <button 
        onClick={onClose}
        className="absolute top-6 right-6 md:top-8 md:right-8 z-50 p-3 md:p-4 rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/10 text-white/70 hover:text-white transition-all group"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="group-hover:rotate-90 transition-transform"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>

      {/* 3. Main Content Grid */}
      <div className="relative z-20 w-full h-full flex flex-col lg:flex-row px-6 md:px-16 lg:px-24 pt-20 lg:pt-0">
         
         <div className="flex-1 h-full overflow-y-auto no-scrollbar lg:flex lg:flex-col lg:justify-center">
            <div className="max-w-3xl flex flex-col gap-8 pb-24 lg:py-24">
                
                {/* Header */}
                <div className="flex flex-col gap-4 lg:mt-16">
                    <div className="mb-2 origin-left transform transition-transform">
                        {logoPath ? (
                           <img src={`${IMAGE_BASE_URL_POSTER}${logoPath}`} alt={title} className="max-h-24 md:max-h-36 object-contain drop-shadow-2xl" />
                        ) : (
                           <h1 className="text-4xl lg:text-6xl font-serif font-bold leading-tight drop-shadow-2xl">{title}</h1>
                        )}
                    </div>

                    {details?.tagline && (
                        <p className="text-white/60 italic text-lg font-light">"{details.tagline}"</p>
                    )}

                    {percentage > 0 && percentage < 95 && (
                        <div className="w-full max-w-md mt-2 mb-2">
                             <div className="flex justify-between text-[10px] uppercase tracking-wider text-white/60 mb-2 font-medium">
                                 <span>{Math.round(percentage)}% Watched</span>
                                 <span>{timeLeftMinutes}m Remaining</span>
                             </div>
                             <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden backdrop-blur-sm">
                                 <div 
                                    className="h-full bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] shadow-[0_0_15px_#a332ff] relative" 
                                    style={{ width: `${percentage}%` }}
                                 >
                                     <div className="absolute right-0 top-0 bottom-0 w-2 bg-white/50 blur-[2px]"></div>
                                 </div>
                             </div>
                        </div>
                    )}

                    <div className="flex flex-wrap items-center gap-4 text-xs font-bold tracking-[0.15em] uppercase text-white/60">
                        {year && <span>{year}</span>}
                        {year && (runtime || (isTV && details?.number_of_seasons)) && <span className="w-1 h-1 bg-white/30 rounded-full"></span>}
                        {isTV && details?.number_of_seasons ? (
                            <span>{details.number_of_seasons} Seasons</span>
                        ) : (
                            <span>{runtime}</span>
                        )}
                        <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                        <span className="bg-white/10 px-2 py-1 rounded text-white border border-white/5 shadow-[0_0_10px_rgba(255,255,255,0.1)]">
                            {movie.vote_average?.toFixed(1) || 'NR'}
                        </span>
                        <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                        <span className="bg-white/10 px-2 py-1 rounded text-white border border-white/5">HD</span>
                        
                        {/* BOOKMARK ICON */}
                        <div className="w-px h-4 bg-white/10 mx-2"></div>
                        <button 
                            onClick={toggleBookmark}
                            className="group relative flex items-center justify-center outline-none transition-all duration-300"
                            title={isBookmarked ? 'Remove from List' : 'Add to List'}
                        >
                            <div className={`transition-all duration-500 ${isBookmarked ? 'text-[#a332ff] drop-shadow-[0_0_15px_rgba(163,50,255,0.8)] scale-110' : 'text-white/30 group-hover:text-white'}`}>
                                {isBookmarked ? (
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                                    </svg>
                                ) : (
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                                    </svg>
                                )}
                            </div>
                        </button>
                    </div>
                </div>

                <div className="lg:hidden w-full">
                    <button 
                        onClick={handlePlayClick}
                        className="w-full py-4 bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] text-white font-bold uppercase tracking-widest text-sm rounded-sm shadow-[0_0_20px_rgba(163,50,255,0.4)] flex items-center justify-center gap-3"
                    >
                         <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                         {playButtonText}
                    </button>
                </div>

                <div className="flex items-center gap-8 border-b border-white/10 pb-0 mt-4 overflow-x-auto no-scrollbar">
                     {tabs.map((tab) => (
                         <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`pb-4 text-xs font-bold uppercase tracking-[0.2em] transition-all relative shrink-0 ${
                                activeTab === tab ? 'text-white' : 'text-white/40 hover:text-white/70'
                            }`}
                         >
                             {tab}
                             {activeTab === tab && (
                                 <span className="absolute bottom-0 left-0 w-full h-[2px] bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] shadow-[0_0_10px_#a332ff]"></span>
                             )}
                         </button>
                     ))}
                </div>

                <div className="min-h-[30vh]">
                    
                    {/* OVERVIEW */}
                    {activeTab === 'overview' && (
                        <div className="flex flex-col gap-6 animate-fadeIn">
                            <p className="text-lg leading-relaxed text-white/80 font-light max-w-2xl">
                                {details?.overview || movie.overview}
                            </p>
                            {details?.genres && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {details.genres.map(g => (
                                        <span key={g.id} className="text-[10px] uppercase tracking-wider border border-white/10 bg-white/5 px-3 py-1 rounded-full text-white/60">
                                            {g.name}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* EPISODES (TV) */}
                    {activeTab === 'episodes' && isTV && details?.seasons && (
                        <div className="flex flex-col gap-6 animate-fadeIn">
                            {/* Season Selector */}
                            <div className="flex items-center gap-4">
                                <span className="text-xs uppercase tracking-widest text-white/50">Season</span>
                                <div className="flex overflow-x-auto gap-2 no-scrollbar pb-2">
                                     {details.seasons.filter(s => s.season_number > 0).map(s => (
                                         <button
                                            key={s.id}
                                            onClick={() => setSelectedSeason(s.season_number)}
                                            className={`px-4 py-1 text-sm font-bold border rounded-full whitespace-nowrap transition-all ${
                                                selectedSeason === s.season_number 
                                                ? 'bg-white text-black border-white' 
                                                : 'bg-transparent text-white/50 border-white/20 hover:border-white/50'
                                            }`}
                                         >
                                             {s.season_number}
                                         </button>
                                     ))}
                                </div>
                            </div>

                            {/* Horizontal Episodes List */}
                            <div className="flex overflow-x-auto gap-4 pb-6 pt-2 no-scrollbar items-start">
                                {seasonLoading ? (
                                    <div className="flex items-center gap-3 text-white/30 text-xs uppercase tracking-widest py-8">
                                        <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                                        Loading Episodes...
                                    </div>
                                ) : seasonData?.episodes && seasonData.episodes.length > 0 ? (
                                    seasonData.episodes.map(ep => (
                                        <div 
                                            key={ep.id}
                                            onClick={() => onEpisodeClick && onEpisodeClick(movie.id, selectedSeason, ep.episode_number, title)}
                                            className="flex-shrink-0 w-64 group cursor-pointer flex flex-col gap-3 transition-transform duration-300 hover:-translate-y-1"
                                        >
                                            {/* Episode Image */}
                                            <div className="relative aspect-video bg-zinc-900 rounded-sm overflow-hidden shadow-lg border border-white/5 group-hover:border-white/30 group-hover:shadow-[0_0_15px_rgba(163,50,255,0.2)] transition-all">
                                                {ep.still_path ? (
                                                    <img 
                                                        src={`${IMAGE_BASE_URL_BACKDROP}${ep.still_path}`} 
                                                        className="w-full h-full object-cover transition-opacity duration-300 group-hover:opacity-90"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-white/20 text-xs">No Image</div>
                                                )}
                                                
                                                {/* Play Overlay */}
                                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity duration-300">
                                                    <div className="w-10 h-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z"/></svg>
                                                    </div>
                                                </div>

                                                <div className="absolute top-2 right-2 bg-black/60 px-1.5 py-0.5 rounded text-[9px] font-bold text-white/80 border border-white/10">
                                                    {ep.runtime ? `${ep.runtime}m` : ''}
                                                </div>
                                            </div>

                                            {/* Info */}
                                            <div className="px-1 flex flex-col gap-1">
                                                <div className="flex justify-between items-baseline">
                                                    <span className="text-[10px] text-[#a332ff] uppercase tracking-widest font-bold">
                                                        Episode {ep.episode_number}
                                                    </span>
                                                </div>
                                                <h4 className="text-xs font-bold text-white truncate group-hover:text-[#a332ff] transition-colors">
                                                    {ep.name}
                                                </h4>
                                                <p className="text-[10px] text-white/40 line-clamp-2 leading-relaxed mt-1">
                                                    {ep.overview}
                                                </p>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-white/30 text-xs">No episodes available.</div>
                                )}
                                {/* Padding for right edge */}
                                <div className="w-8 flex-shrink-0" />
                            </div>
                        </div>
                    )}

                    {/* CAST */}
                    {activeTab === 'cast' && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 animate-fadeIn">
                             {details?.credits?.cast?.slice(0, 9).map(actor => (
                                 <div 
                                    key={actor.id} 
                                    onClick={() => onPersonClick && onPersonClick(actor)}
                                    className="flex items-center gap-3 p-2 hover:bg-white/5 rounded transition-colors border border-transparent hover:border-white/5 cursor-pointer group"
                                 >
                                     <div className="w-10 h-10 rounded-full bg-zinc-800 overflow-hidden shrink-0 shadow-lg group-hover:ring-2 group-hover:ring-[#a332ff]/50 transition-all">
                                         {actor.profile_path ? (
                                             <img src={`${IMAGE_BASE_URL_POSTER}${actor.profile_path}`} className="w-full h-full object-cover" alt={actor.name} />
                                         ) : (
                                             <div className="w-full h-full flex items-center justify-center text-white/20 text-[8px]">NA</div>
                                         )}
                                     </div>
                                     <div className="overflow-hidden">
                                         <div className="text-xs font-bold text-white truncate group-hover:text-[#a332ff] transition-colors">{actor.name}</div>
                                         <div className="text-[10px] text-white/40 truncate">{actor.character}</div>
                                     </div>
                                 </div>
                             ))}
                        </div>
                    )}

                    {/* COLLECTION */}
                    {activeTab === 'collection' && (
                         <div className="animate-fadeIn w-full">
                            {collectionLoading ? (
                                <div className="flex items-center gap-3 text-white/30 text-xs uppercase tracking-widest py-8">
                                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                                    Loading Collection...
                                </div>
                            ) : collectionData?.parts ? (
                                <div className="flex flex-col gap-6">
                                    <div className="flex flex-col gap-1">
                                        <h3 className="text-xl font-bold text-white tracking-tight">{collectionData.name}</h3>
                                        <p className="text-white/40 text-xs tracking-wider uppercase">{collectionData.parts.length} Movies in this Collection</p>
                                    </div>
                                    <div className="flex overflow-x-auto gap-6 pb-6 pt-2 no-scrollbar items-start">
                                        {collectionData.parts.map(part => (
                                            <div 
                                                key={part.id} 
                                                onClick={() => onMovieClick({...part, media_type: 'movie'})} 
                                                className="flex-shrink-0 w-[140px] cursor-pointer group relative flex flex-col gap-3"
                                            >
                                                <div className="aspect-[2/3] bg-zinc-900 rounded-lg overflow-hidden shadow-2xl transition-all duration-500 group-hover:scale-105 group-hover:shadow-[0_0_30px_rgba(163,50,255,0.25)] relative">
                                                    <img 
                                                        src={`${IMAGE_BASE_URL_POSTER}${part.poster_path}`} 
                                                        className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-500" 
                                                        alt={part.title} 
                                                        loading="lazy"
                                                    />
                                                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                                    
                                                    <div className="absolute bottom-0 left-0 w-full p-3 transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-100">
                                                        <div className="text-[9px] font-bold text-white/90 uppercase tracking-widest text-center">
                                                            {(part.release_date || '').split('-')[0]}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="text-white/30 text-xs">No collection data found.</div>
                            )}
                         </div>
                    )}

                    {/* RELATED - Updated Logic and Design */}
                    {activeTab === 'related' && (
                        <div className="animate-fadeIn w-full">
                            {relatedLoading ? (
                                <div className="flex items-center gap-3 text-white/30 text-xs uppercase tracking-widest py-8">
                                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                                    Curating related content...
                                </div>
                            ) : (
                                <div className="flex overflow-x-auto gap-4 pb-6 pt-2 no-scrollbar items-start">
                                    {relatedContent.slice(0, 15).map(m => (
                                        <div 
                                            key={m.id} 
                                            onClick={() => onMovieClick(m)} 
                                            className="flex-shrink-0 w-[140px] cursor-pointer group relative flex flex-col gap-3"
                                        >
                                            {/* Clean, Frameless Poster Card */}
                                            <div className="aspect-[2/3] bg-zinc-900 rounded-lg overflow-hidden shadow-2xl transition-all duration-500 group-hover:scale-105 group-hover:shadow-[0_0_30px_rgba(163,50,255,0.25)] relative">
                                                 <img 
                                                    src={`${IMAGE_BASE_URL_POSTER}${m.poster_path}`} 
                                                    className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity duration-500" 
                                                    alt={m.title} 
                                                    loading="lazy"
                                                 />
                                                 <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                                 
                                                 {/* Clean Text Overlay on Hover */}
                                                 <div className="absolute bottom-0 left-0 w-full p-4 transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500 delay-100">
                                                     <div className="text-[9px] font-bold text-white/90 uppercase tracking-widest text-center line-clamp-2">
                                                         {m.title || m.name}
                                                     </div>
                                                 </div>
                                            </div>
                                        </div>
                                    ))}
                                    {relatedContent.length === 0 && !relatedLoading && (
                                         <div className="col-span-full text-white/30 text-xs">No related content found.</div>
                                    )}
                                    {/* Padding for right edge */}
                                    <div className="w-8 flex-shrink-0" />
                                </div>
                            )}
                        </div>
                    )}

                </div>

            </div>
         </div>

         {/* Right Column: Fixed Play Button */}
         <div className="hidden lg:flex w-1/3 h-full items-center justify-center shrink-0">
             <button 
                 onClick={handlePlayClick}
                 className="group relative w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center transition-all duration-500 hover:scale-110"
             >
                 <div className="absolute inset-0 rounded-full border border-white/20 animate-ping opacity-20 duration-[2000ms]"></div>
                 <div className="absolute inset-0 rounded-full border border-white/10 animate-ping opacity-10 duration-[3000ms] delay-500"></div>
                 <div className="absolute inset-0 rounded-full bg-white/10 backdrop-blur-md border border-white/20 group-hover:bg-white/20 group-hover:border-[#a332ff]/50 transition-colors shadow-[0_0_50px_rgba(0,0,0,0.5)]"></div>
                 <svg className="w-10 h-10 md:w-12 md:h-12 text-white fill-current ml-2 drop-shadow-lg group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                     <path d="M8 5v14l11-7z" />
                 </svg>
                 <div className="absolute -bottom-12 flex flex-col items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                     <span className="text-xs font-bold tracking-[0.2em] uppercase text-white whitespace-nowrap">{playButtonText}</span>
                     <span className="text-[10px] tracking-wider uppercase text-white/50">{playButtonSubtext}</span>
                 </div>
             </button>
         </div>

      </div>
    </div>
  );
};
