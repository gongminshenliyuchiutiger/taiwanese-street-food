/**
 * 臺灣街頭小吃 3D 遊戲系統 - 九大擬真夜市攤位資料庫、文化手札與在地臺味臺詞
 * 全站圖示皆使用 Font Awesome 6 Free class
 */

export const CUSTOMER_NAMES = [
  '夜市饕客小陳',
  '夜衝大學生阿豪',
  '美食部落客米妮',
  '下班厭世林小姐',
  '外國觀光客傑克',
  '巷口老饕王伯伯',
  '健身巨巨阿凱',
  '手搖飲常客小美',
  '趕高鐵的工程師',
  '必比登秘密評審'
];

export const CUSTOMER_PERSONAS = [
  { name: '巷口老饕王伯伯', type: 'regular', badge: '熟客老樣子', avatar: 'fa-solid fa-user-tie', tipMult: 1.5 },
  { name: '手搖飲常客小美', type: 'regular', badge: '熟客老樣子', avatar: 'fa-solid fa-mug-saucer', tipMult: 1.4 },
  { name: '趕高鐵的工程師', type: 'rush', badge: '趕車急單', avatar: 'fa-solid fa-person-running', tipMult: 1.8 },
  { name: '下班厭世林小姐', type: 'normal', badge: '療癒宵夜', avatar: 'fa-solid fa-face-tired', tipMult: 1.2 },
  { name: '健身巨巨阿凱', type: 'picky', badge: '極度挑嘴', avatar: 'fa-solid fa-dumbbell', tipMult: 1.3 },
  { name: '美食公道伯', type: 'picky', badge: '犀利講評', avatar: 'fa-solid fa-glasses', tipMult: 1.4 },
  { name: '夜衝大學生阿豪', type: 'normal', badge: '大胃王', avatar: 'fa-solid fa-graduation-cap', tipMult: 1.1 },
  { name: '美食部落客米妮', type: 'normal', badge: '拍照打卡', avatar: 'fa-solid fa-camera-retro', tipMult: 1.3 },
  { name: '外國觀光客傑克', type: 'normal', badge: '首次逛夜市', avatar: 'fa-solid fa-earth-americas', tipMult: 1.3 },
  { name: '必比登秘密評審', type: 'picky', badge: '神秘評審', avatar: 'fa-solid fa-user-secret', tipMult: 2.0 }
];

export const REGULAR_QUOTES = [
  '頭家，不用多問，老樣子來一份！',
  '我又來報到了～照上次那個配方幫我弄就好！',
  '今天也是老樣子喔，頭家你應該還記得我吧？'
];

export const RUSH_QUOTES = [
  '老闆拜託快一點！我高鐵還有 10 分鐘要開了！',
  '頭家救命，這單趕時間，做好直接幫我打包！',
  '後面還有人在催，手腳俐落一點啊頭家！'
];

export const PICKY_QUOTES = [
  '我這個人很講究的，熟度跟配料差一點都不行喔！',
  '聽說你們這攤很強，我來幫大家實測看看是不是過譽！',
  '少一味都不行，我要吃最道地的黃金比例！'
];

export const CHEF_STAMPS = [
  { minCombo: 1, title: '在地好評', icon: 'fa-solid fa-thumbs-up' },
  { minCombo: 3, title: '排隊名店', icon: 'fa-solid fa-fire' },
  { minCombo: 5, title: '必比登推薦', icon: 'fa-solid fa-award' },
  { minCombo: 8, title: '臺灣夜市神廚', icon: 'fa-solid fa-crown' }
];

