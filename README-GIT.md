# Git 存檔說明

自 2026 年 10 月 29 日起，每次完成遊戲更新，都建立一個新的本機 Git commit。執行規則已寫入根目錄 `AGENTS.md`，供之後的工作沿用。

## 基準範圍

第一個 commit 保存目前的遊戲程式、介面貼圖、音訊、擺位與內容資料、檢查報告、製作腳本，以及正式遊戲使用的 96 項網頁 GLB。正式遊戲入口為 `prototypes/linan-greybox/dist/full-city/index.html`；模型本體為 `outputs/full-city-production/web-cache-quality-v2/`，入口模型目錄中的符號連結亦一併追蹤。

大型原始 GLB（`outputs/model-assets/`）、Blender 製作檔、歷史模型快取、生成參考圖及暫存輸出仍保留在本機，未納入此基準。因此，這是目前正式遊戲的版本存檔，不能取代整個製作資料夾的完整備份；舊灰盒、舊測試頁若使用歷史快取，仍依賴本機未追蹤的資產。

2026 年 11 月 28 日起，正式模型連結已改成相對路徑，可以在其他電腦或 GitHub Actions 中取用。發布封裝會將連結轉為實體檔案。

後續修正亦納入正式場景所依賴的草叢 GLB、臨時城牆 GLB 本體及其環境目錄連結，補足環境模型的版本存檔。

## 每次更新

1. 查看工作區差異，完成本次變更與適當驗證。
2. 同步納入本次使用的網頁模型及貼圖；新資源目錄應同步調整 `.gitignore`。
3. 僅暫存相關檔案，建立一個描述具體更新的 commit。
4. 推送至 `origin/main`，等待 GitHub Actions 完成 GitHub Pages 與 Surge 發布。
5. 確認兩個網站的 `build-info.json` 均對應本次 commit，在回覆列出 commit 短碼及兩條遊戲連結。

可用 `git log --oneline` 查看存檔點、`git show --stat <commit>` 查看某次更新。回復舊版前，必須先保留尚未提交的修改，避免覆蓋工作。

2026 年 11 月 28 日，使用者授權建立 GitHub 正式版本庫 `angusQAQ/linan-yuanxi`，並以 GitHub Actions 自動發布 Pages 網站。後續更新完成 commit 後須推送 `origin/main`，再確認發布成功。完整製作資料以分卷形式存於私密來源庫 `angusQAQ/linan-yuanxi-source` 的 Releases；來源分卷另外附有逐檔 SHA-256 清單及 Git 歷史 bundle。

2026 年 12 月 5 日，使用者授權增加 Surge，要求兩站同步更新並在 README 列出兩條連結。固定網址為 <https://angusqaq.github.io/linan-yuanxi/> 及 <https://linan-yuanxi.surge.sh/>；同一份建置結果用於兩站，最後以來源 commit、模型與音訊分段回應核對。發布權杖保存在 GitHub Actions 秘密中，不納入 Git。
