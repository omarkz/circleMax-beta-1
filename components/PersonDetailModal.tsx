
import React, { useEffect, useState, useRef } from 'react';
import { Cast, Movie, PersonDetails } from '../types';
import { fetchPersonCredits, fetchPersonDetails } from '../services/tmdbService';
import { IMAGE_BASE_URL_POSTER, IMAGE_BASE_URL_BACKDROP } from '../constants';
import { Flare } from './utils/Flare';

interface PersonDetailModalProps {
    person: Cast;
    onClose: () => void;
    onMovieClick: (movie: Movie) => void;
}

type SortType = 'popularity' | 'newest' | 'oldest' | 'rating' | 'title';
type FilterType = 'all' | 'movie' | 'tv';

export const PersonDetailModal: React.FC<PersonDetailModalProps> = ({ person, onClose, onMovieClick }) => {
    const [details, setDetails] = useState<PersonDetails | null>(null);
    const [credits, setCredits] = useState<Movie[]>([]);
    const [loading, setLoading] = useState(true);
    
    // UI State
    const [sortOrder, setSortOrder] = useState<SortType>('popularity');
    const [filterType, setFilterType] = useState<FilterType>('all');
    const [bioExpanded, setBioExpanded] = useState(false);

    const scrollContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const loadData = async () => {
            setLoading(true);
            try {
                const [detailsData, creditsData] = await Promise.all([
                    fetchPersonDetails(person.id),
                    fetchPersonCredits(person.id)
                ]);
                setDetails(detailsData);
                setCredits(creditsData);
            } catch (e) {
                console.error(e);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [person.id]);

    // Close on ESC
    useEffect(() => {
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    // Filtering & Sorting Logic
    const processedCredits = credits
        .filter(m => {
            if (filterType === 'all') return true;
            return (m.media_type === filterType);
        })
        .sort((a, b) => {
            const dateA = a.release_date || a.first_air_date || '0000-00-00';
            const dateB = b.release_date || b.first_air_date || '0000-00-00';
            const titleA = a.title || a.name || '';
            const titleB = b.title || b.name || '';

            switch (sortOrder) {
                case 'newest': return dateB.localeCompare(dateA);
                case 'oldest': return dateA.localeCompare(dateB);
                case 'rating': return (b.vote_average || 0) - (a.vote_average || 0);
                case 'title': return titleA.localeCompare(titleB);
                case 'popularity': default: return (b.popularity || 0) - (a.popularity || 0); // Using internal popularity or order from API
            }
        });

    const getYear = (m: Movie) => (m.release_date || m.first_air_date || '').split('-')[0];

    // Image Strategy: Use original profile path for highest quality
    // If no profile, try to find a backdrop from their best movie
    const bgImage = details?.profile_path 
        ? `https://image.tmdb.org/t/p/original${details.profile_path}`
        : null;

    const fallbackBg = credits.length > 0 && credits[0].backdrop_path
        ? `${IMAGE_BASE_URL_BACKDROP}${credits[0].backdrop_path}`
        : null;

    return (
        <div className="fixed inset-0 z-[200] bg-black text-white font-sans animate-fadeIn overflow-hidden">
            
            {/* 1. Dynamic Background Layer */}
            <div className="absolute inset-0 z-0 select-none pointer-events-none bg-black">
                {bgImage ? (
                    <>
                        {/* Profile Image placed to the right - Reduced width to preventing zooming in on portrait images */}
                        <div className="absolute right-0 top-0 h-full w-full md:w-[50%] lg:w-[45%] opacity-100">
                             <img 
                                src={bgImage} 
                                alt={person.name} 
                                className="w-full h-full object-cover object-top opacity-90"
                            />
                            {/* Gradient Overlay: Left Fade */}
                            <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-black to-transparent" />
                            {/* Gradient Overlay: Bottom Fade (Stronger) */}
                            <div className="absolute bottom-0 left-0 right-0 h-2/3 bg-gradient-to-t from-black via-black/40 to-transparent" />
                            {/* Gradient Overlay: Top subtler fade */}
                            <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-black/60 to-transparent" />
                        </div>
                        
                        {/* Main Background Fill for Left Side */}
                        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-transparent z-10 w-full md:w-[70%]" />
                    </>
                ) : fallbackBg ? (
                    <div className="absolute inset-0">
                        <img 
                            src={fallbackBg}
                            alt="Background"
                            className="w-full h-full object-cover opacity-30 blur-sm"
                        />
                        <div className="absolute inset-0 bg-black/70" />
                    </div>
                ) : (
                    <div className="absolute inset-0 bg-zinc-900" />
                )}
                
                {/* Ambient Flare for luxury feel */}
                <Flare.Light 
                    flareSize={1200}
                    cssColorVar="--color-purple-silver"
                    backgroundClass="bg-transparent"
                    className="opacity-20 -top-1/4 -left-1/4"
                    enabled={true}
                    gradientOpacity={0.4}
                />
            </div>

            {/* 2. Close Button */}
            <button 
                onClick={onClose}
                className="absolute top-6 right-6 md:top-8 md:right-8 z-50 p-3 md:p-4 rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/10 text-white/70 hover:text-white transition-all group"
            >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="group-hover:rotate-90 transition-transform"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>

            {/* 3. Main Content Container */}
            <div className="relative z-20 w-full h-full flex flex-col justify-end pb-8 md:pb-12 pl-6 md:pl-16 pr-6">
                
                {/* Top Section: Name & Bio */}
                <div className="flex-1 flex flex-col justify-center max-w-2xl gap-6 mb-8 mt-32">
                    
                    {/* Name & Known For */}
                    <div className="animate-slideUp">
                        <h1 className="text-5xl md:text-8xl font-serif font-bold text-white leading-none drop-shadow-2xl tracking-tight mb-2">
                            {person.name}
                        </h1>
                        <div className="flex flex-wrap items-center gap-4 text-xs md:text-sm font-bold tracking-[0.2em] uppercase text-[#a332ff]/90 mt-4">
                            {details?.known_for_department && <span>{details.known_for_department}</span>}
                            {details?.birthday && (
                                <>
                                    <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                                    <span className="text-white/60">Born {details.birthday.split('-')[0]}</span>
                                </>
                            )}
                            {details?.place_of_birth && (
                                <>
                                    <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                                    <span className="text-white/60 truncate max-w-[200px]">{details.place_of_birth.split(',').pop()?.trim()}</span>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Biography */}
                    <div className="relative group animate-slideUp delay-100">
                        <div 
                            className={`text-base md:text-lg leading-relaxed text-white/70 font-light transition-all duration-500 overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent ${bioExpanded ? 'max-h-[40vh]' : 'max-h-[150px] line-clamp-4'}`}
                        >
                            {details?.biography || "No biography available."}
                        </div>
                        {details?.biography && details.biography.length > 300 && (
                            <button 
                                onClick={() => setBioExpanded(!bioExpanded)}
                                className="mt-2 text-xs font-bold uppercase tracking-widest text-white/40 hover:text-white transition-colors flex items-center gap-2"
                            >
                                {bioExpanded ? 'Read Less' : 'Read More'}
                                <svg 
                                    width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" 
                                    className={`transition-transform duration-300 ${bioExpanded ? 'rotate-180' : ''}`}
                                >
                                    <path d="M6 9l6 6 6-6" />
                                </svg>
                            </button>
                        )}
                    </div>
                </div>

                {/* Bottom Section: Controls & Horizontal Filmography */}
                <div className="flex flex-col gap-5 animate-slideUp delay-200 w-full">
                    
                    {/* Controls Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/5 pt-6">
                        <div className="flex items-center gap-6">
                            <h3 className="text-sm font-serif text-white/90">Filmography</h3>
                            <span className="text-xs text-white/30 font-mono">{processedCredits.length} Titles</span>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Filter Pills */}
                            <div className="flex bg-white/5 rounded-full p-1 border border-white/5 backdrop-blur-sm">
                                {(['all', 'movie', 'tv'] as const).map(type => (
                                    <button
                                        key={type}
                                        onClick={() => setFilterType(type)}
                                        className={`px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all duration-300 ${
                                            filterType === type 
                                            ? 'bg-white text-black shadow-lg' 
                                            : 'text-white/40 hover:text-white'
                                        }`}
                                    >
                                        {type === 'all' ? 'All' : type === 'movie' ? 'Movies' : 'TV'}
                                    </button>
                                ))}
                            </div>

                            {/* Sort Dropdown - Styled Minimal */}
                            <div className="relative group/sort">
                                <select 
                                    value={sortOrder}
                                    onChange={(e) => setSortOrder(e.target.value as SortType)}
                                    className="appearance-none bg-black/40 border border-white/10 hover:border-white/30 rounded-full pl-4 pr-8 py-2 text-[10px] font-bold text-white uppercase tracking-wider outline-none focus:border-[#a332ff] transition-colors cursor-pointer"
                                >
                                    <option value="popularity">Most Popular</option>
                                    <option value="newest">Newest First</option>
                                    <option value="oldest">Oldest First</option>
                                    <option value="rating">Highest Rated</option>
                                    <option value="title">A-Z</option>
                                </select>
                                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-white/50">
                                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 9l6 6 6-6"/></svg>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Horizontal Scroll List */}
                    <div 
                        ref={scrollContainerRef}
                        className="flex overflow-x-auto gap-4 pb-6 pt-2 no-scrollbar items-start mask-image-gradient-right"
                    >
                        {loading ? (
                            Array(6).fill(0).map((_, i) => (
                                <div key={i} className="flex-shrink-0 w-[140px] h-[210px] bg-white/5 animate-pulse rounded-md border border-white/5" />
                            ))
                        ) : processedCredits.length > 0 ? (
                            processedCredits.map((m) => (
                                <div 
                                    key={`${m.id}-${m.media_type}`}
                                    onClick={() => onMovieClick(m)}
                                    className="flex-shrink-0 w-[140px] group cursor-pointer flex flex-col gap-3 transition-transform duration-300 hover:scale-105 hover:-translate-y-2"
                                >
                                    {/* Poster */}
                                    <div className="relative aspect-[2/3] bg-zinc-900 rounded-md overflow-hidden shadow-lg border border-white/5 group-hover:border-white/20 group-hover:shadow-[0_0_20px_rgba(163,50,255,0.3)] transition-all">
                                        <img 
                                            src={`${IMAGE_BASE_URL_POSTER}${m.poster_path}`} 
                                            className="w-full h-full object-cover transition-opacity duration-500" 
                                            alt={m.title} 
                                            loading="lazy"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                                        
                                        {/* Rating Badge on Hover */}
                                        {m.vote_average > 0 && (
                                            <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-md px-1.5 py-0.5 rounded text-[9px] font-bold text-white border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-100">
                                                {m.vote_average.toFixed(1)}
                                            </div>
                                        )}
                                    </div>

                                    {/* Minimal Info Below */}
                                    <div className="flex flex-col gap-0.5 px-1">
                                        <h4 className="text-[11px] font-bold text-white leading-tight truncate group-hover:text-[#a332ff] transition-colors">
                                            {m.title || m.name}
                                        </h4>
                                        <div className="flex items-center justify-between text-[9px] text-white/40 uppercase tracking-wider font-medium">
                                            <span>{getYear(m) || 'TBA'}</span>
                                            <span className="truncate max-w-[70px] text-right">{m.character ? m.character : (m.media_type === 'tv' ? 'TV' : 'Movie')}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="w-full h-[200px] flex items-center justify-center text-white/20 text-sm uppercase tracking-widest border border-white/5 rounded-lg bg-white/[0.02]">
                                No credits found matching filters.
                            </div>
                        )}
                        {/* Spacer for right edge padding */}
                        <div className="w-12 flex-shrink-0" />
                    </div>
                </div>

            </div>
        </div>
    );
};
