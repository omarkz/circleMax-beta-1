
import React, { useState, useEffect } from 'react';
import { Movie } from '../types';
import { IMAGE_BASE_URL_BACKDROP, IMAGE_BASE_URL_POSTER } from '../constants';
import { getLogo } from '../services/tmdbService';

interface MovieCardProps {
  movie: Movie;
  className?: string;
  // Legacy props kept for compatibility
  isExpanded?: boolean;
  onHover?: (isHovering: boolean) => void;
  onPlay?: (movie: Movie) => void;
  onClick?: (movie: Movie) => void;
  onInfo?: (movie: Movie) => void;
  onRemove?: (movie: Movie) => void;
  shiftMd?: number;
  shiftSm?: number;
  neighborOffset?: number;
  hideInfo?: boolean;
  heightClass?: string;
  variant?: 'landscape' | 'poster' | 'landscape-minimal'; 
}

export const MovieCard: React.FC<MovieCardProps> = ({
  movie,
  className = '',
  onPlay,
  onClick,
  onInfo,
  onRemove
}) => {
  const [logo, setLogo] = useState<string | null>(null);

  const title = movie.title || movie.name || 'Untitled';
  const year = (movie.release_date || movie.first_air_date || '').split('-')[0];
  const mediaType = movie.media_type || (movie.title ? 'movie' : 'tv');

  // Logic: Prefer Backdrop for circular crop (better centering), fallback to Poster
  const imageSrc = movie.backdrop_path 
      ? `${IMAGE_BASE_URL_BACKDROP}${movie.backdrop_path}`
      : (movie.poster_path ? `${IMAGE_BASE_URL_POSTER}${movie.poster_path}` : null);

  useEffect(() => {
    let isMounted = true;
    const loadLogo = async () => {
        const type = mediaType as 'movie' | 'tv';
        const path = await getLogo(type, movie.id);
        if (isMounted && path) {
            setLogo(path);
        }
    };
    // Only fetch if we have an image to show
    if (imageSrc) {
        loadLogo();
    }
    return () => { isMounted = false; };
  }, [movie.id, mediaType, imageSrc]);

  const handleMainClick = (e: React.MouseEvent) => {
    e.stopPropagation(); 
    if (onClick) {
      onClick(movie);
      return;
    }
    if (onInfo) onInfo(movie);
  };

  // Fixed size for consistency or responsive
  const sizeClass = "w-full aspect-square max-w-[200px]"; 
  
  // Progress Ring Config
  const size = 200; 
  const strokeWidth = 2;
  const radius = (size - strokeWidth) / 2;

  return (
    <div 
        className={`group flex flex-col items-center gap-4 cursor-pointer relative ${className}`}
        onClick={handleMainClick}
    >
        {/* Circle Container */}
        <div className={`relative ${sizeClass} mx-auto transition-transform duration-500 hover:-translate-y-2`}>
             
            {/* 1. SVG Ring Wrapper */}
            <div className="absolute inset-0 z-20 pointer-events-none rotate-[-90deg]">
                <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full overflow-visible">
                    {/* Track */}
                    <circle
                        stroke="rgba(255,255,255,0.05)"
                        strokeWidth={strokeWidth}
                        fill="transparent"
                        r={radius}
                        cx={size / 2}
                        cy={size / 2}
                    />
                    {/* Hover Highlight Ring - UPDATED COLOR #8278ff */}
                    <circle
                        stroke="#8278ff"
                        strokeWidth={strokeWidth}
                        strokeDasharray={radius * 2 * Math.PI}
                        strokeDashoffset={radius * 2 * Math.PI} 
                        fill="transparent"
                        r={radius}
                        cx={size / 2}
                        cy={size / 2}
                        className="transition-all duration-700 ease-out group-hover:stroke-dashoffset-0 opacity-0 group-hover:opacity-100"
                        style={{ strokeDashoffset: 0 }} 
                    />
                </svg>
            </div>

            {/* 2. Image Circle */}
            <div className="absolute inset-[6px] rounded-full overflow-hidden bg-zinc-900 shadow-2xl z-10 group-hover:shadow-[0_0_30px_rgba(130,120,255,0.25)] transition-shadow duration-500 border border-white/5">
                {imageSrc ? (
                    <img 
                        src={imageSrc} 
                        alt={title} 
                        className="w-full h-full object-cover object-center opacity-80 group-hover:opacity-100 transition-all duration-700 ease-out group-hover:scale-110"
                        loading="lazy"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/20">
                        <span className="text-[10px] uppercase">No Image</span>
                    </div>
                )}
                
                {/* Inner Gradient - Stronger at bottom for logo visibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-white/5 opacity-60 group-hover:opacity-40 transition-opacity duration-500"></div>

                {/* Minimal Logo inside Circle */}
                {logo ? (
                     <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-[60%] h-12 flex items-end justify-center z-20 pointer-events-none transition-all duration-500 group-hover:scale-110 group-hover:mb-1">
                         <img 
                            src={`${IMAGE_BASE_URL_POSTER}${logo}`} 
                            alt={title}
                            className="max-w-full max-h-full object-contain drop-shadow-md opacity-90 filter brightness-110"
                         />
                     </div>
                ) : (
                    // Fallback Text inside if no logo found? 
                    // We'll leave it empty to keep it "minimal" and rely on text below if logo fails.
                    null
                )}

                {/* Play Overlay - Centered - UPDATED COLOR #8278ff */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 scale-90 group-hover:scale-100 z-30">
                    <button 
                        onClick={(e) => { e.stopPropagation(); onPlay && onPlay(movie); }}
                        className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/20 hover:bg-[#8278ff]/20 hover:border-[#8278ff]/50 transition-colors"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="white" className="ml-1 drop-shadow-md">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Remove Button */}
            {onRemove && (
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        onRemove(movie);
                    }}
                    className="absolute top-0 right-0 z-30 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/40 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 transition-all duration-300 opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100"
                    title="Remove"
                >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            )}
        </div>

        {/* 3. Typography Below - UPDATED COLOR #8278ff */}
        <div className="text-center flex flex-col gap-1 w-[120%] px-1 relative z-10">
            <h4 className={`text-sm font-serif font-medium leading-tight transition-colors tracking-wide drop-shadow-md truncate ${logo ? 'text-white/40 group-hover:text-white' : 'text-white/80 group-hover:text-white'}`}>
                {title}
            </h4>
            <div className="flex items-center justify-center gap-2 text-[10px] font-light tracking-[0.2em] uppercase text-white/30 group-hover:text-[#8278ff] transition-colors">
                <span>{year}</span>
                <span className="w-0.5 h-0.5 bg-white/20"></span>
                <span>{mediaType === 'tv' ? 'Series' : 'Movie'}</span>
                {movie.vote_average > 0 && (
                    <>
                        <span className="w-0.5 h-0.5 bg-white/20"></span>
                        <span>{movie.vote_average.toFixed(1)}</span>
                    </>
                )}
            </div>
        </div>
    </div>
  );
};
