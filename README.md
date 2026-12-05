# 元夕・臨安｜一夜魚龍舞

以辛棄疾《青玉案・元夕》為主題的單人 3D 網頁遊戲。玩家夜遊南宋臨安，觀察花燈、車馬、魚龍舞、賞燈女子及月色，收集見聞，最後回首尋找燈火闌珊處的素衣女子。支援 Desktop、iPad 及 iPhone。

## 遊戲連結

兩個網址提供同一款遊戲，支援 Desktop、iPad 及 iPhone，往後更新沿用這兩個固定網址。

| 網站 | 點擊遊玩 |
| --- | --- |
| GitHub Pages | [元夕・臨安：GitHub Pages](https://angusqaq.github.io/linan-yuanxi/) |
| Surge | [元夕・臨安：Surge](https://linan-yuanxi.surge.sh/) |

## 專案位置

- 正式程式：`prototypes/linan-greybox/dist/full-city/`
- 網頁模型：`outputs/full-city-production/web-cache-quality-v2/`
- 大型製作資料：[私密來源備份庫](https://github.com/angusQAQ/linan-yuanxi-source)，包含原始 GLB、Blender 檔案、參考圖、歷史版本及製作腳本。需登入有權限的 GitHub 帳戶。

## 更新網站

此版本庫的 `main` 分支是正式遊戲的版本來源。每次修改先完成驗證，再建立 commit 並推送；GitHub Actions 會檢查程式並封裝一次，再將同一份遊戲發布至 Surge 與 GitHub Pages。流程最後核對兩個網址的 `build-info.json`，確認兩站都對應本次 commit，並檢查遊戲入口、模型及 BGM 分段載入。

```sh
git pull --ff-only origin main
# 修改程式或網頁資源，完成相應檢查。
git add <本次相關檔案>
git commit -m "說明本次更新"
git push origin main
```

工作流程位於 `.github/workflows/pages.yml`，固定目的地記於 `deploy/targets.json`。可在 GitHub 的 Actions 頁面查看發布進度，或手動執行 `Publish Linan game`。建置會將資產連結轉成實體檔案，並以 commit 編號更新資源版本，網站不依賴開發者電腦。

任一發布或檢查失敗，都不視為兩站已同步；修正原因後，在該次 Actions 執行頁面選擇 **Re-run failed jobs**。不要只更新其中一個網站。Surge 採用獨立暫存目錄 `_surge-site/`，避免其 CNAME 設定影響 GitHub Pages。

## Surge 登入與自動發布教學

本專案固定使用 Surge CLI `0.58.1`，執行下列命令即可安裝鎖定版本：

```sh
npm ci --ignore-scripts
npm run surge:login
```

登入命令會開啟瀏覽器。核對瀏覽器與終端機顯示的代碼，再親自登入及授權。新帳戶須完成 Surge 寄出的信箱驗證；已登入的電腦不必重複登入。可用以下命令確認登入狀態：

```sh
npx --no-install surge whoami
```

GitHub 自動發布使用版本庫的 Actions 秘密 `SURGE_TOKEN`，權杖僅授權本遊戲的 Surge 網域。設定一次後，每次推送 `main` 均會自動發布，無須每次手動登入。

若日後需要更換發布權杖，先在已登入的電腦執行：

```sh
npx --no-install surge tokens add --domain linan-yuanxi.surge.sh -m "github-actions-linan-yuanxi"
```

將新權杖填入 GitHub 版本庫的 **Settings → Secrets and variables → Actions → SURGE_TOKEN**。權杖只顯示一次；不要將它或帳戶密碼寫進程式、README、Git commit 或聊天訊息。

如需手動發布已提交的版本及核對兩站：

```sh
npm run build:site
npm run deploy:surge
npm run verify:sites
```

手動發布 Surge 不會更新 GitHub Pages；正式交付仍須推送 `main`，等待 GitHub Actions 完成兩站發布及驗證。兩站均為公開遊玩網站，瀏覽器載入的資源仍可能被保存；原始 GLB、Blender 及完整製作備份保持私密。

## 本機預覽與發布檢查

```sh
python3 prototypes/linan-greybox/work/serve-preview.py --port 4184
node prototypes/linan-greybox/work/validate-age-voices-v48.mjs
python3 tools/build_pages.py --output _site
python3 tools/verify_sites.py --all-models
```

預覽入口：<http://127.0.0.1:4184/full-city/>。發布封裝位於 `_site/`；`build-info.json` 記錄來源 commit、資源數量及檢查結果。網頁不需要伺服器端程式或執行期 API 金鑰。

## 完整製作資料

大型原始模型與 Blender 製作檔不直接放入遊戲網站。來源備份庫的 Releases 保存完整專案分卷、每個檔案的 SHA-256 清單及 Git 歷史 bundle。較大的分卷會拆成較小的傳輸段，以便平行上傳及重試。下載同一個版本的所有附件後，可使用 `restore_sources.py` 自動組合分卷、解壓及逐檔校驗；所有資產連結均以相對路徑儲存。Git 歷史也可由 bundle 恢復。

```sh
python3 tools/archive_sources.py --destination /path/outside/project
python3 tools/restore_sources.py --downloads /path/to/downloads --destination /path/to/empty-folder
```

新增或修改原始模型、Blender 檔案及參考圖時，也要建立新的來源備份版本。系統金鑰、登入狀態、依賴快取及 `.git` 內部設定不納入來源分卷。原始 `outputs/model-assets/` GLB 維持不變；修正模型應另存衍生檔。

聲音、字體與動作素材的來源及授權，請見遊戲內 `credits.html`、`audio/world/SOURCES.md`。人物對話為文學教學情境創作；詞句、語譯依據與粵語誦讀來源為香港教育局。
