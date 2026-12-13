# Traffic-killer

多线程流量消耗 / 流量杀手，支持 **Cloudflare Workers** 与 **Cloudflare Pages** 独立部署，并内置 **PWA**、**防息屏** 与 **OLED 烧屏保护**。

- 基于 [uu6/llxhq](https://github.com/uu6/llxhq) 修改，用于测试流量设备与套餐的稳定性。
- `dist/`：定制改版界面，也是本仓库的部署目录。
- `origin/`：原版界面。
- `app/`：APP 定制界面。

## 本次增强

- 同一份 `dist/` 静态站点，可分别部署到 Cloudflare Workers 或 Cloudflare Pages，互不依赖；两个平台都支持在 Cloudflare 网页中连接 Git 仓库自动部署。
- PWA：支持安装到桌面 / 主屏幕，应用外壳可离线打开。
- 防息屏开关：使用 Screen Wake Lock 保持屏幕常亮。
- OLED 烧屏保护：开启防息屏后，界面每 30 秒做 2–7px 像素偏移，并叠加 180 秒周期的缓慢亮度呼吸，减少静态像素长期固定。
- 已完整解析并验证闲云博客 (lolicp) 页面公开的测速资源：新增 145 个可用地址，按“国内 / 国外”两个下拉框及厂商分组，共 186 个选项。
- 全新现代视觉主题：渐变背景、玻璃拟态导航、圆角卡片、渐变按钮与 Hero 区域。
- 显示主题默认跟随系统，可在测试设置中切换为浅色 / 深色，右上角日/月按钮也可快速切换并保持同步。
- 出口地址改为显示国内 / 国外 IPv4 与 IPv6，共四项出口 IP，并保留百度与 Cloudflare 连通性。
- 修复原版地址校验对 `@`、`~` 等合法 URL 字符的误判。

## 目录结构

```
.
├── dist/                     # 部署目录（Cloudflare Pages / Workers 共用）
│   ├── index.html
│   ├── manifest.json         # PWA Manifest
│   ├── sw.js                 # PWA Service Worker
│   ├── _headers              # Cloudflare Pages 响应头/缓存配置
│   ├── icons/                # PWA 图标
│   ├── images/               # favicon 与 logo
│   ├── js/keep-awake.js      # 防息屏 + OLED 烧屏保护
│   ├── res/features.css      # 新增功能样式
│   └── res/modern.css        # 现代视觉主题
├── worker/index.js           # Cloudflare Workers 入口
├── wrangler.toml             # Cloudflare Workers 配置
├── package.json              # 部署 / 预览脚本
└── .github/workflows/        # 两个平台各自的手动部署 Action
```

## 本地预览

```bash
npm install
npm run serve
```

打开 `http://localhost:8080`。Service Worker 在 HTTPS 或 `localhost` 下生效。

## 部署到 Cloudflare Pages

### 方式一：命令行

```bash
npm install
npx wrangler login
npm run pages:create     # 首次部署时创建项目，已存在可跳过
npm run deploy:pages     # 等价于 wrangler pages deploy dist --project-name=traffic-killer
```

如果项目名不同：

```bash
npx wrangler pages deploy dist --project-name=你的项目名
```

### 方式二：Cloudflare 网页连接 Git（推荐）

1. 将本仓库推送到 GitHub / GitLab。
2. 登录 Cloudflare Dashboard，进入 **Workers & Pages → Create → Pages → Connect to Git**。
3. 选择本仓库，Root directory 保持 `/`。
4. Framework preset 选择 **None**；**Build command 留空**；**Build output directory 填 `dist`**。
5. 点击 **Save and Deploy**。之后每次 push 都会自动部署。
6. 使用 Cloudflare 提供的 `*.pages.dev` 域名或自定义域名访问；PWA 需要 HTTPS，Cloudflare 默认满足。

`dist/` 已是可直接部署的静态站点，无需构建。`dist/_headers` 会自动为 `/sw.js`、`/manifest.json` 设置 `no-cache`，并为静态资源设置缓存。

### 方式三：GitHub Actions

在仓库 Secrets 中配置：

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

可选 Variable：`CLOUDFLARE_PAGES_PROJECT`（默认 `traffic-killer`）。然后在 Actions 中手动运行 **Deploy to Cloudflare Pages**。

## 部署到 Cloudflare Workers

### 方式一：命令行

```bash
npm install
npx wrangler login
npm run deploy:worker    # 等价于 wrangler deploy
```

`wrangler.toml` 已配置：

- `main = "worker/index.js"`
- `assets.directory = "./dist"`
- `assets.binding = "ASSETS"`
- `run_worker_first = ["/sw.js", "/manifest.json"]`

Worker 负责返回静态资源，并为 Service Worker 与 Manifest 追加 `no-cache`。

### 方式二：Cloudflare 网页连接 Git（Workers Builds）

1. 将本仓库推送到 GitHub / GitLab。
2. 登录 Cloudflare Dashboard，进入 **Workers & Pages → Create → Workers → Connect to Git**。
3. 选择本仓库；**Build command 留空**（Cloudflare 会自动安装依赖）；**Deploy command** 使用 `npx wrangler deploy`。
4. Cloudflare 会读取根目录的 `wrangler.toml`，自动把 `dist/` 作为静态资源上传，无需额外构建。
5. 如果 Worker 名称冲突，先修改 `wrangler.toml` 中的 `name`。
6. 保存后每次 push 都会自动部署，可使用 `*.workers.dev` 域名或自定义域名。

根目录 `wrangler.toml` 同时适用于命令行和 Workers Builds；Pages 的网页连接不会使用其中的 Worker 入口。

### 方式三：GitHub Actions

同样配置 `CLOUDFLARE_API_TOKEN` 与 `CLOUDFLARE_ACCOUNT_ID`，手动运行 **Deploy to Cloudflare Workers**。

### 两个平台如何分开

- Pages：只使用 `dist/` 与 `dist/_headers`，不会读取 `wrangler.toml` 的 Worker 入口。
- Workers：使用 `wrangler.toml` + `worker/index.js` + `dist/`。
- 可以只部署其中一个平台，也可以两个同时部署同一份站点。

## PWA 使用说明

- 必须通过 HTTPS 访问（`localhost` 除外）才能注册 Service Worker。
- 手机浏览器菜单选择“安装应用 / 添加到主屏幕”；桌面 Chrome / Edge 地址栏会出现安装按钮。
- Service Worker 只缓存本站应用外壳，**不会拦截跨域测速请求**，不影响流量消耗与统计。
- 修改前端文件后，发布时请修改 `dist/sw.js` 中的 `CACHE_VERSION`（例如 `v1` → `v2`），以刷新缓存。

## 防息屏与 OLED 烧屏保护

- 开关位于“测试设置”中，状态会保存在 `localStorage`。
- 开启后通过 `navigator.wakeLock.request('screen')` 保持屏幕常亮。
- 页面切到后台会自动释放 Wake Lock，回到前台自动重新申请。
- 部分浏览器要求用户交互后才能申请 Wake Lock；若状态提示“点击页面后启用”，点击页面任意位置即可。
- OLED 保护：
  - 每 30 秒对页头、正文、页脚做一次 2–7px 像素偏移；
  - 叠加 180 秒周期的缓慢亮度呼吸遮罩；
  - 系统开启“减少动态效果”时，关闭呼吸动画，仅保留轻微静态遮罩与像素偏移。
- 防息屏与“保持后台运行”（音频保活）是两项独立功能，可同时开启。

## 测试地址与 CORS

浏览器 `fetch` 要求测试地址返回 `Access-Control-Allow-Origin`。测试设置中现在有两个下拉框：

- **国内测速地址**：百度、腾讯、阿里、拼多多、京东、字节、哔哩哔哩、爱奇艺、网易、搜狐、新浪、央视、AcFun、斗鱼、移动/咪咕、联通、电信、华为、小米、vivo、OPPO、知乎、七牛等分组。
- **国外测速地址**：GitHub、Apple、Google / YouTube、Cloudflare、Cachefly 等分组。
- **自定义下载链接**：可填写自己的地址，会自动清空两个下拉框。

### 闲云博客 (lolicp) 资源导入

已解析 `https://lolicp.com/api/wasted_traffic_plus/` 页面公开的完整测速列表：

- 页面共 201 个选项，去重后 200 个唯一地址。
- 逐个用 `Origin` 请求验证，其中 **168 个返回 `Access-Control-Allow-Origin`**。
- 去除本站已有地址后，新增 **145 个**，并按国内/国外及厂商分组放入两个下拉框。
- 加上原有的推荐地址，页面共 **186 个选项**。

覆盖的主要厂商：

- 国内：百度、腾讯/微信、阿里/淘宝/支付宝/优酷、拼多多、京东、字节/抖音、哔哩哔哩、爱奇艺、网易、搜狐、新浪、央视、AcFun、斗鱼、中国移动/咪咕、中国联通、中国电信、华为、小米、vivo、OPPO、知乎、七牛云、清华教育网等。
- 国外：GitHub、Apple、Google Fonts、Cloudflare、Cachefly。

需要注意：

- Google 的图片、YouTube 缩略图、`apis.google.com` 等地址没有开放 CORS，浏览器无法读取，因此只保留了可用的 Google Fonts 两个地址。
- Vultr、Linode、X (Twitter)、香港快运等地址同样未返回 CORS 头，已排除。
- 这些地址来自第三方公开列表，可能随时间失效；如某个地址不可用，切换到同组的其他地址即可。
- 如需添加自定义地址，可先用浏览器开发者工具确认响应头包含 `Access-Control-Allow-Origin`。
- `https://lolicp.com/api/wasted_traffic_plus/` 本身是 HTML 页面，不开放跨域读取，因此未嵌入页面，只使用其公开的静态资源。

## 出口 IP

出口地址卡片参考 `https://use.wuxie.de/` 的实现，分别请求以下纯文本接口：

- 国内 IPv4：`https://v4.ipgg.cn`
- 国内 IPv6：`https://v6.ipgg.cn`
- 国外 IPv4：`https://v4.wuxie.de`
- 国外 IPv6：`https://v6.wuxie.de`

当前网络没有 IPv6 时，对应项会显示“无 IPv6”；接口不可用时显示“不可用”。页面重新回到前台时会自动刷新。

## 免责声明

本工具仅用于测试自己的网络、设备与流量套餐，请遵守运营商与网络服务商的使用条款。请勿用于攻击、滥用或任何违法用途。
