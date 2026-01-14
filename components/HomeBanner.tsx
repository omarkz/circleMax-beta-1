
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Movie } from '../types';
import { fetchTraktPopularMovies, fetchTraktPopularShows } from '../services/traktService';
import { IMAGE_BASE_URL_BACKDROP } from '../constants';
import { Flare } from './utils/Flare';

interface HomeBannerProps {
  onPlay: (movie: Movie) => void;
  onInfo: (movie: Movie) => void;
}

export const HomeBanner: React.FC<HomeBannerProps> = ({ onPlay, onInfo }) => {
  const [items, setItems] = useState<Movie[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovering, setIsHovering] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  
  const containerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- CONFIG ---
  // Responsive card width calculation
  const getCardWidth = () => {
      if (typeof window === 'undefined') return 720;
      if (window.innerWidth < 768) return window.innerWidth * 0.85; // Mobile: 85% width
      return 800; // Desktop: Fixed 800px for premium look
  };
  
  const [cardWidth, setCardWidth] = useState(800);
  const GAP = 24; 

  // Update dimensions on resize
  useEffect(() => {
      const handleResize = () => {
          if (containerRef.current) {
              setContainerWidth(containerRef.current.offsetWidth);
              setCardWidth(getCardWidth());
          }
      };
      
      handleResize(); // Initial
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
  }, []);

  // --- DATA LOADING ---
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        // Fetch fresh data
        const [movies, shows] = await Promise.all([
          fetchTraktPopularMovies(),
          fetchTraktPopularShows()
        ]);

        if (!isMounted) return;

        // Filter valid backdrops
        const validItems = [...movies, ...shows]
          .filter(m => m.backdrop_path && m.overview)
          .sort(() => 0.5 - Math.random()) // Shuffle
          .slice(0, 12);

        if (validItems.length > 0) {
            setItems(validItems);
            setActiveIndex(Math.floor(validItems.length / 2)); // Start in middle for balance
        }
      } catch (e) {
        console.error("Banner data error", e);
      }
    };
    loadData();
    return () => { isMounted = false; };
  }, []);

  // --- AUTO PLAY ---
  useEffect(() => {
    if (isHovering || items.length === 0) return;
    
    // Clear existing timer
    if (timerRef.current) clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {
        setActiveIndex(prev => (prev + 1) % items.length);
    }, 6000);

    return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [activeIndex, isHovering, items.length]);

  // Handle manual navigation
  const handleDotClick = (index: number) => {
      setActiveIndex(index);
      // Reset timer on interaction
      if (timerRef.current) clearTimeout(timerRef.current);
  };

  const handleCardClick = (index: number) => {
      if (index === activeIndex) return; // Do nothing if active (let buttons handle actions)
      setActiveIndex(index);
      if (timerRef.current) clearTimeout(timerRef.current);
  };

  if (items.length === 0) return null;

  // --- POSITIONING MATH ---
  // We want the active item centered in the container.
  // Center of container = containerWidth / 2
  // Center of card = cardWidth / 2
  // Offset needed = (containerWidth / 2) - (cardWidth / 2)
  // Track Position = -1 * (activeIndex * (cardWidth + GAP)) + Offset
  
  const centerOffset = (containerWidth / 2) - (cardWidth / 2);
  const trackTranslateX = -1 * (activeIndex * (cardWidth + GAP)) + centerOffset;

  return (
    <div 
        ref={containerRef}
        className="w-full relative py-8 flex flex-col gap-8 group/banner mb-2 overflow-hidden z-10"
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
    >
        {/* Carousel Track */}
        <div className="relative w-full h-[240px] md:h-[450px] flex items-center">
            <div 
                className="flex items-center absolute left-0 h-full transition-transform duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] will-change-transform"
                style={{
                    transform: `translateX(${trackTranslateX}px)`,
                }}
            >
                {items.map((item, index) => {
                    const isActive = index === activeIndex;
                    const title = item.title || item.name || 'Untitled';
                    
                    return (
                        <div 
                            key={`${item.id}-${index}`}
                            onClick={() => handleCardClick(index)}
                            className={`
                                relative flex-shrink-0 transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)]
                                ${isActive ? 'cursor-default z-20' : 'cursor-pointer z-10 hover:opacity-100'}
                            `}
                            style={{ 
                                width: `${cardWidth}px`, 
                                height: '100%',
                                marginRight: `${GAP}px`,
                                transform: isActive ? 'scale(1)' : 'scale(0.9)',
                                opacity: isActive ? 1 : 0.3,
                                filter: isActive ? 'none' : 'grayscale(10%) brightness(0.5)',
                            }}
                        >
                            {/* Card Content */}
                            <div className={`
                                w-full h-full rounded-lg md:rounded-xl overflow-hidden shadow-2xl relative bg-zinc-900 
                                ${isActive ? 'ring-1 ring-white/10' : ''}
                            `}>
                                <img
                                    src={`${IMAGE_BASE_URL_BACKDROP}${item.backdrop_path}`}
                                    alt={title}
                                    className="w-full h-full object-cover"
                                    loading="eager"
                                />
                                
                                {/* Gradient Overlays (Active Only) */}
                                <div className={`absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-0'}`}></div>
                                <div className={`absolute inset-0 bg-gradient-to-r from-black/80 via-transparent to-transparent transition-opacity duration-500 ${isActive ? 'opacity-100' : 'opacity-0'}`}></div>

                                {/* Active Item Info */}
                                <div className={`absolute bottom-0 left-0 w-full p-6 md:p-10 flex flex-col items-start gap-3 md:gap-4 transition-all duration-500 ${isActive ? 'opacity-100 translate-y-0 delay-100' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
                                    
                                    {/* Type Tag */}
                                    <div className="flex items-center gap-2">
                                        {item.media_type === 'tv' && (
                                            <span className="bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] text-white text-[9px] md:text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-widest shadow-[0_0_10px_#a332ff]">
                                                New Series
                                            </span>
                                        )}
                                        <span className="text-white/60 text-[10px] uppercase tracking-widest font-bold">
                                            {item.release_date?.split('-')[0] || item.first_air_date?.split('-')[0]}
                                        </span>
                                    </div>

                                    {/* Title */}
                                    <h2 className="text-2xl md:text-5xl font-serif font-bold text-white leading-none drop-shadow-lg max-w-2xl">
                                        {title}
                                    </h2>
                                    
                                    {/* Overview (Desktop Only) */}
                                    <p className="hidden md:block text-white/70 text-sm max-w-lg line-clamp-2 font-light leading-relaxed">
                                        {item.overview}
                                    </p>

                                    {/* Buttons */}
                                    <div className="flex items-center gap-3 mt-2">
                                         <button 
                                            onClick={(e) => { e.stopPropagation(); onPlay(item); }}
                                            className="bg-white text-black px-6 py-3 md:px-8 md:py-3.5 text-[10px] md:text-xs font-bold uppercase tracking-widest rounded-sm hover:bg-transparent hover:bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] hover:text-white transition-all hover:scale-105 shadow-lg flex items-center gap-2"
                                         >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                                            Play Now
                                         </button>
                                         <button 
                                            onClick={(e) => { e.stopPropagation(); onInfo(item); }}
                                            className="bg-white/10 backdrop-blur-md text-white border border-white/20 px-6 py-3 md:px-8 md:py-3.5 text-[10px] md:text-xs font-bold uppercase tracking-widest rounded-sm hover:bg-white/20 hover:border-white/40 transition-all flex items-center gap-2"
                                         >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                                            More Info
                                         </button>
                                    </div>
                                </div>
                                
                                {/* Inactive Overlay (Click to expand hint) */}
                                {!isActive && (
                                    <div className="absolute inset-0 z-30 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-300">
                                         <div className="bg-black/60 backdrop-blur-sm px-4 py-2 rounded-full border border-white/10 text-xs font-bold uppercase tracking-widest text-white">
                                             View
                                         </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>

        {/* Pagination Dots */}
        <div className="flex justify-center items-center gap-2.5 z-30 pt-2">
            {items.map((_, idx) => {
                const isActive = idx === activeIndex;
                return (
                    <button
                        key={idx}
                        onClick={() => handleDotClick(idx)}
                        className={`
                            transition-all duration-300 rounded-full
                            ${isActive 
                                ? 'w-8 h-1 bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] shadow-[0_0_8px_#a332ff]' 
                                : 'w-1.5 h-1.5 bg-white/20 hover:bg-white/50 hover:scale-125'}
                        `}
                        aria-label={`Go to slide ${idx + 1}`}
                    />
                );
            })}
        </div>
    </div>
  );
};
