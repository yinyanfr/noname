# 下限突破（xxtp）

「下限突破」是个人自用的武将扩展，目前已注册12名武将的姓名、称号、性别、势力、体力、技能名称及卡面说明，并接入对应原画。技能仅为无效果占位，没有实现结算与AI；无卡牌、无配音及配音文字。

## 工程与加载

- 源码目录：`packages/extension/xxtp/`，工作区包名：`@noname-extension/xxtp`。
- 扩展代号：`xxtp`，在入口的 `key` 中声明；后续武将与技能 ID 建议统一使用 `xxtp_` 前缀，避免与本体或其他扩展冲突。
- 游戏内名称：`下限突破`，由 `info.json` 定义；入口与构建目录共用此名称，避免加载路径不一致。
- `src/index.ts` 导出 `type = "extension"` 和扩展配置工厂。引擎负责注册 `package.character`、`package.skill` 等内容，无需修改本体注册表。
- Vite 将 `noname` 作为外部模块，运行时由本体提供，不把核心引擎打入扩展。
- 构建输出到 `apps/core/extension/下限突破/`；根目录 `pnpm build` 会将其一起收集到 `dist/extension/下限突破/`。
- `audio/`、`image/` 用于后续存放素材；构建时同步复制素材、`info.json` 和仓库的 GPL-3.0 许可证。

## 当前武将

| 势力 | 武将 ID | 武将 | 称号 | 体力 |
|---|---|---|---|---|
| 魏 | `xxtp_lidian` | 李典 | 忘私谋远 | 3 |
| 魏 | `xxtp_xiahoudun` | 夏侯惇 | 独目擎军 | 4 |
| 魏 | `xxtp_xuchu` | 许褚 | 解甲鏖战 | 4 |
| 蜀 | `xxtp_guanyu` | 关羽 | 过关斩将 | 4 |
| 蜀 | `xxtp_zhangfei` | 张飞 | 酒烈矛狂 | 4 |
| 蜀 | `xxtp_madai` | 马岱 | 藏锋伺隙 | 4 |
| 吴 | `xxtp_sunjian` | 孙坚 | 身当一面 | 4 |
| 吴 | `xxtp_xiaoqiao` | 小乔 | 暗香蚀骨 | 3 |
| 吴 | `xxtp_chenwu_dongxi` | 陈武＆董袭 | 死战连舟 | 4 |
| 群 | `xxtp_huaxiong` | 华雄 | 一夫当关 | 6 |
| 群 | `xxtp_yuanshu` | 袁术 | 淮南帝梦 | 3 |
| 群 | `xxtp_lijue_guosi` | 李傕＆郭汜 | 双狼噬阙 | 4 |

- `src/characters.ts` 是武将信息及图片对应关系的来源，按四势力分组。
- 武将名使用引擎原生的青蓝色「下」前缀（遵循游戏的武将前缀显示设置）。界面创建后将12名武将追加至 `lib.characterReplace` 对应的同名切换组，不覆盖其他包的版本；李典对应 `re_lidian`，许褚对应 `xuzhu`，两组双人将分别对应 `chendong`、`liqueguosi`。支持同名切换的选将界面会按模式规则排除未启用或禁用的版本。
- `src/skills.ts` 登记24项初始技能及3项引用技能（武圣、崩坏、乱武）的显示名称和卡面说明；马术为共享的初始技能。不继承本体的同名技能，即使是马术、红颜等经典技能也暂不生效。
- `assets/下限突破-卡面版.md` 用于UI短文本；`assets/下限突破-规则集版.md` 为后续结算实现依据；`assets/三国杀DIY-AI设计文档.md` 为后续AI设计依据。这些原稿保持不变。
- 美术源文件位于 `assets/下限突破-美术素材-v2/`。构建分别复制到 `image/xxtp/portraits/`、`image/xxtp/cover/`、`image/xxtp/markers/`，不重复维护图片副本。
- 扩展封面显示在扩展菜单；8张特殊资源图标只随包分发，本阶段不创建标记或赋予效果。
- 头像沿用引擎的等比 `cover` 缩放，通过 `src/portraits.css` 将本扩展图片定位在上方，方形中小头像优先保留人物面部。保留完整1024×1536原画，不生成不可逆裁切的小图；双人将的两个头像均在画面上半部。
- 阵亡语音显式设为 `["false"]`，技能设为 `audio: false`；不添加配音翻译。引擎会将空阵亡语音数组回退至默认文件，不能用空数组表示静音。

## 开发与验证

在仓库根目录执行：

```bash
pnpm install
pnpm -F @noname-extension/xxtp build
pnpm -F @noname-extension/xxtp lint
pnpm dev
```

`pnpm dev` 会同时监听扩展构建。构建完成后，在游戏扩展菜单中启用「下限突破」，按提示重启，并确认武将包已开启。应能在武将包中看到四势力各3名武将及其图片、称号、技能说明；实际对局中这些技能均不产生效果。

扩展发现依赖本体的自动导入设置和文件服务。如果菜单中没有出现该扩展，可在开发页面 URL 添加 `?importExtensionName=下限突破` 后访问（已有查询参数时使用 `&`）；这是本体提供的显式导入入口。

如果环境没有 `pnpm` 命令，可以使用 `corepack pnpm` 替代上述命令的 `pnpm`。

## 后续添加内容

- 武将：在 `src/characters.ts` 中维护信息与对应原画。
- 技能：后续逐步替换 `src/skills.ts` 中的占位定义，保留已有ID；增加实际效果时同步更新开发状态说明。
- 新增技能使用 `async content(event, trigger, player)`；按结算依赖等待子事件，Player 事件方法优先采用具名对象参数。
- 人物原画、阵亡语音和技能语音应显式配置与素材目录匹配的路径，例如 `ext:下限突破/image/xxtp_example.jpg`。
- 内容增多后可拆为独立模块，在入口导入并组合，无需改动引擎。

## 参考依据

- `scripts/initExtension.ts`、`scripts/extension-template/default/`：官方扩展脚手架与构建模板。
- `scripts/dev.ts`、`scripts/build.ts`：扩展监听、构建与产物合并。
- `apps/core/typings/type.d.ts`：`importExtensionConfig` 扩展接口。
- `apps/core/noname/game/index.js`：扩展导入与注册逻辑。
- `apps/core/noname/init/index.ts`：自动扫描扩展目录与 URL 显式导入入口。
- `docs/game-startup-flow.md`：扩展加载时序。
- `docs/async-guide.md`、`docs/lib-skill-format.md`、`docs/player-event-object-parameters.md`：技能与事件编写规范。
- `docs/skin-guide.md`、`docs/audio-guide.md`：素材路径与音频配置。
