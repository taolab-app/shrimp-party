import placementsData from '#lib/data/decoration-placements.json';
import type { BaseShrimpId, DecorationId, HandheldId, HatId } from '#lib/types/shrimp.js';

export type { BaseShrimpId, DecorationId, HandheldId, HatId };

import el01Gun from '#lib/assets/decoration/el-01-gun.png';
import el02Scepter from '#lib/assets/decoration/el-02-scepter.png';
import el03Lollipop from '#lib/assets/decoration/el-03-lollipop.png';
import el04Beer from '#lib/assets/decoration/el-04-beer.png';
import el05Broom from '#lib/assets/decoration/el-05-broom.png';
import el06Cola from '#lib/assets/decoration/el-06-cola.png';
import el07Taco from '#lib/assets/decoration/el-07-taco.png';
import el08SantaHat from '#lib/assets/decoration/el-08-santa-hat.png';
import el09CowboyHat from '#lib/assets/decoration/el-09-cowboy-hat.png';
import el10WitchHat from '#lib/assets/decoration/el-10-witch-hat.png';
import el11KingCrown from '#lib/assets/decoration/el-11-king-crown.png';
import el12QueenCrown from '#lib/assets/decoration/el-12-queen-crown.png';
import el13Sombrero from '#lib/assets/decoration/el-13-sombrero.png';
import el14Guitar from '#lib/assets/decoration/el-14-guitar.png';
import el15ChefHat from '#lib/assets/decoration/el-15-chef-hat.png';
import el16GraduationCap from '#lib/assets/decoration/el-16-graduation-cap.png';

export const BASE_CANVAS_SIZE = 400;

export type DecorationCategory = 'hat' | 'handheld';

export interface DecorationPlacement {
	width: number;
	height: number;
	x: number;
	y: number;
	centerX: number;
	centerY: number;
	rotation: number;
	flipX?: boolean;
}

export interface DecorationMeta<TId extends DecorationId = DecorationId> {
	id: TId;
	label: string;
	category: DecorationCategory;
	asset: string;
	src: string;
}

export interface LayerMetrics {
	left: number;
	top: number;
	width: number;
	height: number;
	centerX: number;
	centerY: number;
	rotation: number;
	flipX: boolean;
}

export const DECORATION_LIST: DecorationMeta[] = [
	// หมวก
	{ id: 'santa-hat', label: 'หมวกซานต้า', category: 'hat', asset: placementsData['santa-hat'].asset, src: el08SantaHat },
	{ id: 'cowboy-hat', label: 'หมวกคาวบอย', category: 'hat', asset: placementsData['cowboy-hat'].asset, src: el09CowboyHat },
	{ id: 'witch-hat', label: 'หมวกแม่มด', category: 'hat', asset: placementsData['witch-hat'].asset, src: el10WitchHat },
	{ id: 'king-crown', label: 'มงกุฎคิง', category: 'hat', asset: placementsData['king-crown'].asset, src: el11KingCrown },
	{ id: 'queen-crown', label: 'มงกุฎควีน', category: 'hat', asset: placementsData['queen-crown'].asset, src: el12QueenCrown },
	{ id: 'sombrero', label: 'หมวกเม็กซิกัน', category: 'hat', asset: placementsData['sombrero'].asset, src: el13Sombrero },
	{ id: 'chef-hat', label: 'หมวกพ่อครัว', category: 'hat', asset: placementsData['chef-hat'].asset, src: el15ChefHat },
	{ id: 'graduation-cap', label: 'หมวกจบการศึกษา', category: 'hat', asset: placementsData['graduation-cap'].asset, src: el16GraduationCap },
	// ของถือ
	{ id: 'beer', label: 'เบียร์', category: 'handheld', asset: placementsData['beer'].asset, src: el04Beer },
	{ id: 'cola', label: 'โคล่า', category: 'handheld', asset: placementsData['cola'].asset, src: el06Cola },
	{ id: 'taco', label: 'ทาโก้', category: 'handheld', asset: placementsData['taco'].asset, src: el07Taco },
	{ id: 'lollipop', label: 'อมยิ้ม', category: 'handheld', asset: placementsData['lollipop'].asset, src: el03Lollipop },
	{ id: 'gun', label: 'ปืนลูกโม่', category: 'handheld', asset: placementsData['gun'].asset, src: el01Gun },
	{ id: 'broom', label: 'ไม้กวาด', category: 'handheld', asset: placementsData['broom'].asset, src: el05Broom },
	{ id: 'scepter', label: 'คทาเจ้าหญิง', category: 'handheld', asset: placementsData['scepter'].asset, src: el02Scepter },
	{ id: 'guitar', label: 'กีตาร์', category: 'handheld', asset: placementsData['guitar'].asset, src: el14Guitar }
];

export const HAT_DECORATIONS = DECORATION_LIST.filter(
	(d): d is DecorationMeta<HatId> => d.category === 'hat'
);
export const HANDHELD_DECORATIONS = DECORATION_LIST.filter(
	(d): d is DecorationMeta<HandheldId> => d.category === 'handheld'
);

export function getDecorationPlacement(
	decorationId: DecorationId,
	baseId: BaseShrimpId
): DecorationPlacement | undefined {
	return placementsData[decorationId]?.placements[baseId];
}

/**
 * คำนวณตำแหน่ง ขนาด และการหมุนของเลเยอร์เครื่องประดับ (หน่วยเป็น px)
 * โดยสเกลจากขนาดต้นฉบับ 400×400 ไปเป็น `renderSize` ที่ต้องการ
 */
export function getDecorationLayerMetrics(
	decorationId: DecorationId,
	baseId: BaseShrimpId,
	renderSize: number = BASE_CANVAS_SIZE
): LayerMetrics | null {
	const placement = getDecorationPlacement(decorationId, baseId);
	if (!placement) return null;

	const scale = renderSize / BASE_CANVAS_SIZE;
	return {
		left: placement.x * scale,
		top: placement.y * scale,
		width: placement.width * scale,
		height: placement.height * scale,
		centerX: placement.centerX * scale,
		centerY: placement.centerY * scale,
		rotation: placement.rotation,
		flipX: Boolean(placement.flipX)
	};
}

/**
 * สร้างค่า inline CSS style สำหรับวางเลเยอร์ภาพซ้อนบนตัวกุ้ง (หน่วยเป็น % รองรับทุกขนาด)
 */
export function getDecorationLayerStyle(
	decorationId: DecorationId,
	baseId: BaseShrimpId
): string {
	const placement = getDecorationPlacement(decorationId, baseId);
	if (!placement) return '';

	const toPct = (v: number) => `${(v / BASE_CANVAS_SIZE) * 100}%`;
	const transform = placement.flipX
		? `rotate(${placement.rotation}deg) scaleX(-1)`
		: `rotate(${placement.rotation}deg)`;

	return [
		`left: ${toPct(placement.x)}`,
		`top: ${toPct(placement.y)}`,
		`width: ${toPct(placement.width)}`,
		`height: ${toPct(placement.height)}`,
		`transform: ${transform}`,
		`transform-origin: center center`
	].join('; ');
}
