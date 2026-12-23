// Projects made as part of Women in AI Nepal. Cards with a repo link to their public code; the others are private.
import gradcam from '../assets/projects/gradcam-cat.png';
import gnn from '../assets/projects/gnn-embeddings.png';
import SplitChart from '../components/figures/SplitChart.astro';
import type { Project } from './profile';

export const wiaProjects: Project[] = [
  {
    id: 'gnn',
    title: 'Graph neural networks on a citation graph',
    summary:
      'I used GCN, GAT and GraphSAGE to predict the topic of each paper and the citations between papers. Using the graph lifted accuracy from about 58% to about 83%.',
    stack: ['Python', 'PyTorch', 'PyTorch Geometric'],
    image: {
      src: gnn,
      alt: 'Paper embeddings from the graph model, shown as clusters with one colour for each topic.',
      width: 1120,
      height: 700,
    },
  },
  {
    id: 'tweets',
    title: 'Tweet sentiment with honest evaluation',
    repo: 'twitter-sentiment-analysis',
    summary:
      'I found near copies of the same tweets in both the training and the test set, so the first score was too high. When I fixed the split, accuracy fell from about 92% to an honest 57%.',
    stack: ['Python', 'scikit-learn', 'NLTK', 'pandas'],
    figure: {
      component: SplitChart,
      title: 'The same model scores about 92% with a random split and 57% when the split keeps copies of a tweet together. Chance is 25%.',
    },
  },
  {
    id: 'gradcam',
    title: 'Cats and dogs, and where the model looks',
    site: { label: 'Explore the cats and dogs showcase', url: 'https://cnn-cats-dogs.prashansa.com.np/' },
    repo: 'cnn-cats-dogs.prashansa.com.np',
    summary:
      'On the same 600 test photos, the CNN I trained from scratch got 451 right (75.2%) and ResNet18 got 566 right (94.3%). Grad-CAM heatmaps show where ResNet18 looks. The site has a story, a talk, a paper and a lab.',
    stack: ['Python', 'PyTorch', 'torchvision'],
    image: {
      src: gradcam,
      alt: 'A cat photo next to its Grad-CAM heatmap, which is brightest on the face of the cat.',
      width: 604,
      height: 286,
    },
  },
];

export const alsoExplored =
  'I have also explored text to image generation from Nepali, Hindi and English prompts with Stable Diffusion XL.';
