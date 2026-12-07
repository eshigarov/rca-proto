export type Asset = { id: string; path: string[]; kind: string };

export type EventRecord = { id: string; unit: string; node: string; start: string; end: string; hours: number; cause: string; detail: string; note: string };

export type DowntimeEvent = { id: string; assetId: string; start: string; end: string; hours: number; category: string; cause: string; detail?: string; source: string; records: EventRecord[] };

export type Category = "Человек" | "Машина" | "Метод" | "Материал" | "Измерение" | "Среда";
export const CATEGORIES: Category[] = ["Человек", "Машина", "Метод", "Материал", "Измерение", "Среда"];

export type Cause = { id: string; category: Category; text: string; root: boolean };
export type WhyChain = { id: string; causeId: string; steps: string[] };
export type ActionType = "Системное" | "Корректирующее" | "Предупреждающее";
export type Action = { id: string; title: string; causeId: string | null; type: ActionType; owner: string; due: string; done?: string; status: "Выполнено" | "В работе" | "Просрочено"; effect: number; main?: boolean };
export type Participant = { role: string; name: string; present: boolean };
export type Parameter = { name: string; value: string; unit: string; source: string };
export type Repeat = { date: string; what: string; hours: number; done: string };
export type Strategy = { hours: number | null; lastRepair: string; ppr: string; mode: string };

export type RcaCase = {
  id: string;
  eventId: string;
  date: string;
  status: "В работе" | "Проведён";
  description: string;
  strategy: Strategy;
  causes: Cause[];
  whys: WhyChain[];
  actions: Action[];
  participants: Participant[];
  parameters: Parameter[];
  repeats: Repeat[];
};
