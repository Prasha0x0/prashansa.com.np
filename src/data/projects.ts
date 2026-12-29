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
  /** What it is, in two to four plain words. The titles of the sites are often a question. */
  subject: string;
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

const subjects: Record<string, string> = {
  dress: 'Image generation',
  robolab: 'Robot simulator',
  'twitter-sentiment': 'Tweet sentiment',
  'gcn-cora': 'Graph neural networks',
  'nepali-sentiment': 'Nepali sentiment',
  pustak: 'Book recommender',
  'vin-ocr': 'Plate reading, OCR',
  'cnn-cats-dogs': 'Image classification',
  asl: 'Sign language letters',
  penguins: 'Species and clusters',
  pixeltext: 'Text recognition, OCR',
  'breast-cancer': 'Model comparison',
  rag: 'Question retrieval',
};

export const showcases: Showcase[] = generated.map((p) => {
  const poster = posters[`../assets/projects/${p.slug}.webp`];
  if (!poster) throw new Error(`No poster for ${p.slug}. Run scripts/import-projects.mjs.`);
  const subject = subjects[p.slug];
  if (!subject) throw new Error(`No subject for ${p.slug} in src/data/projects.ts.`);
  return { ...p, poster, subject };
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
      'I built a Raspberry Pi car that uses a camera to stay in its lane. A laptop runs YOLOv8n to spot objects, and a heartbeat keeps the link safe.',
  },
  {
    id: 'lane',
    title: 'Lane detection under changing light',
    repo: 'Lane_Research',
    summary:
      'We tested classical lane detection on shadowed and dark roads using CULane. It runs without a GPU or training.',
    team: true,
  },
  {
    id: 'dqn',
    title: 'Robot navigation with a DQN',
    repo: 'RL-Based-Autonomous-Robot-Navigation-in-Dynamic-Environments',
    summary:
      'We used a DQN to teach a simulated robot to get past moving enemies and reach its goal. It uses 36 rays to sense its surroundings, like lidar.',
    team: true,
  },
];
