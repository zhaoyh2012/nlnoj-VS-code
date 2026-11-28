"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const https = require("node:https");
const vscode = require("vscode");
const TOKEN_SECRET_KEY = "nlnoj.automationToken";
const SUBMISSIONS_URL = "https://nlnoj.top/otk/v1/submissions";
function activate(context) {
    context.subscriptions.push(vscode.commands.registerCommand("nlnoj-vscode.hello", () => {
        void vscode.window.showInformationMessage("NLNOJ extension is ready.");
    }), vscode.commands.registerCommand("nlnoj-vscode.setToken", () => setAutomationToken(context)), vscode.commands.registerCommand("nlnoj-vscode.clearToken", () => clearAutomationToken(context)), vscode.commands.registerCommand("nlnoj-vscode.submitCurrentFile", () => submitCurrentFile(context)));
}
function deactivate() { }
async function setAutomationToken(context) {
    const token = await vscode.window.showInputBox({
        title: "NLNOJ Automation Token",
        prompt: "输入自动化令牌。令牌仅保存在 VS Code 安全存储中。",
        password: true,
        ignoreFocusOut: true,
    });
    if (token === undefined) {
        return;
    }
    if (!token.trim()) {
        void vscode.window.showErrorMessage("自动化令牌不能为空。");
        return;
    }
    await context.secrets.store(TOKEN_SECRET_KEY, token.trim());
    void vscode.window.showInformationMessage("NLNOJ 自动化令牌已安全保存。");
}
async function clearAutomationToken(context) {
    const confirmation = await vscode.window.showWarningMessage("确定要删除已保存的 NLNOJ 自动化令牌吗？", { modal: true }, "删除令牌");
    if (confirmation === "删除令牌") {
        await context.secrets.delete(TOKEN_SECRET_KEY);
        void vscode.window.showInformationMessage("已删除 NLNOJ 自动化令牌。");
    }
}
async function submitCurrentFile(context) {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
        void vscode.window.showErrorMessage("请先打开要提交的代码文件。");
        return;
    }
    const token = await context.secrets.get(TOKEN_SECRET_KEY);
    if (!token) {
        void vscode.window.showErrorMessage("尚未配置 NLNOJ 自动化令牌。请先运行「NLNOJ: Set Automation Token」。");
        return;
    }
    const problem = await vscode.window.showInputBox({
        title: "提交到 NLNOJ",
        prompt: "输入题目编号",
        placeHolder: "例如 P1007",
        ignoreFocusOut: true,
    });
    if (problem === undefined) {
        return;
    }
    if (!problem.trim()) {
        void vscode.window.showErrorMessage("题目编号不能为空。");
        return;
    }
    const language = await vscode.window.showInputBox({
        title: "提交到 NLNOJ",
        prompt: "输入 NLNOJ 使用的语言标识",
        placeHolder: "例如 cpp、python",
        value: getDefaultLanguage(editor.document.languageId),
        ignoreFocusOut: true,
    });
    if (language === undefined) {
        return;
    }
    if (!language.trim()) {
        void vscode.window.showErrorMessage("语言标识不能为空。");
        return;
    }
    try {
        const submission = await postSubmission(token, problem.trim(), language.trim(), editor.document.getText());
        void vscode.window.showInformationMessage(`已提交到 NLNOJ，提交编号：${submission.id}，链接为 https://nlnoj.top/submissions/${submission.id}`);
    }
    catch (error) {
        const message = error instanceof Error ? error.message : "发生了未知错误。";
        void vscode.window.showErrorMessage(`提交失败：${message}`);
    }
}
function getDefaultLanguage(languageId) {
    const languageIds = {
        c: "c",
        cpp: "cpp",
        go: "go",
        java: "java",
        javascript: "javascript",
        python: "python",
        rust: "rust",
        typescript: "typescript",
    };
    return languageIds[languageId] ?? languageId;
}
function postSubmission(token, problem, language, source) {
    const requestBody = JSON.stringify({ problem, language, source });
    return new Promise((resolve, reject) => {
        const request = https.request(SUBMISSIONS_URL, {
            method: "POST",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json; charset=utf-8",
                "Content-Length": Buffer.byteLength(requestBody),
            },
        }, (response) => {
            let responseBody = "";
            response.setEncoding("utf8");
            response.on("data", (chunk) => {
                responseBody += chunk;
            });
            response.on("end", () => {
                const statusCode = response.statusCode;
                if (statusCode === undefined) {
                    reject(new Error("NLNOJ 响应缺少 HTTP 状态码。"));
                    return;
                }
                let payload;
                try {
                    payload = JSON.parse(responseBody);
                }
                catch {
                    reject(new Error(`NLNOJ 返回了无效 JSON（HTTP ${statusCode}）。`));
                    return;
                }
                if (statusCode < 200 || statusCode >= 300) {
                    const apiError = getApiError(payload);
                    reject(new Error(apiError
                        ? `HTTP ${statusCode}：${apiError}`
                        : `NLNOJ 返回 HTTP ${statusCode}。`));
                    return;
                }
                if (!isRecord(payload) ||
                    (typeof payload.id !== "string" &&
                        typeof payload.id !== "number") ||
                    String(payload.id).length === 0) {
                    reject(new Error("NLNOJ 响应缺少有效的提交编号。"));
                    return;
                }
                resolve({ id: payload.id });
            });
        });
        request.setTimeout(30_000, () => {
            request.destroy(new Error("连接 NLNOJ 超时。"));
        });
        request.on("error", reject);
        request.end(requestBody);
    });
}
function isRecord(value) {
    return typeof value === "object" && value !== null;
}
function getApiError(payload) {
    if (isRecord(payload) &&
        typeof payload.error === "string" &&
        payload.error.trim()) {
        return payload.error;
    }
    return undefined;
}
//# sourceMappingURL=extension.js.map