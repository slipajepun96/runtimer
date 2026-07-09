import type { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            {/* Stopwatch body */}
            <circle cx="12" cy="13" r="8" stroke="currentColor" strokeWidth="2" fill="none" />
            {/* Crown / top */}
            <rect x="10" y="2" width="4" height="2" rx="1" fill="currentColor" />
            {/* Button */}
            <rect x="11" y="1" width="2" height="2" rx="0.5" fill="currentColor" />
            {/* Stem */}
            <line x1="12" y1="4" x2="12" y2="5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            {/* Minute hand */}
            <line x1="12" y1="13" x2="12" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            {/* Second hand */}
            <line x1="12" y1="13" x2="16" y2="11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            {/* Center dot */}
            <circle cx="12" cy="13" r="1" fill="currentColor" />
        </svg>
    );
}
