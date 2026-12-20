# 智域 IQ Overdrive · iPhone 版构建说明

## 当前交付内容

本目录已经包含完整、可离线运行的 iPhone 移动版，以及一个可直接用 Xcode 打开的原生封装工程：

- `web/`：完整移动网页版（PWA），10 个训练项目、9 项极限测评、报告、本地成绩档案均已实现。
- `ios/IQOverdrive.xcodeproj`：原生 SwiftUI + WKWebView 工程，网页资源已打包进 App 包。
- `ios/build_ipa_macos.sh`：在 Mac 上自动 Archive 并导出 IPA 的脚本。
- `serve_for_iphone.py`：电脑与 iPhone 在同一 Wi-Fi 下进行真机预览的本地服务器。

**为什么这里没有直接附上可安装的 .ipa：** IPA 的编译需要 macOS + Xcode 的 iOS SDK，安装到真机还需要 Apple 签名与描述文件。当前制作环境是 Windows，没有 Xcode、iOS SDK、Apple 开发者证书或设备描述文件，因此不能诚实地生成一个“已编译、已签名、可安装”的 IPA。Xcode 工程与网页代码已经准备好，到 Mac 上填入 Apple Team ID 即可导出 IPA。

## 方式一：现在就在 iPhone 上使用（无需 Mac）

1. 确认 iPhone 与 Windows 电脑连接同一个 Wi-Fi。
2. 在电脑上双击 `start_iphone_server.cmd`（或在该目录运行 `python serve_for_iphone.py`）。
3. 窗口会显示类似 `http://192.168.x.x:8765` 的地址。
4. 在 iPhone 的 Safari 打开这个地址。
5. 点 Safari 底部的“分享”按钮，选择“添加到主屏幕”，桌面会出现“智域 IQ”图标。

此方式由电脑提供页面，所以电脑需要保持开机并运行服务器窗口。iPhone 与电脑必须在同一局域网。

## 方式二：部署为可离线 PWA（无需 Mac）

把 `web/` 目录上传到任意支持 HTTPS 的静态网站托管（例如 GitHub Pages、Cloudflare Pages、Netlify 或你自己的网站），然后在 iPhone Safari 打开并“添加到主屏幕”。

首次打开后，Service Worker 会缓存全部 HTML、CSS、JS 和图标，此后没有网络也能从主屏幕离线启动。此方式得到的是主屏幕 Web App，不是 .ipa 文件。

## 方式三：用 GitHub Actions 云端生成无签名 IPA（无需 Mac）

### 在 GitHub 上筛选到的项目

当前网络无法直连 github.com，但通过 GitHub API 镜像完成了仓库搜索，并读取了候选项目的 README、脚本与工作流：

- **CaseyCZ/iOS-IPA-Builder**（最贴合本项目）：https://github.com/CaseyCZ/iOS-IPA-Builder  
  支持原生 Xcode、Capacitor、Flutter、React Native；可在 GitHub 的 macOS runner 上生成无签名 IPA，也可使用自己的 Apple Distribution 证书、描述文件和 Team ID 生成签名 IPA；默认只允许标准 GitHub 托管 runner，并支持将产物写入私有或公开 Release。
- **musnm/ios-ipa-builder**：https://github.com/musnm/ios-ipa-builder  
  通用无签名 IPA 编译器，支持 Xcode、Flutter、RN，通过 `workflow_dispatch` 选择项目。仓库没有 LICENSE 文件，并且包含较多特定项目工作流，使用前应自行审查。
- **adro0303/ipa-builder**：https://github.com/adro0303/ipa-builder  
  MIT 许可，工作流清晰，但只面向 Expo / React Native，不适合当前原生 SwiftUI + WKWebView 工程。
- **codertj93/IPA-Builder**：https://github.com/codertj93/IPA-Builder  
  原生 macOS 打包工作台，界面与功能较完整，但仍需要一台 Mac，不是无 Mac 的云端方案。
- **altstoreio/AltStore**：https://github.com/altstoreio/AltStore  
  开源侧载/签名工具，负责把已有 IPA 用 Apple ID 签名并安装，不是 IPA 编译器。

