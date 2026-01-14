
import React, { useState, useEffect, useRef } from 'react';

interface TopNavBarProps {
  activeCategory: string;
  onSelectCategory: (category: string) => void;
  isSearchActive: boolean;
  onToggleSearch: () => void;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({ 
  activeCategory, 
  onSelectCategory, 
  isSearchActive, 
  onToggleSearch 
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const categories = [
    { id: 'all', label: 'Home' },
    { id: 'movies', label: 'Movies' },
    { id: 'shows', label: 'Series' },
    { id: 'editors_picks', label: 'My List' },
  ];

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="fixed top-0 left-0 w-full z-[100] bg-gradient-to-b from-black/90 via-black/50 to-transparent px-6 md:px-12 h-28 flex items-center justify-between transition-all duration-300 pointer-events-none">
      
      {/* LEFT SECTION: Mobile Hamburger Only */}
      <div className="flex items-center pointer-events-auto" ref={menuRef}>
          <div className="md:hidden relative">
            <button 
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className={`p-2 transition-colors ${isMenuOpen ? 'text-white' : 'text-white/70 hover:text-white'}`}
                aria-label="Menu"
            >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="3" y1="12" x2="21" y2="12"></line>
                    <line x1="3" y1="6" x2="21" y2="6"></line>
                    <line x1="3" y1="18" x2="21" y2="18"></line>
                </svg>
            </button>
             {isMenuOpen && (
                <div className="absolute top-full left-0 mt-4 w-56 bg-zinc-950 border border-white/10 shadow-2xl rounded-sm overflow-hidden py-2 animate-fadeIn flex flex-col z-[110]">
                    {categories.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => {
                                onSelectCategory(cat.id);
                                setIsMenuOpen(false);
                            }}
                            className={`text-left px-6 py-4 text-xs font-bold uppercase tracking-widest hover:bg-white/5 transition-all flex items-center gap-3 ${activeCategory === cat.id ? 'text-white bg-white/5' : 'text-white/50'}`}
                        >
                            {activeCategory === cat.id && <div className="w-1.5 h-1.5 bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] rounded-full shadow-[0_0_5px_#a332ff]" />}
                            {cat.label}
                        </button>
                    ))}
                </div>
            )}
          </div>
      </div>

      {/* CENTER SECTION: Desktop Navigation Links */}
      <div className="hidden md:flex items-center gap-16 pointer-events-auto absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`relative text-[11px] font-bold uppercase tracking-[0.25em] transition-all duration-300 hover:text-white ${activeCategory === cat.id ? 'text-white scale-110' : 'text-white/50'}`}
              >
                  {cat.label}
                  {activeCategory === cat.id && (
                      <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-1 h-1 bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] rounded-full shadow-[0_0_10px_#a332ff] animate-fadeIn"></span>
                  )}
              </button>
          ))}
      </div>

      {/* RIGHT SECTION: Search & Profile */}
      <div className="flex items-center gap-6 pointer-events-auto">
        <button 
            onClick={onToggleSearch}
            className={`p-2 transition-colors ${isSearchActive ? 'text-white scale-110' : 'text-white/70 hover:text-white'}`}
            aria-label="Search"
        >
             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
        </button>

         <button 
            onClick={() => onSelectCategory('editors_picks')}
            className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] ring-2 ring-white/10 hover:ring-white/30 transition-all overflow-hidden flex items-center justify-center relative group cursor-pointer"
         >
             <img 
                src="https://api.dicebear.com/9.x/avataaars/svg?seed=Felix" 
                alt="Profile"
                className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
             />
         </button>
      </div>
    </div>
  );
};
