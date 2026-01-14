
import React, { useRef } from 'react';
import { ContinueWatchingCard } from './ContinueWatchingCard';
import { VidFastProgressItem } from '../types';

interface ContinueWatchingRowProps {
    title: string;
    items: VidFastProgressItem[];
    className?: string;
    onItemClick: (item: VidFastProgressItem) => void;
    onRemove?: (item: VidFastProgressItem) => void;
}

export const ContinueWatchingRow: React.FC<ContinueWatchingRowProps> = ({
    title,
    items,
    className = '',
    onItemClick,
    onRemove
}) => {
    const scrollRef = useRef<HTMLDivElement>(null);
    const isScrollingTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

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

    if (items.length === 0) return null;

    return (
        <div className={`w-full flex flex-col gap-4 ${className}`}>
            {/* Header */}
            <div className="px-4 md:px-12 flex items-center justify-between group">
                <div className="flex items-center gap-4">
                    <span className="h-[1px] w-6 md:w-10 bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] shadow-[0_0_8px_#a332ff]"></span>
                    <h2 className="text-xs md:text-sm font-light tracking-[0.3em] uppercase text-white/60 group-hover:text-white transition-colors duration-500 drop-shadow-lg">
                        {title}
                    </h2>
                </div>
            </div>

            {/* Scroll Container */}
            <div className="relative w-full group/row py-4">
                {/* Scroll Area */}
                <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    className="flex gap-5 px-4 md:px-12 py-4 items-start overflow-x-auto no-scrollbar scroll-smooth"
                    style={{
                        maxWidth: '100vw',
                        overflowY: 'visible'
                    }}
                >
                    {items.map((item, index) => (
                        // Reduced size by ~10% from previous (w-96/460px -> w-[345px]/md:w-[415px])
                        <div key={item.id} className="flex-shrink-0 w-[345px] md:w-[415px]">
                            <ContinueWatchingCard
                                item={item}
                                index={index}
                                onClick={onItemClick}
                                onRemove={onRemove}
                            />
                        </div>
                    ))}
                    {/* Spacer to Ensure Last Card isn't Cut Off */}
                    <div className="w-8 md:w-12 flex-shrink-0 opacity-0" />
                </div>
            </div>
        </div>
    );
};
