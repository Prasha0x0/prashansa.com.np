// All hand-written facts and copy for the site. Facts come from the design spec, section 4.
// Do not add facts that have no source there.

import type { ImageMetadata } from 'astro';
import type { FigureComponent } from './feature';
import github from './generated/github.json';
import medium from './generated/medium.json';

export interface Link {
  label: string;
  url: string;
}

export interface EntryLink {
  label: string;
  url: string;
  /** A secondary link, in the muted colour. */
  quiet?: boolean;
}

export interface Entry {
  title: string;
  /** Link for the title, for example the programme page of a degree. */
  titleUrl?: string;
  org: string;
  orgUrl?: string;
  place?: string;
  /** Free text, for example "May 2025 to May 2026" or "Current". */
  dates: string;
  note?: string;
  /** Extra links under the entry, for example a credential badge. */
  links?: EntryLink[];
}

export interface SkillGroup {
  name: string;
  items: string[];
}

export interface Project {
  id: string;
  title: string;
  /** Public GitHub repo name. Private work has none, so the card has no link. */
  repo?: string;
  /** One or two sentences for the compact card. */
  summary: string;
  stack: string[];
  /** A team project: the copy says "we". Teammates are not named. */
  team?: boolean;
  /** A small image for the card: a raster image or an inline SVG figure. */
  image?: { src: ImageMetadata; alt: string; width: number; height: number };
  figure?: { component: FigureComponent; title: string };
}

export interface Post {
  title: string;
  url: string;
  /** ISO date (YYYY-MM-DD), or empty when the source gives no valid date. */
  date: string;
  source: 'Medium' | 'for CloudPro AI';
}

export const site = {
  url: 'https://prashansa.com.np',
  title: 'Prashansa Tuladhar · Python, AI and ML',
  description:
    "I'm Prashansa Tuladhar, a Python, AI and ML practitioner in Kathmandu. Here are my computer vision and reinforcement learning projects, my CV, my writing and my email.",
  repo: 'https://github.com/Prasha0x0/prashansa.com.np',
  locale: 'en-GB',
  timeZone: 'Asia/Kathmandu',
};

export const person = {
  name: 'Prashansa Tuladhar',
  firstName: 'Prashansa',
  pronouns: 'she/her',
  greeting: "Hi, I'm Prashansa.",
  role: 'Python, AI and ML practitioner',
  /** The hero role, broken where the thought breaks. */
  roleLines: ['Python, AI and ML practitioner.', 'Electronics and communication engineer.'],
  // Hidden for now: not shown on the site.
  // position: 'Intern at CloudPro AI',
  location: 'Kathmandu',
  country: 'Nepal',
  avatarAlt: 'An illustration of a girl with long silver hair and a wide white sun hat in a sunlit forest.',
};

export const links = {
  email: 'prashansatuladhar@gmail.com',
  linkedin: 'https://www.linkedin.com/in/prashansa-t-b38655379/',
  github: 'https://github.com/Prasha0x0',
  medium: 'https://medium.com/@prashansatuladhar',
  linktree: 'https://linktr.ee/Prashansa1',
};

export const social: (Link & { icon: 'github' | 'linkedin' | 'medium' })[] = [
  { label: 'GitHub', url: links.github, icon: 'github' },
  { label: 'LinkedIn', url: links.linkedin, icon: 'linkedin' },
  { label: 'Medium', url: links.medium, icon: 'medium' },
];

/** The intro paragraph. Words in `chips` are shown as small inline chips. */
export const about = {
  text: "I studied electrical, electronics and communication engineering at Kathmandu Engineering College from 2022 to 2026. Most of my projects are in computer vision and autonomous navigation. On my own, I built a small Raspberry Pi car that steers by camera. With a team, I worked on a lane detector for shadowed and dark roads that needs no GPU and no training. In another team project, we built a simulated robot that learns with a DQN to get past moving enemies. I use Python for all of it, with OpenCV and PyTorch. Lately I have been learning quantum computing with Qiskit. When I'm away from code, I read and write literature.",
  chips: ['Python', 'OpenCV', 'PyTorch', 'Qiskit'],
};

