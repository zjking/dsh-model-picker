# dsh-model-picker（@local/dsh-model-picker）

替换 DSH Web GUI 输入框右下角的模型选择窗口：服务方与模型两级导航、常驻搜索，选中模型后用滑动条调整思考强度，点击空白处确认；内置 6 套滑动条配色方案，可在设置页切换。

**模型选择窗口**（草稿式选择：点模型出勾选框，滑动条调思考强度，点击空白处确认）

![模型选择窗口](docs/screenshot-menu.png)

**设置页 · 配色方案**（内置 6 套滑动条渐变）

![设置页配色方案](docs/screenshot-settings.png)

## 效果

| 原内置版 | 本插件 |
| --- | --- |
| 两级钻取：先选模型 → 子菜单选推理等级 | 一级=服务方（Provider）列表；点进后服务方置顶、下方列出所属模型 |
| 推理等级是一排小 chips（默认 / Off / Low / Medium / High） | 底部渐变滑动条：左→右从低到高（关 / 低 / 中 / 高），绿→蓝渐变填充；无合成"默认"档，最左即最低真实档位 |
| 点模型立即生效并关窗，来不及调思考强度 | 点模型只进入**草稿**（选中框 + 底部滑动条），调完思考强度后点击空白处才确认生效 |
| 每次打开都闪"正在刷新模型列表" | 目录缓存后打开不再出现加载条 |

界面元素：

- 一级：provider 行（名称 + "当前"标记 + 模型数徽章 + ›）、目录加载失败警告行
- 二级：置顶返回行（‹ provider 名 + 模型数）、模型行（名称 + 徽章 + 当前推理等级 + 当前项 ✓/pending spinner）
- 草稿行：点选模型后蓝底 + 勾选框 + 提示"已选择 X（provider） · 调整思考强度后点击空白处确认"
- 底部："思考强度" 滑动条（绿 #16a34a → 蓝 #2563eb 渐变填充至滑块位置，右侧浅灰，白色圆形滑块），仅作用于草稿或当前模型；无思考强度档位的模型自动隐藏滑动条

![一级：服务方列表](../.verify/lvl1-providers.png)
![二级：模型列表 + 滑动条](../.verify/lvl2-final.png)

## 交互

- 点击输入框右下角模型按钮 → **直接进入当前会话 Provider 的模型列表**（顶部 ‹ 返回行 + 搜索"搜索模型…"自动聚焦）；点 ‹ 返回行（或 `Esc`）才回到**一级服务方列表**，换模型不用再过一遍 Provider
- 点击服务方（或 `Enter`）→ 进入**二级**：该服务方置顶（点 ‹ 或 `Esc` 返回一级），下方列出其全部模型
- 打字即过滤（一级过滤服务方、二级过滤模型；子序列 + 包含匹配）
- `↑` / `↓` 移动高亮（回绕），`Enter` 选中（一级进服务方、二级进草稿），`Esc` 先清草稿、再二级返回一级、再关闭菜单
- 点击模型行 → 进入**草稿**：行变蓝底 + 勾选框，菜单不关闭；此时触发按钮与当前会话模型都还没变
- 草稿状态下拖动底部"思考强度"滑动条（关 / 低 / 中 / 高，左→右从低到高）只改草稿；无草稿时拖动会对当前模型建草稿
- **点击菜单外空白处（或 `Tab`）→ 提交草稿**：真正下发模型切换 + 思考强度，菜单关闭；草稿与当前一致时不发请求直接关闭；选择失败在菜单底部显示错误条且菜单保持
- 触发按钮实时显示 `模型名 · 等级`；深浅色主题自适应（`Canvas`/`CanvasText` + `color-mix`），移动端不自动抢焦点

## 设置页（配色方案）

- 设置对话框（头像 → 设置）左侧导航新增 **「模型选择窗口」** 页签：内置 6 套思考强度滑动条渐变方案 —— 极光（绿→蓝，默认）、日落（橙→粉）、紫罗兰、冰蓝、熔岩、青柠，每项带渐变色条预览 + 选中标记
- 点选即生效（当前打开的菜单实时变色）并写入 `localStorage`（key `cmp.theme`），刷新后保持；`Esc` 关闭设置页照常

## 文件结构

```
dsh-model-picker/
├── package.json        # dsh.client 声明 platform/immediately/inject + exports
├── index.js            # Host 侧 stub（必须，"." 主导出）
├── client.js           # 全部 UI：自包含 React 组件 + 内联样式（无构建链）
├── cordis.patch.yml    # - insert: 注册插件行
├── icon.svg            # 插件图标
└── docs/DETAIL.md      # 插件详情页
```

## 安装 / 更新 / 卸载

```
安装: plugin_manager install_bundle target="Y:\AI_Project\DSH-Plugin\dsh-model-picker"
更新: 先 remove_bundle "@local/dsh-model-picker" 再 install_bundle，然后刷新 GUI 页面
卸载: plugin_manager remove_bundle target="@local/dsh-model-picker"
```

安装后刷新 Web GUI（`http://127.0.0.1:51687`）即生效；桌面 App 内嵌页同样生效。

## 工作原理

- 不改 DSH 源码，不禁用内置插件：通过 slots 运行时的 shadow 语义，在运行时向 `conversation.input.model` 这个 single slot 注册第二个 entry —— 动态注册的 entry 自动获得比 shipped UI 更低的 shadow priority，从而**替换渲染**；本插件崩溃时 slot 自动回退（abdicate）到内置版本，不会白屏。
- 目录数据、选择调用全部复用内置 `ModelDirectoryResolver`（`directoryFor(sessionId).store` + `directory.select(ModelSelection)`），行为与内置版完全一致（`sameRoute` 保留当前 effort，否则用 provider 默认）。
- `/model` 命令面板保持内置版不变（命令面板场景仍可用）。

## 已验证（agent 浏览器实测）

- [x] 一级服务方列表：4 个 provider 行 + 模型数徽章 + "当前"标记 + › 指示
- [x] 点击服务方进二级：置顶返回行（‹ ecloud-cjj 10）+ 该 provider 全部 10 个模型
- [x] 目录缓存后重新打开菜单：无"正在刷新模型列表"加载条（仅首次冷加载显示）
- [x] 打开菜单默认直达当前 Provider 的模型列表（‹ ecloud-cjj 10 返回行 + "搜索模型…"聚焦）；点返回行回到一级 provider 列表
- [x] 二级点模型行 → 草稿：蓝底 + 勾选框 + 提示"已选择 X（provider） · 调整思考强度后点击空白处确认"，菜单不关、trigger 不变
- [x] 草稿下滑动条：关 → 高 实时更新头部档位名；触发按钮保持旧值（未提交）
- [x] 点击空白处 → 提交：trigger 变 "GLM-5.3-Flash· High"、菜单关闭、无错误
- [x] 无档位模型（hq-ecloud 部分）点选草稿时滑动条自动隐藏，只显示确认提示
- [x] `Esc` 清草稿不关菜单；再次 `Esc` 返回一级
- [x] 搜索框打开即聚焦；一级 placeholder "搜索服务方…"、二级 "搜索模型…"
- [x] 测试后已把会话模型与推理等级恢复为 ecloud-cjj / GLM-5.3-Flash / 关