没有选择下载来源不明的“已签名 IPA”、共享证书或要求直接提交 Apple 密码的工具。这类文件无法审计，也存在账号与设备风险。

### 本项目已内置的 GitHub Actions 工作流

本项目已经新增 `.github/workflows/build-unsigned-ipa.yml`。它只需要 GitHub 自带的 `GITHUB_TOKEN`，不需要填写任何 Apple 密码或证书：

1. 在 GitHub 新建一个仓库（公开仓库最省事；私有仓库取决于账号的 Actions 额度）。
2. 把 `智域IQ_iPhone版` 文件夹中的**全部内容**上传到仓库根目录，确保能看到：
   - `.github/workflows/build-unsigned-ipa.yml`
   - `ios/IQOverdrive.xcodeproj`
   - `ios/IQOverdrive/`
3. 打开仓库的 **Actions → Build unsigned iPhone IPA → Run workflow**。
4. `output_name` 保持 `IQOverdrive`，点击运行。
5. 工作流会启动 `macos-latest`，执行无签名的 `xcodebuild`，把 `IQOverdrive.app` 打成 `Payload/IQOverdrive.app` 并压缩为 `IQOverdrive-unsigned.ipa`。
6. 完成后可从该次运行的 Artifacts 下载，也可在仓库 Releases 找到 `ipa-1` / `ipa-2` 等预发布版本及 SHA-256 校验值。

GitHub Free 每月提供 2,000 分钟标准 runner 时间，macOS runner 按 10 倍折算，即约 200 个 macOS 分钟。当前原生工程没有 Flutter、CocoaPods 等重依赖，一次构建通常只需数分钟。

### 无签名 IPA 怎么安装

无签名 IPA 不能直接双击，也不能在未越狱 iPhone 上直接安装，需要重签：

- 在 Windows 上可以用 **Sideloadly**，或在 Windows 安装 **AltStore / AltServer**，使用自己的普通 Apple ID 对 IPA 重签并安装。
- 免费 Apple ID 的签名通常 7 天有效，到期后要用同一工具刷新。
- 如果设备支持并已使用 TrollStore，可直接安装支持该模式的 IPA，但当前工程应优先按普通侧载流程处理。
- 需要 TestFlight / App Store 分发时，使用 CaseyCZ/iOS-IPA-Builder 的签名模式或下面的 Mac 流程，并配置自己的 Apple Developer 证书与描述文件。不要把密码、验证码或证书私钥发给别人。

## 方式四：在 Mac 上编译真正的 IPA

### 需要准备

- macOS 13 或更新版本，以及 Xcode 15 或更新版本
- 一个 Apple ID（在 Xcode → Settings → Accounts 登录）
- 一台 iPhone，或已登记的测试设备
- 唯一 Bundle Identifier，例如 `com.yourname.iqoverdrive`
- Apple Team ID（在 Apple Developer 网站 Membership 页面或 Xcode 签名设置中查看）

免费 Personal Team 也可以在 Xcode 中签名并安装到自己的 iPhone，但签名通常 7 天到期，到期后需要重新签名；TestFlight 或正式分发需要加入 Apple Developer Program。免费个人团队首次安装新 Bundle ID 时，可能需要先在 Xcode 中选择真机并允许自动创建描述文件。

### 图形界面步骤（推荐）

1. 将整个 `ios` 文件夹复制到 Mac。
2. 双击 `IQOverdrive.xcodeproj` 用 Xcode 打开。
3. 在左侧选择项目 `IQOverdrive` → Targets → `IQOverdrive` → Signing & Capabilities。
4. 勾选 `Automatically manage signing`，在 Team 中选择你的 Apple ID / 团队。
5. 把 Bundle Identifier 改为唯一值，例如 `com.yourname.iqoverdrive`。
6. 用数据线连接 iPhone，在 Mac 上信任电脑，并在 iPhone 上信任开发者证书。
7. 在 Xcode 顶部设备栏选择你的 iPhone，先点 Run 验证能启动。
8. 选择 Product → Archive。归档完成后在 Organizer 中点 Distribute App。
9. 选择 Development（本机/测试设备）或 App Store Connect / Ad Hoc，按向导导出。Development 方式会在导出目录生成 `IQOverdrive.ipa`。

