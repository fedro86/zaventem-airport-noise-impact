import sample from '../data/sample-states.json'
import { parseStates, type StatesResult } from './opensky'

/**
 * Bundled snapshot in the OpenSky `states/all` format, with a small side table of type
 * codes. It goes through the same parser and noise path as live data.
 */
export function loadSample(): StatesResult {
  return parseStates(sample, sample.typeCodes as Record<string, string>)
}
