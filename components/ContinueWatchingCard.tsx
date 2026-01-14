
import React from 'react';
import { IMAGE_BASE_URL_POSTER, IMAGE_BASE_URL_BACKDROP } from '../constants';
import { Flare } from './utils/Flare';
import { VidFastProgressItem } from '../types';

interface ContinueWatchingCardProps {
    item: VidFastProgressItem;
    index?: number;
    onClick: (item: VidFastProgressItem) => void;
    onRemove?: (item: VidFastProgressItem) => void;
    hideProgressBar?: boolean;
}

export const ContinueWatchingCard: React.FC<ContinueWatchingCardProps> = ({ 
    item, 
    index = -1, 
    onClick, 
    onRemove,
    hideProgressBar = false
}) => {
    // Logic: Keep existing robust logic for safe calculation
    const watched = item.progress?.watched || 0;
    const duration = item.progress?.duration || 0; 
    const percentage = duration > 0 ? Math.min(Math.max((watched / duration) * 100, 0), 100) : 0;
    
    const timeLeft = duration - watched;
    const timeLeftMinutes = Math.max(0, Math.floor(timeLeft / 60));

    // Logic: Determine Status Text
    let statusText = 'Watch';
    if (percentage >= 95) statusText = 'Completed';
    else if (timeLeftMinutes > 0) statusText = `${timeLeftMinutes}m left`;
    else if (duration > 0 && watched === 0) statusText = 'Start';

    // Image Logic: Prefer Episode Still > Backdrop > Poster
    const imageSrc = (item.type === 'tv' && item.episode_still_path) 
        ? `${IMAGE_BASE_URL_BACKDROP}${item.episode_still_path}`
        : (item.backdrop_path 
            ? `${IMAGE_BASE_URL_BACKDROP}${item.backdrop_path}` 
            : `${IMAGE_BASE_URL_POSTER}${item.poster_path}`);

    return (
        <div
            className="group relative w-full cursor-pointer hover:scale-105 transition-transform duration-300"
            onClick={() => onClick(item)}
        >
            {/* Design: Aspect Ratio Container with Flare - No Radius, No Border (except flare) */}
            <Flare.Base className={`relative w-full aspect-video bg-zinc-800 shadow-xl overflow-hidden group-hover:ring-[#a332ff]/50 transition-all duration-500 ${index === 0 ? 'ring-[#a332ff]/50' : ''}`}>

                <Flare.Light
                    flareSize={600}
                    cssColorVar="--color-purple-silver"
                    backgroundClass="bg-transparent"
                    className={`z-0 transition-opacity duration-300 ${index === 0 ? 'opacity-100 animate-flare-sweep' : 'opacity-0 group-hover:opacity-100 group-hover:animate-flare-sweep'}`}
                    enabled={true}
                    gradientOpacity={1.0}
                    gradientSpread={80}
                />

                {/* Content Container */}
                <div className="absolute inset-[1px] bg-black overflow-hidden">
                    {imageSrc ? (
                        <img
                            src={imageSrc}
                            alt={item.title}
                            className="w-full h-full object-cover opacity-80 group-hover:opacity-60 transition-opacity duration-300"
                            loading="lazy"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-white/20">
                            <span className="text-xs">No Image</span>
                        </div>
                    )}

                    {/* Design: Gradient Overlay - taller h-3/4 for better text contrast */}
                    <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-black via-black/80 to-transparent pointer-events-none" />

                    {/* Design: Text Info Overlay - Positioned higher (bottom-6) to clear the floating progress bar */}
                    <div className="absolute bottom-6 left-4 right-12 z-20 flex flex-col gap-1 pointer-events-none">
                        <h3 className="text-base md:text-lg text-white font-bold drop-shadow-md truncate tracking-wide">
                            {item.title}
                        </h3>
                        <div className="flex flex-wrap items-center gap-2 md:gap-3 text-[11px] font-medium text-white/70 tracking-wider uppercase">
                            <span className="opacity-80 hidden md:inline">{item.type === 'movie' ? 'Movie' : 'Series'}</span>
                            
                            {item.type === 'tv' && item.last_season_watched && item.last_episode_watched && (
                                <div className="flex items-center gap-2">
                                    <span className="w-0.5 h-0.5 bg-white/40 hidden md:inline" />
                                    <span className="text-[#a332ff]">S{item.last_season_watched}:E{item.last_episode_watched}</span>
                                    {item.episode_name && (
                                        <span className="text-white/50 truncate max-w-[150px]">
                                            • {item.episode_name}
                                        </span>
                                    )}
                                </div>
                            )}

                            {/* Logic: Always show status/time icon */}
                            <span className="w-0.5 h-0.5 bg-white/40" />
                            <div className="flex items-center gap-1.5 text-white/90">
                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                                    <circle cx="12" cy="12" r="10" />
                                    <polyline points="12 6 12 12 16 14" />
                                </svg>
                                <span>{statusText}</span>
                            </div>
                        </div>
                    </div>

                    {/* Design: Remove Button - Top right with translate animation */}
                    {onRemove && (
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onRemove(item);
                            }}
                            className="absolute top-3 right-3 z-30 p-2 rounded-full bg-black/40 backdrop-blur-md text-white/50 hover:text-white hover:bg-red-500/80 transition-all duration-300 opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 border border-white/10"
                            title="Remove"
                        >
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    )}

                    {/* Design: Play Icon - Centered, larger (w-14), with translate animation */}
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-14 h-14 rounded-full bg-white/5 backdrop-blur-sm flex items-center justify-center border border-white/20 shadow-2xl opacity-0 group-hover:opacity-100 group-hover:scale-110 transition-all duration-300 translate-y-4 group-hover:translate-y-0 hover:bg-white/10">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="white" className="ml-1 drop-shadow-lg">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                        </div>
                    </div>

                    {/* Design: Progress Bar - Linear Gradient #51AAFF to #E13EFF */}
                    {!hideProgressBar && (
                        <div className="absolute bottom-1 left-0 right-0 h-1 bg-white/10 z-20 mx-4 mb-2 overflow-hidden rounded-full">
                            <div
                                className="h-full bg-gradient-to-r from-[#51AAFF] to-[#E13EFF] shadow-[0_0_8px_#E13EFF]"
                                style={{ width: `${percentage}%` }}
                            />
                        </div>
                    )}
                </div>
            </Flare.Base>
        </div>
    );
};
