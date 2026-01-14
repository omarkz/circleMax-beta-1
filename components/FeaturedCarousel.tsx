import React, { useEffect, useState, useRef } from 'react';
import { Movie } from '../types';
import { fetchTrendingWeek } from '../services/tmdbService';
import { IMAGE_BASE_URL_POSTER } from '../constants';

interface FeaturedCarouselProps {
    onPlay: (movie: Movie) => void;
    onInfo: (movie: Movie) => void;
}

export const FeaturedCarousel: React.FC<FeaturedCarouselProps> = ({ onPlay, onInfo }) => {
    const [movies, setMovies] = useState<Movie[]>([]);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const load = async () => {
            const data = await fetchTrendingWeek();
            setMovies(data.slice(0, 15)); 
        };
        load();
    }, []);

    if (movies.length === 0) return null;

    return (
        <div className="w-full flex flex-col gap-2 my-[1vh] relative z-10 group/carousel">
             <div className="px-4 md:px-12 flex items-center gap-4">
                <span className="h-[1px] w-6 md:w-10 bg-[#f5c518] shadow-[0_0_8px_#f5c518]"></span>
                <h2 className="text-sm md:text-base font-bold tracking-[0.3em] uppercase text-[#f5c518] drop-shadow-lg">
                    Popular This Week
                </h2>
            </div>

            <div 
                ref={scrollRef}
                className="flex overflow-x-auto gap-1 px-4 md:px-12 pb-2 no-scrollbar scroll-smooth"
            >
                {movies.map((movie, index) => (
                    <div 
                        key={movie.id}
                        className="flex-shrink-0 relative group cursor-pointer transition-none min-w-[300px] w-[300px] h-[450px] md:min-w-[400px] md:w-[400px] md:h-[600px]"
                        onClick={() => onInfo(movie)}
                    >
                        {/* Card Container - No Radius, No Shadow */}
                        <div className="w-full h-full bg-zinc-900 overflow-hidden relative border border-white/5 group-hover:border-white/20 transition-colors rounded-none">
                            {movie.poster_path ? (
                                <img 
                                    src={`${IMAGE_BASE_URL_POSTER}${movie.poster_path}`} 
                                    alt={movie.title}
                                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                    loading="lazy"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-white/20 text-xs uppercase tracking-widest">
                                    No Image
                                </div>
                            )}
                            
                            {/* Overlay Gradient */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent opacity-60 group-hover:opacity-80 transition-opacity duration-500" />

                            {/* Info */}
                            <div className="absolute bottom-0 left-0 w-full p-6 flex flex-col justify-end transform translate-y-4 group-hover:translate-y-0 opacity-80 group-hover:opacity-100 transition-all duration-500">
                                <h3 className="text-2xl font-serif font-bold text-white leading-none mb-3 drop-shadow-none line-clamp-2">
                                    {movie.title || movie.name}
                                </h3>
                                <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-white/60">
                                    <span>{(movie.release_date || movie.first_air_date || '').split('-')[0]}</span>
                                    <span className="w-1 h-1 bg-white/40 rounded-full" />
                                    <span>{movie.media_type === 'tv' ? 'TV Series' : 'Movie'}</span>
                                    {movie.vote_average ? (
                                        <>
                                            <span className="w-1 h-1 bg-white/40 rounded-full" />
                                            <span className="text-[#f5c518]">{movie.vote_average.toFixed(1)}</span>
                                        </>
                                    ) : null}
                                </div>
                                
                                {/* Hover Actions */}
                                <div className="flex items-center gap-3 mt-5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 delay-100">
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); onPlay(movie); }}
                                        className="bg-white text-black px-6 py-3 text-xs font-bold uppercase tracking-widest hover:bg-[#f5c518] transition-colors shadow-none rounded-none"
                                    >
                                        Play
                                    </button>
                                </div>
                            </div>
                            
                            {/* Rank Index */}
                             <div className="absolute top-0 right-0 p-4 text-6xl font-serif font-bold text-white/5 group-hover:text-white/10 transition-colors select-none">
                                {index + 1}
                            </div>
                        </div>
                    </div>
                ))}
                {/* Right Padding Spacer */}
                <div className="w-8 flex-shrink-0" />
            </div>
        </div>
    );
};