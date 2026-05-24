import os
from fastapi import FastAPI
from fastapi.responses import HTMLResponse
import gradio as gr
from modules import script_callbacks

# 智能兼容定位法：无论用户怎么放置该文件，都能100%精准定位到 root 目录下的 editor.html
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
POSSIBLE_PATHS = [
    os.path.join(SCRIPT_DIR, "editor.html"),
    os.path.join(os.path.dirname(SCRIPT_DIR), "editor.html"),
    os.path.abspath(os.path.join(SCRIPT_DIR, "..", "editor.html"))
]

def get_html_content():
    for path in POSSIBLE_PATHS:
        if os.path.exists(path):
            with open(path, "r", encoding="utf-8") as f:
                return f.read(), None
    return None, f"❌ 未找到 editor.html 文件！已尝试检测路径: {[os.path.abspath(p) for p in POSSIBLE_PATHS]}"

# 1. 托管内嵌网页的 FastAPI 路由
def on_app_started(demo: gr.Blocks, app: FastAPI):
    @app.get("/prompt_editor_api")
    def get_editor():
        content, error = get_html_content()
        if content:
            return HTMLResponse(content=content, status_code=200)
        return HTMLResponse(content=error, status_code=404)

# 2. 生成 WebUI 顶部的标签页
def on_ui_tabs():
    with gr.Blocks() as demo:
        with gr.Row():
            gr.Button("🖥️ 点击在新窗口打开提示词助手（双屏幕推荐，拖走即可）", variant="primary").click(
                fn=None, _js="() => { window.open('/prompt_editor_api', '_blank'); }"
            )
        gr.HTML('<iframe src="/prompt_editor_api" style="width:100%; height:85vh; border:none;"></iframe>')
    return [(demo, "✨ AI 提示词助手", "ai_prompt_editor_tab")]

script_callbacks.on_app_started(on_app_started)
script_callbacks.on_ui_tabs(on_ui_tabs)
