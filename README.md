<div align="center">
  <img src="src-tauri/icons/128x128.png" width="88" alt="cell.z 小猫图标" />
  <h1>cell.z</h1>
  <p>让桌面多一位陪你敲键盘、动鼠标的小伙伴。</p>
  <p>跟随键盘和鼠标操作互动的桌面角色，目前有 dita 和初鸟创可选。</p>
  <p><a href="https://github.com/zaron339-cell/cell.z/releases/latest/download/cell.z-windows-x64-setup.exe"><strong>⬇ 下载 Windows 版本</strong></a></p>
  <p>1.0.0 首发版 · Windows x64 · 安装版</p>
  <p>
    <img src="docs/images/dita.png" width="300" alt="dita 在 Windows 桌面应用中的实际运行截图" />
    <img src="docs/images/chuniaochuang.png" width="300" alt="初鸟创在 Windows 桌面应用中的实际运行截图" />
  </p>
  <p><sub>桌面应用实拍：dita（左）与初鸟创（右），透明窗口背景。</sub></p>
</div>

## 下载与安装

### [下载 Windows 版本 →](https://github.com/zaron339-cell/cell.z/releases/latest/download/cell.z-windows-x64-setup.exe)

[查看所有版本](https://github.com/zaron339-cell/cell.z/releases) · [查看更新记录](CHANGELOG.md)

1. 点击上方「下载 Windows 版本」，保存安装包。
2. 双击下载好的 **cell.z-windows-x64-setup.exe**。
3. 按照提示完成安装。首次安装可能需要联网补装运行组件，请等待完成。
4. 从开始菜单打开 **cell.z**，角色就会出现在桌面上。
5. 试着敲键盘、移动和点击鼠标；**右键角色**可打开设置、切换角色。

目前提供 **Windows x64** 版本，已在 Windows 11 x64 上验证安装和启动。macOS、Linux、Windows ARM 和 32 位版本尚未验证，暂不提供下载。

如果你在版本页面看到 **Assets**，它就是下载附件列表，选名称以 **setup.exe** 结尾的安装包即可。**Source code** 和 **Code → Download ZIP** 是给开发者用的源代码，不是软件安装包。

## 能做什么

- **陪你打字**：敲击键盘时，角色会跟着操作，冒出按键气泡。
- **回应鼠标**：移动、点击或滚动鼠标，看看角色的动作和反馈。
- **摸摸头，换个表情**：试试来回摸头；dita 和初鸟创各有自己的动作与神态。
- **按你的习惯摆放**：切换角色、调整大小和透明度，设置置顶、鼠标穿透与隐私选项。

设置中可以调整键鼠音效和音量。当前包含五种键盘音色、三种鼠标音色，按各音效的 MIT、CC BY 4.0 或 CC0 许可附带；署名和完整条款随应用提供。

<details>
<summary>看看设置界面</summary>

<img src="docs/images/settings.png" width="760" alt="cell.z 实际设置界面，可切换角色、调整大小与透明度" />

右键角色打开设置。开启鼠标穿透后，可通过系统托盘中的 cell.z 图标重新打开设置。

</details>

## 使用与许可

个人非商业使用请遵守随软件附带的条款。**cell.z 新增代码和修改仅限非商业使用**，商业使用需要另行授权。

原 KuroCat 代码仍保留 MIT 许可，但这不代表整个 cell.z 或角色图片都采用 MIT 许可。角色图片另有权利说明；录音保留各自的 MIT、CC BY 4.0 或 CC0 许可，见[音效署名](LICENSES/audio/ATTRIBUTION.md)。

遇到问题可到[问题反馈](https://github.com/zaron339-cell/cell.z/issues)说明你的 Windows 版本、软件版本和遇到的现象。

## 开发者与项目说明

<details>
<summary>展开技术栈、开发构建、项目目录与许可证详情</summary>

### 开发环境与构建

cell.z 基于 [KuroCat](https://github.com/qianyiai/KuroCat) 改造，使用 **Tauri 2 / Rust、TypeScript、Vite**，依赖中保留 Three.js。当前 dita 与初鸟创为 2D 分层角色。

需要 Node.js **22.18+**、Rust stable、Visual Studio C++ 构建工具及 Microsoft Edge WebView2。以下命令在项目根目录运行：

```sh
npm ci
npm test
npm run build
```

桌面开发用 `npm run tauri:dev`；生成 Windows NSIS 安装包用 `npm run tauri:build -- --bundles nsis --ci`。运行 `./scripts/prepare-release.ps1` 将实际安装产物整理为固定下载文件名。完整发布步骤见[发布指南](docs/releasing.md)。

仅生成独立 exe 可用 `npm run tauri:build -- --no-bundle`，或 `scripts/build-desktop.ps1`。内部 Rust 目标仍叫 `KuroCat.exe`，输出在 `src-tauri/target/release/`。独立 exe 仍依赖 WebView2，不等于完全自包含的便携版。

浏览器预览：运行 `npm run dev`，打开 `http://localhost:1420/dita-preview.html?character=dita`。预览只接收页面内输入，系统全局键鼠同步需要桌面版。

状态测试用 `npm test`，发布版本检查用 `node --test tests/release-version.test.mjs`，浏览器测试用 `npm run test:browser`。桌面与素材验证见[开发指南](docs/development.md)。

### 项目目录

| 路径 | 内容 |
| --- | --- |
| `src/` | 输入反馈、角色渲染、音效和设置 |
| `src/assets/` | 角色分层、图标与音效映射 |
| `src-tauri/` | 桌面窗口、全局输入与安装配置 |
| `tests/` | 状态、浏览器、桌面与发布验证 |
| `scripts/` | 构建、打包、素材导入与安装检查 |
| `docs/` | 开发、发布、角色说明与实际运行截图 |

### 素材与完整许可

源码清单包含当前采用 MIT、CC BY 4.0 或 CC0 的录音，不包含 PSD 原稿和本机构建缓存。两款 Personal use 音效已移除。录音来源与许可见[音效说明](src/assets/input-audio/README.md)。

分层 PNG 已包含在源码中，无需 PSD 即可构建。角色插画与图标不适用软件代码许可证，见[素材权利说明](LICENSES/ARTWORK.md)。

- 原 KuroCat 代码保留 [MIT 许可证及作者声明](LICENSES/KuroCat-MIT.txt)。
- cell.z 新增代码与修改使用 [PolyForm Noncommercial 1.0.0](LICENSES/PolyForm-Noncommercial-1.0.0.txt)，不授权商业使用。
- 角色插画、图标、第三方录音分别遵循自己的权利说明，不自动适用上述软件许可。

具体边界见 [LICENSE](LICENSE) 和[来源记录](NOTICE.md)。这是独立衍生项目，与上游官方发布渠道不同。

</details>
