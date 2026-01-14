import React, { ReactNode, useEffect, useRef } from "react";

// Utility for class names
const c = (...classes: (string | undefined | null | false)[]) => classes.filter(Boolean).join(" ");

export interface FlareProps {
  className?: string;       // Classes for the outer gradient layer
  backgroundClass: string;  // Background color for the inner content mask
  flareSize?: number;       // Size of the spotlight in pixels
  cssColorVar?: string;     // CSS variable for the glow color
  enabled?: boolean;        // Force enable the effect
  gradientOpacity?: number; 
  gradientSpread?: number;
}

const SIZE_DEFAULT = 400;
const CSS_VAR_DEFAULT = "--color-accent-rgb"; 

// 1. Base Container
function Base({ 
  className, 
  children, 
  tabIndex, 
  onKeyUp, 
  onClick 
}: { 
  className?: string; 
  children?: ReactNode; 
  tabIndex?: number; 
  onKeyUp?: any;
  onClick?: (e: any) => void;
}) {
  return (
    <div tabIndex={tabIndex} className={c(className, "relative group/flare")} onKeyUp={onKeyUp} onClick={onClick}>
      {children}
    </div>
  );
}

// 2. The Flashlight/Glow Layer
function Light(props: FlareProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const size = props.flareSize ?? SIZE_DEFAULT;
  const cssVar = props.cssColorVar ?? CSS_VAR_DEFAULT;
  const opacity = props.gradientOpacity ?? 0.8; // Adjusted default opacity for better visibility
  const spread = props.gradientSpread ?? 60;

  useEffect(() => {
    function mouseMove(e: MouseEvent) {
      if (!outerRef.current) return;
      const rect = outerRef.current.getBoundingClientRect();
      const halfSize = size / 2;
      
      const x = e.clientX - rect.left - halfSize;
      const y = e.clientY - rect.top - halfSize;
      
      outerRef.current.style.setProperty("--bg-x", `${x.toFixed(0)}px`);
      outerRef.current.style.setProperty("--bg-y", `${y.toFixed(0)}px`);
    }
    
    document.addEventListener("mousemove", mouseMove);
    return () => document.removeEventListener("mousemove", mouseMove);
  }, [size]);

  return (
    <div
      ref={outerRef}
      className={c("flare-light pointer-events-none absolute inset-0 overflow-hidden opacity-0 transition-opacity duration-500", props.className, (props.enabled ? "opacity-100" : "group-hover/flare:opacity-100"))}
      style={{
        backgroundImage: `radial-gradient(circle at center, rgba(var(${cssVar}), ${opacity}), rgba(var(${cssVar}), 0) ${spread}%)`,
        backgroundPosition: `var(--bg-x) var(--bg-y)`,
        backgroundRepeat: "no-repeat",
        backgroundSize: `${size.toFixed(0)}px ${size.toFixed(0)}px`,
      }}
    >
      {/* Inner mask to create the border effect */}
      <div className={c("absolute inset-[1px] overflow-hidden", props.backgroundClass)}>
        {/* Optional inner glow for extra depth */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `radial-gradient(circle at center, rgba(var(${cssVar}), ${opacity}), rgba(var(${cssVar}), 0) ${spread}%)`,
            backgroundPosition: `var(--bg-x) var(--bg-y)`,
            backgroundRepeat: "no-repeat",
            backgroundSize: `${size.toFixed(0)}px ${size.toFixed(0)}px`,
          }}
        />
      </div>
    </div>
  );
}

// 3. Content Wrapper
function Child(props: { className?: string; children?: ReactNode }) {
  return <div className={c(props.className, "relative")}>{props.children}</div>;
}

export const Flare = { Base, Light, Child };