/**
 * Traditional → Simplified Chinese normalisation.
 *
 * A `zh` reader who gets a Traditional post is reading the wrong variant, and
 * asking the model to convert it pays for a call to do something a character
 * map does exactly. Converting before the gate also means a pure Traditional
 * post is recognised as Chinese at all — the gate saw Han script, called it the
 * reader's language, and the reward card was served in Traditional.
 *
 * The table is the character-level subset of OpenCC's `t2s` dictionary that
 * social and crypto posts actually use. It is deliberately in-repo: the full
 * dictionary is ~6 MB and would land on the Edge cold path for every request.
 * Unmapped characters pass through unchanged, which is safe — the text simply
 * stays as written instead of being corrupted by a guess. One-to-many
 * simplifications (乾/幹/干, 著/着) are omitted for the same reason.
 */
const TRADITIONAL_TO_SIMPLIFIED_PAIRS = [
  "個个們们這这來来說说時时會会為为麼么對对開开關关於于與与從从沒没現现發发學学參参",
  "國国點点電电話话車车過过還还進进賣卖買买錢钱賺赚塊块場场幣币鏈链網网獎奖勵励額额",
  "價价總总数数據据應应該该讓让誰谁問问题题樣样種种簡简单单確确認认證证轉转帳账戶户儲储",
  "備备億亿萬万兩两夠够詳详細细資资產产註注冊册領领實实际际觀观众众訂订閱阅瀏浏覽览選选",
  "擇择設设幫帮聯联絡络條条隱隐權权載载檔档圖图視视頻频廣广銷销務务業业辦办頁页啟启动动",
  "覺觉興兴愛爱歡欢慶庆節节聖圣誕诞復复練练習习錯错誤误標标驗验賞赏銀银銅铜鐵铁貝贝購购",
  "願愿邊边裡里氣气隊队軍军員员約约簽签遞递減减損损盡尽決决賽赛週周準准熱热溫温島岛灣湾",
  "縣县鄉乡鎮镇醫医藥药衛卫護护術术職职稱称級级競竞爭争統统紀纪錄录響响舊旧壞坏歲岁歷历",
  "舉举僅仅幾几內内劃划則则剛刚創创劇剧勞劳勢势勸劝匯汇區区協协卻却嚴严團团圍围園园圓圆",
  "執执堅坚夢梦奪夺奮奋婦妇孫孙寧宁寫写寶宝將将專专尋寻導导屆届屬属師师帶带庫库廢废彈弹",
  "強强歸归當当療疗礎础礙碍禮礼穩稳窮穷筆笔築筑籌筹糾纠組组終终結结給给絕绝紀纪絲丝綁绑",
  "綜综綠绿維维緒绪線线編编緣缘縮缩織织續续繼继罰罚罷罢義义聽听腦脑腳脚臉脸臨临艱艰藝艺",
  "蘭兰處处號号蟲虫衝冲補补裝装製制複复見见規规親亲觸触計计訓训記记訪访許许訴诉診诊詞词",
  "試试詩诗誠诚課课調调談谈請请論论謀谋講讲謝谢識识譜谱譯译議议讀读變变讚赞豐丰負负財财",
  "責责貨货販贩貪贪貫贯貴贵費费貼贴賀贺貿贸賓宾賜赐賠赔賢贤質质賴赖贈赠贊赞贏赢趕赶趨趋",
  "跡迹踐践軌轨軟软較较輔辅輕轻輛辆輝辉輩辈輪轮輸输辭辞農农連连遊游運运達达違违遠远適适",
  "遲迟遺遗遼辽邁迈邏逻郵邮釋释鐘钟長长門门閉闭閒闲間间闆板陣阵陸陆陽阳隨随險险雙双雜杂",
  "雞鸡離离難难靜静韓韩頂顶項项順顺須须預预頭头顆颗顏颜類类顧顾顯显風风飛飞餘余館馆馬马",
  "駕驾騎骑驚惊體体髮发鬥斗魚鱼鳥鸟麗丽麥麦黃黄黨党齒齿齡龄龍龙龜龟倉仓儀仪偉伟側侧偵侦",
  "傳传債债傷伤傾倾償偿優优兇凶兒儿凍冻凱凯別别刪删劑剂勁劲勝胜喬乔嗎吗嗚呜嗆呛誇夸奧奥",
  "媽妈嬰婴寬宽屍尸層层崗岗嶼屿帥帅幹干廳厅張张彆别彌弥彎弯彙汇徑径徹彻徵征憐怜憂忧懷怀",
  "態态懇恳戲戏戰战紮扎掃扫掛挂採采換换揮挥搖摇搶抢摯挚摟搂摳抠撈捞撐撑撥拨撫抚擔担擠挤",
  "擬拟擴扩擺摆擾扰攜携攤摊攪搅敗败斂敛斷断無无晉晋曉晓曆历書书棄弃棟栋楊杨榮荣構构槍枪",
  "樂乐樞枢樹树橋桥機机橫横檢检櫃柜櫥橱權权歐欧殺杀毀毁氣气漢汉湯汤溝沟滅灭滬沪滯滞滿满",
  "漁渔漲涨潔洁潑泼潤润潛潜澀涩澤泽濁浊濃浓濕湿濟济濤涛濫滥濱滨灑洒灘滩災灾營营燦灿燒烧",
  "燈灯燙烫燭烛牆墙獲获獨独獄狱環环瑪玛畫画異异疊叠瘋疯瘍疡癒愈皺皱盜盗盞盏監监盤盘盧卢",
  "睜睁矚瞩碼码磚砖祿禄禍祸禪禅積积穀谷竊窃範范籠笼粵粤糧粮紅红紋纹納纳紐纽純纯紗纱紙纸",
  "紛纷細细統统經经綱纲綴缀綿绵緊紧緩缓締缔緬缅縛缚縫缝績绩繞绕繡绣繩绳繪绘繫系繳缴罵骂",
  "聲声聳耸脅胁脈脉脫脱臘腊臺台艙舱艦舰莊庄華华萊莱葉叶蓋盖蓮莲蔭荫蕭萧薑姜藍蓝蘇苏蘋苹",
  "虛虚詠咏誦诵諒谅諮谘諺谚諾诺諧谐謂谓謠谣謎谜謙谦謹谨譽誉豬猪貢贡貸贷賈贾賤贱賦赋贖赎",
  "贛赣趙赵隻只嚮向囑嘱懲惩懸悬據据攏拢暉晖曠旷梟枭楓枫欽钦殲歼殯殡毆殴氫氢決决沒没湧涌",
  "瀟潇燦灿癥症皚皑矯矫磚砖稅税穀谷竅窍筍笋箏筝簾帘粵粤絨绒緞缎縷缕繃绷罈坛聶聂膠胶膠胶",
  "莊庄葦苇薑姜蠟蜡衊蔑襯衬覓觅詐诈詭诡誣诬諜谍謊谎譚谭豐丰貳贰貶贬賞赏贍赡跆跆蹟迹軀躯",
  "軒轩軻轲輿舆轄辖轎轿釀酿鈔钞鉤钩銜衔鋁铝鋪铺鋒锋鋼钢錦锦鍵键鍾钟鑄铸鏡镜鑰钥閩闽閻阎",
  "闡阐陝陕隴陇霽霁靂雳靄霭韌韧韻韵頌颂頒颁頓顿頗颇頸颈顛颠颱台飆飙饋馈饒饶駐驻騷骚驟骤",
  "鬍胡魘魇鮑鲍鯨鲸鴉鸦鴨鸭鵝鹅鷹鹰鹽盐麵面麼么"
];

