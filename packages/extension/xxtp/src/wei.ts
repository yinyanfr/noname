import { game, get, lib } from "noname";

async function distribute(player) {
	const cards = get.cards(4, true);
	await game.cardsGotoOrdering(cards);
	const result = await player
		.chooseToMove({
			prompt: "恂恂：获得至多两张牌，其余按从左到右的顺序置于牌堆底",
			forced: true,
			list: [["牌堆底", cards], ["获得"]],
		})
		.set("filterMove", (from, to, moved) => typeof to !== "number" || to !== 1 || moved[1].length < 2)
		.set("filterOk", moved => moved[1].length <= 2)
		.forResult();
	// 尚未提供专用 AI；托管或未返回分配结果时，保留合法的“全部置底”结果。
	const [bottom, gain] = result.moved ?? [cards, []];
	await game.cardsGotoPile(bottom);
	if (gain.length) {
		const gaining = player.gain({ cards: gain, animate: "draw" });
		await gaining;
		return player.getHistory("gain").includes(gaining) ? gaining.getg(player).length : 0;
	}
	return 0;
}

export const weiSkills: Record<string, any> = {
	xxtp_xunxun: {
		trigger: { player: "phaseDrawBegin1" },
		filter: event => !event.numFixed,
		async content(event, trigger, player) {
			trigger.changeToZero();
			if (!(await distribute(player))) {
				player.addTempSkill("xxtp_xunxun_end");
			}
		},
	},
	xxtp_xunxun_end: {
		trigger: { player: "phaseJieshuBegin" },
		charlotte: true,
		async content(event, trigger, player) {
			player.removeSkill("xxtp_xunxun_end");
			await distribute(player);
		},
	},
	xxtp_wangxi: {
		trigger: { player: "damageEnd", source: "damageSource" },
		direct: true,
		filter(event) {
			return event.num > 0 && event.source?.isIn() && event.player.isIn() && event.source !== event.player;
		},
		async content(event, trigger, player) {
			const target = trigger.player === player ? trigger.source : trigger.player;
			for (let i = 0; i < trigger.num && player.isIn() && target.isIn(); i++) {
				const result = await player.chooseControl({ controls: ["摸牌交牌", "对方获底牌", "cancel2"], prompt: `忘隙（${i + 1}/${trigger.num}）：选择一项` }).forResult();
				if (result.control === "cancel2") {
					continue;
				}
				player.logSkill("xxtp_wangxi", target);
				if (result.index === 0) {
					await player.draw(2);
					if (player.isIn() && target.isIn() && player.countCards("he")) {
						await player.chooseToGive({ target, position: "he", selectCard: 1, forced: true, prompt: "忘隙：交给对方一张牌" });
					}
				} else {
					await target.gain({ cards: get.bottomCards(2), animate: "draw" });
				}
			}
		},
	},
	xxtp_ganglie: {
		trigger: { player: "damageEnd" },
		direct: true,
		async content(event, trigger, player) {
			for (let i = 0; i < trigger.num && player.isIn(); i++) {
				const source = trigger.source;
				if (!source?.isIn()) {
					player.logSkill("xxtp_ganglie");
					await player.draw(2);
					continue;
				}
				const controls = ["造成伤害"];
				if (source.countDiscardableCards(player, "he")) {
					controls.push("弃置牌");
				}
				controls.push("cancel2");
				const result = await player.chooseControl({ controls, prompt: `刚烈（${i + 1}/${trigger.num}）` }).forResult();
				if (result.control === "cancel2") {
					continue;
				}
				player.logSkill("xxtp_ganglie", source);
				if (result.control === "造成伤害") {
					await source.damage({ source: player, num: 1, nocard: true });
				} else {
					await player.discardPlayerCard({ target: source, position: "he", forced: true });
				}
			}
		},
	},
	xxtp_qingjian: {
		trigger: { player: "gainAfter", global: "loseAsyncAfter" },
		direct: true,
		filter(event, player) {
			return event.getg?.(player)?.length > 0 && event.getParent("phaseDraw").player !== player && player.countCards("h") > 0 && game.hasPlayer(target => target !== player);
		},
		async content(event, trigger, player) {
			const result = await player.chooseCardTarget({ prompt: "清俭：将任意数量手牌交给一名其他角色", position: "h", selectCard: [1, Infinity], filterCard: true, filterTarget: lib.filter.notMe }).forResult();
			if (result.bool) {
				player.logSkill("xxtp_qingjian", result.targets);
				await result.targets[0].gain({ cards: result.cards, source: player, animate: "giveAuto" });
			}
		},
		group: "xxtp_qingjian_guard",
	},
	xxtp_qingjian_guard: {
		trigger: { global: "damageBegin4" },
		filter(event, player) {
			return event.player !== player && (event.num > 1 || event.player.countCards("h") > player.countCards("h")) && !event.xxtp_guards?.includes(player);
		},
		async content(event, trigger, player) {
			// 修改同一个伤害事件，不重建伤害；每名承伤者在该事件中只接替一次，防止多夏侯惇循环。
			(trigger.xxtp_guards ??= []).push(player);
			trigger.player = player;
		},
	},
	xxtp_luoyi: {
		trigger: { player: "useCardToPlayered" },
		direct: true,
		filter(event, player) {
			return ["sha", "juedou"].includes(event.card.name) && (player.countDiscardableCards(player, "he") || event.target.countDiscardableCards(player, "he"));
		},
		async content(event, trigger, player) {
			const target = trigger.target;
			const result = await player
				.chooseTarget({
					prompt: "裸衣：选择弃置你或此目标的一张牌",
					filterTarget: (card, owner, current) => (current === owner || current === target) && current.countDiscardableCards(owner, "he") > 0,
				})
				.forResult();
			if (!result.bool) {
				return;
			}
			player.logSkill("xxtp_luoyi", target);
			const discard = await player.discardPlayerCard({ target: result.targets[0], position: "he", forced: true }).forResult();
			if (!discard.bool || !discard.cards?.length) {
				return;
			}
			const hand = player.countCards("h") < target.countCards("h");
			const equip = player.countCards("e") < target.countCards("e");
			const use = trigger.getParent();
			if (hand || equip) {
				const args = (use.customArgs[target.playerid] ??= {});
				args.extraDamage = (args.extraDamage || 0) + 1;
			}
			if (hand && equip) {
				(use.customArgs[target.playerid] ??= {}).directHit = true;
				// 无懈询问按目标过滤，不禁止其他目标结算时的响应。
				(use.xxtp_noWuxie ??= []).push(target);
			}
		},
	},
};
