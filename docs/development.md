# 开发指南

## 常规检查

```sh
npm ci
npm test
npm run build
```

Node.js 22.18+ 用于直接运行 TypeScript 状态测试。桌面开发与构建见根目录 README。

## 浏览器检查

先启动 `npm run dev`。首次使用可以运行 `npx playwright install chromium`，也可以通过 `CELLZ_CHROME_PATH` 指定本机 Chrome / Chromium；Windows 会尝试使用已安装的 Chrome 或 Edge。

```sh
node tests/browser-final.mjs
node tests/browser-rest.mjs
node tests/browser-blink.mjs
node tests/browser-petting.mjs
node tests/browser-brand.mjs
```

`CELLZ_TEST_URL` 可以覆盖默认的 `http://127.0.0.1:1420`。测试截图和独立桌面配置写入被 Git 忽略的 `.cache/tests/`。

Windows 构建完成后可以运行 `node tests/native-desktop.mjs --graphics-only`。该验证会打开独立配置的桌面窗口；验证期间关闭其他 cell.z 实例，以免单实例保护影响结果。

## 可选 PSD 导出

正常构建已经包含分层 PNG，不需要 Python 或 PSD。只有重新导出角色时才需要：

```sh
python -m pip install psd-tools Pillow
```

将自己的 PSD 放在本地 `art-source/`，或用环境变量 `CELLZ_ART_DIR` 指定目录。文件名与各导出脚本 / manifest 中的来源记录对应。

```sh
python scripts/export-dita.py
python scripts/export-dita-rest.py
python scripts/export-chuniaochuang.py
python tests/dita-assets.py
python tests/dita-rest-assets.py
```

原始 PSD 不加入 Git。图标重新生成使用 `python scripts/build-icon.py`。

## 可选本地录音

导入自行获得使用许可的压缩包：`python scripts/import-input-sounds.py <目录>`。录音文件始终被 Git 忽略。`CELLZ_REQUIRE_AUDIO=1` 可以让 `npm test` 额外要求所有映射的本地录音文件存在。

## 仓库边界

本仓库整理的是 cell.z 桌面实现。上游的独立网站、Android 工程、旧推广文档和一次性开发计划不包含在当前文件树中；其原始内容仍可在上游基准提交中查看。本机已有副本不会因为 Git 的排除规则而被删除。
