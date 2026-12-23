export type Trigger = 'hover' | 'press' | 'toggle' | 'value' | 'select' | 'open' | 'expand' | 'notify' | 'add' | 'reveal' | 'scroll';
export type Target = 'button' | 'link' | 'card' | 'image' | 'text' | 'field' | 'slider' | 'generic' | 'toggle' | 'choices' | 'layer' | 'disclosure' | 'message' | 'badge';
export interface Preset { id: string; label: string; trigger: Trigger; duration: number; out?: number; targets: Target[]; needs?: string; inline?: boolean; side?: boolean; compares?: boolean; moves?: boolean; draws?: boolean; lines?: boolean; shaped?: boolean; frame?: boolean; holds?: boolean; oneLine?: boolean; group?: boolean; list?: boolean; script?: boolean; shows?: number; plays?: string; }
export const triggers: Readonly<Record<Trigger, string>>;
export const presets: readonly Preset[];
export function getPreset(id: string): Preset | undefined;
export function motionClass(id: string): string;
/** Whether a motion does nothing without setupMotion(). */
export function needsScript(preset: Preset): boolean;
export function recommend(target: Target, trigger?: Trigger): Preset[];
export function isMotionClass(value: string): boolean;
export function belongsTo(trigger: Trigger, className: string): boolean;
export function setupMotion(root?: Document | Element): () => void;
/** The page's own `duration-*` or `--anim-duration` in milliseconds. */
export function durationOf(element: Element, fallback: number): number;
/** Whether an element has no colour, picture, line or shadow of its own. */
export function isBare(element: Element): boolean;
/** Tells a motion what CSS cannot know about the element it is on. Called just before it plays. */
export function measure(element: HTMLElement): void;
export function play(element: Element, name: string, ms: number): void;
export function chosenItem(group: Element): Element | null;
export function choiceItems(group: Element): Element[];
export function hasSelectedLook(group: Element): boolean;
export function previewSelection(group: Element): () => void;
export function previewSlider(slider: HTMLInputElement): () => void;