const TRADITIONAL_TO_SIMPLIFIED = new Map<string, string>();

for (const row of TRADITIONAL_TO_SIMPLIFIED_PAIRS) {
  const characters = [...row];

  for (let index = 0; index + 1 < characters.length; index += 2) {
    TRADITIONAL_TO_SIMPLIFIED.set(characters[index], characters[index + 1]);
  }
}

const HAN_CHARACTER_REGEX = /[\u3400-\u4dbf\u4e00-\u9fff]/gu;

/** Traditional characters present in the text, in first-seen order. */
const findTraditionalCharacters = (text: string): string[] => {
  const found: string[] = [];

  for (const character of text) {
    if (TRADITIONAL_TO_SIMPLIFIED.has(character)) {
      found.push(character);
    }
  }

  return found;
};

/**
 * True when the text carries Traditional-only characters. A single one is
 * enough: "👑 空投 by 永續" uses 續, and the reader of a `zh` feed should not
 * have to read it as Traditional.
 */
export const isTraditionalChinese = (text: string): boolean =>
  findTraditionalCharacters(text).length > 0;

export const toSimplifiedChinese = (text: string): string => {
  if (!text || !TRADITIONAL_TO_SIMPLIFIED.size) {
    return text;
  }

  let converted = "";

  for (const character of text) {
    converted += TRADITIONAL_TO_SIMPLIFIED.get(character) ?? character;
  }

  return converted;
};

/**
 * Share of the letters that are Han characters. Used by the output validator to
 * catch a Chinese post translated into Japanese (kana) or into English.
 */
export const hanCharacterShare = (text: string): number => {
  const letters = text.match(/\p{L}/gu);

  if (!letters?.length) {
    return 0;
  }

  return (text.match(HAN_CHARACTER_REGEX)?.length ?? 0) / letters.length;
};
