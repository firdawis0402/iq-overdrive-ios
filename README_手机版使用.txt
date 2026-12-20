智域 IQ Overdrive · iPhone 移动版
================================

这个文件夹包含适配 iPhone 屏幕的完整版本：

1.「web」文件夹是移动网页版，可离线运行，也可以部署到 HTTPS 静态托管后
   在 iPhone Safari 里“添加到主屏幕”，像 App 一样启动。

2. 在 iPhone 上立即体验：
   · 确保 iPhone 与电脑连接同一个 Wi-Fi；
   · 双击「start_iphone_server.cmd」；
   · 在 iPhone Safari 打开窗口里显示的 http://192.168.x.x:8765；
   · 点分享按钮，选择“添加到主屏幕”。

3. 用 GitHub 云端生成无签名 IPA（不需要 Mac）：
   本项目已包含 .github/workflows/build-unsigned-ipa.yml。
   把整个文件夹内容上传到你的 GitHub 仓库，打开 Actions，运行
   「Build unsigned iPhone IPA」，完成后在 Artifacts 或 Releases 下载
   IQOverdrive-unsigned.ipa。随后用 Sideloadly 或 AltStore 配合自己的
   Apple ID 重签并安装。详情和候选 GitHub 项目见「README_iOS构建.md」。

4. 在 Mac 上生成已签名 IPA：
   把「ios」文件夹复制到装有 Xcode 的 Mac 上，填写 Apple Team ID 并归档导出。
   当前 Windows 环境没有 macOS、Xcode、iOS SDK 和 Apple 签名证书，因此没有
   在这里直接附上伪造或来源不明的 .ipa 文件。

5. 游戏内容与桌面版一致：
   · 极限测评：9 个维度，限时计分，生成 IQ 估值和训练建议；
   · 训练场：10 个独立项目，包含逐题解析、计时和最佳成绩；
   · 成绩只保存在当前设备本地，不会上传网络。

运行环境：
· 移动网页版：iPhone iOS 16 / Safari 16+（推荐，完全支持离线 PWA）
· IPA 工程：iOS 16+，Xcode 15+，Apple ID 签名