export const STALLS = [
  {
    id: 'cotton-candy',
    name: '古早味棉花糖',
    shortName: '棉花糖',
    icon: 'fa-solid fa-cloud',
    signColor: '#ff4fa3',
    roofColor: '#db2777',
    basePrice: 50,
    upgradeBaseCost: 120,
    desc: '選擇指定糖粉口味，轉動竹籤捲出蓬鬆雲朵糖絲至完美大小！',
    culture: {
      taiwanese: 'mî-hoe-thn̂g（綿花糖）',
      nightMarket: '士林夜市・羅東夜市・各大廟會',
      story: '早期臺灣廟口與夜市最受孩子歡迎的夢幻甜食，砂糖在高溫離心轉盤中化為纖細如雲的糖絲，入口即化的甜香承載著無數人的童年記憶。',
      tip: '老闆手腕要穩、轉速均勻，捲出的雲朵才會又大又蓬鬆！'
    },
    quotes: [
      '頭家！我要一枝大朵一點的棉花糖，拍照超可愛！',
      '老闆，這個顏色幫我捲澎一點喔！',
      '小時候逛夜市最愛吃這味了，麻煩你啦！'
    ],
    flavors: [
      { id: 'pink', label: '草莓粉', hex: '#ff69b4', colorNum: 0xff69b4 },
      { id: 'blue', label: '蘇打藍', hex: '#38bdf8', colorNum: 0x38bdf8 },
      { id: 'white', label: '原味白', hex: '#f8fafc', colorNum: 0xf8fafc },
      { id: 'green', label: '哈密瓜綠', hex: '#4ade80', colorNum: 0x4ade80 }
    ]
  },
  {
    id: 'tanghulu',
    name: '晶瑩糖葫蘆',
    shortName: '糖葫蘆',
    icon: 'fa-solid fa-candy-cane',
    signColor: '#ef4444',
    roofColor: '#b91c1c',
    basePrice: 60,
    upgradeBaseCost: 150,
    desc: '依客人順序串上新鮮水果，裹上滾燙麥芽糖並冰鎮出脆甜糖衣！',
    culture: {
      taiwanese: 'thn̂g-hôo-lôo（糖葫蘆）',
      nightMarket: '饒河街夜市・寧夏夜市・逢甲夜市',
      story: '臺灣夜市將傳統冰糖葫蘆改良，選用大湖草莓、聖女番茄夾蜜餞化應子與多汁葡萄，薄脆如玻璃般的麥芽糖殼咬下會發出清脆咔滋聲。',
      tip: '糖衣要薄而均勻，冰鎮定型後才不會黏牙喔！'
    },
    quotes: [
      '老闆！草莓跟番茄串起來最酸甜解膩了！',
      '糖衣幫我裹脆一點，咬下去要咔滋咔滋的！',
      '這串看起來亮晶晶的，照我點的順序串喔！'
    ],
    fruits: [
      { id: 'strawberry', label: '大湖草莓', hex: '#ef4444', colorNum: 0xe11d48 },
      { id: 'tomato', label: '聖女番茄', hex: '#f97316', colorNum: 0xf97316 },
      { id: 'grape', label: '巨峰葡萄', hex: '#8b5cf6', colorNum: 0x7c3aed }
    ]
  },
  {
    id: 'takoyaki',
    name: '章魚小丸子',
    shortName: '章魚燒',
    icon: 'fa-solid fa-circle-dot',
    signColor: '#f59e0b',
    roofColor: '#b45309',
    basePrice: 70,
    upgradeBaseCost: 180,
    desc: '倒入麵糊與章魚塊，精準翻面煎到金黃酥脆，再淋上招牌醬汁與舞動柴魚！',
    culture: {
      taiwanese: 'chiong-hî-sio（章魚燒）',
      nightMarket: '逢甲夜市・瑞豐夜市・花園夜市',
      story: '從臺中逢甲夜市發跡紅遍全臺的臺式章魚小丸子，與日本軟嫩口感不同，臺灣人特愛半油煎到外皮金黃微脆，再擠上滿滿美乃滋與會跳舞的柴魚片！',
      tip: '剛起鍋極燙，熱氣會讓上方的柴魚片像跳舞般擺動！'
    },
    quotes: [
      '頭家，章魚燒幫我煎恰恰（酥脆）一點，柴魚多放些！',
      '遠遠就聞到煎麵糊的香味了，來一盒！',
      '美乃滋跟醬汁幫我淋均勻喔，好期待！'
    ],
    sauces: [
      { id: 'original', label: '照燒美乃滋', hex: '#b45309', colorNum: 0x92400e },
      { id: 'wasabi', label: '嗆辣芥末', hex: '#84cc16', colorNum: 0x65a30d },
      { id: 'seaweed', label: '特濃海苔粉', hex: '#15803d', colorNum: 0x166534 }
    ]
  },
  {
    id: 'steak',
    name: '經典夜市牛排',
    shortName: '夜市牛排',
    icon: 'fa-solid fa-fire-burner',
    signColor: '#dc2626',
    roofColor: '#7f1d1d',
    basePrice: 170,
    upgradeBaseCost: 260,
    desc: '黑鐵板滋滋作響！掌控牛排目標熟度翻面，搭上鐵板麵、三色豆、荷包蛋與熱醬汁！',
    culture: {
      taiwanese: 'gû-pâi（牛排）',
      nightMarket: '全臺各大夜市靈魂霸主',
      story: '臺灣獨創的平價鐵板牛排文化！炙熱鑄鐵盤上滋滋冒煙，一定要配上半熟荷包蛋、黃色鐵板麵、三色豆，以及黑胡椒加蘑菇的「綜合雙醬」，記得用紙巾擋油煙！',
      tip: '淋醬瞬間的「滋——」聲與撲鼻香氣，是臺灣夜市最迷人的交響樂。'
    },
    quotes: [
      '老闆，牛排熟度幫我抓準喔！蛋不要太熟，謝謝！',
      '逛夜市不吃一客滋滋作響的鐵板牛排怎麼行！',
      '頭家，醬汁淋下去冒煙的時候最香了！'
    ],
    doneness: [
      { id: 'medium-rare', label: '五分熟', min: 45, max: 65 },
      { id: 'medium', label: '七分熟', min: 66, max: 84 },
      { id: 'well-done', label: '全熟', min: 85, max: 100 }
    ],
    sauces: [
      { id: 'pepper', label: '黑胡椒醬', hex: '#451a03', colorNum: 0x3b1d0a },
      { id: 'mushroom', label: '蘑菇醬', hex: '#c2410c', colorNum: 0xb45309 },
      { id: 'mixed', label: '綜合雙醬', hex: '#7c2d12', colorNum: 0x6b2c12 }
    ]
  },
  {
    id: 'noodles',
    name: '古早味陽春麵',
    shortName: '陽春麵',
    icon: 'fa-solid fa-bowl-rice',
    signColor: '#eab308',
    roofColor: '#a16207',
    basePrice: 65,
    upgradeBaseCost: 160,
    desc: '熱滾大鍋川燙 Q 彈麵條，精準撈起淋上肉燥高湯、蔥花與客人指定的古早味配料！',
    culture: {
      taiwanese: 'iông-chhun-mī（陽春麵）',
      nightMarket: '基隆廟口・臺南國華街・巷口麵攤',
      story: '看似樸實卻最考驗功力的臺灣國民麵食。清甜大骨湯頭淋上一匙紅蔥頭肉燥、撒上翠綠蔥花，搭配切半滷蛋、燙青菜與彈牙貢丸，是深夜最撫慰人心的溫暖滋味。',
      tip: '切仔麵竹簍甩水俐落，麵條才不會糊掉，保留最佳 Q 彈度！'
    },
    quotes: [
      '頭家，來一碗熱呼呼的陽春麵，麵不要煮太爛喔！',
      '下班最想吃一碗有肉燥跟蔥花的古早味麵了！',
      '老闆，幫我照單加料，高湯多一點謝謝！'
    ],
    noodleTypes: [
      { id: 'wide', label: '陽春寬麵' },
      { id: 'thin', label: '細白麵' }
    ],
    toppings: [
      { id: 'egg', label: '滷蛋', icon: 'fa-solid fa-egg' },
      { id: 'veggie', label: '燙青菜', icon: 'fa-solid fa-leaf' },
      { id: 'meatball', label: '新竹貢丸', icon: 'fa-solid fa-circle' }
    ]
  },
  {
    id: 'stinky-tofu',
    name: '脆皮臭豆腐',
    shortName: '臭豆腐',
    icon: 'fa-solid fa-cubes',
    signColor: '#f97316',
    roofColor: '#c2410c',
    basePrice: 70,
    upgradeBaseCost: 175,
    desc: '高溫油鍋酥炸至外酥內嫩，戳洞灌入招牌蒜泥醬汁，搭配滿山臺式酸甜泡菜！',
    culture: {
      taiwanese: 'chhàu-tāu-hū（臭豆腐）',
      nightMarket: '饒河街夜市・深坑老街・花蓮玉里',
      story: '「聞起來臭、吃起來香！」臺灣最具代表性的發酵美食。兩段式油溫炸出金黃酥脆空心外殼，中間戳洞塞滿蒜泥醬油與辣椒，再一口塞進冰涼脆口的臺式酸甜高麗菜泡菜，堪稱人間極品。',
      tip: '一定要把泡菜塞進臭豆腐洞裡一起咬下，才是最道地的老饕吃法！'
    },
    quotes: [
      '頭家！臭豆腐炸酥一點，泡菜幫我多夾一點啦！',
      '走進夜市還沒看到攤位就聞到香味了，給我一份！',
      '中間洞要戳深一點，蒜泥醬灌滿滿才夠味！'
    ],
    spiceLevels: [
      { id: 'garlic', label: '原味蒜泥醬', hex: '#78350f', colorNum: 0x5c260e },
      { id: 'spicy', label: '特調辣椒蒜泥', hex: '#dc2626', colorNum: 0xb91c1c }
    ]
  },
  {
    id: 'fried-chicken',
    name: '豪大香雞排',
    shortName: '香雞排',
    icon: 'fa-solid fa-drumstick-bite',
    signColor: '#fbbf24',
    roofColor: '#92400e',
    basePrice: 95,
    upgradeBaseCost: 210,
    desc: '厚切溫體大雞排下鍋炸到金黃咔滋脆，依客人口味撒上招牌調味粉與決定切不切！',
    culture: {
      taiwanese: 'ke-pâi（雞排）',
      nightMarket: '士林夜市・師大夜市・一中街',
      story: '比臉還大的臺灣奇蹟美食！厚切雞胸肉醃製入味後裹上地瓜粉酥炸，外層酥脆鎖住滾燙肉汁。在臺灣點雞排的經典靈魂拷問就是：「要切嗎？要加辣還是梅子粉？」',
      tip: '行家都說「不切」最能鎖住鮮甜肉汁，咬下瞬間小心燙口！'
    },
    quotes: [
      '老闆！雞排炸到金黃酥脆，粉幫我撒均勻喔！',
      '宵夜吃這塊罪惡感滿滿但超幸福，麻煩照我點的做！',
      '剛起鍋熱騰騰的雞排最無敵了，幫我注意切不切喔！'
    ],
    powders: [
      { id: 'pepper-salt', label: '招牌胡椒鹽', hex: '#e7e5e4', colorNum: 0xe7e5e4 },
      { id: 'plum', label: '甘甜梅子粉', hex: '#f472b6', colorNum: 0xf472b6 },
      { id: 'chili', label: '勁辣辣椒粉', hex: '#ef4444', colorNum: 0xef4444 }
    ],
    cutOptions: [
      { id: 'no-cut', label: '不切（鎖住肉汁）' },
      { id: 'cut', label: '切塊好入口' }
    ]
  },
  {
    id: 'tofu-pudding',
    name: '古早味手工豆花',
    shortName: '手工豆花',
    icon: 'fa-solid fa-bowl-food',
    signColor: '#fde047',
    roofColor: '#854d0e',
    basePrice: 55,
    upgradeBaseCost: 145,
    desc: '從傳統大木桶舀起綿密滑嫩豆花，淋上濃郁糖水或豆漿，鋪滿招牌古早味配料！',
    culture: {
      taiwanese: 'tāu-hoe（豆花）',
      nightMarket: '寧夏夜市・臺南安平・嘉義文化路',
      story: '遵循古法以非基改黃豆現磨沖製，裝在溫潤大木桶中保溫。一匙片起如絲綢般滑順入口，夏天配碎冰黑糖水、冬天搭暖胃老薑汁，嘉義派更鍾愛直接淋上濃醇無糖豆漿！',
      tip: '熬到入口即化的軟綿花生，是古早味豆花永遠的黃金搭檔。'
    },
    quotes: [
      '頭家，剛吃飽鹹食，來一碗滑嫩豆花當甜點最完美！',
      '大木桶舀出來的豆花就是特別有豆香味，幫我加料喔！',
      '糖水跟配料幫我裝滿滿，光看就覺得好好吃！'
    ],
    bases: [
      { id: 'brown-sugar', label: '古早味黑糖水', hex: '#92400e', colorNum: 0x78350f },
      { id: 'ginger', label: '暖心薑汁糖水', hex: '#d97706', colorNum: 0xb45309 },
      { id: 'soy-milk', label: '濃醇豆漿底', hex: '#fef3c7', colorNum: 0xfef3c7 }
    ],
    toppings: [
      { id: 'peanut', label: '軟綿花生', icon: 'fa-solid fa-seedling', colorNum: 0xd6a676 },
      { id: 'redbean', label: '蜜紅豆', icon: 'fa-solid fa-circle', colorNum: 0x7f1d1d },
      { id: 'boba', label: '黑糖粉圓', icon: 'fa-solid fa-braille', colorNum: 0x1c1917 }
    ]
  },
  {
    id: 'egg-cake',
    name: '古早味雞蛋糕',
    shortName: '雞蛋糕',
    icon: 'fa-solid fa-egg',
    signColor: '#fbbf24',
    roofColor: '#d97706',
    basePrice: 55,
    upgradeBaseCost: 140,
    desc: '濃郁雞蛋麵糊倒入鑄鐵烤模，依客人口味包入爆漿內餡，蓋模烘烤至金黃脆邊起鍋！',
    culture: {
      taiwanese: 'ke-nn̄g-ko（雞蛋糕）',
      nightMarket: '全臺夜市・放學巷口・菜市場口',
      story: '散發濃郁奶蛋焦香的臺灣國民散步甜食！用厚重鑄鐵雙面烤模現烤出外皮微脆、內裡鬆軟的雞蛋造型小點心，現代夜市更流行包入爆漿卡士達與牽絲起司，連邊緣的「脆皮裙邊」都超搶手！',
      tip: '烤到邊緣微焦金黃、打開烤模瞬間散發濃濃蛋香時起鍋最迷人！'
    },
    quotes: [
      '老闆！遠遠就聞到雞蛋糕的奶油蛋香了，來一份現烤的！',
      '頭家，邊邊那個脆脆的皮不要剪掉喔，最愛吃脆邊了！',
      '剛烤好熱騰騰還會爆漿的雞蛋糕最幸福啦！'
    ],
    fillings: [
      { id: 'original', label: '原味濃蛋香', hex: '#fde68a', colorNum: 0xfde68a },
      { id: 'custard', label: '爆漿卡士達', hex: '#facc15', colorNum: 0xfacc15 },
      { id: 'cheese', label: '牽絲起司', hex: '#fb923c', colorNum: 0xfb923c }
    ]
  },
  {
    id: 'bubble-tea',
    name: '手搖珍珠奶茶',
    shortName: '珍珠奶茶',
    icon: 'fa-solid fa-mug-hot',
    signColor: '#06b6d4',
    roofColor: '#0e7490',
    basePrice: 60,
    upgradeBaseCost: 150,
    desc: '臺灣國民手搖飲！依序加黑糖珍珠、選茶底與冰塊，強力手搖混合出杯！',
    culture: {
      taiwanese: 'tin-tsu-ling-tê（珍珠奶茶）',
      nightMarket: '臺中發源・風靡全世界的臺灣之光',
      story: '1980 年代誕生於臺灣的手搖飲奇蹟！將每日蜜漬熬煮的 Q 彈黑糖粉圓，融入濃郁茶香與香滑鮮奶，搭配獨步全球的「甜度冰塊客製化」，成為臺灣最具代表性的文化符號。',
      tip: '雪克杯高速手搖能打出綿密茶泡，讓奶香與茶韻完美融合！'
    },
    quotes: [
      '逛夜市手裡一定要有一杯珍奶才對味！',
      '老闆，黑糖珍珠多給我一匙，幫我搖均勻喔！',
      '這個茶底配珍珠真的超讚，謝謝頭家！'
    ],
    teas: [
      { id: 'black', label: '厚實紅茶拿鐵', hex: '#c08457', colorNum: 0xc08457 },
      { id: 'green', label: '茉莉奶綠', hex: '#a3b18a', colorNum: 0xa3b18a },
      { id: 'taro', label: '大甲芋頭奶', hex: '#c084fc', colorNum: 0xb794f4 }
    ],
    iceLevels: [
      { id: 'normal', label: '正常冰' },
      { id: 'less', label: '微冰去冰' }
    ]
  }
];

