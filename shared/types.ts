export type Me = {
  username: string; isGuest: boolean; entered: boolean; xp: number; level: number; levelXp: number; levelSize: number;
  order: OrderResult | null; solvedPuzzles: string[]; solvedSql: string[];
  achievements: { id: string; title: string; desc: string; earned: boolean }[];
  history: { label: string; xp: number; at: number }[]; rooms: Room[];
};
export type Room = { id: string; name: string; desc: string; status: 'open' | 'locked' | 'building'; requirement?: string };
export type Puzzle = { id: string; title: string; kind: string; prompt: string; code?: string; xp: number; hintCount: number; locked: boolean; solved: boolean; explanation?: string };
export type Exercise = { id: string; title: string; lesson: string; example: string; task: string; xp: number; locked: boolean; solved: boolean };
export type Table = { name: string; columns: { name: string; type: string; key: string }[]; rows: unknown[][] };
export type QueryResult = { columns: string[]; rows: unknown[][]; truncated: boolean };
export type Question = { id: string; stage: number; text: string; options: string[] };
export type OrderResult = { id: string; name: string; sigil: string; motto: string; about: string; strengths: string[]; paths: string[]; title: string; scores: { name: string; value: number }[] };
