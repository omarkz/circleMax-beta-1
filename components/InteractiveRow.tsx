
import React, { useState, useEffect, useRef } from 'react';
import { Movie } from '../types';
import { MovieCard } from './MovieCard';
import { Flare } from './utils/Flare';

interface FilterItem {
  id: number | string;
  label: string;
}

interface InteractiveRowProps {
  id: string; // Unique Row ID
  title: string;
  filters: FilterItem[];
  fetchData: (filterId: number | string) => Promise<Movie[]>;
  initialFilterId?: number | string;
  className?: string;
  expandedTarget?: { rowId: string; movieId: number | string } | null;
  onExpand?: (rowId: string, movieId: number | string, isHovering: boolean) => void;
  onPlay?: (movie: Movie) => void;
  onInfo?: (movie: Movie) => void;
}

export const InteractiveRow: React.FC<InteractiveRowProps> = ({ 
  id,
  title, 
  filters, 
  fetchData, 
  initialFilterId,
  className = '',
  expandedTarget,
  onExpand,
  onPlay,
  onInfo
}) => {
  const [activeFilter, setActiveFilter] = useState<number | string>(initialFilterId || filters[0]?.id);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Refs for scroll handling
  const scrollRef = useRef<HTMLDivElement>(null);
  const isScrollingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isRowActive = expandedTarget?.rowId === id;
  const expandedIndex = isRowActive 
    ? movies.findIndex(m => m.id === expandedTarget?.movieId) 
    : -1;

  useEffect(() => {
    const loadContent = async () => {
      setLoading(true);
      const data = await fetchData(activeFilter);
      setMovies(data);
      setLoading(false);
      if (scrollRef.current) scrollRef.current.scrollLeft = 0;
    };
    loadContent();
  }, [activeFilter, fetchData]);

  // Handle Scroll to disable hover events
  const handleScroll = () => {
    if (scrollRef.current) {
        scrollRef.current.classList.add('is-scrolling');
        if (isScrollingTimeout.current) clearTimeout(isScrollingTimeout.current);
        isScrollingTimeout.current = setTimeout(() => {
            if (scrollRef.current) {
                scrollRef.current.classList.remove('is-scrolling');
            }
        }, 150);
    }
  };

  // Same Logic as ContentRow
  const getActiveShift = (index: number, total: number) => {
    if (index === total - 1) return { sm: -270, md: -346 }; 
    if (index === 0) return { sm: 0, md: 0 };
    if (index === 1) return { sm: -40, md: -50 };
    if (index === 2) return { sm: -90, md: -110 };
    return { sm: -135, md: -173 };
  };

  const activeShift = expandedIndex !== -1 ? getActiveShift(expandedIndex, movies.length) : { sm: 0, md: 0 };
  
  // Dynamic Padding Calculation
  const extraPadSm = isRowActive && expandedIndex > 0 ? Math.abs(activeShift.sm) : 0;
  const extraPadMd = isRowActive && expandedIndex > 0 ? Math.abs(activeShift.md) : 0;

  return (
    <div className={`w-full flex flex-col gap-4 relative group/row ${className} ${isRowActive ? 'z-50' : 'z-0'}`}>
      <div className="flex flex-col gap-4 px-4 md:px-12 z-10 relative">
        <div className="flex items-center gap-4">
          <span className="h-[1px] w-6 md:w-10 bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] shadow-[0_0_8px_#a332ff]"></span>
          <h2 className="text-xs md:text-sm font-light tracking-[0.3em] uppercase text-white drop-shadow-lg">
            {title}
          </h2>
        </div>

        <div 
            className="flex overflow-x-auto gap-3 pb-2 no-scrollbar relative z-20"
            style={{ maxWidth: 'calc(100vw - 6rem)', scrollBehavior: 'auto' }}
        >
          {filters.map((filter) => (
            <button
              key={filter.id}
              onClick={() => setActiveFilter(filter.id)}
              className="relative group flex-shrink-0 outline-none"
            >
              <Flare.Base className="p-[1px]">
                <Flare.Light
                  flareSize={200}
                  cssColorVar="--color-purple-silver"
                  backgroundClass="bg-zinc-900/80"
                  className={activeFilter === filter.id ? "opacity-100" : "opacity-0 group-hover:opacity-100"}
                  gradientOpacity={0.8}
                />
                <Flare.Child className={`bg-black/50 backdrop-blur-md px-4 py-2 border border-white/5 transition-all duration-300 ${
                  activeFilter === filter.id ? 'bg-white/10' : 'hover:bg-white/5'
                }`}>
                  <span className={`text-[10px] md:text-xs tracking-widest uppercase font-medium transition-colors ${
                    activeFilter === filter.id ? 'text-white text-shadow-glow' : 'text-white/40 group-hover:text-white'
                  }`}>
                    {filter.label}
                  </span>
                </Flare.Child>
              </Flare.Base>
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-full min-h-[350px] group">
        <div className={`absolute inset-0 z-30 bg-black/50 backdrop-blur-sm flex items-center justify-center transition-opacity duration-300 ${loading ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
           <div className="w-8 h-8 border-2 border-white/10 border-t-[#a332ff] rounded-full animate-spin"></div>
        </div>

        <div 
          ref={scrollRef}
          onScroll={handleScroll}
          className={`flex overflow-x-auto overflow-y-hidden gap-4 py-10 no-scrollbar items-start transition-opacity duration-500 relative z-10 pl-[calc(1rem+var(--pad-sm))] md:pl-[calc(3rem+var(--pad-md))] pr-4 md:pr-12 transition-[padding] ${loading ? 'opacity-20' : 'opacity-100'}`}
          style={{ 
              '--pad-sm': `${extraPadSm}px`,
              '--pad-md': `${extraPadMd}px`
          } as React.CSSProperties}
        >
          {movies.map((movie, index) => {
             const isExpanded = isRowActive && expandedTarget?.movieId === movie.id;
             let neighborOffset = 0;
             if (isRowActive && expandedIndex !== -1 && index < expandedIndex) {
                 neighborOffset = window.innerWidth < 768 ? activeShift.sm : activeShift.md;
             }

             return (
              <MovieCard 
                key={movie.id} 
                movie={movie} 
                className="rounded-none"
                isExpanded={isExpanded}
                onHover={(state) => onExpand && onExpand(id, movie.id, state)}
                onPlay={onPlay}
                onInfo={onInfo}
                shiftSm={activeShift.sm}
                shiftMd={activeShift.md}
                neighborOffset={neighborOffset}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
