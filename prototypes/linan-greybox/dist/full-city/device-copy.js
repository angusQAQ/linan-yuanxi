export const deviceCopy={
 desktop:{name:'Desktop',start:'WASD 行走 · 雙擊 W 跑步 · 滑鼠觀看 · E 記錄 · T 交談 · J 行程 · M 地圖 · Esc 選單',move:'WASD 行走，雙擊 W 後按住第二下跑步。',look:'移動滑鼠觀看四周，方向鍵也可轉動視角。',interact:'靠近「！」按 E 記錄；面向人物按 T 交談。',menus:'J 開啟行程，M 開啟地圖，Esc 開啟暫停選單。',arrive:'已抵達，按 E 記錄眼前的見聞。',talk:'已抵達，面向素衣女子按 T 交談。',takeover:'按 WASD 可隨時接手。',rest:'停步觀察 · 雙擊 W 可跑步',hint:'靠近人物按 T 交談；靠近「！」按 E 記錄'},
 ipad:{name:'iPad',start:'左側搖桿移動 · 拉遠跑步 · 右側拖曳觀看 · 點人物交談 · 點「記下見聞」記錄',move:'拖曳左下搖桿行走；將搖桿拉得更遠即可跑步，放開便停步。',look:'在畫面右側拖曳，可向上、向下及左右觀看。',interact:'點選人物便會走近交談；靠近「！」後點「記下見聞」。',menus:'右上角書冊開啟行程，地圖圖示開啟全城地圖，齒輪開啟選單。',arrive:'已抵達，點「記下見聞」記錄眼前景物。',talk:'已抵達，點選素衣女子與她交談。',takeover:'拖曳左側搖桿可隨時接手。',rest:'拖曳左側搖桿行走 · 拉遠跑步',hint:'點人物交談；靠近「！」後點「記下見聞」'},
 iphone:{name:'iPhone',start:'下半部拉近步行、拉遠跑步 · 上半部拖曳觀看 · 點人物交談',move:'在畫面下半部按住並拖曳：拉近步行，拉遠跑步；放開即停。',look:'在畫面上半部拖曳，可向上、向下及左右觀看。',interact:'點選人物便會走近交談；靠近「！」後點「記下見聞」。',menus:'右上角書冊開啟行程，地圖圖示開啟全城地圖，齒輪開啟選單。',arrive:'已抵達，點「記下見聞」記錄眼前景物。',talk:'已抵達，點選素衣女子與她交談。',takeover:'拖曳畫面下半部可隨時接手。',rest:'下半部拉近步行、拉遠跑步 · 上半部觀看',hint:'下半部拖曳移動；上半部上下左右看'},
};
export function controlsFor(device){return deviceCopy[device]||deviceCopy.desktop;}
