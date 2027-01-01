import { useMemo } from 'react';
import { makeLayers } from './rosette';

/** Kurs nomidan chiqqan naqsh. Rangi turgan joyining matn rangidan olinadi, qatlamlari qarama-qarshi aylanadi. */
export function CourseRosette({ name, className, depth = 8 }: { name: string; className: string; depth?: number }) {
  const layers = useMemo(() => makeLayers(name).slice(0, depth), [name, depth]);
  return (
    <svg viewBox="0 0 400 400" fill="currentColor" aria-hidden="true" className={`course-rosette ${className}`}>
      {layers.map((layer, i) => (
        <g key={i} className="course-rosette-layer" transform={`rotate(${layer.base} 200 200)`}>
          <g><path d={layer.path} opacity={i % 2 ? 0.04 : 0.09} /><path d={layer.marks} opacity=".22" /></g>
        </g>
      ))}
    </svg>
  );
}
