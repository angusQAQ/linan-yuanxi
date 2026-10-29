// 所有玩家可見文字均採繁體中文。人物對白與場景活動為遊戲創作。
export const REGIONS = [
  { id: '01', name: '入城燈市', subtitle: '春風過處，燈花初盛', poemLine: '東風夜放花千樹' },
  { id: '02', name: '車馬長街', subtitle: '車馬緩行，衣香滿路', poemLine: '寶馬雕車香滿路' },
  { id: '03', name: '魚龍舞場', subtitle: '簫聲入夜，魚龍翻舞', poemLine: '一夜魚龍舞' },
  { id: '04', name: '簪花街巷', subtitle: '簪花遊賞，笑語隨風', poemLine: '笑語盈盈暗香去' },
  { id: '05', name: '月下橋市', subtitle: '月照流水，燈影相隨', poemLine: '玉壺光轉' },
  { id: '06', name: '闌珊幽巷', subtitle: '繁華漸遠，回首疏燈', poemLine: '那人卻在、燈火闌珊處' },
];

export const OBSERVATIONS = [
  {
    id: 'lantern-maker', region: '01', title: '燈匠手中的春光', speaker: '製燈老人',
    description: '老人扶正燈架，將一盞小燈交到客人手中。紙上的花枝映著暖光，像剛剛綻放。',
    lines: ['慢些提，莫讓燈面碰著衣袖。', '這盞燈照著歸路，也照著今夜的好光景。'],
    insight: '花燈連綴成片，彷彿春夜裏忽然開滿了花。詞中的「花千樹」將燈市寫得繁盛而明亮。',
    poemLine: '東風夜放花千樹',
  },
  {
    id: 'falling-stars', region: '01', title: '抬頭看星雨', speaker: '提燈孩童',
    description: '孩童忽然停下腳步，抬頭望向夜空。遠處煙花散開，身旁的家人也隨之仰望。',
    lines: ['快看，天上的光落下來了！', '等下一朵開了，我還要再看一回。'],
    insight: '此處以煙花表現「星如雨」的意象；這句也有指燈光的解讀。滿天光點讓元夕的熱鬧延伸到夜空。',
    poemLine: '更吹落、星如雨',
  },
  {
    id: 'carriage-passage', region: '02', title: '雕車過長街', speaker: '御者',
    description: '馬匹放慢步伐，車輪沿著長街滾動。行人讓出一條窄路，又在車後重新聚攏。',
    lines: ['前面人多，且緩一緩。', '借過了，諸位也慢行。'],
    insight: '詞中的寶馬與雕車點出遊賞者的華貴，也讓街道顯得流動而擁擠。',
    poemLine: '寶馬雕車香滿路',
  },
  {
    id: 'scent-in-street', region: '02', title: '衣香隨人過', speaker: '街邊遊人',
    description: '一行遊人從車旁走過，衣袖輕拂。片刻後，笑語已遠，街角仍留著若有若無的香氣。',
    lines: ['燈市還長，往前再走走吧。', '方才那陣香，隨人去了。'],
    insight: '「香滿路」把嗅覺寫入街景。元夕的繁華不只可見，也可聽、可感。',
    poemLine: '寶馬雕車香滿路',
  },
  {
    id: 'musicians', region: '03', title: '簫聲引人停步', speaker: '樂工',
    description: '樂工舉起排簫，清亮的聲音穿過人群。旁邊的遊人停步聆聽，舞隊也隨樂聲準備起舞。',
    lines: ['再起一曲，讓遠處的人也聽見。', '莫急，等這一聲落下，再接下一拍。'],
    insight: '「鳳簫聲動」寫元夕樂聲。此處以排簫呈現；「鳳簫」也可作簫的美稱。',
    poemLine: '鳳簫聲動',
  },
  {
    id: 'fish-dragon-dance', region: '03', title: '燈影化作魚龍', speaker: '持燈舞者',
    description: '魚形彩燈穿過人群，龍燈隨後起伏。持燈者轉身換步，讓燈影像游動的魚龍一般連綿不斷。',
    lines: ['跟著樂聲，轉過這一圈。', '燈舉穩些，讓後面的人也看得見。'],
    insight: '「魚龍舞」指魚形、龍形彩燈的舞動。燈光、樂聲與人的動作共同構成熱鬧的元夕夜。',
    poemLine: '一夜魚龍舞',
  },
  {
    id: 'adornment-stall', region: '04', title: '雪柳映燈花', speaker: '頭飾攤主',
    description: '攤主取出細巧的頭飾，客人在燈下側身試戴。紙絹製成的花枝輕輕顫動，映出細碎的光。',
    lines: ['這枝雪柳輕，簪上也不壓髮。', '站近燈下看看，花形便更分明了。'],
    insight: '蛾兒、雪柳與黃金縷都是詞中女子的頭飾。此處依這些意象設計遊賞人物，具體款式為藝術化呈現。',
    poemLine: '蛾兒雪柳黃金縷',
  },
  {
    id: 'laughing-companions', region: '04', title: '笑語過街巷', speaker: '結伴遊賞的女子',
    description: '兩位女子並肩走過，停下替彼此扶正頭飾。她們低聲說笑，又順著燈火走向前面的街口。',
    lines: ['你的花枝歪了些，我替你扶正。', '走吧，那邊的燈還未看過呢。'],
    insight: '「笑語盈盈」讓遊賞者的神情與聲音一同入詞；「暗香去」則留下人物走遠後的餘韻。',
    poemLine: '笑語盈盈暗香去',
  },
  {
    id: 'moon-reflection', region: '05', title: '月色移過橋欄', speaker: '橋上遊人',
    description: '遊人倚欄望月，水面托著搖曳的燈影。遠處樂聲仍在，橋頭卻比長街安靜了些。',
    lines: ['方才月還在簷邊，如今已高了。', '看過這一河燈影，再往前走。'],
    insight: '此處取「玉壺」喻明月的解讀，以月色流轉表現夜漸深；這個詞也有指燈或計時器的解讀。',
    poemLine: '玉壺光轉',
  },
  {
    id: 'tea-by-bridge', region: '05', title: '橋頭歇腳', speaker: '茶攤主人',
    description: '茶攤主人添上熱水，將杯盞依次排好。歇腳的人說起方才看見的魚龍燈，轉眼又望向橋外的人群。',
    lines: ['走了許久，坐下歇歇腳吧。', '熱茶還有，賞燈也不必趕路。'],
    insight: '茶攤是遊戲補寫的生活片段。它讓玩家在繁華之中停留，再帶著稍慢的步伐走向幽巷。',
    poemLine: '玉壺光轉',
  },
  {
    id: 'quiet-lanterns', region: '06', title: '燈市漸疏', speaker: '收攤老人',
    description: '老人將幾盞未售出的燈收攏，留下門前的一點暖光。街上的腳步聲漸遠，風吹過空下來的燈架。',
    lines: ['熱鬧了一夜，這會兒也靜些了。', '留一盞在門前，照照晚歸的人。'],
    insight: '「闌珊」可指暗淡、零落。此處以漸疏的燈火襯托前段街市的明亮與喧鬧。',
    poemLine: '燈火闌珊處',
  },
  {
    id: 'turning-back', region: '06', title: '驀然迴首', speaker: '夜色中的片刻',
    description: '你停下腳步，回望來時的路。疏落燈火旁有一道安靜的身影，與遠處流動的人群相隔。',
    lines: ['遠處的笑語漸漸散去。', '那道身影仍在疏燈旁，沒有走近，也沒有開口。'],
    insight: '「那人」的身分與詞的寄意歷來有不同解讀。遊戲保留這份留白，讓回首的一刻停在玩家心中。',
    poemLine: '眾裏尋他千百度；驀然迴首，那人卻在、燈火闌珊處',
  },
];

