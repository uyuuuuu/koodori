import type { Trigger } from '../core/index.js';
interface Targets {
  ids: string[];
  staggerGroup?: { id: string; reverse: boolean };
  componentHosts?: Record<string, string>;
  confirmedShared?: string[];
}
export interface WriteRequest extends Targets { action?: 'apply'; presetId: string; side?: 'top' | 'right' | 'bottom' | 'left'; stagger?: boolean; }
export interface RemoveRequest extends Targets { action: 'remove'; trigger: Trigger; }
export interface UndoRequest { action: 'undo'; token: string; }
export interface SourceResult { ok: boolean; message: string; token?: string; changes?: { file: string; count: number }[]; }
export function createSourceEditor(options: { root: string; sources?: string[] }): (request: WriteRequest | RemoveRequest | UndoRequest) => Promise<SourceResult>;
