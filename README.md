# 元夕・臨安｜一夜魚龍舞

以辛棄疾《青玉案・元夕》為主題的單人 3D 網頁遊戲。玩家夜遊南宋臨安，觀察花燈、車馬、魚龍舞、賞燈女子及月色，收集見聞，最後回首尋找燈火闌珊處的素衣女子。支援 Desktop、iPad 及 iPhone。

- 遊戲網站：<https://angusqaq.github.io/linan-yuanxi/>
- 正式程式：`prototypes/linan-greybox/dist/full-city/`
- 網頁模型：`outputs/full-city-production/web-cache-quality-v2/`
- 大型製作資料：[私密來源備份庫](https://github.com/angusQAQ/linan-yuanxi-source)，包含原始 GLB、Blender 檔案、參考圖、歷史版本及製作腳本。需登入有權限的 GitHub 帳戶。

## 更新網站

此版本庫的 `main` 分支是正式遊戲的版本來源。每次修改先完成驗證，再建立 commit 並推送；GitHub Actions 會檢查程式、封裝資源並發布至同一個 GitHub Pages 網址。建置失敗時保留上一次成功發布的網站。

```sh
git pull --ff-only origin main
# 修改程式或網頁資源，完成相應檢查。
git add <本次相關檔案>
git commit -m "說明本次更新"
git push origin main
```

工作流程位於 `.github/workflows/pages.yml`。可在 GitHub 的 Actions 頁面查看發布進度，或手動執行 `Publish Linan game`。建置會將資產連結轉成實體檔案，並以 commit 編號更新資源版本，網站不依賴開發者電腦。

## 本機預覽與發布檢查

```sh
python3 prototypes/linan-greybox/work/serve-preview.py --port 4184
node prototypes/linan-greybox/work/validate-age-voices-v48.mjs
python3 tools/build_pages.py --output _site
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
