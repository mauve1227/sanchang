/* 食材替代规则
   ratio：1 份 from 换成几份 to（按用量算，不是按体积拍脑袋）
   cost ：代价 0–3，0 几乎无差别，3 只能应急
   limit：什么情况下这条不能用——这一栏比 why 更重要 */

window.SUBS = [
  /* ---------- 油脂 ---------- */
  { from: 'butter', to: 'oil', ratio: 0.8, cost: 1,
    why: '黄油含脂约 82%，其余是水和乳固体。等量换植物油要打八折，否则成品偏油。',
    limit: '烘焙里不能换——黄油的乳固体参与起酥和上色，换了结构就塌。炒菜、煎东西可以。' },

  { from: 'oil', to: 'butter', ratio: 1.2, cost: 2,
    why: '反过来要加量，同时会带进奶香和水分。',
    limit: '中式爆炒别用，黄油烟点低，容易焦黑发苦。' },

  /* ---------- 咸鲜调味 ---------- */
  { from: 'oyster', to: 'lightsoy', ratio: 0.7, cost: 1,
    why: '蚝油咸度约为生抽的七成，但带甜和稠度。10 毫升蚝油≈7 毫升生抽加 2 克糖。',
    limit: '需要蚝油挂汁发亮的菜（蚝油生菜）换完颜色偏暗，得补一点淀粉水。' },

  { from: 'lightsoy', to: 'salt', ratio: 0.15, cost: 1,
    why: '10 毫升生抽约含 1.5 克盐。换算时按含盐量算，不是按体积。',
    limit: '生抽还负责上色和鲜味，纯用盐颜色会发白，需要另加老抽。' },

  { from: 'darksoy', to: 'lightsoy', ratio: 1.0, cost: 1,
    why: '等量替换，咸度接近，但老抽的焦糖色没有了。',
    limit: '红烧类换完颜色浅，得靠炒糖色补，否则看着像水煮。' },

  { from: 'douban', to: 'chilipowder', ratio: 0.4, cost: 2,
    why: '豆瓣的辣度低但发酵香重。用辣椒面替代要减量，还得补盐。',
    limit: '鱼香、回锅这类靠豆瓣红油的菜，换了就没有那股酱香，只能算应急。' },

  { from: 'sweetbean', to: 'douban', ratio: 0.6, cost: 2,
    why: '甜面酱是甜咸发酵酱，豆瓣偏辣咸。减量并补糖，能凑出相近的酱香。',
    limit: '京酱肉丝换完会辣，不适合给孩子吃。' },

  /* ---------- 酸与酒 ---------- */
  { from: 'wine', to: 'beer', ratio: 1.0, cost: 1,
    why: '啤酒酒精度低但含麦芽糖，去腥够用，还会带一点甜。',
    limit: '要减少配方里的糖，否则成品偏甜。清蒸鱼用啤酒会盖住鱼味。' },

  { from: 'vinegar', to: 'ketchup', ratio: 1.5, cost: 3,
    why: '番茄酱有酸度也有甜度，应急能给酸味。',
    limit: '只适合糖醋类。凉拌、醋溜换了会有番茄味，完全不是那个菜。' },

  /* ---------- 淀粉与粉类 ---------- */
  { from: 'starch', to: 'flour', ratio: 1.5, cost: 2,
    why: '面粉的糊化能力弱于淀粉，要多放一半才挂得住。',
    limit: '勾芡用面粉汤会发浑发白，清汤类别用。上浆腌肉可以。' },

  /* ---------- 蛋白与肉 ---------- */
  { from: 'chickenleg', to: 'chickenbreast', ratio: 1.0, cost: 1,
    why: '等重替换，但鸡胸脂肪少、易柴，烹饪时间要缩短三分之一。',
    limit: '炖煮类（黄焖鸡）换完口感发干，需要多加油或改成滑炒。' },

  { from: 'chickenbreast', to: 'chickenleg', ratio: 1.0, cost: 0,
    why: '反过来几乎无损失，只是要多煮几分钟。',
    limit: '要求低脂的场合不合适。' },

  { from: 'porkbelly', to: 'pork', ratio: 1.0, cost: 2,
    why: '五花靠肥肉出油和软糯，纯瘦肉做出来干硬。',
    limit: '红烧肉、回锅肉不建议换。要换就补 20 克油，并缩短炖煮时间。' },

  { from: 'tenderloin', to: 'pork', ratio: 1.0, cost: 1,
    why: '里脊最嫩，普通猪肉纤维粗。切片后要多腌 10 分钟，加淀粉锁水。',
    limit: '快炒类（青椒肉丝）可以；糖醋里脊换完口感明显下降。' },

  { from: 'brisket', to: 'beef', ratio: 1.0, cost: 2,
    why: '牛腩带筋膜，炖久了出胶质；普通牛肉炖久了发柴。',
    limit: '炖煮时间要加 30 分钟，且水量要多。炒菜反向替换则要缩短时间。' },

  { from: 'ribs', to: 'pork', ratio: 1.0, cost: 2,
    why: '排骨的价值在骨边的肉和骨髓香，纯肉块煮汤味道薄。',
    limit: '排骨汤换完风味差一截，需要加姜和一点猪油补。' },

  { from: 'minced', to: 'pork', ratio: 1.0, cost: 1,
    why: '整肉自己剁，肥瘦比可控，口感比机器绞的好。',
    limit: '需要 3:7 肥瘦，全瘦会柴。' },

  /* ---------- 豆制品 ---------- */
  { from: 'tofu', to: 'firmtofu', ratio: 1.0, cost: 1,
    why: '嫩豆腐换老豆腐，口感从滑变实，但不容易碎。',
    limit: '皮蛋豆腐、蒸豆腐要嫩的，换了口感差很多。麻婆豆腐可以。' },

  { from: 'firmtofu', to: 'tofu', ratio: 1.0, cost: 2,
    why: '反过来容易碎，下锅前要用淡盐水泡一下定型。',
    limit: '煎豆腐别换，一翻就散。' },

  { from: 'yuba', to: 'driedtofu', ratio: 1.0, cost: 2,
    why: '腐竹有韧性和豆香，豆干偏硬偏咸。',
    limit: '腐竹要泡发，豆干不用。烧菜可以凑，凉拌不行。' },

  /* ---------- 蔬菜 ---------- */
  { from: 'tomato', to: 'ketchup', ratio: 0.2, cost: 2,
    why: '一个中等番茄约 150 克，风味接近 30 克番茄酱加 100 毫升水。',
    limit: '只能应急。番茄酱含糖含盐，要相应减少配方里的糖和盐，而且没有番茄的块状口感。' },

  { from: 'broccoli', to: 'cauliflower', ratio: 1.0, cost: 1,
    why: '同科，质地接近，焯水时间一样。',
    limit: '颜色和清甜味不同，成菜观感会变。' },

  { from: 'cauliflower', to: 'broccoli', ratio: 1.0, cost: 1,
    why: '反向同理，西兰花更易熟，焯水缩短 20 秒。',
    limit: '干锅花菜换西兰花容易炒烂。' },

  { from: 'pepper', to: 'chili', ratio: 1.0, cost: 1,
    why: '都是辣椒属，青椒不辣，尖椒辣。',
    limit: '给孩子吃、或者做虎皮青椒这类以青椒为主角的菜，换了会辣得没法吃。' },

  { from: 'chili', to: 'birdseye', ratio: 0.4, cost: 2,
    why: '小米辣辣度高一个量级，用量要减到四成以下。',
    limit: '要按个数算，不能按重量。一根小米辣≈两根尖椒的辣度。' },

  { from: 'cabbage', to: 'babycabbage', ratio: 1.0, cost: 1,
    why: '娃娃菜就是小棵的白菜，更嫩更甜。',
    limit: '炖菜、腌酸菜要用大白菜，娃娃菜一炖就烂。' },

  { from: 'headcabbage', to: 'cabbage', ratio: 1.0, cost: 1,
    why: '包菜和白菜都能手撕快炒，白菜出水更多。',
    limit: '手撕包菜换白菜会变成汤菜，要大火缩短时间。' },

  { from: 'mushroom', to: 'enoki', ratio: 1.0, cost: 2,
    why: '香菇有厚肉和浓郁香气，金针菇细长、出水多。',
    limit: '黄焖鸡这类靠香菇出味的菜，换金针菇味道会明显变淡。' },

  { from: 'potato', to: 'yam', ratio: 1.0, cost: 2,
    why: '都能切块炖，但山药黏液多、易糊汤。',
    limit: '炒土豆丝绝对不能换，山药一炒就断。' },

  /* ---------- 乳制品与甜味 ---------- */
  { from: 'milk', to: 'soymilk', ratio: 1.0, cost: 1,
    why: '等量替换，蛋白质接近，但豆浆有豆味。',
    limit: '做西式浓汤、烘焙不行，豆味会顶出来。燕麦粥、蒸蛋可以。' },

  { from: 'honey', to: 'sugar', ratio: 0.75, cost: 1,
    why: '蜂蜜甜度约为白糖的 1.3 倍，且含约 17% 的水。1 份蜂蜜≈0.75 份糖加 0.2 份水。',
    limit: '需要蜂蜜特殊香气的（烤鸡刷面）换完只是甜，没有光泽。' },

  { from: 'cheese', to: 'mayo', ratio: 1.0, cost: 2,
    why: '都是脂肪乳化体系，能提供顺滑和咸香。',
    limit: '需要拉丝或烤化的场合完全不行。三明治可以凑。' },

  /* ---------- 主食 ---------- */
  { from: 'noodle', to: 'pasta', ratio: 1.0, cost: 1,
    why: '都是小麦制品，意面更硬，煮的时间要加 3–4 分钟。',
    limit: '汤面换意面汤会浑，且吸汤。拌面、炒面可以。' },

  { from: 'rice', to: 'noodle', ratio: 1.0, cost: 3,
    why: '只剩主食功能，形态完全不同。',
    limit: '炒饭不能换。这条只在“要有个主食垫肚子”时成立。' },

  { from: 'vermicelli', to: 'ricecake', ratio: 1.0, cost: 3,
    why: '都吸汤汁，但年糕是块状，粉丝是丝状。',
    limit: '蚂蚁上树、蒜蓉扇贝不能换，形态是这道菜的一部分。' },

  /* ---------- 香辛与点缀 ---------- */
  { from: 'sichuan', to: 'pepperpowder', ratio: 1.0, cost: 2,
    why: '花椒是麻，胡椒是辣，两者完全不同。',
    limit: '麻婆豆腐、水煮肉片靠花椒的麻，换了就不是川菜了。只能算“有点辛香”。' },

  { from: 'scallion', to: 'onion', ratio: 0.5, cost: 2,
    why: '都是葱属，洋葱甜味重、水分多。',
    limit: '最后撒的葱花换不了，那是点缀和生香。炒菜爆锅可以。' },

  { from: 'cilantro', to: 'scallion', ratio: 1.0, cost: 2,
    why: '都能提供一抹生香，但香菜有特殊醛类气味。',
    limit: '不吃香菜的人本来就会去掉，不用替代。' },

  { from: 'nori', to: 'seaweed', ratio: 1.0, cost: 1,
    why: '都是海藻，紫菜薄、海带厚。',
    limit: '海带要提前泡发并多煮，紫菜下锅 30 秒就够。' },

  /* ---------- 应急 ---------- */
  { from: 'cola', to: 'sugar', ratio: 0.1, cost: 2,
    why: '可乐的作用是糖加焦糖色加酸。330 毫升可乐≈33 克糖。',
    limit: '要用糖加少量老抽加几滴醋兑水补，风味接近但气泡感没有。' },

  { from: 'beer', to: 'wine', ratio: 1.0, cost: 1,
    why: '反向替代，料酒去腥更直接，但没有麦芽香。',
    limit: '啤酒鸭这类以啤酒为主料的菜，换料酒风味完全不同。' }
];
