import React from 'react';

interface CategoryNavProps {
  activeCategory: string;
  onSelectCategory: (category: string) => void;
  isSearchActive: boolean;
  onToggleSearch: () => void;
}

export const CategoryNav: React.FC<CategoryNavProps> = ({ 
  activeCategory, 
  onSelectCategory,
  isSearchActive,
  onToggleSearch
}) => {
  const navItems = [
    { 
      id: 'all', 
      label: 'Home',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
          <polyline points="9 22 9 12 15 12 15 22"/>
        </svg>
      )
    },
    { 
      id: 'movies', 
      label: 'Movies',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
          <line x1="7" x2="7" y1="3" y2="21"/>
          <line x1="17" x2="17" y1="3" y2="21"/>
          <line x1="3" x2="21" y1="12" y2="12"/>
          <line x1="3" x2="7" y1="7" y2="7"/>
          <line x1="3" x2="7" y1="17" y2="17"/>
          <line x1="17" x2="21" y1="17" y2="17"/>
          <line x1="17" x2="21" y1="7" y2="7"/>
        </svg>
      )
    },
    { 
      id: 'shows', 
      label: 'TV',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="15" x="2" y="7" rx="2" ry="2"/>
          <polyline points="17 2 12 7 7 2"/>
        </svg>
      )
    },
    { 
      id: 'editors_picks', 
      label: "Library",
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      )
    },
  ];

  return (
    <nav className="flex flex-col items-center justify-center gap-10 w-full h-full pt-8">
      {/* Search Trigger */}
      <button
        onClick={onToggleSearch}
        className={`relative group flex flex-col items-center gap-2 transition-all duration-500 ease-out p-2 ${
          isSearchActive ? 'text-white scale-110 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]' : 'text-white/30 hover:text-white hover:scale-110'
        }`}
        aria-label="Search"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"/>
          <path d="m21 21-4.3-4.3"/>
        </svg>
        
        <span className={`text-[9px] uppercase tracking-widest font-medium ${isSearchActive ? 'text-white' : 'text-transparent group-hover:text-white/50'} transition-colors duration-300`}>
          Search
        </span>

        {/* Glow effect for active state */}
        {isSearchActive && (
          <div className="absolute inset-0 bg-white/20 blur-xl rounded-full -z-10 animate-pulse"></div>
        )}
      </button>

      {/* Categories */}
      {navItems.map((item) => {
        const isActive = !isSearchActive && activeCategory === item.id;
        
        return (
          <button
            key={item.id}
            onClick={() => {
              if (isSearchActive) onToggleSearch(); // Close search if open
              onSelectCategory(item.id);
            }}
            className={`relative group flex flex-col items-center gap-2 transition-all duration-500 ease-out p-2 ${
              isActive 
                ? 'text-white scale-110 drop-shadow-[0_0_10px_rgba(130,120,255,0.8)]' 
                : 'text-white/30 hover:text-white hover:scale-110'
            }`}
            title={item.label}
          >
            {item.icon}
            
            {/* Minimal Text Label (Replacing Dot) */}
            <span className={`text-[9px] uppercase tracking-widest font-medium ${isActive ? 'text-white' : 'text-transparent group-hover:text-white/50'} transition-colors duration-300`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};