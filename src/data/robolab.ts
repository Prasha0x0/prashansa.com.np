// RoboLab, the featured project. The gallery list is here: to swap the shots, replace the files in
// src/assets/robolab/ and edit `shots` (file name, caption, alt text), in gallery order.
import type { ImageMetadata } from 'astro';
import type { FeatureData, Shot } from './feature';

const images = import.meta.glob<ImageMetadata>('../assets/robolab/*.{png,jpg,jpeg,webp}', {
  eager: true,
  import: 'default',
});

function image(file: string): ImageMetadata {
  const found = images[`../assets/robolab/${file}`];
  if (!found) throw new Error(`RoboLab image not found: src/assets/robolab/${file}`);
  return found;
}

const list: Omit<Shot, 'image'>[] = [
  {
    file: '01-hero.png',
    caption: 'Night in the apartment with every lamp switched on',
    alt: 'A small blue robot fans out red ToF sensor rays beside a standing person in a lamp lit living room, with the Lights panel on the right.',
  },
  {
    file: '02-obstacle-track-overview.png',
    caption: 'The obstacle track with ramps, bridge, gravel and bumps',
    alt: 'An angled overview of the indoor test track room with labelled zones and the Build panel showing track and ramp settings.',
  },
  {
    file: '03-canteen-chase.png',
    caption: 'Chase view through a busy canteen at lunch',
    alt: 'The robot drives past seated diners, a serving line and kitchen staff while the live dashboard shows speed, motor PWM and ToF radar.',
  },
  {
    file: '04-bot-cam-speed-bump.png',
    caption: 'Bot cam view of a speed bump and gravel ahead',
    alt: 'A low first person camera view from the robot facing a yellow and black speed bump, a gravel patch and a blue guide line.',
  },
  {
    file: '05-track-ramp-chase.png',
    caption: 'Climbing down the ramp toward the gravel corner',
    alt: 'The robot sits on a wooden ramp on the obstacle track, with gravel, speed bumps and a slippery surface zone labelled around it.',
  },
  {
    file: '06-dataset-recording.png',
    caption: 'Recording a labelled dataset while the robot drives',
    alt: 'The Dataset tab shows a recording counter, a live log table of speed, PWM and sensor values, and auto written event comments.',
  },
  {
    file: '07-night-path-overlay.png',
    caption: 'Planned path drawn across the apartment at night',
    alt: 'A top angled night view of lamp lit rooms and the S corridor with an orange path line and waypoints across the floor.',
  },
  {
    file: '08-canteen-overview.png',
    caption: 'The full canteen with diners, queue and vending machines',
    alt: 'An overview of the cafeteria hall with many people at dining tables, a serving counter queue, a kitchen and two vending machines.',
  },
  {
    file: '09-bot-cam-corridor.png',
    caption: 'Bot cam looking down the S corridor',
    alt: 'A first person robot camera view from a wooden floor into a narrow corridor with a pink and blue floor mat and a bin.',
  },
  {
    file: '10-apartment-chase-doorway.png',
    caption: 'Chase view as the robot passes a doorway',
    alt: 'The robot drives through a doorway in daylight past a kitchen counter, a person at a desk and a delivery trolley.',
  },
];

export const robolab: FeatureData & { url: string; shots: Shot[] } = {
  id: 'robolab',
  title: 'RoboLab',
  eyebrow: 'Featured project',
  url: 'https://robolab.prashansa.com.np/',
  action: 'Open RoboLab',
  summary:
    'A 3D simulator of a small indoor robot that runs in the browser. The robot has four wheels, a front camera and four time of flight (ToF) distance sensors. I can drive it, send it on patrol, or record datasets from its camera and sensors.',
  facts: [
    { label: 'Environments', value: '3' },
    { label: 'ToF sensors', value: '4' },
    { label: 'Data columns', value: '58' },
    { label: 'Images up to', value: '4K' },
  ],
  tags: ['three.js', 'WebGL', 'Robotics simulation', 'Synthetic datasets', 'Physics'],
  aboutTitle: 'About RoboLab',
  about: [
    'There are three places to drive. The apartment has an S shaped corridor. The canteen is 18 by 12 m, with diners and a walking crowd. The obstacle track is 10 by 6 m. It has seven ready tracks and seeded random ones, built from ramps, bridges, stairs, speed bumps, gravel, grass, a slippery surface, a swing gate and potholes.',
    'The physics uses real masses, and collisions carry momentum. Four geared DC motors with an encoder PI speed loop drive the robot up and down slopes. Gravel, grass and slippery floors change the grip.',
    'The robot can patrol a path and stop for people and obstacles that its ToF sensors pick up. It can plan a path to the destination of a task, and it describes the way with landmarks.',
    'While it drives, I can record a dataset. Each run saves images from 480p to 4K and a CSV with 58 columns of sensor and motor data for every frame. It also saves a metadata file, captions with questions and answers for each image, and an event log. A live dashboard shows the camera feed, speed, motor PWM, a ToF radar, charts, battery, pose and IMU.',
    'The light follows the time of day, and there are lamps, curtains and people who walk around.',
  ],
  shots: list.map((s) => ({ ...s, image: image(s.file) })),
};