export const POEM = {
  title: '青玉案・元夕', author: '辛棄疾',
  lines: [
    '東風夜放花千樹，更吹落、星如雨。',
    '寶馬雕車香滿路。',
    '鳳簫聲動，玉壺光轉，一夜魚龍舞。',
    '蛾兒雪柳黃金縷，笑語盈盈暗香去。',
    '眾裏尋他千百度；驀然迴首，',
    '那人卻在、燈火闌珊處。',
  ],
  source: 'https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/recommended-passages/KS4_17c.pdf',
  note: '詞文依香港教育局篇章資料採「迴首」版本；「回首」亦為通行異文。城中人物、對白與遊覽路線為依詞意創作的遊戲內容。',
};

export const UI = {
  title: '元夕・臨安', subtitle: '隨辛棄疾漫遊一夜燈火',
  start: '步入臨安', continue: '繼續漫遊', observe: '駐足觀察',
  journal: '元夕見聞', map: '臨安夜遊圖', poem: '讀詞', settings: '設定',
  close: '關閉', back: '返回', next: '繼續聆聽', complete: '記下見聞',
  observed: '已記錄', unobserved: '尚未觀察', recorded: '見聞已收入冊中',
  soundOn: '開啟聲音', soundOff: '關閉聲音', loading: '點亮臨安燈火',
  keyboard: '方向鍵或 W、A、S、D 移動；靠近人物後按 E 觀察。',
  touch: '拖動左側搖桿漫遊，輕觸觀察按鈕駐足。',
  fiction: '人物與對白為遊戲創作；詞文與解讀另列。',
  completion: '今夜的見聞已收齊，仍可留在城中自由漫遊。',
};
