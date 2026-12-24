/**
 * g good, p looks good but not certain enough to announce, s weather allows it and a specialist decides, m doubtful,
 * b bad, w severe official warning, ? a figure is missing, . nothing to say.
 */
export type Letter = 'g' | 'p' | 's' | 'm' | 'b' | 'w' | '?' | '.';
export type Part = 'morning' | 'afternoon' | 'night';

export interface Verdict {
  verdict: Letter;
  /** Simulations that agree, in the less favourable of the two centres: 90 means 90 to 100%. */
  share: number | null;
  /** How likely it is, only where that has been measured: 80 means 80 to 90%. */
  odds: number | null;
  /** The limit that fails most often, such as `windKmh`. */
  why: string | null;
}

export interface Place {
  id: string;
  name: string;
  lat: number;
  lng: number;
  timeZone: string;
  destination?: string;
  /** Activities that are closed or suspended here. The reason is in https://windlify.com/api/v1/alerts */
  suspended?: string[];
  verdicts: Record<string, {verdict: string; share: string; why: string; odds?: string}>;
}

export interface GoodTime extends Verdict {
  place: string;
  name: string;
  lat: number;
  lng: number;
  /** Distance to the point you gave. */
  km?: number;
  activity: string;
  /** Local date, YYYY-MM-DD. */
  date: string;
  part: Part;
}

export interface Search {
  activity?: string;
  place?: string;
  /** How many days ahead, counting from today at each place. 14 by default. */
  days?: number;
  lat?: number;
  lng?: number;
  /** Radius around lat and lng. 100 by default. */
  km?: number;
  /** Which letters to return. `g` by default; `gps` also brings the likely ones. */
  verdicts?: string;
}

export interface Windlify {
  /** The answer as it came, with its legend, official warnings, sources and disclaimer. */
  table: any;
  places: Place[];
  place(id: string): Place | null;
  /** One place, one activity, one half day. `null` if the table does not have it. */
  at(place: string, activity: string, date: string, part?: Part): Verdict | null;
  /** A letter per place, to colour a map. */
  map(activity: string, date: string, part?: Part): Record<string, Letter>;
  /** The good half days, by date and then by distance. */
  good(search?: Search): GoodTime[];
}

export const URL_VERDICTS: string;
export function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number;
export function parse(table: any): Windlify;
export interface Options {
  /** Your free token, from https://docs.windlify.com/tokens. Without it you can make fewer requests. Keep it on your server. */
  token?: string;
  url?: string;
}
/** One request, about 65 KB. */
export function load(options?: Options | string): Promise<Windlify>;
