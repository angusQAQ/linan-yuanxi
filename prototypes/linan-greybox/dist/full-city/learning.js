export const educationSource='https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/recommended-passages/KS4_17c.pdf';
export const cantoneseRecording='https://www.edb.gov.hk/attachment/tc/curriculum-development/kla/chi-edu/recommended-passages/ks4_17c_c.mp3';
// Concise paraphrases grounded in EDB notes 3–13 and the appreciation section, not verbatim official translations.
export const studies={
 lantern:{poem:'東風夜放花千樹，更吹落、星如雨。',translation:'春風吹拂，滿城花燈燦若繁花，煙花又如星雨散落。',remarks:['滿街花燈，竟把春夜照成了千樹繁花。','春風一過，燈影與煙花便一同映入眼簾。','這一城燈火，彷彿都在枝頭開了花。','煙花散入夜空，恰似繁星隨風落下。']},
 avenue:{poem:'寶馬雕車香滿路。',translation:'駿馬牽引華美車輛穿街而過，車中人的衣鬢香氣留在路上。',remarks:['雕車已遠，衣香卻還留在長街。','車馬往來不息，這一路盡是赴燈市的人。','繁華隨車輪流過，心中的牽掛卻未隨之散去。','馬蹄聲漸遠，滿街香氣仍伴著燈影。']},
 dance:{poem:'鳳簫聲動，玉壺光轉，一夜魚龍舞。',translation:'簫樂迴響四周；月色漸移，魚形與龍形彩燈整夜舞動。',remarks:['樂聲繞城，魚龍也隨燈火舞過長夜。','一桿一燈皆有呼應，這舞隊確有同心之美。','明月漸移，舞場的樂聲卻還未歇。','看這魚龍翻轉，連夜色也似乎流動起來。']},
 adornment:{poem:'蛾兒雪柳黃金縷，笑語盈盈暗香去。',translation:'女子戴著蛾蝶、雪柳和金色頭飾，含笑交談而過，衣鬢香氣隨步履遠去。',remarks:['她們笑著走遠，淡香仍在燈下縈繞。','蛾兒雪柳映著燈光，笑語比金飾更動人。','結伴賞燈的身影漸遠，長街卻留下了笑意。','頭飾輕搖，衣香暗度，這正是元夕的人間光景。']},
 moon:{poem:'玉壺光轉。',translation:'明月的光照逐漸移換位置，暗示夜晚的時間正在流逝。',remarks:['月光已移過橋面，原來夜色又深了一分。','明月照遍臨安，也不知能否照見故鄉山河。','橋下水聲依舊，月影卻已悄悄移轉。','繁燈之外，還有這一輪清光伴著行人。']},
 alley:{poem:'眾裏尋他千百度；驀然迴首，那人卻在、燈火闌珊處。',translation:'在人群中反覆尋覓，忽然回望，所尋之人正在燈光稀疏之處。',remarks:['尋遍繁燈，原來清靜處自有不隨人潮的身影。','這一回首，竟比滿城燈火更令人難忘。','她站在疏燈之下，心境卻比喧鬧長街更分明。','熱鬧漸遠，眼前這份清寂反而照見了心事。']},
};
export function nextRemark(id,counters){const a=studies[id].remarks,n=counters.get(id)||0;counters.set(id,n+1);return a[n%a.length];}
