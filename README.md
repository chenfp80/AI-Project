# 国德康养 · 养老机构 AI 智能体平台

[打开云端工作台（Qwen 3.8 27B）](https://guode-eldercare-ai.chenfp80.workers.dev/) · [GitHub Pages 演示版](https://chenfp80.github.io/AI-Project/)

克隆后先运行 `node build.js` 生成应用入口 `index.html`。

平台可通过本机运行的 Qwen3-4B-Instruct-2507 生成回复。直接用浏览器打开 `index.html` 会进入独立演示模式，支持官网问答模板和本地待办。

## 体验流程

1. 从运营总览打开「入住咨询助手」，选择「申请入住要走哪些流程？」查看带出处的回复。
2. 打开「照护交班助手」，选择一条交班示例。把草稿转为待办，在「任务管理」中查看、搜索并更新状态。
3. 在「机构知识库」中搜索床位、居家服务、适老环境等公开信息，打开原始页面核对。

待办保存在当前浏览器。对话保存在当前页面会话，刷新即清空。床位数是官网公开的设置规模，运营任务和会话趋势使用演示数据。

## 启动本地大模型

在已配置的原电脑，双击交付目录中的「启动大模型平台.cmd」。浏览器打开后，右上角会显示「本地大模型」，实际调用模型的回复会标注模型名称。关闭浏览器后可再打开同一地址，计算服务在本机后台运行。

如在另一台 Windows x64 电脑启动，先安装 Node.js 20 或更高版本，并在源码目录准备以下文件。

- 从 [Qwen3 模型文件](https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/blob/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf) 下载约 2.50 GB 的模型文件，保存为 `runtime/qwen3-4b-q4km.gguf`。文件的 SHA-256 是 `3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597`。
- 从 [llama.cpp b13171](https://github.com/ggml-org/llama.cpp/releases/tag/b13171) 下载 Windows x64 CPU 压缩包，完整解压到 `runtime/llama-cpu`，确保 `llama-server.exe` 位于该目录根部。平台使用 CPU 推理。

```powershell
node start-local.js
```

平台使用 `http://127.0.0.1:8895/`，模型使用本机回环端口 8896。对话生成在本机完成。工作人员仍需复核答复和草稿。

## 其他运行方式

运行需要 Node.js 20 或更高版本，无需安装依赖。默认只监听 `127.0.0.1`。

```powershell
node server.js
```

打开终端显示的地址 `http://127.0.0.1:8895`。配置可用的服务端环境变量 `OPENAI_API_KEY` 与 `GUODE_MODEL` 后重启服务，即可通过 [OpenAI Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create) 使用模型。模型服务出错时对话会显示本地演示结果。使用脱敏或虚构数据体验。管理身份、院区与任务均为单浏览器原型，正式接入需另行对接身份权限、业务数据库和经机构确认的工作流程。

## 文件

- `template.html`、`style.css`、`app.js` 构成前端。
- `data.js` 包含官网资料、智能体定义和演示台账。
- `server.js` 提供本地模型和可选的 OpenAI 模型连接。
- `start-local.js` 启动本机模型与工作台。
- 执行 `node build.js` 可从源文件重新生成 `index.html`。

## 资料出处

- [机构官网首页](http://fz.smguode.com/)
- [品牌简介与入住流程](http://fz.smguode.com/index.php?c=category&id=17)
- [养老生活](http://fz.smguode.com/index.php?c=category&id=4)
- [适老环境](http://fz.smguode.com/index.php?c=category&id=18)




# GitHub Pages 公网演示

GitHub Pages 发布 main 分支中的 docs 目录。公网演示包含运营总览、机构知识库、四个助手的演示问答、草稿和本地待办。浏览器使用内置知识与模板生成演示结果。真实模型版使用此仓库的 Node.js 服务及 llama.cpp，可在本机启动。

更新代码后执行 `node build.js --pages`，将生成的 `docs/index.html` 随源文件一起提交。

## 云端版（Cloudflare Workers AI）

仓库的 `worker.mjs` 与 `wrangler.jsonc` 提供云端部署。Cloudflare Workers 同源托管网页和 `/api/chat`，通过 Workers AI 绑定调用真实的 Qwen 3.8 27B。应用无需连接本地电脑。任务记录继续保存在使用者的浏览器中。

```sh
npx wrangler@4.173.1 login
npx wrangler@4.173.1 deploy
```

部署时会运行 `node build.js --cloud`。访问部署输出的 HTTPS 地址，工作台顶栏应显示「云端大模型」。通过仓库连接的 Workers Builds 也可使用 `npx wrangler@4.173.1 deploy` 发布。请使用 Cloudflare 授权界面，密钥和令牌不写入源码。

云端接口按来源 IP 限频，达到额度或推理失败时，页面会提示并使用演示回复。GitHub Pages 的演示入口继续使用内置知识和模板。

- [Workers AI 模型说明](https://developers.cloudflare.com/workers-ai/models/qwen3.8-27b/)
- [Workers AI 用量和定价](https://developers.cloudflare.com/workers-ai/platform/pricing/)

