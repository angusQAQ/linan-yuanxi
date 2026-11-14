# 元夕聲景來源

整理日期：2026-11-14（v48 年齡音色修訂）。以下檔案均已封裝於遊戲，不會在遊玩時呼叫語音生成服務。

| 網頁檔案 | 來源及作者 | 授權與處理 |
| --- | --- | --- |
| bgm-yuanxi.m4a | 使用者提供《絢爛華麗》一小時 MP3 | 完整曲長轉為 AAC 80 kb/s；不更動桌面原檔。以 HTML 媒體串流播放，不將整小時音樂解碼為記憶體音效。 |
| river.mp3 | [Swale](https://commons.wikimedia.org/wiki/File:Swale.ogg)，Ksd5／Siddharth Patil | CC0；節選、單聲道 24 kHz、循環交疊。 |
| carriage.mp3 | [horse with old cart](https://freesound.org/people/bruno.auzet/sounds/538438/)，bruno.auzet | CC0；公開高品質 MP3 版本，節選 10–18 秒，循環交疊。 |
| market.mp3 | [urbanmarket2](https://freesound.org/people/kayaker25/sounds/849935/)，kayaker25 | CC0；原作者描述為無可辨識語句的戶外市集人聲；節選 40–64 秒，循環交疊。 |
| xiao.mp3 | [xiao-2.wav](https://freesound.org/people/xserra/sounds/161911/)，xserra／CompMusic | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；公開高品質 MP3 版本，節選 5–47 秒、單聲道 24 kHz、循環交疊。 |
| voices/*.mp3 | 本作撰寫的繁體書面語叫賣及閒聊台詞；香港粵語合成語音 | 以 `edge-tts` 7.3.1、zh-HK-WanLungNeural、zh-HK-HiuMaanNeural、zh-HK-HiuGaaiNeural 預先生成。年齡差異以語速、Praat PSOLA 共鳴與音高分離調整，以及長者有聲段的輕微粗糙與氣聲質感處理，不宣稱為不同年齡的真人錄音。 |

台詞、角色音色及商品對應收錄於 `manifest.json`。C02、C17 採沉穩男聲；C18 採較慢的長者女聲；其餘成年商販依參考設定的性別配音。孩童與青年、長者的閒聊另有音色及語速設定。生成使用的是本作虛構台詞，沒有上傳使用者音樂或模型。

聲音控制：總音量；背景音樂；環境聲音（市集、流水）；馬車與簫樂；人物語音（叫賣、閒聊）；詞句朗讀。保留原有教育局單段與全詞誦讀來源。

方法參考：[Microsoft 語音與語言清單](https://learn.microsoft.com/azure/cognitive-services/speech-service/language-support?tabs=tts)、[edge-tts 原始專案](https://github.com/rany2/edge-tts)、[Three.js 聲音文件](https://threejs.org/docs/#api/en/audio/PositionalAudio)。本作的距離衰減及聲道方位由輕量 Web Audio 節點處理；一小時音樂採分段讀取，不使用整段 AudioBuffer。

年齡聲線 v48：63 段長者／孩童錄音經離線重製，另補上活動切換時的同齡閒聊，清單共引用 121 段。男童、女童與男女長者分開配音；每類活動保留同一人物的年齡及性別。以 [Praat 的共鳴與音高分離處理](https://fon.hum.uva.nl/praat/manual/Sound__Change_gender___.html) 保留原有相對聲調及語句節奏；長者的氣聲與輕微粗糙只作用於有聲段。這是合成語音的角色化後製，並非真人孩童或長者錄音。全部後製已寫入 MP3，瀏覽器不必執行 Praat 或即時變聲。
