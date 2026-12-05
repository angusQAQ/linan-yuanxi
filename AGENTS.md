# 遊戲專案協作規則

## Git 存檔點（使用者明確要求）

- 每次完成遊戲更新，必須建立一個新的 Git commit，作為可回復的存檔點。
- 適用於 Desktop、iPad、iPhone 的程式、操作、介面、內容、擺位、動畫及網頁模型資源更新。
- 完成與變更相稱的驗證後，檢查差異，只暫存本次相關檔案，再提交有具體用途的訊息。
- 本次使用的新增或修改網頁資源也必須納入版本控制；若被忽略規則排除，先調整規則。不能只提交指向未受版本控制之新資源的程式或符號連結。
- 回覆使用者時列出 commit 短碼及更新摘要。沒有遊戲變更的查詢、開啟網站等操作，不建立空 commit。
- 禁止自行 amend、重寫歷史、強制推送或以破壞性 reset 清除其他工作。尚未完成的工作不得宣稱完成。
- 使用者已於 2026-11-28 授權將此遊戲上傳 GitHub 並持續同步網站。正式版本庫為 `angusQAQ/linan-yuanxi`；每次遊戲更新完成驗證及 commit 後，必須推送至 `origin/main`，並確認 GitHub Pages 發布成功。推送前先檢查遠端變更，使用 fast-forward 或正常合併，不覆蓋遠端工作。
- 使用者已於 2026-12-05 授權增加 Surge 固定網址，並要求 GitHub Pages 與 Surge 同步更新。`.github/workflows/pages.yml` 負責把同一份建置結果發布至兩個網址；不得自行更換正式版本庫或這兩個發布目的地。
- 兩個固定遊玩網址記於 `deploy/targets.json`，README 必須清楚列出兩條連結。GitHub Pages 為 `https://angusqaq.github.io/linan-yuanxi/`，Surge 為 `https://linan-yuanxi.surge.sh/`。
- 每次更新推送後，須確認兩個網站的 `build-info.json` 都對應本次 commit；任一網站未更新，不能宣稱同步完成。Surge 使用 GitHub Actions 的 `SURGE_TOKEN` 秘密，權限僅限該網域；不得把權杖寫入程式、文件或提交。
- 原始模型、Blender 檔案、參考圖及完整專案備份存於私密版本庫 `angusQAQ/linan-yuanxi-source` 的 Releases。這些大型來源有更新時，須建立新的來源備份版本；不得只更新網站而遺漏修改過的來源資料。

## 原始資產

- `outputs/model-assets/` 內的原始 GLB 保持不變，修改應產生新的衍生檔。
- 目前正式遊戲位於 `prototypes/linan-greybox/dist/full-city/`，網頁模型來源位於 `outputs/full-city-production/web-cache-quality-v2/`，兩者均納入 Git。
- 大型原始 GLB、Blender 製作檔與舊版模型快取保留本機，沒有包含在初始 Git 基準中。相關差異及存檔範圍見 `README-GIT.md`。

## 遊戲文字

- 所有玩家可見文字使用繁體中文書面語，禁止簡體字及粵語口語。

## 人流與石橋

- 每座石橋同時最多只有一名 NPC 通行；主角明確豁免，不設過橋名額或等候限制。
- 四位姑娘與親子同行者須逐人過橋，在對岸重新會合。
- 馬車優先，NPC 提前讓路；保留實際碰撞防護。
- 一般 NPC 分散於全城各區；河畔僅保留適量指定活動，不把兩條沿河道路當作全體人流的集中點。
- 一般 NPC 的巡遊路線避開燈火闌珊處，保留那人的清靜場景。