export const projects: Project[] = [
  {
    id: 'lane',
    title: 'Lane detection under changing light',
    repo: 'Lane_Research',
    summary:
      'Lane detection for shadowed and dark roads that needs no GPU and no training. On the CULane dataset it reached 71.7% accuracy, and 70.8% at night.',
    stack: ['Python', 'OpenCV'],
    team: true,
  },
  {
    id: 'driveai',
    title: 'DriveAI',
    repo: 'DriveAI-A-Vision-Powered-Prototype-for-Self-Driving-Car-Navigation',
    summary:
      'A Raspberry Pi car that keeps its lane by camera, while a laptop runs YOLOv8n object detection and a heartbeat keeps the link safe.',
    stack: ['Python', 'OpenCV', 'YOLOv8n', 'sockets', 'Raspberry Pi'],
  },
  {
    id: 'dqn',
    title: 'Robot navigation with a DQN',
    repo: 'RL-Based-Autonomous-Robot-Navigation-in-Dynamic-Environments',
    summary:
      'A simulated robot learns with a DQN to reach its goal past moving enemies. It sees its surroundings through 36 rays, like a LIDAR.',
    stack: ['Python', 'PyTorch', 'Gymnasium', 'Pygame'],
    team: true,
  },
];

export const experience: Entry[] = [
  // Hidden for now: not shown on the site.
  // {
  //   title: 'Intern',
  //   org: 'CloudPro AI',
  //   orgUrl: 'https://www.cloudpro.ai',
  //   place: 'Kathmandu',
  //   dates: 'Current',
  //   note: 'An AI, data and cloud consulting and software company.',
  // },
  {
    title: 'Participated',
    org: 'Incessant Rain Studios',
    orgUrl: 'https://incessantrain.com/',
    place: 'Nepal',
    dates: 'Since Sep 2026',
    note: 'An animation and visual effects studio. I took part through Women in AI Nepal.',
  },
  {
    title: 'Vice President',
    org: 'Electronics Project Club',
    dates: 'May 2025 to May 2026',
  },
];

export const education: Entry[] = [
  {
    title: 'Participated',
    org: 'Women in AI Nepal',
    note: 'An AI and ML programme.',
    orgUrl: 'https://www.wianepal.org/',
    dates: '2026',
  },
  {
    title: 'Bachelor of Engineering, Electrical, Electronics and Communications Engineering',
    titleUrl: 'https://www.kecktm.edu.np/p/electronics-communication-information-engineering-7781',
    org: 'Kathmandu Engineering College',
    orgUrl: 'https://www.kecktm.edu.np/',
    dates: '2022 to 2026',
  },
  {
    title: 'High school diploma',
    org: 'GEMS Institute of Higher Education',
    orgUrl: 'https://gems.edu.np/',
    dates: '2019 to 2021',
  },
];

export const certifications: Entry[] = [
  {
    title: 'Qiskit Global Summer School 2026, Quantum Excellence',
    org: 'IBM',
    dates: 'Aug 2026',
    links: [
      { label: 'View badge', url: 'https://www.ibm.com/training/badge/qiskit-global-summer-school-2026-quantum-fundamenta' },
      { label: 'About the programme', url: 'https://www.ibm.com/quantum/blog/qiskit-summer-school-2026', quiet: true },
    ],
  },
  {
    title: 'Supervised Learning with scikit-learn',
    org: 'DataCamp',
    dates: 'Jun 2026',
    links: [{ label: 'View course', url: 'https://www.datacamp.com/courses/supervised-learning-with-scikit-learn' }],
  },
];

/** A URL without the scheme, "www." and the trailing slash, for print. */
export function shortUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
}

export const skills: SkillGroup[] = [
  {
    name: 'Languages and data',
    items: ['Python', 'SQL', 'pandas', 'NumPy', 'Tableau', 'data warehousing', 'big data'],
  },
  {
    name: 'Machine learning and vision',
    items: ['scikit-learn', 'PyTorch', 'OpenCV', 'YOLOv8', 'reinforcement learning (Gymnasium)'],
  },
  { name: 'Quantum', items: ['Qiskit'] },
  { name: 'Hardware', items: ['Raspberry Pi'] },
];

export const posts: Post[] = medium.posts.map((p) => ({ ...p, source: 'Medium' as const }));

// Hidden for now: not shown on the site.
export const companyPosts: Post[] = [
  // {
  //   title: 'Creating the Technical Foundation That Makes AI Insights Trustworthy and Secure',
  //   url: 'https://www.cloudpro.ai/blogs/245',
  //   date: '',
  //   source: 'for CloudPro AI',
  // },
];

export const tagline = 'I like teaching small machines to see the road and find their way.';

export const contact = {
  heading: 'Say hello',
  text: 'Email me, or find me on GitHub, LinkedIn and Medium.',
};

export interface RepoInfo {
  name: string;
  fullName: string;
  url: string;
  pushedAt: string;
}

export function repo(name: string): RepoInfo {
  const r = github.repos.find((x) => x.name === name);
  if (!r) throw new Error(`No GitHub data for ${name}. Run npm run refresh.`);
  return r;
}

// Fixed month names: ICU versions differ ("Sep" or "Sept").
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-22" to "22 Nov 2026". */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : '';
}
