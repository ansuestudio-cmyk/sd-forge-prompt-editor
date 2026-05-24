import os
from fastapi import FastAPI
from fastapi.responses import HTMLResponse
import gradio as gr
from modules import script_callbacks

# 自动获取当前插件的根目录
EXTENSION_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML_PATH = os.path.join(EXTENSION_DIR, "editor.html")

# 1. 托管你的 editor.html 网页接口
def on_app_started(demo: gr.Blocks, app: FastAPI):
    @app.get("/prompt_editor_api")
    def get_editor():
        if os.path.exists(HTML_PATH):
            with open(HTML_PATH, "r", encoding="utf-8") as f:
                return HTMLResponse(content=f.read(), status_code=200)
        return HTMLResponse(content="❌ 未找到 editor.html 文件！", status_code=404)

# 2. 在 WebUI 顶端生成标签页，并增加“新窗口打开”按钮
def on_ui_tabs():
    with gr.Blocks() as demo:
        with gr.Row():
            # 这是一个神奇的按钮，点击直接触发浏览器弹出独立新窗口
            gr.Button("🖥️ 点击在新窗口打开提示词助手（双屏幕推荐，拖走即可）", variant="primary").click(
                fn=None, _js="() => { window.open('/prompt_editor_api', '_blank'); }"
            )
        gr.HTML('<iframe src="/prompt_editor_api" style="width:100%; height:80vh; border:none;"></iframe>')
    return [(demo, "✨ AI 提示词助手", "ai_prompt_editor_tab")]

# 注册后台回调
script_callbacks.on_app_started(on_app_started)
script_callbacks.on_ui_tabs(on_ui_tabs)
