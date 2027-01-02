import { useMemo } from 'react';
import { makeLayers, paint, paintInk, starShape } from './rosette';

export const initialsOf = (name: string) => name.trim().split(/\s+/).map((word) => word[0]).slice(0, 2).join('').toUpperCase();

/** Muhr: ismdan chiqqan naqsh, to'liq bo'yalgan. Sertifikat va reytingda turadi. */
export function NameSeal({ name, initials }: { name: string; initials: string }) {
  const layers = useMemo(() => makeLayers(name), [name]);
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full">
      <path d={starShape(8, 199, 0.9)} fill="#fff" />
      <g transform="translate(200 200) scale(.88) translate(-200 -200)">
        <g className="p-seal">{layers.map((l) => <g key={l.game.id} transform={`rotate(${l.base} 200 200)`}><path d={l.path} fill={paint(l.game)} /><path d={l.marks} fill={paintInk(l.game)} /></g>)}</g>
        <path d={starShape(8, 50, 0.7654)} fill="#F4B942" />
        <text x="200" y="211" textAnchor="middle" fontSize="31" fontWeight="800" letterSpacing="-1" fill="#101B3F">{initials}</text>
      </g>
    </svg>
  );
}
