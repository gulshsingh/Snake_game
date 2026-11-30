"use client";

import React from "react";
import { Direction } from "../utils/types";

interface DPadControlsProps {
  onTurn: (dir: Direction) => void;
  onStart: () => void;
}

export const DPadControls: React.FC<DPadControlsProps> = ({ onTurn, onStart }) => {
  return (
    <div
      className="w-full shrink-0 flex items-center justify-center py-1 sm:py-2 z-20 select-none"
      style={{ touchAction: "none" }}
    >
      <div className="relative w-48 h-36 sm:w-52 sm:h-40 flex items-center justify-center">
        {/* TOP / UP */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onTurn({ x: 0, y: -1 });
          }}
          className="absolute top-0 left-1/2 -translate-x-1/2 w-16 h-12 rounded-2xl bg-white/15 hover:bg-white/20 border border-white/25 active:bg-emerald-500 active:border-emerald-300 active:scale-95 transition-transform flex items-center justify-center text-2xl font-black text-white shadow-lg touch-btn cursor-pointer"
          style={{ touchAction: "none" }}
          aria-label="Up"
        >
          ▲
        </button>

        {/* LEFT */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onTurn({ x: -1, y: 0 });
          }}
          className="absolute left-0 top-1/2 -translate-y-1/2 w-14 h-14 rounded-2xl bg-white/15 hover:bg-white/20 border border-white/25 active:bg-emerald-500 active:border-emerald-300 active:scale-95 transition-transform flex items-center justify-center text-2xl font-black text-white shadow-lg touch-btn cursor-pointer"
          style={{ touchAction: "none" }}
          aria-label="Left"
        >
          ◀
        </button>

        {/* CENTER INDICATOR / START */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onStart();
          }}
          className="w-11 h-11 rounded-full bg-emerald-500/25 border border-emerald-400/50 flex items-center justify-center text-base text-emerald-300 cursor-pointer active:scale-90 shadow-md touch-btn"
          style={{ touchAction: "none" }}
          aria-label="Center Action"
        >
          🐍
        </button>

        {/* RIGHT */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onTurn({ x: 1, y: 0 });
          }}
          className="absolute right-0 top-1/2 -translate-y-1/2 w-14 h-14 rounded-2xl bg-white/15 hover:bg-white/20 border border-white/25 active:bg-emerald-500 active:border-emerald-300 active:scale-95 transition-transform flex items-center justify-center text-2xl font-black text-white shadow-lg touch-btn cursor-pointer"
          style={{ touchAction: "none" }}
          aria-label="Right"
        >
          ▶
        </button>

        {/* DOWN */}
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onTurn({ x: 0, y: 1 });
          }}
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-16 h-12 rounded-2xl bg-white/15 hover:bg-white/20 border border-white/25 active:bg-emerald-500 active:border-emerald-300 active:scale-95 transition-transform flex items-center justify-center text-2xl font-black text-white shadow-lg touch-btn cursor-pointer"
          style={{ touchAction: "none" }}
          aria-label="Down"
        >
          ▼
        </button>
      </div>
    </div>
  );
};
