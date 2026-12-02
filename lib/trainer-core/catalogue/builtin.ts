import { loadCatalogueOrThrow } from './catalogue';
import { ASSET_DATA } from './data/assets';
import { EXERCISE_DATA } from './data/exercises';
import { TRACK_DATA } from './data/tracks';

/** The built-in catalogue: validated and cross-checked when the module loads, and it throws if anything is wrong. */
export const CATALOGUE = loadCatalogueOrThrow({ exercises: EXERCISE_DATA, assets: ASSET_DATA, tracks: TRACK_DATA });
