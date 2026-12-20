# 智域 IQ · IQ Overdrive

<p align="center">
  <img src="AppStore/screenshots/1290x2796/01_home.png" width="260" alt="智域 IQ 首页">
  <img src="AppStore/screenshots/1290x2796/02_matrix.png" width="260" alt="逻辑矩阵">
  <img src="AppStore/screenshots/1290x2796/08_report.png" width="260" alt="极限测评报告">
</p>

<p align="center">
  <b>把思维推到极限。</b><br>
  以离线为主的极限认知挑战与脑力训练应用：10 个高难训练项目 + 1 套 9 维综合测评 + 可自带 API 的 Coco AI 助手。
</p>

<p align="center">
  <a href="https://github.com/firdawis0402/iq-overdrive-ios/releases/latest"><b>⬇️ 下载最新无签名 IPA</b></a>
  ·
  <a href="https://firdawis0402.github.io/iq-overdrive-ios/">应用主页</a>
  ·
  <a href="https://firdawis0402.github.io/iq-overdrive-ios/support.html">技术支持</a>
  ·
  <a href="https://firdawis0402.github.io/iq-overdrive-ios/privacy.html">隐私政策</a>
</p>

> [!IMPORTANT]
> 本仓库发布的是**无签名 IPA**，不会提供共享证书、预签名安装包或他人的 Apple ID。  
> 下载后需要使用 **Sideloadly** 或 **AltStore** 配合你自己的 Apple ID 重签并安装。免费 Apple ID 的签名通常 7 天后过期，到期后需要重新签名。

## 功能

- **极限测评**：逻辑矩阵、数列密码、语义逻辑、心智旋转、记忆矩阵、符号密码、色词切换、真假推理、极限寻路共 9 项限时任务，生成多维报告与 IQ 风格估值。
- **高难训练场**：10 个独立项目，包含训练解析、即时反馈、最佳成绩与累计题次。
- **成绩档案**：本地保存最近 30 次测评记录及各项目最佳成绩，可随时查看报告或清空档案。
- **完全离线**：题目、图形、游戏逻辑、图标和页面全部内置于应用，无需账号、网络、广告或内购。
- **隐私友好**：不集成统计或广告 SDK，不收集、上传或出售个人数据。
- **Coco AI 助手**：可选的自带 API 助手，支持 OpenAI Chat Completions 兼容服务。用户自行导入 Base URL、模型和 API Key（或 JSON 配置），密钥保存在 iPhone Keychain，请求由设备直接发送到用户选择的服务。
- **原生 iPhone 外壳**：SwiftUI + WKWebView，最低支持 iOS 16.0，ARM64 构建。

## 下载与安装

### 1. 下载

前往 [Releases](https://github.com/firdawis0402/iq-overdrive-ios/releases/latest) 下载：

- `IQOverdrive-unsigned.ipa`
- `IQOverdrive-unsigned.ipa.sha256`

可使用 GitHub 官方 SHA-256 对比文件校验下载完整性。

### 2. 自己签名并安装

无签名 IPA 不能直接安装到普通 iPhone，需要重签：

1. 在 Windows 或 macOS 安装 [Sideloadly](https://sideloadly.io/)；或者安装 [AltStore / AltServer](https://altstore.io/)。
2. 用数据线连接 iPhone，解锁并点击“信任此电脑”。
3. 把 `IQOverdrive-unsigned.ipa` 拖入 Sideloadly，填写自己的 Apple ID，点击 **Start**。
4. 输入 Apple ID 密码完成签名。密码只会发送给 Apple，请勿发给任何人。
5. iOS 16 及以上如提示开发者模式，请到 **设置 → 隐私与安全性 → 开发者模式** 开启并按提示重启。
6. 首次打开如提示未受信任，到 **设置 → 通用 → VPN 与设备管理** 信任对应开发者证书。

免费 Apple ID 的签名一般 7 天有效。到期后用同一 Apple ID 重新签名安装即可；本地成绩通常会在覆盖安装后保留。

> 请只使用自己的 Apple ID，不要购买或使用来源不明的共享证书、企业证书或预签名 IPA。

## 隐私

- [隐私政策](https://firdawis0402.github.io/iq-overdrive-ios/privacy.html)
- [技术支持](https://firdawis0402.github.io/iq-overdrive-ios/support.html)

所有训练成绩只保存在设备上的应用沙盒内，不会上传到服务器。卸载应用或在“成绩档案”中点击“清空档案”即可删除本地记录。

Coco 默认未配置，开发者不提供共享 API Key，也不代理聊天请求。用户主动配置后，对话内容会直接发送给用户指定的第三方 AI 服务；请同时遵守该服务商的隐私政策与使用条款。

## 项目结构

```text
.
├── .github/workflows/      GitHub Actions 云端构建
├── AppStore/               上架资料与 1290×2796 截图
├── docs/                   GitHub Pages：主页、隐私政策、技术支持
├── ios/                    SwiftUI + WKWebView Xcode 工程与本地打包脚本
├── web/                    完全离线的 HTML/CSS/JavaScript 应用
├── serve_for_iphone.py     局域网真机预览服务器
├── LICENSE                 MIT License
└── README.md
```

## 从源码构建

### GitHub Actions（无需 Mac）

1. Fork 或使用本仓库。
2. 打开 **Actions → Build unsigned iPhone IPA → Run workflow**。
3. 工作流会使用 GitHub 托管 macOS runner 执行 `xcodebuild`，把 `IQOverdrive.app` 打包进 `Payload/` 并生成：
   - `IQOverdrive-unsigned.ipa`
   - `IQOverdrive-unsigned.ipa.sha256`
4. 完成后可在该次运行的 Artifacts 或 Releases 中下载。

GitHub Free 每月提供 2,000 分钟标准 runner 时长，macOS runner 按 10 倍折算，即约 200 个 macOS 分钟。本项目原生依赖很少，一次无签名构建通常只需几分钟。

### 在 Mac 上本地构建

```bash
cd ios
chmod +x build_ipa_macos.sh
TEAM_ID=你的TeamID BUNDLE_ID=com.firdawis0402.iqoverdrive ./build_ipa_macos.sh
```

如果需要带 Apple 签名的 App Store / TestFlight IPA，请先加入 Apple Developer Program，并参考 [iOS 构建说明](README_iOS构建.md) 与 [App Store 上架资料](AppStore/上架资料.md)。

## 测试与验证

- 在 390×844、430×932 等 iPhone 视口完成截图与布局检查，无横向溢出。
- 浏览器自测覆盖图形矩阵、旋转阵列与寻路地图生成逻辑。
- 通过 Chrome DevTools 移动仿真自动完成全部 10 个训练项目及完整 9 项测评，确认报告生成与本地存档。
- GitHub Actions 在真实 macOS runner 上成功完成无签名 ARM64 IPA 编译。

## 免责声明

智域 IQ 中的 IQ 风格估值与认知得分用于益智挑战和娱乐参考，不构成医学、临床或心理诊断，也不应作为医疗、教育录取或就业决策依据。

## License

[MIT](LICENSE) © 2026 Firdawis
