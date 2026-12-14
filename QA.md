# QA · 验收记录

环境：macOS，Google Chrome 158（headless），Playwright 1.66，axe-core 4.14.1，Node 24.20。预览服务器为 <http://127.0.0.1:4173>。

## 通过的项目

- **布局**：1440 / 1280 / 1024 / 900 / 768 / 600 / 480 / 390 / 360 / 320 px 十个宽度均无横向溢出，无标题溢出。1440 px 下页面高度约 9,784 px，390 px 下约 11,122 px。
- **六站地图**：初始化、四个选择路径（站名、图钉、前后按钮、←/→ 键）、循环换站、图注/坐标/图片替换、aria-pressed 与 aria-label 同步全部通过。
- **移动端地图**：点击“萨莱诺”后地图滚动到最右（scrollLeft 532 = max），点击“波西塔诺”后回到 100；站名按钮为 3×2 网格。
- **行李清单**：勾选、计数、进度条、localStorage 存取、刷新后保持、清空重装全部通过。
- **明信片**：四张风景切换、实时文字与字数、Canvas 重绘、下载 1200 × 1500 PNG（约 3 MB）、状态提示全部通过。导出的 PNG 与画面已人工核对。
- **3D 柠檬**：WebGL 初始化成功，鼠标拖动与方向键操作后画面改变；双击回正/Home 回正逻辑已实现，初始化时自动旋转。非 WebGL 时显示 2D SVG 柠檬（JavaScript 关闭时同样可见）。
- **翡翠洞水光**：WebGL 初始化成功，前后两帧哈希不同（动画运行）；指针位置会改变光源重心。
- **移动菜单**：打开后首个链接获得焦点，Tab 可循环回到菜单按钮，Escape 关闭并恢复焦点；点击“行前手帖”后菜单关闭，目标标题停在 64 px 顶栏下方 74 px 处。
- **动效偏好**：prefers-reduced-motion 下 23 个 data-reveal 全部直接可见；入场动画名称为 none；700 ms 内柠檬帧保持一致（停止自动旋转）。
- **无 JavaScript**：hero 文案可见，2D 柠檬 fallback 可见，noscript 提示显示。
- **自动无障碍**：axe-core WCAG 2 A/AA tags 运行结果 0 violations。72 个 color-contrast 为 incomplete（文字位于照片或渐变上，自动工具无法判断背景），已对主要文字区域做遮罩和颜色的目视复核。
- **语义引用**：无重复 id，aria-labelledby / aria-describedby / aria-controls 全部有目标，图片 alt、表单 label、站内锚点全部存在，h1 仅 1 个。
- **运行时**：桌面/移动加载无 console error、无 page error、无失败资源请求。所有页面资源均为本地相对路径。

## 截图索引

- <code>preview/desktop-hero.png</code>：1440 × 900 首屏。
- <code>preview/desktop-full.jpg</code>：1440 px 全页。
- <code>preview/desktop/</code>：从路线到 footer 的 14 个桌面截屏。
- <code>preview/mobile-hero.png</code>、<code>preview/mobile-menu.png</code>：390 × 844 @2x 首屏与菜单。
- <code>preview/mobile-full.jpg</code>、<code>preview/mobile/</code>：390 px 全页及 14 个移动截屏。
- <code>preview/postcard-default.png</code>：1200 × 1500 明信片样张。
- <code>preview/desktop-contact.jpg</code>、<code>preview/mobile-contact.jpg</code>：总览拼图。
- <code>preview/interactions/</code>：切换站点、明信片编辑后、拖动柠檬、水光指针等交互证据。

## 重新运行

先把本地服务器开在 4173 端口：

~~~bash
python3 -m http.server 4173
~~~

然后依次可运行：

~~~bash
node scripts/final-capture.mjs        # 重新生成 preview/ 全部截图
node scripts/interaction-check.mjs    # 交互 & 导出
node scripts/mobile-interaction.mjs   # 移动端地图与菜单
node scripts/responsive-check.mjs     # 十档宽度
node scripts/axe-check.mjs            # WCAG axe
node scripts/edge-check.mjs           # reduced-motion / 菜单链接
node scripts/nojs-check.mjs           # 无 JS 首屏
node scripts/sanity-check.mjs          # 重复 id、ARIA 引用、alt、锚点
node scripts/live-check.mjs            # 线上 GitHub Pages 验证
~~~

脚本里的 Chrome 路径是当前 macOS 环境的 Chrome.app 路径；换机器时改 <code>CHROME</code> / <code>executablePath</code> 即可。

## GitHub Pages 发布

- 仓库：<https://github.com/SylviaBio/costa-limone>
- 在线地址：<https://sylviabio.github.io/costa-limone/>
- 发布来源：main 分支根目录，legacy Pages build（无 Jekyll，靠 .nojekyll 保留全部静态文件）。
- 发布后已用 curl 验证 HTML、字体、hero 图与 app.js 返回 200；用 Playwright 打开线上页确认标题、字体、WebGL 柠檬、无 console error。
- 再次线上验证可运行 `node scripts/live-check.mjs`。
