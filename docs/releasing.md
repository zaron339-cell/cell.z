# Windows 发布指南

## 当前发布与下一次发布

cell.z 从 `1.0.0` 开始独立编号，首发标签为 `v1.0.0`。后续不要移动已发布标签。

下一次正式发布需要维护者：

1. 同时更新 `package.json`、`package-lock.json` 的顶层及根包版本、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml` 与 Cargo.lock 中根包 `kuro-cat-pet` 的版本，并更新 `CHANGELOG.md`。例如下一版使用 `1.0.1`。
2. 将修改提交并推送。先在 Actions → Windows installer and release → Run workflow，选择 main，验证构建。手动运行只上传测试 Artifact，不发布软件版本。
3. 在需要发布的提交上创建并推送匹配标签，例如 `git tag v1.0.1`、`git push origin v1.0.1`。
4. 查看 Actions 完成状态。只有全部检查通过，才会公开新的 Release。普通 main 提交不会发布。

使用仓库自动提供的 `GITHUB_TOKEN`，工作流声明 `contents: write`，无需另外配置个人 Token。若组织策略禁止工作流写入，需在仓库 Actions 权限设置允许；若 Actions 无可用额度，则需要先解决额度问题。

## 自动流程

Windows x64 runner 配置 Node.js 22、Rust stable 与 Rust 缓存；检查 tag、npm、Tauri、Rust 版本是否相同；执行 `npm ci`、状态测试及发布版本测试，再用现有 NSIS 配置构建。

`scripts/prepare-release.ps1` 实际检查 `src-tauri/target/release/bundle/nsis/`，要求恰好一个 `*-setup.exe`，验证 Windows 可执行文件头，再复制为：

- `cell.z-windows-x64-setup.exe`
- `cell.z-windows-x64-SHA256SUMS.txt`

不猜测 Tauri 的带版本产物名，不自动选择多个文件中的第一个。工作流还会真实静默安装到独立目录，检查应用文件和完整许可文件。GitHub 托管的 Windows runner 未能建立桌面 WebView2 调试连接，因此云端不运行 GUI 自动化；维护者应在真实 Windows 桌面按下方命令运行已安装程序，验证 WebView2、两个角色、设置切换和渲染。1.0.0 已完成本机安装及桌面验证。

安装成功不代表所有 Windows 版本都已验证，也不代表程序有代码签名。WebView2 缺失时，默认 NSIS 配置会引导下载，需要网络。当前仅提供 Windows x64，不发布未经验证的其他平台或完全自包含便携版。

新版本先创建草稿，上传成功后再公开，避免出现空 Release。已公开的相同版本会拒绝覆盖；失败的草稿可以在相同标签对应运行中重试。Artifact 只是测试产物，普通用户的正式入口始终是 Release Asset。

固定下载地址：

`https://github.com/zaron339-cell/cell.z/releases/latest/download/cell.z-windows-x64-setup.exe`

每个正式版本都必须保留同名安装附件。预发布版本不由此流程创建，以免误标为最新版。

## 本地检查

```powershell
node scripts/check-release-version.mjs v1.0.0
node --test tests/release-version.test.mjs
npm test
npm run tauri:build -- --bundles nsis --ci
./scripts/prepare-release.ps1
./scripts/test-installer.ps1
node tests/native-desktop.mjs --graphics-only
```

以上安装测试应在同一个 PowerShell 会话运行；测试脚本设置 `CELLZ_APP_PATH`，因此桌面验证运行的是已安装 exe。测试前关闭其他 KuroCat/cell.z 实例，避免安装钩子与单实例行为干扰。安装目录必须不存在；重复测试请显式指定新的 `-InstallDir`。安装会产生当前用户的正常快捷方式与卸载记录。

## 素材边界与展示素材

公开工作流从 Git 干净检出，包含五种键盘、三种鼠标音色；录音按 MIT、CC BY 4.0 或 CC0 保留原许可。LICENSES/audio 中的作者、来源、适配说明与完整许可随安装包分发。Personal use 录音及 PSD 不进入发布。添加音效时，应同时提交录音、映射、来源与许可，并验证干净构建中的录音文件齐全。

`docs/images/` 使用实际 Windows 桌面应用的角色与设置截图，不是设计效果图。后续仍可补充一段实际屏幕录制的 GIF：连续展示打字、鼠标点击/滚动、停止输入后的待机与摸头互动；另可录制设置内切换角色。当前 README 没有伪造动画，也没有放置未生成的 GIF 链接。
