import { overlay } from '../fullscreen';
import fragment from '../shaders/dawn.frag.glsl?raw';

export const createMotif = () => overlay('dawn', fragment);
