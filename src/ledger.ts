export type Entry = { destination: string; purpose: string; fields: string; outcome: string };
export const events: Entry[] = [];
export function log(destination: string, purpose: string, fields: string, outcome: string) {
  events.unshift({ destination, purpose, fields, outcome });
  events.splice(100);
}
