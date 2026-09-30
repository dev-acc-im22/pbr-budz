import React from 'react';

export const LinkedInFullLogo = ({ className = "" }: { className?: string }) => {
  return (
    <div className={`flex items-center font-bold tracking-tighter ${className}`} style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <span className="text-[#0A66C2] mr-[2px]">Linked</span>
      <div className="bg-[#0A66C2] text-white rounded-[4px] px-[4px] pb-[1px] leading-none flex items-center justify-center">
        in
      </div>
    </div>
  );
};
