import { WeaponId } from "../types/PlayerTypes";

export interface WeaponStats {
	damage: number;
	cooldown: number; // 秒
	range: number; // studs
}

export const WeaponConfig: Record<WeaponId, WeaponStats> = {
	[WeaponId.NormalShot]: {
		damage: 1,
		cooldown: 0.5,
		range: 200,
	},
	[WeaponId.RapidShot]: {
		damage: 1,
		cooldown: 0.2,
		range: 150,
	},
	[WeaponId.PowerShot]: {
		damage: 2,
		cooldown: 1.0,
		range: 300,
	},
};
