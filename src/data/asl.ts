// Sign language letters, the second featured project (made as part of Women in AI Nepal).
// The work is private, so there is no link.
import AslModels from '../components/figures/AslModels.astro';
import AslPipeline from '../components/figures/AslPipeline.astro';
import type { FeatureData } from './feature';

export const asl: FeatureData = {
  id: 'asl',
  title: 'Sign language letters from a webcam',
  eyebrow: 'Made with Women in AI Nepal',
  summary:
    'A two stage system that reads American Sign Language letters from a webcam. A YOLO model finds the hand, and a small CNN reads the letter. I compared transfer learning models with a compact CNN that I designed. It runs in a few milliseconds on a CPU. I made it as part of Women in AI Nepal.',
  facts: [
    { label: 'Accuracy, my compact CNN', value: 'About 89%' },
    { label: 'Per image on a CPU', value: 'A few ms' },
  ],
  tags: ['Computer vision', 'Object detection', 'CNN', 'Transfer learning', 'Accessibility'],
  slides: [
    {
      label: 'Pipeline',
      caption:
        'A webcam frame goes to a YOLO hand detector. The hand is cropped and a small CNN reads the letter. The answer is smoothed over the last few frames.',
      component: AslPipeline,
    },
    {
      label: 'Model comparison',
      caption:
        'Test accuracy and CPU time per image for VGG16, ResNet18, AlexNet and my compact CNN. The transfer learning models are a little more accurate. My compact CNN is many times faster.',
      component: AslModels,
    },
  ],
};
