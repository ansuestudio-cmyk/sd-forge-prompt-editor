(function() {
    const channel = new BroadcastChannel('prompt_editor_sync');
    let debounceTimer = null;

    // 1. 抓取当前 WebUI 输入框里的文本
    function getActiveTabPrompts() {
        let activeTab = 'txt2img';
        const img2imgTab = document.getElementById('tab_img2img');
        if (img2imgTab && img2imgTab.style.display !== 'none') {
            activeTab = 'img2img';
        }
        const posTextArea = document.querySelector(`#${activeTab}_prompt textarea`);
        const negTextArea = document.querySelector(`#${activeTab}_neg_prompt textarea`);
        return {
            positive: posTextArea ? posTextArea.value : "",
            negative: negTextArea ? negTextArea.value : ""
        };
    }

    // 2. 广播信号给分屏
    function syncToChannel() {
        const prompts = getActiveTabPrompts();
        channel.postMessage({
            type: 'init_prompt',
            positive: prompts.positive,
            negative: prompts.negative
        });
    }

    // 3. 实时监听用户手打输入
    function listenToWebUIInputs() {
        const ids = ['txt2img_prompt', 'txt2img_neg_prompt', 'img2img_prompt', 'img2img_neg_prompt'];
        ids.forEach(id => {
            const container = document.getElementById(id);
            if (!container) return;
            const textarea = container.querySelector('textarea');
            if (!textarea) return;
            
            textarea.addEventListener('input', () => {
                // 【🎯 核心解 BUG 锁：焦点拦截】
                // 只有当用户的鼠标光标真正点在 WebUI 输入框里打字时，才允许同步给分屏。
                // 如果是分屏把排好序的词传过来自动填入的，此时主屏框没有焦点，直接拦截，绝不反弹！
                if (document.activeElement !== textarea) {
                    return;
                }
                
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(syncToChannel, 300); 
            });
        });
    }

    // 循环确保组件加载完毕后绑定监听
    const initTimer = setInterval(() => {
        const checkEl = document.querySelector('#txt2img_prompt textarea');
        if (checkEl) {
            listenToWebUIInputs();
            clearInterval(initTimer);
        }
    }, 1000);

    // 4. 接收来自大屏幕提示词助手的指令
    channel.onmessage = function(event) {
        if (!event.data) return;
        
        if (event.data.type === 'request_init') {
            syncToChannel();
        }
        
        if (event.data.type === 'prompt_update') {
            let activeTab = 'txt2img';
            const img2imgTab = document.getElementById('tab_img2img');
            if (img2imgTab && img2imgTab.style.display !== 'none') {
                activeTab = 'img2img';
            }
            const posTextArea = document.querySelector(`#${activeTab}_prompt textarea`);
            const negTextArea = document.querySelector(`#${activeTab}_neg_prompt textarea`);

            // 只有文字不一样时才写入，避免无意义的刷新
            if (posTextArea && event.data.positive !== undefined && posTextArea.value !== event.data.positive) {
                posTextArea.value = event.data.positive;
                posTextArea.dispatchEvent(new Event('input', { bubbles: true }));
            }
            if (negTextArea && event.data.negative !== undefined && negTextArea.value !== event.data.negative) {
                negTextArea.value = event.data.negative;
                negTextArea.dispatchEvent(new Event('input', { bubbles: true }));
            }
        }
    };

    // 联动：当视线切回 WebUI 窗口且未在打字时，做一次无感静默强制同步
    window.addEventListener('focus', () => {
        const activeEl = document.activeElement;
        if (activeEl && activeEl.tagName === 'TEXTAREA') return;
        setTimeout(syncToChannel, 200);
    });

    document.addEventListener('click', (e) => {
        if (e.target && e.target.textContent && e.target.textContent.includes('AI 提示词助手')) {
            setTimeout(syncToChannel, 100);
        }
    });
})();