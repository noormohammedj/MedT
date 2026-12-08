import { FlaskConical, Map } from 'lucide-react';

export function DemoTag({ children = 'Demo data' }: { children?: string }) {
  return (
    <span className="tag tag-demo">
      <FlaskConical size={14} aria-hidden /> {children}
    </span>
  );
}

export function RoadmapTag({ children = 'Roadmap · not available yet' }: { children?: string }) {
  return (
    <span className="tag tag-roadmap">
      <Map size={14} aria-hidden /> {children}
    </span>
  );
}
