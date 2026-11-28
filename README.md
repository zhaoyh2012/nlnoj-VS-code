# NLNOJ VS Code 插件

这是一个基于 TypeScript 的 VS Code 扩展，可以将当前编辑器中的代码提交到 NLNOJ。

## 开发环境

- Node.js 18 或更高版本
- Visual Studio Code

## 安装和运行

```powershell
npm install
npm run compile
```

在 VS Code 中打开项目后按 `F5`，会启动 Extension Development Host。在新窗口中按 `Ctrl+Shift+P`：

1. 运行 **NLNOJ: Set Automation Token**，输入自动化令牌。令牌保存在 VS Code `SecretStorage` 中，不会写入项目文件。
2. 打开要提交的代码文件，运行 **NLNOJ: Submit Current File**。
3. 输入题目编号和评测机使用的语言标识（例如 `cpp` 或 `python`）。提交内容取自当前编辑器，包括尚未保存的改动。

提交使用 `https://nlnoj.top/otk/v1/submissions` 的 OTK Remote 协议。若站点尚未启用该协议，插件会显示服务端返回的错误。运行 **NLNOJ: Clear Automation Token** 可删除本机保存的令牌。

## 项目结构

- `src/extension.ts`：扩展入口、令牌管理和代码提交
- `package.json`：扩展清单、命令声明和 npm 脚本
- `tsconfig.json`：TypeScript 编译配置

扩展功能确定后，可以从 `src/extension.ts` 开始替换示例命令。
