
import React, { useEffect, useState } from 'react';

interface LoadingBarProps {
  isLoading: boolean;
}

export const LoadingBar: React.FC<LoadingBarProps> = ({ isLoading }) => {
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    let timeout: ReturnType<typeof setTimeout>;

    if (isLoading) {
      setIsVisible(true);
      setProgress(10); // Start
      
      // Trickle animation
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) return prev;
          // Random increment to feel organic
          const diff = Math.random() * 15;
          return Math.min(prev + diff, 90);
        });
      }, 300);

    } else {
      if (isVisible) {
          // Complete animation
          setProgress(100);
          timeout = setTimeout(() => {
            setIsVisible(false);
            // Reset after fade out
            setTimeout(() => setProgress(0), 200);
          }, 400); 
      }
    }

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [isLoading]);

  return (
    <div 
        className={`fixed top-0 left-0 right-0 h-[3px] z-[99999] pointer-events-none transition-opacity duration-300 ease-in-out ${isVisible ? 'opacity-100' : 'opacity-0'}`}
    >
        {/* Main Bar with New Linear Gradient */}
        <div 
            className="h-full bg-[linear-gradient(104.1deg,_#a332ff_66.82%,_#d633ff_89.96%)] shadow-[0_0_15px_#a332ff] transition-all ease-out duration-300"
            style={{ width: `${progress}%` }}
        />
        {/* Leading Shine */}
        <div 
            className="absolute top-0 h-[3px] w-[100px] bg-gradient-to-r from-transparent to-white/80 opacity-70 blur-[2px] transition-all ease-out duration-300"
            style={{ left: `calc(${progress}% - 100px)`, display: isVisible ? 'block' : 'none' }}
        />
    </div>
  );
};
