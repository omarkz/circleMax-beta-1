
import React, { useRef } from 'react';
import { Movie } from '../types';
import { MovieCard } from './MovieCard';

interface ContentRowProps {
  id: string; // Unique Row ID
  title: string;
  movies: Movie[];
  className?: string;
  expandedTarget?: { rowId: string; movieId: number | string } | null;
  onExpand?: (rowId: string, movieId: number | string, isHovering: boolean) => void;
  onPlay?: (movie: Movie) => void;
  onInfo?: (movie: Movie) => void;
  lockedExpandedId?: number | string; // New prop to force expansion
}

export const ContentRow: React.FC<ContentRowProps> = ({ 
  id,
  title, 
  movies, 
  className = '', 
  expandedTarget,
  onExpand,
  onPlay,
  onInfo,
  lockedExpandedId
}) => {
  const isRowActive = expandedTarget?.rowId === id;
  const expandedIndex = isRowActive 
    ? movies.findIndex(m => m.id === expandedTarget?.movieId) 
    : -1;

  // Scroll detection refs
  const rowRef = useRef<HTMLDivElement>(null);
  const isScrollingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (movies.length === 0) return null;

  // Helper to calculate shifts based on index to prevent clipping left edge
  const getActiveShift = (index: number, total: number) => {
    // Breakpoints: 
    // SM: Base 210 -> 480 (Diff 270)
    // MD: Base 210 -> 556 (Diff 346)
    
    // Default Center Expand requires shifting Left by Half Diff
    // SM: -135, MD: -173

    // Logic: 
    // Index 0: No shift (Expand Right)
    // Index 1: Partial shift to avoid clipping Index 0
    // Index 2: More shift
    // Index 3+: Full Center shift
    // Last Index: Full Left shift (Expand Left)

    if (index === total - 1) return { sm: -270, md: -346 }; // Last item
    if (index === 0) return { sm: 0, md: 0 };
    if (index === 1) return { sm: -40, md: -50 };
    if (index === 2) return { sm: -90, md: -110 };
    
    // Default Center
    return { sm: -135, md: -173 };
  };

  const activeShift = expandedIndex !== -1 ? getActiveShift(expandedIndex, movies.length) : { sm: 0, md: 0 };

  // Calculate dynamic padding to prevent items from being hidden when shifted left
  // If expandedIndex > 0, we shift neighbors left. We must add padding to compensate.
  const extraPadSm = isRowActive && expandedIndex > 0 ? Math.abs(activeShift.sm) : 0;
  const extraPadMd = isRowActive && expandedIndex > 0 ? Math.abs(activeShift.md) : 0;

  const handleScroll = () => {
    if (rowRef.current) {
        // Add class to disable pointer events immediately
        rowRef.current.classList.add('is-scrolling');
        
        // Clear timeout if it exists
        if (isScrollingTimeout.current) clearTimeout(isScrollingTimeout.current);
        
        // Set timeout to remove class after scroll stops
        isScrollingTimeout.current = setTimeout(() => {
            if (rowRef.current) {
                rowRef.current.classList.remove('is-scrolling');
            }
        }, 150);
    }
  };

  return (
    <div className={`w-full flex flex-col gap-2 relative transition-all duration-300 group/row ${className} ${isRowActive ? 'z-50' : 'z-0'}`}>
      <div className="px-4 md:px-12 flex items-center justify-between group z-10 relative pointer-events-none">
        <div className="flex items-center gap-4 pointer-events-auto">
          <span className="h-[1px] w-6 md:w-10 bg-white/30 group-hover:bg-white/70 transition-colors duration-500"></span>
          <h2 className="text-xs md:text-sm font-light tracking-[0.3em] uppercase text-white/60 group-hover:text-white transition-colors duration-500 drop-shadow-lg">
            {title}
          </h2>
        </div>
      </div>

      <div className="relative w-full group">
        <div 
          ref={rowRef}
          onScroll={handleScroll}
          className="flex gap-4 py-10 items-start overflow-x-auto overflow-y-hidden no-scrollbar pl-[calc(1rem+var(--pad-sm))] md:pl-[calc(3rem+var(--pad-md))] pr-4 md:pr-12 transition-[padding] duration-300"
          style={{ 
              '--pad-sm': `${extraPadSm}px`,
              '--pad-md': `${extraPadMd}px`
          } as React.CSSProperties}
        >
          {movies.map((movie, index) => {
            // A card is expanded if it is the hover target OR if it is the locked card for this row
            const isHovered = isRowActive && expandedTarget?.movieId === movie.id;
            const isLocked = lockedExpandedId === movie.id;
            const isExpanded = isHovered || isLocked;
            
            // Calculate translation for neighbors
            let neighborOffset = 0;
            if (isRowActive && expandedIndex !== -1) {
               if (index < expandedIndex) {
                   neighborOffset = window.innerWidth < 768 ? activeShift.sm : activeShift.md;
               }
            }

            return (
              <MovieCard 
                key={movie.id} 
                movie={movie} 
                className="rounded-none shadow-none"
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
