// The projects of the Work section, in the order of project-order.json.
// The data comes from the cards of the project sites: scripts/import-projects.mjs.
import type { ImageMetadata } from 'astro';
import generated from './generated/projects.json';

export interface Fact {
  label: string;
  value: string;
}

export interface ShowcaseLinks {
  site: string;
  repo: string;
  lab?: string;
  paper?: string;
  talk?: string;
  colab?: string;
}

export interface Showcase {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  facts: Fact[];
  stack: string[];
  links: ShowcaseLinks;
  alt: string;
  loop: boolean;
  poster: ImageMetadata;
}

const posters = import.meta.glob<ImageMetadata>('../assets/projects/*.webp', { eager: true, import: 'default' });

export const showcases: Showcase[] = generated.map((p) => {
  const poster = posters[`../assets/projects/${p.slug}.webp`];
  if (!poster) throw new Error(`No poster for ${p.slug}. Run scripts/import-projects.mjs.`);
  return { ...p, poster };
});

/** The projects that open the section with a large picture. The others are rows. */
export const LEADS = 3;

/** The same projects as slides. */
export const hub = 'https://wia.prashansa.com.np/';

export interface EarlierProject {
  id: string;
  title: string;
  repo: string;
  summary: string;
  team?: boolean;
}

/** Older work that has public code but no site. */
export const earlier: EarlierProject[] = [
  {
    id: 'driveai',
    title: 'DriveAI',
    repo: 'DriveAI-A-Vision-Powered-Prototype-for-Self-Driving-Car-Navigation',
    summary:
      'A Raspberry Pi car that keeps its lane by camera, while a laptop runs YOLOv8n object detection and a heartbeat keeps the link safe.',
  },
  {
    id: 'lane',
    title: 'Lane detection under changing light',
    repo: 'Lane_Research',
    summary:
      'Classical lane detection for shadowed and dark roads, tested on the CULane dataset. It needs no GPU and no training.',
    team: true,
  },
  {
    id: 'dqn',
    title: 'Robot navigation with a DQN',
    repo: 'RL-Based-Autonomous-Robot-Navigation-in-Dynamic-Environments',
    summary:
      'A simulated robot learns with a DQN to reach its goal past moving enemies. It sees its surroundings through 36 rays, like a LIDAR.',
    team: true,
  },
];
