import React from 'react';

interface BearLogoProps {
  className?: string;
  size?: number;
}

export const BearLogo: React.FC<BearLogoProps> = ({ className = 'w-8 h-8', size = 32 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Bear Money Mascot Logo"
    >
      {/* Outer rounded background */}
      <rect width="48" height="48" rx="14" fill="#2D4739" />
      
      {/* Left Ear */}
      <circle cx="16" cy="15" r="5" fill="#D9822B" />
      <circle cx="16" cy="15" r="2.5" fill="#FAF7F2" />
      
      {/* Right Ear */}
      <circle cx="32" cy="15" r="5" fill="#D9822B" />
      <circle cx="32" cy="15" r="2.5" fill="#FAF7F2" />

      {/* Head */}
      <circle cx="24" cy="24" r="13" fill="#D9822B" />

      {/* Eyes */}
      <circle cx="19.5" cy="21.5" r="1.8" fill="#2C2825" />
      <circle cx="28.5" cy="21.5" r="1.8" fill="#2C2825" />
      <circle cx="20" cy="21" r="0.6" fill="#FFFFFF" />
      <circle cx="29" cy="21" r="0.6" fill="#FFFFFF" />

      {/* Snout */}
      <ellipse cx="24" cy="27" rx="5.5" ry="4.2" fill="#FAF7F2" />
      
      {/* Nose */}
      <path
        d="M22.5 25.2C22.5 24.8 25.5 24.8 25.5 25.2C25.5 26.2 24.5 27 24 27C23.5 27 22.5 26.2 22.5 25.2Z"
        fill="#2C2825"
      />
      
      {/* Gentle smile */}
      <path
        d="M22.5 28C23.2 28.7 24.8 28.7 25.5 28"
        stroke="#2C2825"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Honey coin badge at chest */}
      <circle cx="35" cy="35" r="6.5" fill="#FAF7F2" stroke="#2D4739" strokeWidth="2" />
      <circle cx="35" cy="35" r="4.5" fill="#F4A261" />
      <text
        x="35"
        y="37.5"
        textAnchor="middle"
        fontSize="7"
        fontWeight="bold"
        fill="#2D4739"
        fontFamily="sans-serif"
      >
        ¢
      </text>
    </svg>
  );
};
