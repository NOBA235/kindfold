let id = 0;
export type Entry = {
  id: number;
  destination: string;
  purpose: string;
  fields: string;
  outcome: string;
};
export const events: Entry[] = [];
export function log(destination: string, purpose: string, fields: string, outcome: string) {
  events.unshift({ id: ++id, destination, purpose, fields, outcome });
  events.splice(100);
}
