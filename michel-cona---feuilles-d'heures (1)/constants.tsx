
import React from 'react';

export const COMPANY_NAME = "MICHEL CONA";

export const Logo = () => (
  <div className="flex flex-col items-center justify-center">
    <div className="flex items-center gap-3 mb-2">
      {/* 3 Barres verticales noires */}
      <div className="flex gap-1.5">
        <div className="w-3 h-9 bg-[#1a1a1a] rounded-full"></div>
        <div className="w-3 h-9 bg-[#1a1a1a] rounded-full"></div>
        <div className="w-3 h-9 bg-[#1a1a1a] rounded-full"></div>
      </div>
      {/* 2 Barres horizontales rouges */}
      <div className="flex flex-col gap-1.5">
        <div className="w-12 h-3 bg-[#ff3b30] rounded-full"></div>
        <div className="w-12 h-3 bg-[#ff3b30] rounded-full"></div>
      </div>
    </div>
    <div className="flex gap-4 tracking-[0.4em] text-black font-medium text-sm md:text-base uppercase">
      <span>michel</span>
      <span className="text-[#ff3b30]">cona</span>
    </div>
  </div>
);
