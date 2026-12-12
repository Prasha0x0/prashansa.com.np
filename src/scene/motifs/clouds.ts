import { overlay } from '../fullscreen';
import fragment from '../shaders/clouds.frag.glsl?raw';

export const createMotif = () => overlay('clouds', fragment);
