import { overlay } from '../fullscreen';
import fragment from '../shaders/water.frag.glsl?raw';

export const createMotif = () => overlay('water', fragment);
