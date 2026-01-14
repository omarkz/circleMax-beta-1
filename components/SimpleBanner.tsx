
import React, { useEffect, useState } from 'react';
import { Movie } from '../types';
import { fetchPopular } from '../services/tmdbService';
import { IMAGE_BASE_URL_BACKDROP } from '../constants';

interface SimpleBannerProps {
  onPlay: (movie: Movie) => void;
  onInfo: (movie: Movie) => void;
}

export const SimpleBanner: React.FC<SimpleBannerProps> = ({ onPlay, onInfo }) => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const load = async () => {
        try {
            const data = await fetchPopular('movie');
            if (data && data.length > 0) {
                setMovies(data.slice(0, 6));
            }
        } catch (e) {
            console.error("Failed to load banner", e);
        }
    };
    load();
  }, []);

  useEffect(() => {
    if (movies.length === 0) return;
    const interval = setInterval(() => {
        setIndex((prev) => (prev + 1) % movies.length);
    }, 8000);
    return () => clearInterval(interval);
  }, [movies.length]);

  if (movies.length === 0) return null;

  const movie = movies[index];

  return (
    <div className="w-full h-[30vh] relative bg-zinc-900 overflow-hidden mb-6">
      {/* Background Image - Strict 16:9 crop or cover to fill 30vh */}
      <div key={movie.id} className="absolute inset-0"> 
         <img 
            src={`${IMAGE_BASE_URL_BACKDROP}${movie.backdrop_path}`} 
            alt={movie.title}
            className="w-full h-full object-cover" 
         />
         {/* Slight tint to ensure text readability without gradients/shadows */}
         <div className="absolute inset-0 bg-black/20"></div>
      </div>

      {/* Content - Bottom Left */}
      <div className="absolute bottom-0 left-0 w-full p-8 md:p-12 flex flex-col items-start gap-4 z-10">
         <h1 className="text-2xl md:text-4xl font-sans font-bold text-white uppercase tracking-widest leading-none max-w-4xl">
            {movie.title}
         </h1>
         <div className="flex items-center gap-4">
            <button 
                onClick={() => onPlay(movie)}
                className="bg-white text-black px-6 py-2 md:px-8 md:py-3 text-[10px] md:text-xs font-bold uppercase tracking-widest hover:bg-gray-200 transition-colors rounded-none border border-white"
            >
                Play Now
            </button>
            <button 
                onClick={() => onInfo(movie)}
                className="bg-transparent border border-white/50 text-white px-6 py-2 md:px-8 md:py-3 text-[10px] md:text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-colors rounded-none"
            >
                Details
            </button>
         </div>
      </div>
    </div>
  );
};
