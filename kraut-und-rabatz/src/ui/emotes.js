import { EMOTES } from '../meta/save.js'; export { emote } from './icons.js'; export const EMOTES_ALL = Object.fromEntries(EMOTES.map(e => [e.id, e.name]));
