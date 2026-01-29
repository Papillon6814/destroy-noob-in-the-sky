export const enum WeaponId {
	NormalShot = "NormalShot",
	RapidShot = "RapidShot",
	PowerShot = "PowerShot",
}

export interface PlayerData {
	hp: number;
	maxHp: number;
	depth: number;
	isStunned: boolean;
	stunEndTime: number;
	weaponId: WeaponId;
	boostEndTime: number;
	killCount: number;
	hasReachedGoal: boolean;
}

export function createDefaultPlayerData(): PlayerData {
	return {
		hp: 3,
		maxHp: 3,
		depth: 0,
		isStunned: false,
		stunEndTime: 0,
		weaponId: WeaponId.NormalShot,
		boostEndTime: 0,
		killCount: 0,
		hasReachedGoal: false,
	};
}
