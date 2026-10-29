// Authored literary dialogue; no claim that these are recorded historical conversations.
const topics={
 lantern:{q:['今夜哪一處燈景最值得細看？','你最喜愛哪一種花燈？','可否說說燈火最動人的地方？'],a:['我喜歡看燈光落在人的臉上，連平常的街角也顯得溫暖。','不妨沿河慢走，水中燈影與枝頭花燈各有趣味。','魚燈轉動時很有生氣，兔子燈則常惹得孩子不願離開。']},
 food:{q:['今夜有甚麼點心值得一嚐？','賞燈之後，吃些熱食可好？','這些食物可有剛做好的？'],a:['熱食要趁暖嚐，先坐穩再慢慢吃，才不負這一夜閒情。','甜食與茶都有人喜愛，選合自己口味的便好。','街上點心不少，若與家人分著吃，滋味又會不同。']},
 music:{q:['你聽見遠處的樂聲了嗎？','魚龍舞最難配合的是甚麼？','今夜的樂聲似乎一直沒有停。'],a:['鼓點與腳步相應，眾人才能把一條龍舞得連貫。','樂聲傳得遠，常常還未走到舞場，就先被吸引過去。','一人奏樂，眾人應和，熱鬧便這樣沿著街道傳開。']},
 moon:{q:['此處看月色是否清楚？','月光與燈火，你更喜愛哪一種？','不妨在這裡停步賞月。'],a:['燈火令人親近，月色卻讓心慢慢安靜下來。','水面有波紋，月影便有了另一種模樣，值得多看片刻。','方才還照著橋頭的月光，如今已移到另一邊了。']},
 roads:{q:['沿這條路走，可以看見甚麼？','今夜人多，走路可要留神。','你可曾走過城中的三座橋？'],a:['沿主街可到燈市與舞場，過橋再看兩岸，又是不同景致。','有車馬經過時，我們先在街旁停一停，彼此都能走得安穩。','橋上看水，橋下看舟；慢些走，便不會錯過沿途風景。']},
 craft:{q:['這件物品製作起來費工嗎？','可否讓我看看你的手藝？','你做這門手藝時最在意甚麼？'],a:['先把骨架和接合處做好，外表再漂亮才有依託。','細處要肯花心思，做出來的東西才經得起反覆使用。','熟練固然重要，遇見不同材料，仍要耐心分辨。']},
 companions:{q:['你們打算往哪一處走走？','與家人朋友同遊，想必十分愉快。','路上可有讓你流連的景物？'],a:['我們不急著趕路，遇見好看的燈、好聞的點心，便停下看看。','有人一同說笑，再尋常的路也會多幾分樂趣。','剛看過河邊的月影，還想再去聽一回舞場的樂聲。']},
 hair:{q:['這些頭飾在燈下格外精巧。','雪柳的形狀真是輕盈。','你更喜愛蛾兒還是金色頭飾？'],a:['細長的飾物隨腳步輕搖，與花燈相映，很有節日氣息。','各人喜好不同，戴得自在，比一味追求華麗更好。','蛾蝶形的飾物與雪柳各有巧思，近看才能看清細節。']},
 quiet:{q:['此處比長街安靜許多。','你也喜愛這片疏落燈光嗎？','我在熱鬧處走了許久，想在此停一停。'],a:['人多的地方有其歡樂，安靜處也有可看的景致。','不必隨著人群匆忙前行，心安之處自有光亮。','若肯停下片刻，水聲、風聲與月色都會漸漸分明。']},
};
const profiles={
 C02:{intro:['這盞燈的竹篾還要再紮緊些。','我正在收拾製燈工具，先生請看。','花燈好看，也得經得起一夜的風。'],topics:['craft','lantern','moon']},
 C03:{intro:['看燈走累了，便在茶邊歇一歇。','茶香雖淡，最宜慢慢品嚐。','我在這裡照看茶水，等著遊人來坐。'],topics:['food','moon','roads']},
 C04:{intro:['這幾樣頭飾，近看各有細緻之處。','花燈照過來，金色絲縷便有了光彩。','元夕挑選頭飾，大家的心意也各不相同。'],topics:['hair','craft','companions']},
 C05:{intro:['我正提著花燈，等家人一起往前走。','那邊的兔子燈真有趣，我還想再看一回。','我想過橋看看水中的燈影。'],topics:['lantern','companions','food']},
 C06:{intro:['我喜歡花燈輕輕搖動的樣子。','家人讓我不要走遠，我便在這裡玩燈。','舞場的鼓聲一響，我就想去看看。'],topics:['lantern','music','companions']},
 C07:{intro:['帶著孩子賞燈，慢些走才安心。','今夜與家人出來，沿路都有新鮮景物。','我正在等同行的人，先生可也在賞燈？'],topics:['companions','food','roads']},
 C08:{intro:['我們正商量，下一處該去看甚麼。','方才看過頭飾，還想沿河賞一賞月。','與友人結伴，長街也不覺得漫長。'],topics:['hair','companions','moon']},
 C09:{intro:['這一夜的燈光，照得每個街角都很動人。','我與同行的友人剛在攤前停了一會。','樂聲從那邊傳來，我們還想去看看。'],topics:['companions','hair','music']},
 C10:{intro:['忙完了，總算能出來慢慢走一趟。','我在街上走走，看看鄰里今夜的熱鬧。','這座城到了元夕，彷彿又多了許多故事。'],topics:['roads','food','moon']},
 C11:{intro:['年年看燈，總還有值得停步的地方。','我喜歡在橋邊坐坐，聽水聲也聽人聲。','年歲漸長，賞景便更不願匆忙。'],topics:['moon','quiet','companions']},
 C12:{intro:['方才那一轉，要看清前後伙伴的步伐。','竹桿握得穩，燈才舞得流暢。','持燈轉身時，還須跟上前後伙伴的步伐。'],topics:['music','craft','lantern']},
 C13:{intro:['舞隊看著鼓點，我也要看著他們的腳步。','鼓聲要穩，整隊才好相互呼應。','這鼓敲了一夜，還得留心節奏。'],topics:['music','companions','lantern']},
 C14:{intro:['樂聲與燈影相和，夜色便不覺寂靜。','我正留意舞隊下一回轉身時的節拍。','先生也被這邊的樂聲吸引過來了嗎？'],topics:['music','moon','lantern']},
 C15:{intro:['我先勒住韁繩，讓行人安穩走過。','夜市人多，駕車總要多看幾步。','馬兒走得穩，比趕路更要緊。'],topics:['roads','companions','lantern']},
 C16:{intro:['這裡燈少，月光卻看得清楚。','我在這裡停一停，聽遠處的樂聲。','熱鬧漸遠，心也能慢慢安靜下來。'],topics:['quiet','moon','companions']},
};
const vendorGoods={C17:'花燈',C18:'圓子',C19:'蒸餅',C20:'炊餅',C21:'蜜餞',C22:'茶水'};
for(const [id,goods] of Object.entries(vendorGoods))profiles[id]={intro:[`我正照看這攤${goods}，先生不妨慢慢看。`,`今夜遊人多，這些${goods}也要仔細準備。`,`攤前留了位置，請先歇步看看${goods}。`],topics:id==='C17'?['lantern','craft','companions']:['food','companions','roads']};
const places={lantern:'燈市的光亮一直映到街口。',avenue:'車馬經過，街旁的人便互相讓路。',dance:'不遠處的鼓點仍在一聲聲傳來。',adornment:'同行的人正在燈下停步賞看。',moon:'河面晃動著細碎的燈影。',alley:'這一帶的腳步聲已經稀疏了。'};
const activityLines={
 music:['我正留意鼓點與舞隊的呼應','我在細看這一回的表演','我正聽著樂聲，看魚龍燈轉動','這邊的演出很值得停步欣賞'],
 lantern:['我正在細看花燈的形狀','我正留意燈影如何搖動','我想再看看這些亮著的彩燈','眼前的花燈使人不願匆忙走過'],
 food:['我正在留意眼前的茶食','我想慢慢嚐一嚐這些點心','這邊的茶食香氣很宜人','我正看著這些新備好的食品'],
 moon:['我正在看水面與月光','我想在月色下多留片刻','這一帶的月影看得很清楚','我正留意月光慢慢移換的位置'],
 craft:['我正留意材料與接合的細處','我正在分辨這件物品的做法','這門手藝要肯在細處花心思','我正看著骨架與表面的配合'],
 companions:['我正陪著同行的人慢慢遊賞','我正在等伙伴一同往前走','我們正商量下一處看甚麼','與家人朋友同遊，沿途都有趣味'],
 hair:['我正看著頭飾在燈下的模樣','我正在留意雪柳與金縷的細處','這些輕巧頭飾與燈影很相襯','我正欣賞蛾蝶形飾物的巧思'],
 roads:['我正留意往來的車馬和行人','我正在看前方道路的情形','今夜沿街行走，要多留心彼此','我正等著路上的人走得疏一些'],
 quiet:['我正聽著遠處漸低的人聲','我想在這片疏燈下安靜片刻','這裡的風聲和水聲分外清楚','我正看著熱鬧之外的夜色'],
};
const answerPairs={
 lantern:['河邊很宜細看，水中的倒影與枝頭花燈各有趣味','我較喜愛魚燈，轉動時彷彿也有了游動的神態','燈光映在人們臉上的時候，尋常街角也顯得溫暖'],
 food:['甜食可以配茶，若想吃得暖些，不妨先看看熱食攤','甚好，找個穩妥位置坐下，再趁暖慢慢品嚐','攤前可以問清楚，再挑剛備好的來嚐，不必急著趕路'],
 music:['聽見了，鼓點與樂聲都從舞場那邊傳來','最要緊的是前後呼應，持燈的人須同時留意鼓點與伙伴','遊人的興致還很濃，這一段樂聲大概還會延續片刻'],
 moon:['這裡望向河面，月光與水紋都看得清楚','燈火使人親近，月色則讓心慢慢安靜，兩者各有可愛之處','好，在這裡停一停，便更容易看出月影的變化'],
 roads:['沿主街可以看見燈市、攤販與舞場，過橋又有兩岸風景','多謝提醒，車馬經過時先讓到一旁，大家才走得安穩','橋上看水、橋邊看舟，各座橋都有值得停步的景致'],
 craft:['確實費些工夫，先把骨架與接合做好，外表的巧思才有依託','請細看材料如何相接，許多功夫都藏在不顯眼的地方','最在意的是做得穩妥，材料與尺寸都要耐心分辨'],
 companions:['我們打算沿主街慢行，看過攤位，再到橋邊賞景','有人一同說笑，再尋常的路也會多幾分樂趣','河邊的月影很使人流連，舞場的樂聲也值得再聽一回'],
 hair:['確是如此，細線與薄片相互映照，近看才能分辨其中巧思','雪柳的細長形狀會隨腳步輕搖，顯得格外輕盈','我各有喜愛，蛾蝶形飾物活潑，金色絲縷則在燈下更顯細緻'],
 quiet:['是的，離長街稍遠，風聲與水聲便都分明了','我喜愛這片疏落燈光，安靜處也有值得細看的景致','不妨在此歇步，無須隨著人潮匆忙前行'],
};
function currentTopic(item,profile,context,n){
 const k=item.behavior?.kind,task=context.task||item.behavior?.task||'';
 if(item.asset==='C16')return 'quiet';
 if(context.task&&['stroll','eat','watch','chat'].includes(k)){
  if(/魚龍|表演/.test(task))return 'music';if(/賞月|河畔/.test(task))return 'moon';if(/頭飾/.test(task))return 'hair';
  if(/小吃|飲茶|吃點心|攤位/.test(task))return 'food';if(/賞燈/.test(task))return 'lantern';
  if(/馬車|沿街/.test(task))return 'roads';if(/閒談/.test(task))return 'companions';
 }
 if(['drum','flute','stageDance','perform'].includes(k)||k==='watch'&&item.zone==='dance'&&!item.role.includes('兔子燈'))return 'music';
 if(k==='picnic')return 'food';if(k==='play'||item.quayActivity==='releaseLotus'||item.role.includes('兔子燈'))return 'lantern';
 if(k==='moonGaze')return 'moon';if(k==='gardenChat'||k==='family')return 'companions';
 if(k==='craft')return 'craft';if(item.asset==='C04')return 'hair';
 if(k==='vendor'||k==='hawker')return item.asset==='C17'?'lantern':'food';
 if(k==='drive')return 'roads';if(k==='maidenGroup')return context.moving?'companions':'hair';
 if(/魚龍|表演/.test(task))return 'music';if(/賞月|河畔/.test(task))return 'moon';if(/頭飾/.test(task))return 'hair';
 if(/小吃|飲茶|吃點心/.test(task))return 'food';if(/賞燈/.test(task))return 'lantern';
 return profile.topics[n%profile.topics.length];
}
export function conversationTurn(item,zone,turn=0,_topic=null,context={}){
 const profile=profiles[item.asset];if(!profile)throw new Error('缺少人物對話：'+item.asset);
 const index=Number(item.instance.slice(-3)),n=turn+index,topic=currentTopic(item,profile,context,n);
 let identity=profile.intro[n%profile.intro.length].replace(/[。？！]$/,'');
 if(item.stagePerformance?.kind==='dance')identity=item.asset==='C08'?['我方才在樂臺上揮袖踏步','我正隨著這一段鼓點踏步','方才轉身時，我也在留意舞隊的呼應'][n%3]:['我正與臺上的伙伴配合舞步','我在等下一段樂聲帶起袖影','方才的舞步要與伙伴一同轉換'][n%3];
 if(item.parkActivity?.kind==='picnic')identity=['我正坐在地席上吃些點心','我們在這裡擺了茶食，邊歇步邊賞景','我與同行的人在席邊分嚐點心'][n%3];
 let action=context.moving&&context.task&&!['perform','stageDance'].includes(item.behavior?.kind)?'我正準備'+context.task.replace(/^前往/,''):activityLines[topic][Math.floor(n/3)%4];
 const kind=item.behavior?.kind;
 if(kind==='perform')action=['我正握穩燈桿，隨鼓點移步','我正看著相鄰伙伴的步伐，讓燈身轉得連貫','我正配合樂聲調整持燈的方向','我正留意燈桿與前後舞隊的距離'][Math.floor(n/3)%4];
 if(kind==='flute')action=['我正以笛聲接應舞隊的節拍','我正留意換氣，讓樂句接得平穩','我正隨著鼓點持笛吹奏','我正與臺上的鼓手配合這一段樂聲'][Math.floor(n/3)%4];
 if(kind==='drum')action=['我正擊鼓，讓舞隊聽清步伐的節拍','我正看著舞隊轉身，調整下一記鼓點','我正與吹奏者配合這一段節奏','我正握穩鼓槌，讓前後鼓點相互呼應'][Math.floor(n/3)%4];
 if(kind==='stageDance')action=['我正揮袖踏步，與臺上的伙伴配合','我正隨著鼓點轉身','我正留意下一段樂聲，準備接續舞步','我正以袖影和步伐回應樂聲'][Math.floor(n/3)%4];
 const ending=['這一夜確有許多可細看的地方','先生不妨也留意其中的趣味','慢些欣賞，更容易看見細處'][Math.floor(n/12)%3];
 const text=identity+'；'+action+'，'+ending+'。';
 const choices=topics[topic].q.map((question,k)=>{
  let reply=answerPairs[topic][k];
  if(vendorGoods[item.asset]&&topic==='food'&&k===2)reply=`我會留意這攤${vendorGoods[item.asset]}的火候與新鮮，先生可以慢慢挑選`;
  if(context.hint?.text)reply+='；'+context.hint.text;
  return {topic,text:question,response:reply+'。',hint:context.hint?.id||null};
 });
 return {text,topic,choices};
}
export function canConverse(item){return item.asset.startsWith('C')&&item.asset!=='C01'&&!!profiles[item.asset];}
