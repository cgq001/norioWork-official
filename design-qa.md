# 三平台下载入口与自动识别验收

final result: passed

日期：2026-11-29

## 需求、范围与证据

用户提供三个稳定安装包地址，要求将首屏及底部的两个系统入口改为Windows x64、Mac Apple芯片ARM64和Mac Intel x64，所有「立即下载」自动匹配。来源为 `platform-downloads-reference-hero.png` 与 `platform-downloads-reference-footer.png`，本轮仅重排标注区域，不复制整个参考页面。

实际浏览器：`http://localhost:3000/`。桌面视口1280×720；`platform-downloads-hero.jpg` 和 `platform-downloads-footer.jpg`均为1280×720原生截图，无设备边框或密度缩放。手机390×844证据为 `platform-downloads-mobile-hero.jpg` 和 `platform-downloads-mobile-footer.jpg`。`platform-downloads-preview.jpg`将两处实际桌面区域原尺寸裁剪组合，已保留上下文，无模拟UI。

## 视觉检查与修正

- 延续蓝白背景、既有字体和54px页头。首屏三个紧凑双行入口、底部三张较大下载卡片；使用既有Font Awesome系统品牌图标，不新增图片。
- 当前设备对应的入口显示浅蓝边框，并有可读的匹配说明。各平台名称、架构、文件格式清晰，Mac附「关于本机」提示。
- 初稿底部Mac完整名称过长；浏览器截图检查后缩短为「Mac · Apple」「Mac · Intel」，副文案显示ARM64/x64与DMG。修正后逐一检查文本容器没有溢出。
- 字体与行高沿用同一系统层级；内边距和圆角保持现有风格；没有图标拉伸或未加载图片。
- 320、390、768、1024、1280px下无全页横向溢出，六个手动入口及文字容器均未水平越界。
- 功能介绍仍为静态卡片，没有恢复弹层；只新增平台匹配增强脚本。

## 交互与下载验证

- 首屏与底部各三个原生HTTPS安装包链接，无JavaScript仍可手动下载。三处「立即下载」通过同一模块匹配设备。
- 当前Windows浏览器中三处自动按钮实际href均为用户提供的Windows x64 EXE，并高亮Windows入口。
- 识别依据为系统信息、可用的UA Client Hints架构；Mac架构不明确时可读取本地明确GPU标识。不会将MacIntel或UA中的Intel Mac OS X直接当作Intel芯片证据。
- 若Mac架构仍无法确认，跳转本页手动版本选择，不猜测错误安装包；iPhone/iPad/Android/Linux也引导选择已有桌面安装包，不错配Windows。
- 架构提示最多等待500ms，提前点击会等待检测结果再导航；所有识别仅本地执行，不请求远端识别服务、不上传设备信息。
- 对三个安装包做HEAD请求，全部返回HTTP200，类型分别为Apple磁盘镜像/Windows可执行下载；未下载或执行安装包。
- 当前实际浏览器控制台无错误或警告。Mac分支通过模拟系统信息的自动化测试验证，未声称在实体Mac上实测。

## 检查

`npm test`共9项通过，覆盖Windows浏览器品牌、Mac ARM/x86 hints、Safari/Firefox回退、权限拒绝、检测超时、信息隐藏、移动设备/iPad/Linux，以及两处六个精确URL。`npm run check`、`npm run build`、`git diff --check`通过。

生产HTML正确加载带内容哈希的 `platform-downloads.js`；没有恢复独立下载页。公开资源和锚点检查通过。本地服务保留，未部署。

## 安装包地址

- Windows x64：`https://cnd.norio.top/norio-work/norioWork-windows-x64-setup.exe`
- Mac Apple芯片：`https://cnd.norio.top/norio-work/norioWork-macos-arm64.dmg`
- Mac Intel：`https://cnd.norio.top/norio-work/norioWork-macos-x64.dmg`

## 浏览器能力依据

- https://developer.mozilla.org/en-US/docs/Web/API/NavigatorUAData/getHighEntropyValues
- https://developer.mozilla.org/en-US/docs/Web/API/WEBGL_debug_renderer_info
- https://developer.chrome.com/docs/privacy-security/user-agent-client-hints

剩余限制：浏览器可以隐藏CPU/GPU信息，无法保证所有Mac浏览器均自动判断芯片。因此始终保留三种手动入口，不使用未经验证的猜测下载。

## 导航增补：norioOffice（2026-11-29）

首页旁新增norioOffice原生链接，target=_blank，rel=noopener noreferrer。实际点击后新增独立标签 `https://docs.norio.top/`（标题「编辑器文档 · Norio Office」），原首页未跳走；测试标签已关闭，首页预览保留。320px测量导航及页面无水平溢出。证据 `docs/design-evidence/noriooffice-nav-header.jpg`。`npm run check`、`npm run build`、`git diff --check`通过。final result保持passed。

## 页脚增高与联系作者（2026-11-29）

用户来源 `docs/design-evidence/footer-contact-user-markup.png`。将原46px单行页脚改为约179px双层页脚，品牌/产品说明与作者联系方式并列，版权和标语独立下层；手机改为纵排。复用实际品牌图标，没有新增素材。桌面主品牌19px、邮箱15px，延续蓝白背景与细边框。

实机1280×720截图 `footer-contact-desktop.jpg`、320×844截图 `footer-contact-mobile.jpg`已查看；手机页脚约294px，整页、页脚容器与邮箱均无横向溢出。邮箱href核验为 `mailto:norio-office@foxmail.com`，没有触发邮件客户端或发送邮件。`npm run check`、`npm run build`、`git diff --check`通过。final result保持passed。本地服务已启动并保留，未部署。
