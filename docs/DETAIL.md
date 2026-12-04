# dsh-model-picker

Claude 风格的模型选择窗口，替换 DeepSeek Harness 输入框右下角的模型选择座位（`conversation.input.model`）。

## 介绍

替换 DeepSeek Harness 输入框右下角的模型选择窗口：服务方与模型两级导航、常驻搜索，选中模型后用滑动条调整思考强度，点击空白处确认。内置 6 套滑动条配色方案，可在设置页切换。

## 特性

- **两级导航**：一级 = 服务方列表（搜索"服务方…"），二级 = 该服务方全部模型（搜索"模型…"）；打开窗口直达当前会话的 Provider，点 ‹ 返回行才回一级
- **草稿式选择**：点模型行只出现选中框（蓝底 + 勾选 + 提示行），触发按钮与会话模型不变；拖动"思考强度"滑动条（关/低/中/高）只改草稿；点击菜单外空白处（或 `Tab`）才下发 `directory.select`，草稿与当前一致时不发请求直接关闭
- **渐变思考强度条**：滑块按当前档位填充渐变进度，方案可在设置页切换
- **6 套配色方案**：设置对话框「模型选择窗口」页签内置 极光/日落/紫罗兰/冰蓝/熔岩/青柠 六套滑动条渐变，点选即生效，写入 localStorage 持久化
- **键盘全支持**：`↑`/`↓` 移动高亮（回绕）、`Enter` 选择、`Esc` 先清草稿→返回一级→关闭、`Tab` 确认草稿
- **零风险替换**：不改 DSH 源码、不禁用内置插件，经 slots 运行时 shadow 语义替换渲染；插件崩溃自动回退（abdicate）内置版本
- **加载体验**：仅首次无数据时显示加载条；目录加载失败在菜单内显示错误条 + 重新加载；选择失败内联提示且菜单保持
- **深浅色自适应**（`Canvas`/`CanvasText` + `color-mix`），移动端不自动抢焦点

## 实现

客户端插件，复用内置 `@deepseek-ai/dsh-client-ui-model-selection` 的 `ModelDirectoryResolver`（`ctx.modelDirectories`）与 `model` 词典；选择提交走同一 `directory.select`，与 `/model` 命令共享状态。设置页经 `settings.section` slot 注册，配色经 localStorage（key `cmp.theme`）与主题 store 全局共享。

## 配置方案一览

| id | 名称 | 渐变 |
| --- | --- | --- |
| aurora | 极光（默认） | #16a34a → #0ea5e9 → #2563eb |
| sunset | 日落 | #f97316 → #f43f5e → #ec4899 |
| violet | 紫罗兰 | #8b5cf6 → #a855f7 → #6366f1 |
| ice | 冰蓝 | #22d3ee → #38bdf8 → #3b82f6 |
| lava | 熔岩 | #ef4444 → #f97316 → #fb923c |
| matcha | 青柠 | #84cc16 → #2dd4bf → #06b6d4 |
