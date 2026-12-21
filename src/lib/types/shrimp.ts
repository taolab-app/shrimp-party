export const SHRIMP_BASES = [
	'base-01',
	'base-02',
	'base-03',
	'base-04',
	'base-05',
	'base-06',
	'base-07',
	'base-08',
	'base-09',
	'base-10',
	'base-11',
	'base-12'
] as const;

export type BaseShrimpId = (typeof SHRIMP_BASES)[number];

export const HAT_IDS = [
	'santa-hat',
	'cowboy-hat',
	'witch-hat',
	'king-crown',
	'queen-crown',
	'sombrero',
	'chef-hat',
	'graduation-cap'
] as const;

export type HatId = (typeof HAT_IDS)[number];

export const HANDHELD_IDS = [
	'beer',
	'cola',
	'taco',
	'lollipop',
	'gun',
	'broom',
	'scepter',
	'guitar'
] as const;

export type HandheldId = (typeof HANDHELD_IDS)[number];

export type DecorationId = HatId | HandheldId;

export const SHRIMP_COLOR_OPTIONS = [
	{ id: 'original', label: 'เดิม', swatch: 'conic-gradient(#ff9a76, #ffd166, #6ec1e4, #ff9a76)', filter: '', glow: '#ff9a76' },
	{ id: 'red', label: 'แดง', swatch: '#ef4444', filter: 'hue-rotate(-25deg) saturate(1.4)', glow: '#ef4444' },
	{ id: 'orange', label: 'ส้ม', swatch: '#f97316', filter: 'hue-rotate(0deg) saturate(1.5)', glow: '#f97316' },
	{ id: 'yellow', label: 'เหลือง', swatch: '#eab308', filter: 'hue-rotate(38deg) saturate(1.35) brightness(1.08)', glow: '#facc15' },
	{ id: 'green', label: 'เขียว', swatch: '#22c55e', filter: 'hue-rotate(85deg) saturate(1.25)', glow: '#4ade80' },
	{ id: 'cyan', label: 'ฟ้า', swatch: '#06b6d4', filter: 'hue-rotate(175deg) saturate(1.3)', glow: '#22d3ee' },
	{ id: 'blue', label: 'น้ำเงิน', swatch: '#3b82f6', filter: 'hue-rotate(205deg) saturate(1.45)', glow: '#60a5fa' },
	{ id: 'purple', label: 'ม่วง', swatch: '#a855f7', filter: 'hue-rotate(265deg) saturate(1.3)', glow: '#c084fc' },
	{ id: 'pink', label: 'ชมพู', swatch: '#ec4899', filter: 'hue-rotate(310deg) saturate(1.35) brightness(1.05)', glow: '#f472b6' },
	{ id: 'grayscale', label: 'ขาวดำ', swatch: '#6b7280', filter: 'grayscale(1)', glow: '#ffffff' },
	{ id: 'rgb', label: 'RGB', swatch: 'conic-gradient(#ef4444, #eab308, #22c55e, #3b82f6, #a855f7, #ef4444)', filter: '', glow: '#38bdf8' }
] as const;

export type ShrimpColorOption = (typeof SHRIMP_COLOR_OPTIONS)[number];
export type ShrimpColorId = ShrimpColorOption['id'];

export const SHRIMP_COLOR_IDS = SHRIMP_COLOR_OPTIONS.map((c) => c.id) as readonly ShrimpColorId[];

export const SHRIMP_SPEED_OPTIONS = [
	{ level: 1, label: '1 ช้ามาก', wraperSpeed: 2.6 },
	{ level: 2, label: '2 ช้า', wraperSpeed: 1.8 },
	{ level: 3, label: '3 ปกติ', wraperSpeed: 1.2 },
	{ level: 4, label: '4 เร็ว', wraperSpeed: 0.75 },
	{ level: 5, label: '5 เร็วสุด', wraperSpeed: 0.45 }
] as const;

export type ShrimpSpeedOption = (typeof SHRIMP_SPEED_OPTIONS)[number];
export type ShrimpSpeedLevel = ShrimpSpeedOption['level'];

export const SHRIMP_SPEED_LEVELS = SHRIMP_SPEED_OPTIONS.map(
	(s) => s.level
) as readonly ShrimpSpeedLevel[];

/**
 * ข้อมูลหลักของกุ้งแต่ละตัว (serializable สำหรับเก็บใน DB / JSON / API)
 */
export interface Shrimp {
	id: string;
	name: string | null;
	owner: string;
	birthDate: string; // ISO date: YYYY-MM-DD
	base: BaseShrimpId;
	color: ShrimpColorId;
	speed: ShrimpSpeedLevel;
	hat: HatId | null;
	handheld: HandheldId | null;
}

/**
 * ข้อมูลตอนสร้างกุ้งตัวใหม่ (ยังไม่มี id)
 */
export type CreateShrimpInput = Omit<Shrimp, 'id'>;

/**
 * ข้อมูลสำหรับแก้ไขลักษณะกุ้งบางส่วน
 */
export type UpdateShrimpInput = Partial<CreateShrimpInput>;

/**
 * กุ้งพร้อมค่าจัดวางและ animation สำหรับเรนเดอร์บนหน้าเว็บ
 */
export interface RenderedShrimp extends Shrimp {
	x: number;
	y: number;
	flip: -1 | 1;
	delay: number;
	zIndex: number;
}

// --- Type Guards / Runtime Validators ---

const BASE_SET = new Set<string>(SHRIMP_BASES);
const HAT_SET = new Set<string>(HAT_IDS);
const HANDHELD_SET = new Set<string>(HANDHELD_IDS);
const COLOR_SET = new Set<string>(SHRIMP_COLOR_IDS);
const SPEED_SET = new Set<number>(SHRIMP_SPEED_LEVELS);

export function isBaseShrimpId(value: unknown): value is BaseShrimpId {
	return typeof value === 'string' && BASE_SET.has(value);
}

export function isHatId(value: unknown): value is HatId {
	return typeof value === 'string' && HAT_SET.has(value);
}

export function isHandheldId(value: unknown): value is HandheldId {
	return typeof value === 'string' && HANDHELD_SET.has(value);
}

export function isShrimpColorId(value: unknown): value is ShrimpColorId {
	return typeof value === 'string' && COLOR_SET.has(value);
}

export function isShrimpSpeedLevel(value: unknown): value is ShrimpSpeedLevel {
	return typeof value === 'number' && SPEED_SET.has(value);
}

export function isValidShrimp(value: unknown): value is Shrimp {
	if (typeof value !== 'object' || value === null) return false;
	const s = value as Record<string, unknown>;
	return (
		typeof s.id === 'string' &&
		s.id.trim().length > 0 &&
		(s.name === null || typeof s.name === 'string') &&
		typeof s.owner === 'string' &&
		typeof s.birthDate === 'string' &&
		/^\d{4}-\d{2}-\d{2}$/.test(s.birthDate) &&
		isBaseShrimpId(s.base) &&
		isShrimpColorId(s.color) &&
		isShrimpSpeedLevel(s.speed) &&
		(s.hat === null || isHatId(s.hat)) &&
		(s.handheld === null || isHandheldId(s.handheld))
	);
}
