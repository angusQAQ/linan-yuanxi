from pathlib import Path
import json,csv,struct,collections
R=Path('/Users/anguschen/Documents/Codex/2026-10-23/https-messenger-abeto-co-https-messenger');O=R/'outputs/asset-audit';layout=json.loads((R/'prototypes/linan-greybox/dist/layout.json').read_text());raw={a['id']:a for a in [json.loads(f.read_text()) for f in (O/'work/raw').glob('*.json')]};reimports={r['id']:r for r in json.loads((O/'work/reimport-report.json').read_text())};validation=json.loads((O/'work/gltf-validation.json').read_text());originalValidation=json.loads((O/'work/original-gltf-validation.json').read_text());reviews=json.loads((O/'work/visual-review.json').read_text());optim={r['id']:r for r in [json.loads(f.read_text()) for f in (O/'work/optimized').glob('*.json')]};totals=json.loads((O/'work/final-totals.json').read_text());items=[]
def glbmeta(f):
 with f.open('rb') as h:h.read(12);n,t=struct.unpack('<II',h.read(8));d=json.loads(h.read(n))
 return {'bytes':f.stat().st_size,'triangles':sum(d['accessors'][p['indices']]['count']//3 for m in d.get('meshes',[]) for p in m['primitives']),'materials':len(d.get('materials',[])),'images':len(d.get('images',[])),'skins':len(d.get('skins',[])),'animations':len(d.get('animations',[]))}
for a in layout['catalog']:
 aid=a['id'];r=raw[aid];levels={k:glbmeta(O/k/f"{a['stem']}.glb") for k in ['desktop','mobile']};flags=[];m=r['metrics']
 if m['boundaryEdgesAfterPositionWeld']:flags.append('原檔位置焊接後有邊界；需依用途判斷')
 if m['nonManifoldEdgesAfterPositionWeld'] or m['inconsistentWindingEdges']:flags.append('原檔有局部非流形或繞序警示')
 if optim[aid]['desktopBudgetStatus']=='FAIL':flags.append('桌面減面版未達初訂軟性預算')
 if aid.startswith('C'):flags.append('原檔無骨架；另提供基礎骨架測試版')
 if aid=='P12':flags.append('橫吹竹笛與鳳簫的正式美術詮釋仍須校正')
 items.append({'id':aid,'stem':a['stem'],'name':a['name'],'originalBytes':r['bytes'],'originalTriangles':m['triangles'],'uniformSourceScale':r['uniformScale'],'sourceYawToCanonical':r['sourceYawToCanonical'],'finalMobileDimensionsXYZ':reimports[aid]['dimensionsXYZ'],'floorErrorMeters':reimports[aid]['floorErrorMeters'],'frontAxisGLTF':'-Z','upAxisGLTF':'+Y','frontAxisBlender':'+Y','upAxisBlender':'+Z','levels':levels,'geometry':m,'sourceSHA256':r['sha256'],'import':'PASS','reimport':reimports[aid]['reimport'],'floor':reimports[aid]['floorCheck'],'exteriorVisual':reviews[aid]['exteriorVisual'],'watertightness':'UNKNOWN','selfIntersection':'NOT_CHECKED','notes':flags,'visualNote':reviews[aid].get('note'),'sourcePreserved':True})
report={'date':'2026-10-25','scope':'92 original assets inspected in Blender; calibrated derivative gallery; one formal Lantern Street art slice; original assets immutable.','items':items,'sourceIntegrity':json.loads((O/'work/source-integrity.json').read_text()),'validation':{'originalFiles':len(originalValidation['reports']),'originalErrors':sum(r['errors'] for r in originalValidation['reports']),'derivativeFiles':len(validation['reports']),'derivativeErrors':sum(r['errors'] for r in validation['reports'])},'totals':totals,'handheldResponsibilities':[i for i in layout['instances'] if i.get('heldBy')],'assemblySockets':'work/assembly-sockets.json','limitations':['Exterior inspection is four 256 px Blender views per asset plus selected close-up assembly views; not a microscopic or interior guarantee.','Boundary edges may be intentional; no proof of watertightness or exhaustive self-intersection test.','Basic character weights/clips are not final animation acceptance; sleeve and finger deformation need manual polish.','The formal scene is one art slice. Main quest and full-city navigation remain in the independent greybox.','Real iPhone/iPad hardware acceptance has not been performed.']}
(O/'asset-audit.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
with (O/'92項GLB檢查清單.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f);w.writerow(['編號','檔名','名稱','原始面數','原始大小_MB','桌面面數','桌面大小_MB','行動面數','行動大小_MB','寬_米','高_米','深_米','地面原點','glTF正面','Blender正面','原檔邊界邊數','原檔非流形邊數','原檔繞序不一致邊數','外觀四視圖','自相交完整檢查','檢查備註'])
 for a in items:
  w.writerow([a['id'],a['stem']+'.glb',a['name'],a['originalTriangles'],round(a['originalBytes']/2**20,2),a['levels']['desktop']['triangles'],round(a['levels']['desktop']['bytes']/2**20,2),a['levels']['mobile']['triangles'],round(a['levels']['mobile']['bytes']/2**20,2),*[round(v,4) for v in a['finalMobileDimensionsXYZ']],a['floor'],a['frontAxisGLTF'],a['frontAxisBlender'],a['geometry']['boundaryEdgesAfterPositionWeld'],a['geometry']['nonManifoldEdgesAfterPositionWeld'],a['geometry']['inconsistentWindingEdges'],a['exteriorVisual'],a['selfIntersection'],'；'.join(a['notes'])])
sourceTotal=sum(a['originalBytes'] for a in items);sourceTriangles=sum(a['originalTriangles'] for a in items);boundary=[a['id'] for a in items if a['geometry']['boundaryEdgesAfterPositionWeld']];nonmanifold=[a['id'] for a in items if a['geometry']['nonManifoldEdgesAfterPositionWeld']];budget=sum('桌面減面版未達初訂軟性預算' in a['notes'] for a in items)
md=f'''# 元夕・臨安｜灰盒驗收、92 項模型檢查與燈市樣段

2026-10-25。本輪只在本機執行，原始 model-assets 的 92 項 GLB 經 SHA-256 比對全部保持不變。

## 交付入口

- 即時正式美術樣段：http://127.0.0.1:4184/art-slice/
- 完整灰盒與主線：http://127.0.0.1:4184/
- 逐項清單：92項GLB檢查清單.csv。每項列出面數、大小、米制尺寸、朝向、地面原點及拓撲警示。
- 機器可讀完整結果：asset-audit.json。
- 原生資產檢查檔：blender/linan-92-asset-gallery.blend，92 個獨立資產集合，按真實米制比例在展示網格鋪排；不是全城正式佈景。
- 原生燈市場景：blender/linan-lantern-street.blend。
- 魚龍、車馬及手持配對：blender/linan-assembly-checks.blend。
- 桌面／行動衍生檔：desktop/、mobile/；檔名與原檔一致。
- 基礎人物骨架：rigged/，22 位人物各有 16 根骨骼及 Idle、Walk、Work、Sit 四段測試動作。
- 三種樹木的網頁顯示版：web-lod/，使用從原貼圖轉移的頂點色，避開減面後的 UV 拉扯。runtime/ 為其他顯示候選版本；目前只採用樣段已檢視的組合，N01–N03 不使用 runtime/ 內的舊候選檔。

## 1．灰盒驗收：PASS

本輪另開目前版本，從零依序完成燈市、車馬、魚龍、結伴女子、月光五處見聞；再記錄末段詞句，與素衣女子完成「NPC 開場 → 三選一回覆 → NPC 答覆」，結束對話後觸發全詞粵語錄音與十二段鏡頭回顧。使用灰盒街區定位捷徑加實際行走／雙擊 W 跑步檢查，並非本輪全程連續步行。

移動中的馬車與女子感嘆號亦已實際接近並成功記錄；普通靠近車伕時會先出現人物閒聊，繼續追近馬頭感嘆號即可記錄車馬見聞。未以修改記錄狀態或直接呼叫遊戲內函式通關。

詳細灰盒驗證保留於 ../../prototypes/linan-greybox/驗證紀錄.md。灰盒與正式樣段分開，避免用新美術影響已通過的主線流程。

## 2．92 項模型檢查與校準

| 項目 | 結果 |
|---|---|
| 原始 GLB 匯入 Blender | 92／92 PASS |
| 原檔保持不變 | 92／92 PASS |
| 校準版重新匯入、地面原點 | 92／92 PASS，地面誤差小於 2 毫米 |
| 原始 GLB 格式驗證 | {len(originalValidation['reports'])} 份，{sum(r['errors'] for r in originalValidation['reports'])} 個錯誤 |
| 衍生、骨架及顯示版格式驗證 | {len(validation['reports'])} 份，{sum(r['errors'] for r in validation['reports'])} 個錯誤 |
| 外觀覆蓋 | 每項正、右、背、左四張 Blender 圖；關鍵組合另有近景 |
| 原檔非有限座標／法線、缺少 UV | 均為 0 |
| 行動衍生網格零面積三角面 | 92 項均為 0 |
| 完整自相交及封閉實體證明 | NOT_CHECKED／UNKNOWN，未以四視圖代替幾何證明 |

原始總面數 **{sourceTriangles:,}**，總大小 **{sourceTotal/2**30:.2f} GiB**。桌面版共 **{totals['desktop']['triangles']:,}** 面、**{totals['desktop']['bytes']/2**20:.1f} MiB**；行動版共 **{totals['mobile']['triangles']:,}** 面、**{totals['mobile']['bytes']/2**20:.1f} MiB**。這是整套 92 項的合計，不是單一畫面的載入量。

統一 glTF 為 +Y 向上、−Z 朝前；Blender 為 +Z 向上、+Y 朝前。一般模型保留比例作等比縮放；石橋另校為 6.8 × 4 × 22 米，畫舫校為 2.6 × 2.2 × 8 米，讓實際通道與用途相符。道路在樣段以 E01 實例縮成合適的石板尺寸與厚度；原檔不變。

已處理的主要用途問題：

- L10、L11 改以長軸沿前後方向；由端面 3.5% 範圍量得接點，配合重疊布套和彎曲頸接件連接 L09。直線組合的相鄰接點數值重合，實際外觀見 assembly-checks.png；不是已完成整套正式舞龍動畫。
- V01 車轅朝前、V03 在前方，車伕以實際 Sit 動作坐在前座；補車轅與韁繩。V01 已自帶車輪，V02 作為獨立備用輪，沒有重複套輪。
- L05 原本帶吊穗，衍生版裁去吊穗、封口並加浮托，適合放在河面。
- 橋底實際採樣最低高度約 Y=1.788 米，水位 Y=−0.7，淨空約 2.488 米。樣段畫舫底部 Y=−1.0、船頂 Y=1.2，保留約 0.588 米靜態餘量；採樣範圍見 work/bridge-clearance.json。
- 男童魚燈在即時樣段掛接到實際手骨；店前及樹旁花燈有支架、橫桿或懸線承托。

原檔邊界警示：{', '.join(boundary)}。原檔局部非流形警示：{', '.join(nonmanifold)}。位置焊接僅用於量測，沒有對原檔全域焊接或重網格。開放背面、薄片與重疊構件不自動視為破面；仍需按實際曝光面作局部確認。

{budget} 項桌面衍生版未達初訂的軟性面數預算，為保護輪廓而沒有強行繼續減面。逐項清單已標明；正式全城整合前仍須做 LOD、貼圖烘焙及場景預算。格式驗證另有「未提供切線空間」與骨架網格父層級提示；沒有把提示隱藏或計作零警告。

## 3．燈市長街正式美術樣段

使用真實模型建立店面、四種貨品攤位、製燈桌與器具、賞燈人物、花木、河岸、橋樑及遠景樓塔。以暖色燈火、偏冷夜色、第三人稱鏡頭、青石路及少量介面接近核准參考圖的構圖與質感。南北岸地面分開，河道留空。

即時樣段支援 WASD、雙擊 W 跑步、拖曳鏡頭、E 或點選附近人物交談；可切換俯覽或走近燈匠。正式主線仍在灰盒；這個街段用於美術與人物效果檢查。

已實測行走、近距交談、三選一回覆與退出後恢復操作。1280 × 720、本機瀏覽器、像素比上限 1 的畫面曾顯示約 60 FPS；不同視角與其他背景工作時有下降，不把這個結果當作所有裝置的性能保證。實體 iPad／iPhone 尚未驗收。

實際畫面：

![第三人稱即時樣段](renders/lantern-street-web.png)

![對話視角](renders/lantern-street-conversation.png)

## 尚未列為完成版驗收的事項

- 人物是基礎骨架測試，衣袖權重、手指抓握、演奏及工作細節仍需精修；C12 持桿姿勢可見衣袖擠壓，不能視作最終動畫品質 PASS。
- P12 仍是使用者提供的橫吹竹笛；教育內容中的「鳳簫」樂器詮釋需在正式表演美術階段處理。
- 尚未將正式模型擴展全城，也未將目前石橋曲面重新配入全城正式導航網格。
- 沒有宣稱與概念圖逐像素一致，亦沒有以格式檢查代替所有內部、背面及自相交檢查。

技術依據：[glTF Transform simplify](https://gltf-transform.dev/modules/functions/functions/simplify)、[meshoptimizer](https://github.com/zeux/meshoptimizer)、[Khronos glTF Validator](https://github.com/KhronosGroup/glTF-Validator)、[Three.js InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html)。教育文本依據：[教育局《青玉案・元夕》](https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/recommended-passages/KS4_17c.pdf)。
'''
(O/'檢查與交付報告.md').write_text(md)
(O/'README.md').write_text('''# 元夕・臨安｜模型檢查與燈市樣段

先閱讀「檢查與交付報告.md」及「92項GLB檢查清單.csv」。

原始檔案仍位於 ../model-assets，92 項均未修改。desktop/、mobile/ 是對應的校準減面版；rigged/ 是基礎人物動作測試；web-lod/ 是三種樹木的頂點色版本。runtime/ 是顯示候選版本，並非每項都已通過材質外觀驗收，尤其不要使用其 N01–N03 舊候選檔。

blender/ 內有完整 92 項資產展示、燈市長街及關鍵拼接檢查場景。請以 Blender 開啟，所有使用中的圖片已內嵌，沒有 MTree 或其他插件的執行依賴。

瀏覽器樣段：http://127.0.0.1:4184/art-slice/ 。由既有灰盒伺服器提供，不會上傳模型。工作過程及可重現腳本在 work/；各階段測量以 final-*、asset-audit.json 及交付報告為準。
''')
print('REPORT_READY',len(items),report['validation'])
