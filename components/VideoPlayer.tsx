
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Movie, VidFastProgressItem, SeasonDetails, MovieDetails } from '../types';
import { fetchEpisodeDetails, fetchMovieDetails, fetchSeasonDetails, discover } from '../services/tmdbService';
import { IMAGE_BASE_URL_BACKDROP, IMAGE_BASE_URL_POSTER } from '../constants';
import { Flare } from './utils/Flare';

interface VideoPlayerProps {
    movie: Movie;
    season?: number;
    episode?: number;
    title: string;
    onClose: () => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
    movie: initialMovie,
    season = 1,
    episode = 1,
    title: initialTitle,
    onClose
}) => {
    // --- Internal State ---
    const [currentMovie, setCurrentMovie] = useState<Movie>(initialMovie);
    const [currentTitle, setCurrentTitle] = useState(initialTitle);

    const [activeSeason, setActiveSeason] = useState(season);
    const [activeEpisode, setActiveEpisode] = useState(episode);
    const [playUrl, setPlayUrl] = useState<string | null>(null);
    const lastSaveTimeRef = useRef<number>(0);
    const iframeRef = useRef<HTMLIFrameElement>(null);

    // --- Playback State for UI Progress Bar ---
    const [playbackState, setPlaybackState] = useState({ currentTime: 0, duration: 0 });
    const [isPlaying, setIsPlaying] = useState(false);

    // --- Metadata State ---
    const [episodeMeta, setEpisodeMeta] = useState<{ name?: string, still_path?: string | null, overview?: string, runtime?: number, air_date?: string }>({});
    const [movieMeta, setMovieMeta] = useState<{ overview?: string, tagline?: string, runtime?: number }>({});

    // Bottom Strip Data
    const [seasonList, setSeasonList] = useState<SeasonDetails | null>(null);
    const [relatedMovies, setRelatedMovies] = useState<Movie[]>([]);

    const [tvDetails, setTvDetails] = useState<MovieDetails | null>(null);

    // --- Interaction State ---
    const [isBookmarked, setIsBookmarked] = useState(false);

    // UI State for Strip View (Episodes vs Seasons)
    const [stripView, setStripView] = useState<'episodes' | 'seasons'>('episodes');

    const isTv = currentMovie.media_type === 'tv' || (currentMovie.media_type !== 'movie' && !currentMovie.title && !!currentMovie.name);

    // --- Fetch Data ---
    useEffect(() => {
        const loadData = async () => {
            if (isTv) {
                // TV LOGIC
                setRelatedMovies([]); // Clear movie related

                // 1. Episode Details
                const details = await fetchEpisodeDetails(currentMovie.id, activeSeason, activeEpisode);
                if (details) {
                    setEpisodeMeta({
                        name: details.name,
                        still_path: details.still_path,
                        overview: details.overview,
                        runtime: details.runtime,
                        air_date: details.air_date
                    });
                }
                // 2. Season Details (for the strip)
                if (!seasonList || seasonList.season_number !== activeSeason || seasonList.id !== currentMovie.id) {
                    const sData = await fetchSeasonDetails(currentMovie.id, activeSeason);
                    setSeasonList(sData);
                }
                // 3. Full TV Details (for season selection)
                if (!tvDetails || tvDetails.id !== currentMovie.id) {
                    const tData = await fetchMovieDetails('tv', currentMovie.id);
                    setTvDetails(tData);
                }
            } else {
                // MOVIE LOGIC
                setSeasonList(null); // Clear tv data

                const details = await fetchMovieDetails('movie', currentMovie.id);
                if (details) {
                    setMovieMeta({
                        overview: details.overview,
                        tagline: details.tagline,
                        runtime: details.runtime
                    });

                    // Fetch "More Like This" (Director Only)
                    const director = details.credits?.crew?.find((c: any) => c.job === 'Director');
                    if (director) {
                        const directorMovies = await discover('movie', {
                            with_people: director.id,
                            sort_by: 'popularity.desc'
                        });
                        setRelatedMovies(directorMovies.filter(m => m.id !== currentMovie.id));
                    } else {
                        setRelatedMovies([]);
                    }
                }
            }
        };
        loadData();
    }, [currentMovie.id, isTv, activeSeason, activeEpisode]);

    // --- Switch Movie Logic ---
    const handleSwitchMovie = (newMovie: Movie) => {
        setCurrentMovie(newMovie);
        setCurrentTitle(newMovie.title || newMovie.name || 'Untitled');
        // Reset to defaults for new content
        setActiveSeason(1);
        setActiveEpisode(1);
        setPlayUrl(null); // Force reload
        setPlaybackState({ currentTime: 0, duration: 0 }); // Reset progress
        setIsPlaying(false);
        setEpisodeMeta({});
        setMovieMeta({});
        setStripView('episodes');
    };

    // --- My List Logic ---
    useEffect(() => {
        const checkBookmark = () => {
            const saved = localStorage.getItem('myList');
            if (saved) {
                try {
                    const list = JSON.parse(saved);
                    const exists = list.some((item: any) => (typeof item === 'number' ? item === currentMovie.id : item.id === currentMovie.id));
                    setIsBookmarked(exists);
                } catch (e) { }
            }
        };
        checkBookmark();
    }, [currentMovie.id]);

    const toggleBookmark = () => {
        const saved = localStorage.getItem('myList');
        let list: any[] = saved ? JSON.parse(saved) : [];

        if (isBookmarked) {
            list = list.filter((item: any) => (typeof item === 'number' ? item !== currentMovie.id : item.id !== currentMovie.id));
        } else {
            list.push({ id: currentMovie.id, type: isTv ? 'tv' : 'movie' });
        }

        localStorage.setItem('myList', JSON.stringify(list));
        setIsBookmarked(!isBookmarked);
        window.dispatchEvent(new Event('storage'));
    };

    // --- Save Progress ---
    const saveProgress = useCallback((watched: number, duration: number) => {
        try {
            const progressItem: VidFastProgressItem = {
                id: currentMovie.id,
                type: isTv ? 'tv' : 'movie',
                title: currentTitle,
                poster_path: currentMovie.poster_path || '',
                backdrop_path: currentMovie.backdrop_path || '',
                progress: { watched, duration: duration > 0 ? duration : 0 },
                last_season_watched: activeSeason,
                last_episode_watched: activeEpisode,
                episode_name: isTv ? episodeMeta.name : undefined,
                episode_still_path: isTv ? episodeMeta.still_path : undefined,
                updated_at: Date.now()
            };

            const saved = localStorage.getItem('continueWatching');
            let list: VidFastProgressItem[] = saved ? JSON.parse(saved) : [];
            list = list.filter(i => i.id !== progressItem.id);
            list.unshift(progressItem);
            if (list.length > 20) list = list.slice(0, 20);
            localStorage.setItem('continueWatching', JSON.stringify(list));
            window.dispatchEvent(new Event('storage'));
        } catch (e) {
            console.error("Failed to save progress", e);
        }
    }, [currentMovie, activeSeason, activeEpisode, currentTitle, episodeMeta, isTv]);

    // Initial Save & Message Listener
    useEffect(() => { saveProgress(0, 0); }, [saveProgress]);

    useEffect(() => {
        const vidfastOrigins = ['https://vidfast.pro', 'https://vidfast.in', 'https://vidfast.io', 'https://vidfast.me', 'https://vidfast.net', 'https://vidfast.pm', 'https://vidfast.xyz'];
        const handleMessage = (event: MessageEvent) => {
            const { origin, data } = event;
            if (!vidfastOrigins.includes(origin) || !data) return;

            let cTime = 0;
            let dur = 0;
            let shouldSave = false;

            if (data.type === 'PLAYER_EVENT' && data.data) {
                const { event: playerEvent, currentTime, duration } = data.data;
                cTime = currentTime;
                dur = duration;

                // Sync Playback State
                if (playerEvent === 'play') setIsPlaying(true);
                if (playerEvent === 'pause') setIsPlaying(false);

                if (['timeupdate', 'pause', 'ended', 'seeked'].includes(playerEvent)) {
                    const now = Date.now();
                    // Throttle saving
                    if (playerEvent !== 'timeupdate' || now - lastSaveTimeRef.current > 2000) {
                        shouldSave = true;
                        lastSaveTimeRef.current = now;
                    }
                }
            } else if (data.type === 'MEDIA_DATA' && data.data) {
                const payload = data.data;
                cTime = payload.progress?.watched || payload.currentTime || 0;
                dur = payload.progress?.duration || payload.duration || 0;

                if (cTime > 0 && Date.now() - lastSaveTimeRef.current > 2000) {
                    shouldSave = true;
                    lastSaveTimeRef.current = Date.now();
                }
            }

            // Update UI State (Real-time)
            if (dur > 0) {
                setPlaybackState({ currentTime: cTime, duration: dur });
            }

            // Save Progress (Throttled)
            if (shouldSave) {
                saveProgress(cTime, dur);
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [saveProgress]);

    // URL Construction
    useEffect(() => {
        const params = new URLSearchParams({
            autoPlay: 'true', title: 'false', poster: 'true', theme: 'E13EFF',
            hideServer: 'false', chromecast: 'false',
        });
        let baseUrl = "";
        if (isTv) {
            baseUrl = `https://vidfast.pro/tv/${currentMovie.id}/${activeSeason}/${activeEpisode}`;
            params.append('nextButton', 'true');
            params.append('autoNext', 'true');
        } else {
            baseUrl = `https://vidfast.pro/movie/${currentMovie.id}`;
        }
        setPlayUrl(`${baseUrl}?${params.toString()}`);
    }, [currentMovie, activeSeason, activeEpisode, isTv]);

    // Delayed Sandbox Logic (2026 Reality)
    useEffect(() => {
        const iframe = iframeRef.current;
        if (!iframe || !playUrl) return;

        // 1. Load without sandbox first
        iframe.src = playUrl;
        iframe.removeAttribute('sandbox'); // make sure it's clean

        // 2. Apply light sandbox after delay
        const timer = setTimeout(() => {
            if (iframe && iframe.isConnected) {
                // This combination is currently (mid-2025 → early 2026) accepted by many hosts
                iframe.setAttribute(
                    'sandbox',
                    'allow-scripts allow-same-origin allow-forms allow-modals'
                );
            }
        }, 3200); // ← 2.8–4.5s is the sweet spot for many people right now

        return () => clearTimeout(timer);
    }, [playUrl]);

    // Control Handlers
    const togglePlay = () => {
        if (!iframeRef.current || !iframeRef.current.contentWindow) return;
        const action = isPlaying ? 'pause' : 'play';
        // Send command to iframe
        iframeRef.current.contentWindow.postMessage({ type: action.toUpperCase() }, '*');
        // Optimistic update
        setIsPlaying(!isPlaying);
    };

    const handleNextEpisode = () => {
        setActiveEpisode(prev => prev + 1);
    };

    if (!playUrl) return null;

    // --- Visuals ---
    // Prefer episode still for TV, fallback to movie backdrop
    const activeImage = (isTv && episodeMeta.still_path)
        ? `${IMAGE_BASE_URL_BACKDROP}${episodeMeta.still_path}`
        : `${IMAGE_BASE_URL_BACKDROP}${currentMovie.backdrop_path}`;

    // Fallback if no images
    const hasImage = !!(currentMovie.backdrop_path || (isTv && episodeMeta.still_path));

    // Calculate Progress for UI
    const percentage = playbackState.duration > 0
        ? Math.min(Math.max((playbackState.currentTime / playbackState.duration) * 100, 0), 100)
        : 0;
    const timeLeftMinutes = Math.max(0, Math.floor((playbackState.duration - playbackState.currentTime) / 60));

    return (
        <div className="fixed inset-0 z-[150] bg-black text-white font-sans overflow-hidden animate-fadeIn">

            {/* 1. IMMERSIVE BACKGROUND LAYER */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                {hasImage ? (
                    <img
                        src={activeImage}
                        alt="Atmosphere"
                        className="w-full h-full object-cover opacity-60 scale-105 transition-all duration-1000 ease-in-out"
                    />
                ) : (
                    <div className="w-full h-full bg-zinc-900" />
                )}
                {/* Gradients to dim nicely */}
                <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/60 to-black/80"></div>
                <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>

                <Flare.Light
                    flareSize={1200}
                    cssColorVar="--color-purple-silver"
                    backgroundClass="bg-transparent"
                    className="opacity-20 top-0 left-0"
                    enabled={true}
                    gradientOpacity={0.4}
                />
            </div>

            {/* 2. TOP NAV (Minimal Back Button) */}
            <div className="fixed top-0 left-0 w-full p-6 md:p-8 z-50 flex items-center justify-between pointer-events-none">
                <button
                    onClick={onClose}
                    className="
                        pointer-events-auto
                        group flex items-center gap-3 px-2 py-2 
                        bg-transparent
                        text-white/50 hover:text-white
                        transition-all duration-300 ease-out
                    "
                >
                    <svg
                        width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
                        className="group-hover:-translate-x-2 transition-transform duration-300"
                    >
                        <path d="M19 12H5" /><path d="M12 19l-7-7 7-7" />
                    </svg>
                    <span className="text-xs font-bold uppercase tracking-[0.25em]">
                        Back
                    </span>
                </button>
            </div>

            {/* 3. MAIN CONTENT: Split View (Player Left, Info Right) */}
            <div className="relative z-10 w-full h-full flex flex-col lg:flex-row items-center justify-center px-4 md:px-12 lg:px-16 gap-8 lg:gap-12 pt-20 lg:pt-0">

                {/* LEFT: THE PLAYER & CONTROLS */}
                <div className="w-full lg:w-[82%] max-w-[1800px] flex flex-col justify-center gap-3">

                    {/* Controls Row (Above Player) - Centered */}
                    <div className="w-full relative flex items-center justify-center px-2 mb-6 animate-slideUp min-h-[64px]">

                        {/* Centered Play Button (GLASSY ICON) - DISABLED CONTROLS */}
                        <div className="flex items-center justify-center z-20 pointer-events-none">
                            <div
                                className="transition-transform duration-500"
                            >
                                {isPlaying ? (
                                    <svg width="72" height="72" viewBox="0 0 24 24" fill="currentColor" className="text-white/20 transition-all duration-500 drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                                        <rect x="6" y="4" width="4" height="16" rx="1" />
                                        <rect x="14" y="4" width="4" height="16" rx="1" />
                                    </svg>
                                ) : (
                                    <svg width="72" height="72" viewBox="0 0 24 24" fill="currentColor" className="text-white/20 transition-all duration-500 drop-shadow-[0_0_15px_rgba(255,255,255,0.1)] ml-1">
                                        <path d="M8 5v14l11-7z" />
                                    </svg>
                                )}
                            </div>
                        </div>

                        {/* Right Side: Next Episode & Status Text */}
                        <div className="absolute right-0 bottom-1 flex items-center gap-6 z-10">

                            {/* Next Episode Button */}
                            {isTv && (
                                <button
                                    onClick={handleNextEpisode}
                                    className="flex items-center gap-3 px-5 py-2.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/30 transition-all group backdrop-blur-md"
                                >
                                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/60 group-hover:text-white">Next Episode</span>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/40 group-hover:text-white group-hover:translate-x-1 transition-all">
                                        <path d="M5 4l10 8-10 8" />
                                        <line x1="19" y1="5" x2="19" y2="19" />
                                    </svg>
                                </button>
                            )}

                            {/* Status Text Group */}
                            <div className="flex flex-col items-end gap-1">
                                <div className="flex items-center gap-2">
                                    <div className={`w-1.5 h-1.5 rounded-full shadow-[0_0_8px_#E13EFF] ${isPlaying ? 'bg-[#E13EFF] animate-pulse' : 'bg-white/20'}`}></div>
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/60">
                                        {Math.round(percentage)}% Watched
                                    </span>
                                </div>
                                <span className="text-[9px] font-bold uppercase tracking-widest text-white/30 mr-3.5">
                                    {timeLeftMinutes}m Left
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Progress Bar - Attached to player width */}
                    <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden relative group/line">
                        <div
                            className="h-full bg-gradient-to-r from-[#51AAFF] to-[#E13EFF] shadow-[0_0_20px_#51AAFF] relative transition-all duration-300 ease-linear"
                            style={{ width: `${percentage}%` }}
                        >
                            <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent opacity-50"></div>
                        </div>
                    </div>

                    {/* The Player Frame - BIGGER */}
                    <div className="w-full aspect-video bg-black rounded-xl overflow-hidden shadow-2xl border border-white/5 ring-1 ring-white/5 relative z-20">
                        <iframe
                            ref={iframeRef}
                            src="about:blank"
                            className="w-full h-full"
                            frameBorder="0"
                            allowFullScreen
                            allow="autoplay; encrypted-media; picture-in-picture"
                        />
                    </div>
                </div>

                {/* RIGHT: INFO SIDEBAR (NO SYNOPSIS, BIGGER TEXT) */}
                <div className="hidden lg:flex w-[18%] flex-shrink-0 flex-col gap-10 lg:h-auto justify-center">

                    {/* Header Info */}
                    <div className="flex flex-col gap-4 animate-slideUp w-full">
                        <div className="flex items-center gap-4 mb-2">
                            <span className="text-xs font-bold tracking-[0.25em] uppercase text-white/40">
                                {isTv ? 'Now Playing' : 'Movie'}
                            </span>
                            {isTv && (
                                <>
                                    <span className="w-1.5 h-1.5 bg-[#E13EFF] rounded-full shadow-[0_0_10px_#E13EFF]" />
                                    <span className="text-xs font-bold tracking-[0.15em] text-[#E13EFF] uppercase">
                                        S{activeSeason} | E{activeEpisode}
                                    </span>
                                </>
                            )}
                        </div>

                        {/* BIGGER LUXURY TITLE */}
                        <h1 className="text-4xl md:text-5xl font-serif font-bold text-white leading-none drop-shadow-2xl text-shadow-glow tracking-tight line-clamp-3">
                            {isTv && episodeMeta.name ? episodeMeta.name : currentTitle}
                        </h1>

                        {isTv && (
                            <h2 className="text-xl md:text-2xl text-white/60 font-light tracking-wide font-serif italic">
                                {currentTitle}
                            </h2>
                        )}
                    </div>

                    {/* Meta Badges - Refined & Larger */}
                    <div className="flex items-center gap-4 animate-slideUp delay-100">
                        <div className="flex items-center gap-2 border border-white/20 px-3 py-1.5 rounded-sm bg-white/5 backdrop-blur-md">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/90">HQ</span>
                            <span className="w-px h-3 bg-white/20"></span>
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/90">HD</span>
                        </div>

                        <div className="flex items-center gap-2 border border-white/20 px-3 py-1.5 rounded-sm bg-white/5 backdrop-blur-md">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-white/90">5.1</span>
                        </div>

                        {(episodeMeta.runtime || movieMeta.runtime) && (
                            <span className="text-lg font-light tracking-widest text-white/60 font-mono ml-2">
                                {episodeMeta.runtime || movieMeta.runtime} min
                            </span>
                        )}
                    </div>

                    {/* Actions - More Premium Button */}
                    <div className="flex gap-4 mt-4 animate-slideUp delay-200">
                        <button
                            onClick={toggleBookmark}
                            className={`flex items-center gap-3 px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/20 hover:border-white/40 rounded-sm transition-all group ${isBookmarked ? 'bg-[#E13EFF]/20 border-[#E13EFF]/50' : ''}`}
                        >
                            {isBookmarked ? (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" className="text-[#E13EFF] group-hover:text-white transition-colors"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-5.82 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                            ) : (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-white/70 group-hover:text-white transition-colors"><path d="M12 5v14M5 12h14" /></svg>
                            )}
                            <span className={`text-xs font-bold uppercase tracking-[0.2em] transition-colors ${isBookmarked ? 'text-[#E13EFF] group-hover:text-white' : 'text-white'}`}>
                                {isBookmarked ? 'Saved to List' : 'Add to List'}
                            </span>
                        </button>
                    </div>
                </div>

            </div>

            {/* 4. BOTTOM STRIP OVERLAY */}
            {/* Condition A: TV Episodes OR Seasons (Swappable View) */}
            {isTv && (
                <div className="fixed bottom-0 left-0 w-full z-40 translate-y-[85%] hover:translate-y-0 transition-transform duration-500 ease-out group/strip">
                    {/* Hover handle / Label */}
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-50 group-hover/strip:opacity-0 transition-opacity">
                        <span className="text-[9px] uppercase tracking-widest font-bold">
                            {stripView === 'episodes' ? 'More Episodes' : 'Select Season'}
                        </span>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="animate-bounce"><path d="M18 15l-6-6-6 6" /></svg>
                    </div>

                    <div className="w-full bg-black/90 backdrop-blur-xl border-t border-white/10 pt-6 pb-6 px-4 md:px-12 flex flex-col gap-4 shadow-[0_-20px_50px_rgba(0,0,0,0.5)]">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold tracking-[0.2em] uppercase text-white/50">
                                {stripView === 'episodes' ? `Season ${activeSeason}` : 'Select a Season'}
                            </h3>

                            {/* Minimal In-Place Toggle */}
                            <button
                                onClick={() => setStripView(prev => prev === 'episodes' ? 'seasons' : 'episodes')}
                                className="flex items-center gap-2 text-[10px] uppercase font-bold tracking-wider text-white/40 hover:text-white border border-white/10 px-3 py-1 rounded-full hover:bg-white/10 transition-colors"
                            >
                                {stripView === 'episodes' ? (
                                    <>
                                        Change Season
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 9l-7 7-7-7" /></svg>
                                    </>
                                ) : (
                                    <>
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6" /></svg>
                                        Back to Episodes
                                    </>
                                )}
                            </button>
                        </div>

                        <div className="w-full overflow-x-auto no-scrollbar min-h-[140px]">
                            {stripView === 'episodes' && seasonList?.episodes ? (
                                <div className="flex gap-4 animate-fadeIn">
                                    {seasonList.episodes.map((ep) => {
                                        const isActive = ep.episode_number === activeEpisode;
                                        return (
                                            <button
                                                key={ep.id}
                                                onClick={() => setActiveEpisode(ep.episode_number)}
                                                className={`
                                                    flex-shrink-0 w-56 flex flex-col gap-2 group text-left transition-all duration-300
                                                    ${isActive ? 'opacity-100' : 'opacity-40 hover:opacity-100'}
                                                `}
                                            >
                                                <div className={`relative w-full aspect-video rounded bg-zinc-900 overflow-hidden border transition-all duration-300 ${isActive ? 'border-[#E13EFF]' : 'border-white/10 group-hover:border-white/30'}`}>
                                                    {ep.still_path ? (
                                                        <img
                                                            src={`${IMAGE_BASE_URL_BACKDROP}${ep.still_path}`}
                                                            className="w-full h-full object-cover"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-white/20 text-xs">No Image</div>
                                                    )}
                                                    {isActive && (
                                                        <div className="absolute inset-0 bg-[#E13EFF]/20 flex items-center justify-center">
                                                            <div className="w-2 h-2 bg-white rounded-full animate-pulse shadow-[0_0_10px_white]"></div>
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="px-1">
                                                    <div className="flex justify-between text-[9px] font-bold uppercase tracking-wider text-white/50 mb-0.5">
                                                        <span>Ep {ep.episode_number}</span>
                                                        <span>{ep.runtime}m</span>
                                                    </div>
                                                    <h4 className="text-[11px] font-bold text-white truncate">{ep.name}</h4>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : stripView === 'seasons' && tvDetails?.seasons ? (
                                <div className="flex gap-4 animate-fadeIn">
                                    {tvDetails.seasons.filter(s => s.season_number > 0).map(season => {
                                        const isActive = season.season_number === activeSeason;
                                        return (
                                            <button
                                                key={season.id}
                                                onClick={() => {
                                                    setActiveSeason(season.season_number);
                                                    setActiveEpisode(1);
                                                    setStripView('episodes');
                                                }}
                                                className={`
                                                    flex-shrink-0 w-32 flex flex-col gap-2 group text-left transition-all duration-300
                                                    ${isActive ? 'opacity-100' : 'opacity-40 hover:opacity-100'}
                                                `}
                                            >
                                                <div className={`relative w-full aspect-[2/3] rounded bg-zinc-900 overflow-hidden border transition-all duration-300 ${isActive ? 'border-[#E13EFF] ring-1 ring-[#E13EFF]' : 'border-white/10 group-hover:border-white/30'}`}>
                                                    {season.poster_path ? (
                                                        <img
                                                            src={`${IMAGE_BASE_URL_POSTER}${season.poster_path}`}
                                                            className="w-full h-full object-cover"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-white/20 text-xs flex-col gap-1">
                                                            <span>Season</span>
                                                            <span className="text-xl font-serif">{season.season_number}</span>
                                                        </div>
                                                    )}
                                                    {isActive && (
                                                        <div className="absolute top-2 right-2 w-2 h-2 bg-[#E13EFF] rounded-full shadow-[0_0_8px_#E13EFF]"></div>
                                                    )}
                                                </div>
                                                <div className="px-1 text-center">
                                                    <h4 className="text-[10px] font-bold text-white uppercase tracking-wider">Season {season.season_number}</h4>
                                                    <span className="text-[9px] text-white/40">{season.episode_count} Episodes</span>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="flex items-center justify-center h-full w-full text-white/20 text-xs">
                                    Loading...
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Condition B: Related Movies (Movies Like This) */}
            {!isTv && relatedMovies.length > 0 && (
                <div className="fixed bottom-0 left-0 w-full z-40 translate-y-[85%] hover:translate-y-0 transition-transform duration-500 ease-out group/strip">
                    {/* Hover handle / Label */}
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-50 group-hover/strip:opacity-0 transition-opacity">
                        <span className="text-[9px] uppercase tracking-widest font-bold">More From Director</span>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="animate-bounce"><path d="M18 15l-6-6-6 6" /></svg>
                    </div>

                    <div className="w-full bg-black/90 backdrop-blur-xl border-t border-white/10 pt-6 pb-6 px-4 md:px-12 flex flex-col gap-4 shadow-[0_-20px_50px_rgba(0,0,0,0.5)]">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold tracking-[0.2em] uppercase text-white/50">
                                More from Director
                            </h3>
                        </div>

                        <div className="w-full overflow-x-auto no-scrollbar">
                            <div className="flex gap-4">
                                {relatedMovies.map((m) => {
                                    const isCurrent = m.id === currentMovie.id;
                                    if (isCurrent) return null; // Skip currently playing

                                    const image = m.backdrop_path ? `${IMAGE_BASE_URL_BACKDROP}${m.backdrop_path}` : (m.poster_path ? `${IMAGE_BASE_URL_POSTER}${m.poster_path}` : null);

                                    return (
                                        <button
                                            key={m.id}
                                            onClick={() => handleSwitchMovie(m)}
                                            className="flex-shrink-0 w-56 flex flex-col gap-2 group text-left transition-all duration-300 opacity-40 hover:opacity-100"
                                        >
                                            <div className="relative w-full aspect-video rounded bg-zinc-900 overflow-hidden border border-white/10 group-hover:border-white/30 transition-all duration-300">
                                                {image ? (
                                                    <img
                                                        src={image}
                                                        className="w-full h-full object-cover"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-white/20 text-xs">No Image</div>
                                                )}
                                            </div>
                                            <div className="px-1">
                                                <div className="flex justify-between text-[9px] font-bold uppercase tracking-wider text-white/50 mb-0.5">
                                                    <span>{m.release_date?.split('-')[0] || 'Movie'}</span>
                                                    <span>{m.vote_average?.toFixed(1)}</span>
                                                </div>
                                                <h4 className="text-[11px] font-bold text-white truncate">{m.title || m.name}</h4>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
