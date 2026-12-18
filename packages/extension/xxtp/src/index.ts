import { game, lib } from "noname";
import info from "../info.json";
import { createCharacterPack, portraitFiles, registerCharacterReplacements } from "./characters";
import { createSkillPack } from "./skills";
import portraitStyles from "./portraits.css?inline";

export const type = "extension";

export default function (): importExtensionConfig {
	return {
		name: info.name,
		key: "xxtp",
		editable: false,
		connect: false,
		content() {
			lib.namePrefix.set("下", { color: "#7dd3fc", nature: "watermm" });
			if (!document.getElementById("xxtp-portraits")) {
				lib.init.sheet(portraitStyles).id = "xxtp-portraits";
			}
		},
		arenaReady() {
			registerCharacterReplacements();
			// content 执行时 package.skill 尚未装载，须等技能注册后再安装全局规则。
			for (const skill of ["xxtp_rules", "xxtp_qianxi_recycle", "xxtp_duliang_reduce"]) {
				game.addGlobalSkill(skill);
			}
		},
		config: {
			cover: {
				name: `<img src="${lib.assetURL}extension/${info.name}/image/xxtp/cover/cover.png" alt="下限突破" style="width:100%;border-radius:8px">`,
				clear: true,
				nopointer: true,
			},
		},
		help: {},
		package: {
			...info,
			character: createCharacterPack(),
			card: {
				card: {},
				translate: {},
				list: [],
			},
			skill: createSkillPack(),
		},
		files: { character: [...portraitFiles], card: [], skill: [], audio: [] },
	};
}
