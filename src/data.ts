import type { Asset, DowntimeEvent, RcaCase } from "./types";
import seed from "./data/rca-real.json";

export const ASSETS = seed.assets as unknown as Asset[];
export const EVENTS = seed.events as unknown as DowntimeEvent[];
export const CASES = seed.cases as unknown as RcaCase[];

export const assetById = (id: string) => ASSETS.find((a) => a.id === id) || ASSETS[0];
export const eventById = (id: string) => EVENTS.find((e) => e.id === id) || EVENTS[0];
export const assetLabel = (a: Asset) => (a.kind === "Узел" ? a.path[a.path.length - 2] : a.path[a.path.length - 1]);
export const assetTrail = (a: Asset) => a.path.slice(0, a.kind === "Узел" ? -2 : -1).join(" · ");
