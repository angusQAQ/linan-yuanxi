const $=id=>document.getElementById(id);
export function showLoading(message='正在點亮臨安',progress=0){document.body.dataset.loading='true';$('resource-loader').hidden=false;$('resource-phase').textContent=message;$('resource-progress').value=Math.max(0,Math.min(1,progress));$('resource-percent').textContent=Math.round(progress*100)+'％';$('resource-retry').hidden=true;}
export function hideLoading(){document.body.dataset.loading='false';$('resource-loader').hidden=true;}
export function failLoading(){showLoading('載入暫未完成，請重新載入。');$('resource-retry').hidden=false;}
$('resource-retry').onclick=()=>location.reload();
