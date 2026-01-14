import React, { useEffect, useState } from 'react';
import { Movie, OMDBData } from '../types';
import { IMAGE_BASE_URL_BACKDROP, IMAGE_BASE_URL_POSTER } from '../constants';
import { getLogo } from '../services/tmdbService';
import { fetchOMDBDataByTitle } from '../services/omdbService';
import { Flare } from './utils/Flare';

interface HeroSectionProps {
    movie: Movie;
    onPlay: (movie: Movie) => void;
    onInfo: (movie: Movie) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ movie, onPlay, onInfo }) => {
    const [logoPath, setLogoPath] = useState<string | null>(null);
    const [omdbData, setOmdbData] = useState<OMDBData | null>(null);

    useEffect(() => {
        const loadData = async () => {
            const type = movie.media_type || 'movie';
            const year = (movie.release_date || movie.first_air_date || '').split('-')[0];
            const title = movie.title || movie.name || '';

            const [logo, omdbRes] = await Promise.all([
                getLogo(type as 'movie'|'tv', movie.id),
                fetchOMDBDataByTitle(title, year)
            ]);

            setLogoPath(logo);
            setOmdbData(omdbRes.data);
        };
        loadData();
    }, [movie]);

    if (!movie) return null;

    const title = movie.title || movie.name || 'Untitled';
    const year = (movie.release_date || movie.first_air_date || '').split('-')[0];
    const imdbRating = omdbData?.imdbRating && omdbData.imdbRating !== 'N/A' ? omdbData.imdbRating : null;

    return (
        <div className="relative w-full h-[85vh] md:h-[80vh] bg-black overflow-hidden group mb-[-4rem]">
            {/* Background Image */}
            <div className="absolute inset-0 z-0">
                <img 
                    src={`${IMAGE_BASE_URL_BACKDROP}${movie.backdrop_path}`} 
                    alt={title}
                    className="w-full h-full object-cover opacity-100"
                />
            </div>

            {/* Cinematic Gradient Masks */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent z-10" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/20 to-transparent z-10" />

            {/* Ambient Flare */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none z-10 opacity-30">
                <Flare.Light 
                    flareSize={1200} 
                    backgroundClass="bg-transparent"
                    cssColorVar="--color-purple-silver"
                    enabled={true}
                    gradientOpacity={0.4}
                />
            </div>

            {/* Content Container */}
            <div className="absolute bottom-0 left-0 w-full h-full flex flex-col justify-end p-8 md:p-16 pb-24 z-20">
                <div className="max-w-3xl flex flex-col gap-6 animate-slideUp">
                    
                    {/* Brand/Logo or Text Title */}
                    <div className="mb-2">
                        {logoPath ? (
                            <img 
                                src={`${IMAGE_BASE_URL_POSTER}${logoPath}`} 
                                alt={title} 
                                className="max-h-32 md:max-h-56 object-contain drop-shadow-2xl origin-bottom-left"
                            />
                        ) : (
                            <h1 className="text-5xl md:text-7xl font-serif font-bold text-white drop-shadow-lg leading-none tracking-tight">
                                {title}
                            </h1>
                        )}
                    </div>

                    {/* Metadata Row - Luxury Style */}
                    <div className="flex items-center gap-4 text-white/80 font-medium tracking-widest uppercase text-xs md:text-sm">
                        {imdbRating && (
                            <div className="flex items-center gap-1.5 text-white">
                                <span className="bg-[#f5c518] text-black px-1.5 py-0.5 rounded-sm font-bold text-[10px] leading-tight">IMDb</span>
                                <span className="font-bold">{imdbRating}</span>
                            </div>
                        )}
                        <span className="w-px h-3 bg-white/30" />
                        <span>{year}</span>
                        <span className="w-px h-3 bg-white/30" />
                        <span>{movie.media_type === 'tv' ? 'TV Series' : 'Movie'}</span>
                    </div>

                    {/* Description */}
                    <p className="text-white/70 text-base md:text-lg font-light leading-relaxed max-w-xl line-clamp-3 text-shadow-sm">
                        {movie.overview}
                    </p>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-4 mt-4">
                        <button 
                            onClick={() => onPlay(movie)}
                            className="bg-white text-black px-8 py-4 rounded-sm font-bold uppercase tracking-widest hover:bg-white/90 transition-all hover:scale-105 flex items-center gap-3 shadow-[0_0_20px_rgba(255,255,255,0.3)]"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                            Play Now
                        </button>

                        <button 
                            onClick={() => onInfo(movie)}
                            className="bg-white/10 backdrop-blur-md text-white px-8 py-4 rounded-sm font-bold uppercase tracking-widest hover:bg-white/20 transition-all border border-white/20 hover:border-white/40 flex items-center gap-3"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <circle cx="12" cy="12" r="10"/>
                                <line x1="12" y1="16" x2="12" y2="12"/>
                                <line x1="12" y1="8" x2="12.01" y2="8"/>
                            </svg>
                            More Info
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};