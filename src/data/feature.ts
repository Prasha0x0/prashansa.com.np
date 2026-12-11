// Shape of a featured project block (Feature.astro).
import type { ImageMetadata } from 'astro';

export interface Fact {
  label: string;
  value: string;
}

/** A raster screenshot in the media viewer. */
export interface Shot {
  file: string;
  caption: string;
  alt: string;
  image: ImageMetadata;
}

/** An Astro component that renders an inline SVG figure in the site colours (src/components/figures). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type FigureComponent = (props: { titleId: string; title: string }) => any;

/** An inline SVG figure in the media viewer. It works in both themes. */
export interface Slide {
  label: string;
  caption: string;
  component: FigureComponent;
}

export interface FeatureData {
  id: string;
  title: string;
  eyebrow: string;
  summary: string;
  facts: Fact[];
  tags: string[];
  /** The main link. No button while it is empty (private work). */
  url?: string;
  action?: string;
  aboutTitle?: string;
  about?: string[];
  /** Screenshots, or slides. */
  shots?: Shot[];
  slides?: Slide[];
}
