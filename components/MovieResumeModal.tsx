
import React, { useEffect, useState } from 'react';
import { Movie } from '../types';
import { fetchMovieDetails, getLogo } from '../services/tmdbService';
import { Flare } from './utils/Flare';
import { IMAGE_BASE_URL_BACKDROP, IMAGE_BASE_URL_POSTER } from '../constants';

interface MovieResumeModalProps {
  movie: Movie;
  onClose: () => void;
  onPlay: (movie: Movie) => void;
  progress: { watched: number; duration: number };
}

export const MovieResumeModal: React.FC<MovieResumeModalProps> = ({ 
    movie, 
    onClose, 
    onPlay,
    progress
}) => {
  const [logoPath, setLogoPath] = useState<string | null>(null);
  const [tagline, setTagline] = useState<string | null>(null);
  const [detailsOverview, setDetailsOverview] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      // Force 'movie' type as this component is now movie-specific
      const [logo, details] = await Promise.all([
          getLogo('movie', movie.id),
          fetchMovieDetails('movie', movie.id)
      ]);
      
      if (isMounted) {
          setLogoPath(logo);
          if (details) {
              if (details.tagline) setTagline(details.tagline);
              if (details.overview) setDetailsOverview(details.overview);
          }
      }
    };
    loadData();
    return () => { isMounted = false; };
  }, [movie.id]);

  // Handle ESC key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  // Progress logic
  const watched = progress.watched || 0;
  const duration = progress.duration || 0;
  const percentage = duration > 0 ? Math.min(Math.max((watched / duration) * 100, 0), 100) : 0;
  const timeLeft = duration - watched;
  const timeLeftMinutes = Math.max(0, Math.floor(timeLeft / 60));

  const backdrop = movie.backdrop_path 
      ? `${IMAGE_BASE_URL_BACKDROP}${movie.backdrop_path}` 
      : null;

  return (
    <div className="fixed inset-0 z-[110] bg-black text-white font-sans animate-fadeIn">
      
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
          {backdrop ? (
             <img 
                src={backdrop} 
                alt={movie.title || movie.name} 
                className="w-full h-full object-cover opacity-60 scale-105 animate-subtleZoom"
             />
          ) : (
             <div className="w-full h-full bg-zinc-900" />
          )}
          {/* Gradients */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/40 to-transparent"></div>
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

      {/* Close Button */}
      <button 
        onClick={onClose}
        className="absolute top-8 right-8 z-50 p-4 rounded-full bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/10 text-white/70 hover:text-white transition-all group"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="group-hover:rotate-90 transition-transform"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>

      {/* Main Content Layout */}
      <div className="relative z-20 w-full h-full flex flex-col justify-center px-8 md:px-24 pt-20">
        
        <div className="flex flex-col md:flex-row items-center w-full max-w-7xl mx-auto gap-12 md:gap-24">
            
            {/* Left Column: Text Info */}
            <div className="flex-1 flex flex-col gap-6 items-start text-left max-w-2xl">
                
                <div className="flex flex-col gap-2 w-full">
                    <h3 className="text-white/50 text-xs md:text-sm font-bold tracking-[0.2em] uppercase mb-1">
                        Continue Watching
                    </h3>
                    
                    {/* Movie Title / Logo */}
                    <div className="mb-4">
                        {logoPath ? (
                            <img src={`${IMAGE_BASE_URL_POSTER}${logoPath}`} alt={movie.title || movie.name} className="max-h-24 md:max-h-32 object-contain origin-left" />
                        ) : (
                            <h1 className="text-4xl md:text-6xl font-serif font-bold leading-tight text-white drop-shadow-2xl">
                                {movie.title || movie.name}
                            </h1>
                        )}
                    </div>
                    
                    {/* Tagline */}
                    {tagline && (
                        <p className="text-white/60 italic text-lg font-light mb-2">"{tagline}"</p>
                    )}

                    {/* Progress Bar under title/logo */}
                    <div className="w-full max-w-md mt-4 mb-2">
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
                </div>

                {/* Metadata */}
                <div className="flex items-center gap-4 text-xs font-bold tracking-[0.15em] uppercase text-white/60">
                   {(movie.release_date || movie.first_air_date) && <span>{(movie.release_date || movie.first_air_date || '').split('-')[0]}</span>}
                   <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                   <span>Movie</span>
                   <span className="w-1 h-1 bg-white/30 rounded-full"></span>
                   <span className="bg-white/10 px-2 py-1 rounded text-white border border-white/5">HD</span>
                </div>

                {/* Overview */}
                <div className="max-w-xl">
                     <p className="text-lg text-white/70 font-light leading-relaxed line-clamp-4">
                         {detailsOverview || movie.overview}
                     </p>
                </div>

            </div>

            {/* Right/Center: Play Button (Large, Circular) */}
            <div className="flex-shrink-0 flex items-center justify-center">
                <button 
                    onClick={() => onPlay(movie)}
                    className="group relative w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center transition-all duration-500 hover:scale-110"
                >
                    {/* Pulse Rings */}
                    <div className="absolute inset-0 rounded-full border border-white/20 animate-ping opacity-20 duration-[2000ms]"></div>
                    <div className="absolute inset-0 rounded-full border border-white/10 animate-ping opacity-10 duration-[3000ms] delay-500"></div>
                    
                    {/* Glass Circle */}
                    <div className="absolute inset-0 rounded-full bg-white/10 backdrop-blur-md border border-white/20 group-hover:bg-white/20 group-hover:border-[#a332ff]/50 transition-colors shadow-[0_0_50px_rgba(0,0,0,0.5)]"></div>
                    
                    {/* Icon */}
                    <svg className="w-10 h-10 md:w-12 md:h-12 text-white fill-current ml-2 drop-shadow-lg group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                    </svg>

                    {/* Text Label Below Button */}
                    <div className="absolute -bottom-12 text-xs font-bold tracking-[0.2em] uppercase text-white/50 group-hover:text-white transition-colors whitespace-nowrap">
                        Resume Movie
                    </div>
                </button>
            </div>

        </div>
      </div>

    </div>
  );
};
