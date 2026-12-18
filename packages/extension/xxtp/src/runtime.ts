import { game, get, lib } from "noname";

// 实体牌不放入 storage 或 expansion，避免通用标记查看器向任何玩家泄露背面牌。
export const ambushes = new Map<Player, { owner: Player; card: Card }>();
export const grain = new Map<Player, Card[]>();
export const recoveries: { owner: Player; use: GameEvent; cards: Card[] }[] = [];
export const deferred: { phase: GameEvent; target: Player; skill?: string }[] = [];
export const gifts = new Map<GameEvent, Set<Player>>();

export function grainCards(player: Player): Card[] {
	return grain.get(player) ?? [];
}

/** 对应技能失去或人物死亡时，由规则清理移出游戏的实体牌。 */
export function clearAmbushes(owner: Player): void {
	for (const [target, entry] of ambushes) {
		if (entry.owner === owner || target === owner) {
			ambushes.delete(target);
			target.unmarkSkill("xxtp_qianxi_mark");
			game.cardsDiscard([entry.card]);
		}
	}
}

export function clearGrain(player: Player): void {
	const cards = grainCards(player);
	grain.delete(player);
	player.unmarkSkill("xxtp_duliang");
	if (cards.length) {
		game.cardsDiscard(cards);
	}
}

export function phaseOf(event: GameEvent): GameEvent {
	return event.getParent("phase")!;
}

let instance = 0;

/** 凶算每次授予独立的限定技标识，已有同名乱武的状态不变。 */
export function grantLuanwu(target: Player): string {
	const id = `xxtp_luanwu_instance_${++instance}`;
	lib.skill[id] = { ...lib.skill.xxtp_luanwu, skill_id: id };
	lib.translate[id] = "乱武";
	lib.translate[`${id}_info`] = lib.translate.xxtp_luanwu_info;
	target.addSkill(id);
	return id;
}

/** 永久全局规则不依赖施术者存活或继续持有技能。 */
export const runtimeSkills: Record<string, any> = {
	xxtp_rules: {
		mod: {
			wuxieEnabled(card, player, target) {
				const use = get.event().getParent("useCard");
				if (use?.xxtp_noWuxie?.includes(target)) {
					return false;
				}
			},
		},
		trigger: { global: ["phaseAfter", "dieAfter"] },
		forced: true,
		popup: false,
		charlotte: true,
		forceDie: true,
		filter: (event, player) => player === game.filterPlayer()[0],
		async content(event, trigger, player) {
			if (trigger.name === "die") {
				clearAmbushes(trigger.player);
				clearGrain(trigger.player);
				return;
			}
			const recipients = gifts.get(trigger);
			gifts.delete(trigger);
			if (recipients) {
				for (const target of [...recipients].sortBySeat(trigger.player)) {
					if (target.isIn()) {
						await target.loseHp(1);
					}
				}
			}
			const pending = deferred.filter(entry => entry.phase === trigger);
			for (const entry of pending) {
				deferred.splice(deferred.indexOf(entry), 1);
				if (!entry.target.isIn()) {
					continue;
				}
				if (entry.skill) {
					// 已发动的限定技被引擎禁用，但仍然属于该角色，不能用默认 hasSkill 过滤它。
					if (entry.target.getSkills(null, false, false).includes(entry.skill)) {
						entry.target.restoreSkill(entry.skill);
					}
				} else {
					grantLuanwu(entry.target);
				}
			}
			// 无实体牌进入弃牌堆时也释放已完成的回收记录。
			for (let i = recoveries.length - 1; i >= 0; i--) {
				if (recoveries[i].use.finished) {
					recoveries.splice(i, 1);
				}
			}
		},
	},
	xxtp_qianxi_recycle: {
		trigger: { global: "cardsDiscardAfter" },
		forced: true,
		popup: false,
		charlotte: true,
		filter(event, player) {
			const ordering = event.getParent();
			return ordering.name === "orderingDiscard" && recoveries.some(entry => entry.owner === player && entry.use === ordering.relatedEvent);
		},
		async content(event, trigger, player) {
			const ordering = trigger.getParent();
			if (ordering.name !== "orderingDiscard") {
				return;
			}
			const related = ordering.relatedEvent || ordering.getParent();
			// 每名拥有回收效果的角色各自进入触发队列，保留引擎的座次竞争顺序。
			const entries = recoveries.filter(entry => entry.owner === player && entry.use === related);
			for (const entry of entries) {
				recoveries.splice(recoveries.indexOf(entry), 1);
				const cards = entry.cards.filter(card => trigger.cards.includes(card) && get.position(card) === "d");
				if (entry.owner.isIn() && cards.length) {
					await entry.owner.gain({ cards, animate: "gain2" });
				}
			}
		},
	},
	xxtp_qianxi_mark: {
		marktext: "袭",
		intro: { content: "有一张背面朝上的“潜袭”牌（不可查看）" },
	},
	xxtp_qianxi_block: {
		charlotte: true,
		onremove: true,
		mark: true,
		marktext: "禁",
		intro: { content: "本回合不能使用或打出$牌" },
		mod: {
			cardEnabled(card, player) {
				if (player.getStorage("xxtp_qianxi_block").includes(get.color(card, player))) {
					return false;
				}
			},
			cardRespondable(card, player) {
				if (player.getStorage("xxtp_qianxi_block").includes(get.color(card, player))) {
					return false;
				}
			},
			cardSavable(card, player) {
				if (player.getStorage("xxtp_qianxi_block").includes(get.color(card, player))) {
					return false;
				}
			},
		},
	},
};