### 命令行步骤

在 Mac 终端中运行：

```bash
cd ios
chmod +x build_ipa_macos.sh
TEAM_ID=你的TeamID BUNDLE_ID=com.yourname.iqoverdrive ./build_ipa_macos.sh
```

脚本会执行：

1. `xcodebuild archive` 生成 Release 归档；
2. `xcodebuild -exportArchive` 使用自动签名导出；
3. 在 `ios/build/ipa/` 中生成 `IQOverdrive.ipa`。

如果使用的是付费开发者团队、想导出可分发版本，可额外传入：

```bash
METHOD=app-store TEAM_ID=你的TeamID BUNDLE_ID=com.yourname.iqoverdrive ./build_ipa_macos.sh
```

随后通过 Xcode Organizer、Apple Configurator、Transporter 或 TestFlight 安装/分发。App Store / Ad Hoc 导出还需要在 Apple Developer 后台创建对应证书、App ID 和设备登记。

## App Store 上架准备

工程已为上架补充以下配置：

- Bundle Identifier 已改为唯一值 `com.firdawis0402.iqoverdrive`；
- 加入 `PrivacyInfo.xcprivacy` 隐私清单，声明不追踪、不收集数据、不使用需要声明原因的 API；
- 设置 `ITSAppUsesNonExemptEncryption = NO`，应用不使用非豁免加密；
- `AppStore/上架资料.md` 已包含名称、副标题、宣传文本、完整描述、关键词、分类、年龄分级、隐私问卷、审核备注与提交清单；
- `docs/` 已包含可放到 GitHub Pages 的隐私政策、技术支持与应用主页；
- `AppStore/screenshots/1290x2796/` 已包含 6.7 英寸 App Store 截图；
- `.github/workflows/build-appstore-ipa.yml` 已准备签名 App Store IPA 并可选择直接上传 App Store Connect 的工作流。

要真正提交 App Store，你本人必须完成 Apple Developer Program 付费会员注册与身份验证，并在 App Store Connect 创建 App 记录、接受相关协议、确认税务/协议信息。该步骤涉及付款和身份资料，必须由账号本人操作。

成为付费开发者后，在 GitHub 仓库 Secrets 中配置以下值，即可运行 `Build and upload signed App Store IPA`：

- `APPLE_TEAM_ID`
- `APPLE_CERT_P12_BASE64`
- `APPLE_CERT_PASSWORD`
- `APPLE_PROFILE_BASE64`
- `APP_STORE_CONNECT_API_KEY_BASE64`
- `APP_STORE_CONNECT_KEY_ID`
- `APP_STORE_CONNECT_ISSUER_ID`

这些值由你在 Apple Developer 后台创建并只保存在 GitHub 加密 Secrets 中，不要发到聊天里。证书、描述文件和 API Key 准备好后，我可以继续帮你运行并检查上传日志。

## 已完成的验证

- 390×844 CSS 像素、2× 设备像素比（模拟 iPhone 屏幕）截图检查：首页、训练场、测评页与各游戏均无横向溢出。
- 浏览器自测：40 个图形矩阵、50 个旋转题、16 张寻路地图生成逻辑全部通过。
- 在 Chrome 移动设备仿真中自动完成全部 10 个训练项目与完整 9 项测评，生成 IQ 报告并正确写入本地档案。
- Xcode 工程结构、共享 Scheme、资源文件、AppIcon 图标集和 plist 已做静态校验。

**未在此环境完成的验证：** 由于没有 macOS 与 Xcode，未实际运行 `xcodebuild`，也未生成签名 IPA。首次在 Mac 上打开工程时，如 Xcode 提示签名或系统版本问题，请把具体报错发回来，我可以据此继续修改工程配置。

**GitHub Actions 说明：** 当前环境可以借助 GitHub API 镜像搜索并读取公开仓库，但没有可用的 GitHub 登录账号，因此无法把源码推到远程仓库或替你触发 Actions。`.github/workflows/build-unsigned-ipa.yml` 已按公开 Xcode 工程的构建命令准备并做了 YAML/路径检查，首次在 GitHub 上运行时如遇 Xcode 新版本兼容问题，请把 Actions 日志中的报错发回来继续修正。
