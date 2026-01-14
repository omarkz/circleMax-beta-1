
import React from 'react';
import { VidFastProgressItem } from '../types';
import { IMAGE_BASE_URL_BACKDROP, IMAGE_BASE_URL_POSTER } from '../constants';

interface HomeContinueWatchingProps {
  items: VidFastProgressItem[];
  onPlay: (item: VidFastProgressItem) => void;
  onRemove: (item: VidFastProgressItem) => void;
}

export const HomeContinueWatching: React.FC<HomeContinueWatchingProps> = ({ items, onPlay, onRemove }) => {
  if (items.length === 0) return null;

  // Configuration for the Circular Progress
  // Increased size by ~12% (160 -> 180) for better visibility
  const size = 180;
  const strokeWidth = 2; // Thinner stroke for "minimal thin" look
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;

  return (
    <div className="flex gap-10 overflow-x-auto no-scrollbar pb-12 pt-6 items-start mask-image-gradient-right animate-fadeIn pl-4">
        {items.map((item) => {
             const watched = item.progress?.watched || 0;
             const duration = item.progress?.duration || 0;
             const percentage = duration > 0 ? Math.min((watched / duration) * 100, 100) : 0;
             const strokeDashoffset = circumference - (percentage / 100) * circumference;
             
             // Image Logic: User requested "Cover" (Backdrop) instead of Poster.
             // Prioritize Episode Still > Backdrop > Poster
             const image = (item.type === 'tv' && item.episode_still_path) 
                ? `${IMAGE_BASE_URL_BACKDROP}${item.episode_still_path}`
                : (item.backdrop_path 
                    ? `${IMAGE_BASE_URL_BACKDROP}${item.backdrop_path}` 
                    : `${IMAGE_BASE_URL_POSTER}${item.poster_path}`);

             return (
                 <div 
                    key={item.id}
                    className="group flex flex-col items-center gap-5 shrink-0 transition-all duration-500 hover:-translate-y-2 relative cursor-pointer"
                    style={{ width: `${size}px` }}
                    onClick={() => onPlay(item)}
                 >
                    {/* Circular Container with Progress Ring */}
                    <div className="relative" style={{ width: size, height: size }}>
                        
                        {/* 1. The SVG Progress Ring Wrapper */}
                        <div className="absolute inset-0 z-20 pointer-events-none rotate-[-90deg]">
                            <svg width={size} height={size} className="overflow-visible">
                                <defs>
                                    <linearGradient id="cwGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                        <stop offset="0%" stopColor="#51AAFF" />
                                        <stop offset="100%" stopColor="#E13EFF" />
                                    </linearGradient>
                                </defs>
                                
                                {/* Track - Thinner & subtler */}
                                <circle
                                    stroke="rgba(255,255,255,0.05)"
                                    strokeWidth={strokeWidth}
                                    fill="transparent"
                                    r={radius}
                                    cx={size / 2}
                                    cy={size / 2}
                                />
                                {/* Progress - GRADIENT #51AAFF -> #E13EFF */}
                                <circle
                                    stroke="url(#cwGradient)"
                                    strokeWidth={strokeWidth}
                                    strokeDasharray={circumference + ' ' + circumference}
                                    style={{ strokeDashoffset }}
                                    strokeLinecap="round"
                                    fill="transparent"
                                    r={radius}
                                    cx={size / 2}
                                    cy={size / 2}
                                    className="transition-all duration-1000 ease-out shadow-[0_0_20px_#E13EFF]"
                                />
                            </svg>
                        </div>

                        {/* 2. The Image Circle (Masked) */}
                        {/* No dimming, full brightness */}
                        <div className="absolute inset-[6px] rounded-full overflow-hidden bg-zinc-900 shadow-2xl z-10 group-hover:shadow-[0_0_40px_rgba(163,50,255,0.2)] transition-shadow duration-500 border border-white/5">
                             {image ? (
                                <img 
                                    src={image} 
                                    alt="" 
                                    className="w-full h-full object-cover object-center opacity-100 transition-transform duration-700 ease-out group-hover:scale-110"
                                />
                             ) : (
                                <div className="w-full h-full flex items-center justify-center text-white/20">
                                    <span className="text-[10px] uppercase">No Image</span>
                                </div>
                             )}

                             {/* Subtle inner gradient for depth, removed the heavy dark overlay */}
                             <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-white/5 opacity-50 group-hover:opacity-20 transition-opacity duration-500"></div>

                             {/* Play Icon Overlay */}
                             <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 scale-90 group-hover:scale-100">
                                <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/20">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="white" className="ml-1">
                                        <path d="M8 5v14l11-7z" />
                                    </svg>
                                </div>
                             </div>
                        </div>

                        {/* 3. Remove Button - Positioned in the negative space (Top-Right corner of the bounding square) */}
                        {/* This sits outside the visual circle but inside the component bounds */}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                onRemove(item);
                            }}
                            className="absolute top-0 right-0 z-30 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md border border-white/10 flex items-center justify-center text-white/40 hover:text-white hover:bg-red-500/20 hover:border-red-500/50 transition-all duration-300 opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100"
                            title="Remove from list"
                        >
                             <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M18 6L6 18M6 6l12 12"/>
                            </svg>
                        </button>
                    </div>

                    {/* 4. Typography Below */}
                    <div className="text-center flex flex-col gap-1.5 w-[120%] px-2">
                        {/* Full Title, no truncation, Premium Font */}
                        <h4 className="text-base font-serif font-medium text-white/90 leading-tight group-hover:text-white transition-colors tracking-wide drop-shadow-md">
                            {item.title}
                        </h4>
                        
                        <div className="flex items-center justify-center gap-2 text-[10px] font-light tracking-[0.2em] uppercase text-white/50 group-hover:text-[#a332ff] transition-colors">
                             {item.type === 'tv' && item.last_season_watched ? (
                                 <span>S{item.last_season_watched} E{item.last_episode_watched}</span>
                             ) : (
                                 <span>{Math.round(percentage)}%</span>
                             )}
                        </div>
                    </div>
                 </div>
             );
        })}
        {/* Right Padding */}
        <div className="w-16 flex-shrink-0" />
    </div>
  );
};
