import React from 'react';
import { Flare } from './utils/Flare';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({ value, onChange, onSubmit }) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && onSubmit) {
      onSubmit();
    }
  };

  return (
    <div className="relative w-full z-10">
      <Flare.Base className="w-full p-[1px]">
        <Flare.Light
          flareSize={600}
          cssColorVar="--color-purple-silver"
          backgroundClass="bg-black"
          className="rounded-none"
          gradientOpacity={0.6}
        />
        
        <Flare.Child className="relative flex items-center w-full bg-black/40 backdrop-blur-xl transition-all duration-500 hover:bg-black/60 shadow-2xl ring-1 ring-white/10">
           {/* Search Icon */}
          <div className="absolute left-6 text-white/60 pointer-events-none z-10">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </div>

          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type to search..."
            className="w-full bg-transparent text-white font-medium tracking-[0.2em] placeholder-white/40 py-5 pl-16 pr-8 outline-none text-sm rounded-none uppercase transition-all duration-300 focus:placeholder-white/60"
            autoFocus
          />
          
          {/* Clear Button */}
          {value && (
            <button
              onClick={() => onChange('')}
              className="absolute right-6 text-white/40 hover:text-white transition-colors duration-300 z-10"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="square" strokeLinejoin="miter">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          )}
        </Flare.Child>
      </Flare.Base>
    </div>
  );
};