
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Movie } from '../types';
import { fetchTrendingWeek } from '../services/tmdbService';
import { MovieCard } from './MovieCard';

interface TrendingBannerProps {
  onPlay: (movie: Movie) => void;
  onInfo: (movie: Movie) => void;
}

export const TrendingBanner: React.FC<TrendingBannerProps> = ({ onPlay, onInfo }) => {
  const [movies, setMovies] = useState<Movie[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Padding for visual alignment
  const GAP = 32; 

  useEffect(() => {
    const load = async () => {
      try {
        const data = await fetchTrendingWeek();
        const valid = data.filter(m => m.backdrop_path).slice(0, 15);
        if (valid.length > 0) {
            setMovies(valid);
        }
      } catch (e) {
        console.error("Failed to load trending", e);
      }
    };
    load();
  }, []);

  if (movies.length === 0) return null;

  return (
    <div className="w-full relative z-20 mb-8 mt-px group/banner">
      <div 
        ref={scrollRef}
        className="flex overflow-x-auto gap-8 pb-12 pt-4 no-scrollbar items-start px-4 md:px-12"
      >
        {movies.map((movie, index) => {
            return (
                <div key={`${movie.id}-${index}`} className="flex-shrink-0 w-[200px]">
                    <MovieCard 
                        movie={movie}
                        onPlay={onPlay}
                        onInfo={onInfo}
                    />
                </div>
            );
        })}
      </div>
    </div>
  );
};