export function getStallById(id) {
  return STALLS.find((s) => s.id === id) || STALLS[0];
}

export function getChefStampForCombo(combo) {
  let picked = CHEF_STAMPS[0];
  for (const s of CHEF_STAMPS) {
    if (combo >= s.minCombo) picked = s;
  }
  return picked;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** 依照攤位類型隨機產生一位顧客的客製化訂單與臺味對話 */
export function generateOrderForStall(stallId, stallLevel = 1, lastRegularMemory = null) {
  const stall = getStallById(stallId);
  const persona = pickRandom(CUSTOMER_PERSONAS);
  // 只有該攤位已有過熟客記憶，且抽中 regular 人設時，才會觸發「老樣子」考驗（約 35% 機率避免太頻繁）
  const isRegularMystery = Boolean(lastRegularMemory && persona.type === 'regular' && Math.random() < 0.65);

  let customerQuote = pickRandom(stall.quotes || ['頭家，來一份招牌小吃！']);
  if (isRegularMystery) {
    customerQuote = pickRandom(REGULAR_QUOTES);
  } else if (persona.type === 'rush') {
    customerQuote = pickRandom(RUSH_QUOTES);
  } else if (persona.type === 'picky') {
    customerQuote = pickRandom(PICKY_QUOTES);
  }

  const priceMultiplier = 1 + (stallLevel - 1) * 0.35;
  const reward = Math.round(stall.basePrice * priceMultiplier);
  const basePatience = persona.type === 'rush' ? 36 : 52;

  const baseOrder = {
    stallId,
    customerName: persona.name,
    customerType: persona.type,
    customerBadge: persona.badge,
    customerAvatar: persona.avatar,
    tipMult: persona.tipMult,
    isRegularMystery,
    peekedHint: false,
    customerQuote,
    reward,
    maxPatience: basePatience + (stallLevel - 1) * 4,
    patience: basePatience + (stallLevel - 1) * 4
  };

  // 若為熟客老樣子，直接沿用該攤位上次記住的配方
  if (isRegularMystery && lastRegularMemory) {
    return {
      ...lastRegularMemory,
      ...baseOrder
    };
  }

  switch (stallId) {
    case 'cotton-candy': {
      const flavor = pickRandom(stall.flavors);
      return { ...baseOrder, flavor, targetMin: 72, targetMax: 95 };
    }
    case 'tanghulu': {
      const sequence = [
        pickRandom(stall.fruits),
        pickRandom(stall.fruits),
        pickRandom(stall.fruits)
      ];
      return { ...baseOrder, sequence };
    }
    case 'takoyaki': {
      const sauce = pickRandom(stall.sauces);
      return { ...baseOrder, sauce };
    }
    case 'steak': {
      const doneness = pickRandom(stall.doneness);
      const sauce = pickRandom(stall.sauces);
      return { ...baseOrder, doneness, sauce };
    }
    case 'noodles': {
      const noodleType = pickRandom(stall.noodleTypes);
      const shuffled = [...stall.toppings].sort(() => Math.random() - 0.5);
      const requiredToppings = shuffled.slice(0, 2);
      return { ...baseOrder, noodleType, requiredToppings };
    }
    case 'stinky-tofu': {
      const spice = pickRandom(stall.spiceLevels);
      return { ...baseOrder, spice, targetMin: 70, targetMax: 94 };
    }
    case 'fried-chicken': {
      const powder = pickRandom(stall.powders);
      const cutOption = pickRandom(stall.cutOptions);
      return { ...baseOrder, powder, cutOption, targetMin: 72, targetMax: 95 };
    }
    case 'tofu-pudding': {
      const base = pickRandom(stall.bases);
      const shuffled = [...stall.toppings].sort(() => Math.random() - 0.5);
      const requiredToppings = shuffled.slice(0, 2);
      return { ...baseOrder, base, requiredToppings };
    }
    case 'egg-cake': {
      const filling = pickRandom(stall.fillings);
      return { ...baseOrder, filling, targetMin: 70, targetMax: 94 };
    }
    case 'bubble-tea': {
      const tea = pickRandom(stall.teas);
      const ice = pickRandom(stall.iceLevels);
      return { ...baseOrder, tea, ice };
    }
    default:
      return baseOrder;
  }
}

const PERFECT_PRAISES = [
  { dishTitle: '巷口傳說級神作', comment: '這鍋氣跟比例直接衝破天靈蓋，明天帶全公司來排隊！' },
  { dishTitle: '阿嬤都會比讚的古早味', comment: '太神啦頭家！吃一口眼淚差點掉下來，這才是正港臺灣味！' },
  { dishTitle: 'Threads 爆紅排隊款', comment: '先別管熱量了，這份賣相跟口感根本必比登漏網之魚！' },
  { dishTitle: '頭家魂燃燒極品', comment: '火候抓得比阿基師還準，吃完直接原地續攤！' }
];

const DISASTER_REVIEWS = {
  burnt: [
    { dishTitle: '備長炭養生限定款', comment: '頭家…這黑到發亮是加了竹炭粉嗎？咬下去滿滿的焦慮感。' },
    { dishTitle: '火山口出土化石', comment: '消防隊等一下會不會過來關切？這脆度已經超越牙齒極限了。' }
  ],
  raw: [
    { dishTitle: '半生不熟勇者挑戰', comment: '這一口下去我感覺它還在跟我的胃打招呼…頭家你火有開嗎？' },
    { dishTitle: '生猛原味極簡派', comment: '雖然很新鮮沒錯，但這不是生魚片攤吧頭家？！' }
  ],
  wrongFlavor: [
    { dishTitle: '靈魂錯置混搭風', comment: '說好的口味呢？！你是不是偷看隔壁桌的點單做出來的？' },
    { dishTitle: '神秘實驗室特調', comment: '這組合太前衛了吧，吃下去的瞬間我懷疑了一下人生。' }
  ],
  missing: [
    { dishTitle: '極簡空氣感套餐', comment: '頭家你是不是漏放了靈魂配料？這空虛感比禮拜一上班還重。' },
    { dishTitle: '預算不足精簡版', comment: '雖然也不是不能吃，但總覺得少了一味，老闆你偷工減料喔！' }
  ],
  oversized: [
    { dishTitle: '巨無霸暈碳炸彈', comment: '這尺寸也太浮誇！拿在手上路人都在看，吃完直接睡到明天！' }
  ]
};

/** 根據失誤類型產生爆笑臺味評語與星等 */
export function buildTasteReview(isPerfect, issueTags = [], order = null) {
  if (isPerfect) {
    const picked = pickRandom(PERFECT_PRAISES);
    const regularBonusNote = order?.isRegularMystery && !order?.peekedHint ? '（沒看小抄就做出老樣子，熟客感動到快哭了！）' : '';
    return {
      stars: 5.0,
      tier: 'perfect',
      dishTitle: picked.dishTitle,
      comment: picked.comment + regularBonusNote
    };
  }

  // 依據錯誤標籤決定主要吐槽類型與扣星幅度
  const issueCount = Math.max(1, issueTags.length);
  const stars = Math.max(1.0, Number((4.0 - issueCount * 1.1).toFixed(1)));

  let category = 'missing';
  if (issueTags.includes('burnt')) category = 'burnt';
  else if (issueTags.includes('raw')) category = 'raw';
  else if (issueTags.includes('oversized')) category = 'oversized';
  else if (issueTags.includes('wrongFlavor')) category = 'wrongFlavor';

  const picked = pickRandom(DISASTER_REVIEWS[category] || DISASTER_REVIEWS.missing);
  return {
    stars,
    tier: stars <= 2.0 ? 'disaster' : 'ok',
    dishTitle: picked.dishTitle,
    comment: picked.comment
  };
}

/** 產生每日收攤結算報告稱號 */
export function getDailySummaryReport(stats) {
  const { servedCount, perfectCount, disasterCount, totalEarned, avgStars } = stats;
  const perfectRate = servedCount > 0 ? Math.round((perfectCount / servedCount) * 100) : 0;

  let stamp = '夜市新手頭家';
  let summaryQuote = '萬事起頭難，明天備料再戰！';

  if (servedCount === 0) {
    stamp = '佛系純觀賞頭家';
    summaryQuote = '今天一份都沒賣出去，原來是來夜市逛街散步的啊？';
  } else if (disasterCount >= 3 && disasterCount > perfectCount) {
    stamp = '暗黑料理界霸主';
    summaryQuote = '今天客人集體懷疑人生，隔壁藥局腸胃藥賣到缺貨！';
  } else if (perfectRate >= 80 && avgStars >= 4.5) {
    stamp = '排隊名店神廚';
    summaryQuote = 'Threads 已經洗版了！明天沒提早兩小時排隊根本吃不到！';
  } else if (totalEarned >= 800) {
    stamp = '夜市印鈔機老闆';
    summaryQuote = '手都快抽筋了但荷包賺飽飽，今晚直接加菜吃宵夜！';
  } else {
    stamp = '巷口暖心頭家';
    summaryQuote = '雖然偶爾手忙腳亂出點小包，但大家還是很喜歡你的人情味！';
  }

  return {
    perfectRate,
    stamp,
    summaryQuote
  };
}
