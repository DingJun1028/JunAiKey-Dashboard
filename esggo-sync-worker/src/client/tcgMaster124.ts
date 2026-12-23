// Auto-generated from dimension_courier_shufflekit_master_124.csv (124 official canon cards)
export interface TcgMasterCard {
  readonly id: string;
  readonly expansion: string;
  readonly name: string;
  readonly cardType: string;
  readonly subtype: string;
  readonly faction: string;
  readonly manaCost: number;
  readonly attack: string | null;
  readonly health: string | null;
  readonly rarity: 'C' | 'R' | 'SR' | 'SSR' | 'UR' | 'SEC';
  readonly themeStyle: string;
  readonly keywords: readonly string[];
  readonly rulesText: string;
  readonly flavorText: string;
}

export const TCG_MASTER_124: readonly TcgMasterCard[] = [
  {
    "id": "DC01-001",
    "expansion": "DC01",
    "name": "標準特派·荷米斯",
    "cardType": "隨從",
    "subtype": "神使",
    "faction": "光輝陣營",
    "manaCost": 3,
    "attack": "3",
    "health": "3",
    "rarity": "SSR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "速攻",
      "先攻"
    ],
    "rulesText": "進場時，使對手手牌中費用最高的 1 張牌獲得【封緘 1】（下回合費用 +2）。",
    "flavorText": "只要這座城市還有人等待真相，特快專遞就永遠不會打烊。"
  },
  {
    "id": "DC01-002",
    "expansion": "DC01",
    "name": "零度潛行·白銀荷米斯",
    "cardType": "隨從",
    "subtype": "刺客",
    "faction": "光輝陣營",
    "manaCost": 5,
    "attack": "5",
    "health": "3",
    "rarity": "SEC",
    "themeStyle": "Silver_Mono",
    "keywords": [
      "隱匿",
      "繞牆"
    ],
    "rulesText": "攻擊時無視護甲與反擊。此卡在場時，敵方無法觸發【陷阱卡】。",
    "flavorText": "在信號歸零的真空地帶，連影子都無法追上銀色刺針的軌跡。"
  },
  {
    "id": "DC01-003",
    "expansion": "DC01",
    "name": "耀金神官·使徒荷米斯",
    "cardType": "隨從",
    "subtype": "仲裁",
    "faction": "光輝陣營",
    "manaCost": 6,
    "attack": "3",
    "health": "7",
    "rarity": "UR",
    "themeStyle": "Auric_Gold",
    "keywords": [],
    "rulesText": "進場：將敵方所有費用 ≤ 2 的隨從洗回牌庫，我方手牌法術費用 -1。回合結束：抽 2 張牌。",
    "flavorText": "金線編織的不是裝飾，而是整座奧林匹斯網絡的底層律法。"
  },
  {
    "id": "DC01-004",
    "expansion": "DC01",
    "name": "便服巡行·調查員荷米斯",
    "cardType": "隨從",
    "subtype": "密探",
    "faction": "光輝陣營",
    "manaCost": 4,
    "attack": "4",
    "health": "4",
    "rarity": "SR",
    "themeStyle": "Urban_Green",
    "keywords": [],
    "rulesText": "進場：檢視對手手牌，複製其中 1 張法術加入手牌。每回合首次受到非致命傷時免疫並橫移 1 格。",
    "flavorText": "第七裝甲連封鎖了運河大橋，但他們永遠查不到早班電車的乘客名單。"
  },
  {
    "id": "DC01-005",
    "expansion": "DC01",
    "name": "白金極限·光速使徒",
    "cardType": "覺醒隨從",
    "subtype": "先驅",
    "faction": "光輝陣營",
    "manaCost": 5,
    "attack": "4",
    "health": "4",
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "超速攻",
      "雙重打擊"
    ],
    "rulesText": "第二次攻擊無視嘲諷。擊殺隨從後可 0 費回手，並在原地召喚 2/2 全息分身。",
    "flavorText": "耗時三分十二秒，比預計晚了四秒鐘——不過，依然準時送達。"
  },
  {
    "id": "DC01-006",
    "expansion": "DC01",
    "name": "機密公事包：原初協議",
    "cardType": "專屬寶具",
    "subtype": "飾品",
    "faction": "光輝陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SSR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "數據封存",
      "遺物移交"
    ],
    "rulesText": "被裝備者施加【封緘】的牌本回合無法被減費。裝備者離場時，抽 2 張牌並使主將獲得 3 點護盾。",
    "flavorText": "箱蓋彈開的瞬間，整座城市的警報屏由赤紅轉為純青。"
  },
  {
    "id": "DC01-007",
    "expansion": "DC01",
    "name": "純銀羽翼刺針手杖",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "光輝陣營",
    "manaCost": 1,
    "attack": "+1",
    "health": "0",
    "rarity": "SEC",
    "themeStyle": "Silver_Mono",
    "keywords": [
      "靜默破除",
      "零度刺擊"
    ],
    "rulesText": "攻擊無視目標【護甲】與減傷力場。自【隱匿】狀態發動攻擊時造成雙倍傷害且不顯形。",
    "flavorText": "沒有破空聲，也沒有火花；等警報響起時，切口早已凍結。"
  },
  {
    "id": "DC01-008",
    "expansion": "DC01",
    "name": "協議覆寫·四維同調",
    "cardType": "瞬發法術",
    "subtype": "指令",
    "faction": "光輝陣營",
    "manaCost": 1,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Platinum_Teal",
    "keywords": [],
    "rulesText": "選擇場上 1 個【荷米斯】，保留體質與裝備並覆寫為其餘三種形態之一（附帶該形態當回合進場特效）。",
    "flavorText": "不同街區需要不同的通行證，但執行任務的永遠是同一個人。"
  },
  {
    "id": "DC01-009",
    "expansion": "DC01",
    "name": "時空通關令：特急件",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "光輝陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "R",
    "themeStyle": "Platinum_Teal",
    "keywords": [],
    "rulesText": "將友方 1 個【荷米斯】移回手牌，使其下次打出費用 -2，並立即抽 1 張牌。",
    "flavorText": "抱歉，先生們。這是一封最高密級的加急信件。"
  },
  {
    "id": "DC01-010",
    "expansion": "DC01",
    "name": "水星全息殘影",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "光輝陣營",
    "manaCost": 1,
    "attack": null,
    "health": null,
    "rarity": "R",
    "themeStyle": "Urban_Green",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方宣告攻擊我方後排或主將時觸發：取消攻擊，召喚 0/2【嘲諷】誘餌承受傷害並擊退攻擊者 1 格。",
    "flavorText": "留在重力場中央的只是一隻倒計時手提箱，真正的信使早已站在鐘樓頂端。"
  },
  {
    "id": "DC01-011",
    "expansion": "DC01",
    "name": "智略神盾·雅典娜",
    "cardType": "隨從",
    "subtype": "指揮官",
    "faction": "秩序陣營",
    "manaCost": 5,
    "attack": "2",
    "health": "8",
    "rarity": "SSR",
    "themeStyle": "Aegis_Indigo",
    "keywords": [
      "嘲諷",
      "光學偏折"
    ],
    "rulesText": "友方同排隨從受到的所有傷害 -2。每當敵方攻擊此卡後，對攻擊者造成等同於此卡當前護甲值的反傷。",
    "flavorText": "戰術的最高境界，是在敵人扣下扳機前就已經算盡所有彈道。"
  },
  {
    "id": "DC01-012",
    "expansion": "DC01",
    "name": "絕對防線·智慧女神雅典娜",
    "cardType": "覺醒隨從",
    "subtype": "統帥",
    "faction": "秩序陣營",
    "manaCost": 7,
    "attack": "4",
    "health": "10",
    "rarity": "UR",
    "themeStyle": "Aegis_Indigo",
    "keywords": [
      "全場嘲諷",
      "神盾共鳴"
    ],
    "rulesText": "進場：為我方全場隨從賦予 3 點護甲，並翻開檢視敵方後場所有暗置陷阱卡。連攜：相鄰的【荷米斯】獲得【免疫單體指定】。",
    "flavorText": "埃癸斯之壁一旦展開，整座新亞歷山大城便是不可逾越的堡壘。"
  },
  {
    "id": "DC01-013",
    "expansion": "DC01",
    "name": "埃癸斯全息神盾",
    "cardType": "專屬防具",
    "subtype": "防具",
    "faction": "秩序陣營",
    "manaCost": 2,
    "attack": "+0",
    "health": "+3",
    "rarity": "SSR",
    "themeStyle": "Aegis_Indigo",
    "keywords": [
      "嘲諷",
      "能量吸收"
    ],
    "rulesText": "裝備者獲得 3 點護甲與【嘲諷】。每回合首次受到法術傷害時，將該傷害轉化為等量護甲值。",
    "flavorText": "六角形力場折射的不只是光線，還有敵人徒勞無功的攻勢。"
  },
  {
    "id": "DC01-014",
    "expansion": "DC01",
    "name": "機械貓頭鷹：戰術掃描",
    "cardType": "偵察隨從",
    "subtype": "造物",
    "faction": "秩序陣營",
    "manaCost": 1,
    "attack": "1",
    "health": "2",
    "rarity": "R",
    "themeStyle": "Aegis_Indigo",
    "keywords": [
      "飛行"
    ],
    "rulesText": "進場：檢視對手牌庫頂 3 張牌並調整其順序；若我方場上有【雅典娜】，額外抽 1 張牌。",
    "flavorText": "帕拉斯的鏡頭從不眨眼，暗網裡的任何小動作都無所遁形。"
  },
  {
    "id": "DC01-015",
    "expansion": "DC01",
    "name": "埃癸斯之壁：戰術封鎖線",
    "cardType": "指揮官指令",
    "subtype": "指令",
    "faction": "秩序陣營",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Aegis_Indigo",
    "keywords": [],
    "rulesText": "在己方前排三個格位各生成 1 個 0/2【嘲諷】全息防暴屏障。只要屏障存在，我方主將受到的法術傷害減半。",
    "flavorText": "第一道防線由鋼鐵與全息晶體鑄成，第二道則是女神的意志。"
  },
  {
    "id": "DC01-016",
    "expansion": "DC01",
    "name": "幾何彈道反制",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "秩序陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Aegis_Indigo",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方隨從發動攻擊或施放單體傷害法術時觸發：使該傷害減半，並將剩餘傷害全額反彈給攻擊者／敵方主將。",
    "flavorText": "角度偏差零點三度——這發砲彈現在屬於我們了。"
  },
  {
    "id": "DC01-017",
    "expansion": "DC01",
    "name": "輝耀狙擊·阿波羅",
    "cardType": "隨從",
    "subtype": "射手",
    "faction": "日光陣營",
    "manaCost": 4,
    "attack": "6",
    "health": "2",
    "rarity": "SSR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "遠程",
      "無傷反擊"
    ],
    "rulesText": "攻擊時不受反擊傷害，並對目標相鄰格位造成 2 點灼燒傷害。",
    "flavorText": "只要信標亮起，三公里外的鐘樓頂端就是我的最佳狙擊點。"
  },
  {
    "id": "DC01-018",
    "expansion": "DC01",
    "name": "日冕裁決·太陽神阿波羅",
    "cardType": "覺醒隨從",
    "subtype": "先驅",
    "faction": "日光陣營",
    "manaCost": 6,
    "attack": "7",
    "health": "4",
    "rarity": "UR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "超遠程",
      "貫穿"
    ],
    "rulesText": "進場：對所有被【封緘】或帶有負面狀態的敵方單位造成 4 點神聖傷害。連攜：荷米斯施加【封緘】時，阿波羅立即免費追擊 1 次。",
    "flavorText": "當晨曦穿透雲層之時，沒有任何陰影能夠躲過日輪的審判。"
  },
  {
    "id": "DC01-019",
    "expansion": "DC01",
    "name": "日輪複合光弓",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "日光陣營",
    "manaCost": 2,
    "attack": "+2",
    "health": "0",
    "rarity": "SSR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "遠程",
      "日珥推力"
    ],
    "rulesText": "裝備者獲得【遠程】，攻擊後將目標向後推移 1 格；若目標已處於後排，改為對敵方主將造成 2 點真實傷害。",
    "flavorText": "琴弦撥動的是樂章，光弦拉滿的則是足以貫穿裝甲的日珥。"
  },
  {
    "id": "DC01-020",
    "expansion": "DC01",
    "name": "日珥偵察信標",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "日光陣營",
    "manaCost": 1,
    "attack": null,
    "health": null,
    "rarity": "R",
    "themeStyle": "Solar_Amber",
    "keywords": [],
    "rulesText": "標記敵方 1 個隨從，使其本回合受到的所有傷害 +2；若場上有【荷米斯】，抽 1 張牌。",
    "flavorText": "座標已回傳，阿波羅，剩下的交給你的光箭了。"
  },
  {
    "id": "DC01-021",
    "expansion": "DC01",
    "name": "德爾菲神諭：日輪軌道砲",
    "cardType": "指揮官指令",
    "subtype": "指令",
    "faction": "日光陣營",
    "manaCost": 4,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Solar_Amber",
    "keywords": [],
    "rulesText": "鎖定敵方生命值最高的 1 個隨從與敵方主將，下回合準備階段降下軌道日光打擊，各造成 5 點真實傷害。",
    "flavorText": "來自平流層的精準打擊，倒數三秒，清場開始。"
  },
  {
    "id": "DC01-022",
    "expansion": "DC01",
    "name": "耀斑致盲陷阱",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "日光陣營",
    "manaCost": 1,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方隨從發動遠程攻擊或施放指向性法術時觸發：使該次攻擊落空，並使敵方全場隨從本回合攻擊力 -2。",
    "flavorText": "直視太陽的代價，就是徹底失去對戰場的視野。"
  },
  {
    "id": "DC01-023",
    "expansion": "DC01",
    "name": "水星引航員",
    "cardType": "偵察隨從",
    "subtype": "先鋒",
    "faction": "光輝陣營",
    "manaCost": 1,
    "attack": "1",
    "health": "2",
    "rarity": "C",
    "themeStyle": "Platinum_Teal",
    "keywords": [],
    "rulesText": "進場：標記敵方前排 1 個隨從，本回合我方對其造成的第一次戰鬥傷害 +1。",
    "flavorText": "在特派信使抵達之前，總得有人先一步確認風向與街區路況。"
  },
  {
    "id": "DC01-024",
    "expansion": "DC01",
    "name": "冥府主宰·黑帝斯",
    "cardType": "首領隨從",
    "subtype": "支配者",
    "faction": "冥界陣營",
    "manaCost": 6,
    "attack": "4",
    "health": "8",
    "rarity": "UR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "冥河徵收",
      "暗網支配"
    ],
    "rulesText": "每當任意隨從陣亡時，獲得 1 點魂能。回合結束：消耗 2 點魂能，從墓地復活 1 個費用 ≤ 4 的友方隨從並賦予【速攻】。",
    "flavorText": "在斯提克斯的數據深淵裡，沒有任何一行代碼能真正被刪除。"
  },
  {
    "id": "DC01-025",
    "expansion": "DC01",
    "name": "深淵暴君·完全體黑帝斯",
    "cardType": "覺醒首領",
    "subtype": "深淵主宰",
    "faction": "冥界陣營",
    "manaCost": 8,
    "attack": "6",
    "health": "12",
    "rarity": "SEC",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "冥河領域",
      "靈魂虹吸"
    ],
    "rulesText": "進場：消滅雙方所有護甲值，敵方手牌所有卡牌獲得【封緘 1】。敵方主將每回合首次抽牌時，改為受到 2 點真實傷害。",
    "flavorText": "當整座城市的信號塔都被染成幽紫，連晨曦也無法穿透這道深淵。"
  },
  {
    "id": "DC01-026",
    "expansion": "DC01",
    "name": "死神執行官·塔納托斯",
    "cardType": "隨從",
    "subtype": "刺客",
    "faction": "冥界陣營",
    "manaCost": 5,
    "attack": "5",
    "health": "4",
    "rarity": "SSR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "先攻",
      "死線處決"
    ],
    "rulesText": "攻擊生命值 ≤ 3 的隨從時，無視護甲與減傷直接將其消滅。擊殺單位後，自身恢復 2 點生命值。",
    "flavorText": "倒計時歸零的瞬間，粒子巨鐮不會留下一絲多餘的雜訊。"
  },
  {
    "id": "DC01-027",
    "expansion": "DC01",
    "name": "冥河雙叉戟：深淵權柄",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "冥界陣營",
    "manaCost": 3,
    "attack": "+2",
    "health": "+1",
    "rarity": "SSR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "魂能汲取",
      "永恆禁錮"
    ],
    "rulesText": "裝備者攻擊時，使目標及其相鄰單位本回合攻擊力 -2；裝備者在場時，我方墓地卡牌不會被放逐。",
    "flavorText": "雙叉所指之處，連光速信使的航道也將陷入永恆的停滯。"
  },
  {
    "id": "DC01-028",
    "expansion": "DC01",
    "name": "冥河清道夫·自律人偶",
    "cardType": "機械隨從",
    "subtype": "造物",
    "faction": "冥界陣營",
    "manaCost": 2,
    "attack": "2",
    "health": "2",
    "rarity": "R",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "力場護盾"
    ],
    "rulesText": "抵擋首次受到的傷害。亡語：對敵方前排隨機 1 個單位造成 2 點暗影傷害並使其下回合無法移動。",
    "flavorText": "它們沒有恐懼，也不需要指令，只為清除一切未經授權的入侵者。"
  },
  {
    "id": "DC01-029",
    "expansion": "DC01",
    "name": "斯提克斯暗網封鎖",
    "cardType": "首領指令",
    "subtype": "指令",
    "faction": "冥界陣營",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [],
    "rulesText": "本回合內，敵方無法觸發【雙神連攜】與【姿態切換】，且敵方後場所有暗置陷阱卡全部無效化並送入墓地。",
    "flavorText": "切斷所有共鳴頻道——現在，你們只能各自為戰了。"
  },
  {
    "id": "DC01-030",
    "expansion": "DC01",
    "name": "冥界引渡協議",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "冥界陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [],
    "rulesText": "犧牲我方 1 個隨從，抽 2 張牌，並從墓地將 1 張【冥界】隨從移回手牌且使其費用 -2。",
    "flavorText": "代價早已寫在契約背面，靈魂不過是等價交換的籌碼。"
  },
  {
    "id": "DC01-031",
    "expansion": "DC01",
    "name": "亡靈哀嚎陷阱",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "冥界陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方隨從在單回合內發動第 2 次攻擊或使用回手效果時觸發：直接消滅該隨從，並召喚 1 個 3/3 冥河怨靈。",
    "flavorText": "你以為自己已經安全撤離了嗎？陰影早已鎖定了你的回程座標。"
  },
  {
    "id": "DC01-032",
    "expansion": "DC01",
    "name": "光芒刻印金屬板",
    "cardType": "專屬聖物",
    "subtype": "聖物",
    "faction": "光輝陣營",
    "manaCost": 3,
    "attack": "+0",
    "health": "+2",
    "rarity": "UR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "神權調度"
    ],
    "rulesText": "每當裝備者使敵方單位被洗回牌庫或封緘時，我方隨機 1 張手牌費用永久 -1。裝備者所在排友軍受到的法術傷害減半。",
    "flavorText": "刻滿黃金律法代碼的懸浮聖典，每一道波紋都在改寫戰場的能量分配。"
  },
  {
    "id": "DC01-033",
    "expansion": "DC01",
    "name": "萬用加密導航終端",
    "cardType": "專屬寶具",
    "subtype": "飾品",
    "faction": "光輝陣營",
    "manaCost": 1,
    "attack": "+1",
    "health": "+0",
    "rarity": "SR",
    "themeStyle": "Urban_Green",
    "keywords": [
      "路徑優化",
      "脫離航線"
    ],
    "rulesText": "回合開始時檢視對手手牌左右兩端各 1 張牌。成為攻擊目標時可消耗 1 點能量橫移至相鄰空格並取消該次攻擊（每回合限 1 次）。",
    "flavorText": "只要衛星地圖還在更新，第七裝甲連就永遠攔不住早班電車的路線。"
  },
  {
    "id": "DC01-034",
    "expansion": "DC01",
    "name": "赫爾墨斯之捷：無損空郵",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "光輝陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Platinum_Teal",
    "keywords": [],
    "rulesText": "從牌庫檢索消耗最低的 2 張法術卡加入手牌；若本回合打出過具備【速攻】的隨從，本卡消耗減為 0 費並賦予該隨從 2 點護甲。",
    "flavorText": "以光速穿越封鎖線的最高密級快遞，連風暴都追不上它的尾流。"
  },
  {
    "id": "DC01-035",
    "expansion": "DC01",
    "name": "羽翼氣流擾動",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "光輝陣營",
    "manaCost": 1,
    "attack": null,
    "health": null,
    "rarity": "R",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方打出具備【速攻】或【超速攻】的隨從時觸發：剝奪該隨從本回合攻擊權使其陷入休眠 1 回合，且攻擊力永久 -1。",
    "flavorText": "雙翼振起的高頻逆向氣流，瞬間凍結了突襲者的推進引擎。"
  },
  {
    "id": "DC01-036",
    "expansion": "DC01",
    "name": "機密解密阻斷",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "光輝陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Silver_Mono",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方施放費用 ≥ 4 的法術或指令卡時觸發：無效化該卡牌並將其洗回對手牌庫，對敵方主將造成 3 點真實傷害。",
    "flavorText": "未經授權的解密請求已遭防火牆攔截，來源節點即刻反制。"
  },
  {
    "id": "DC02-001",
    "expansion": "DC02",
    "name": "湮滅武裝·阿瑞斯",
    "cardType": "隨從",
    "subtype": "先鋒",
    "faction": "戰火陣營",
    "manaCost": 5,
    "attack": "5",
    "health": "4",
    "rarity": "SSR",
    "themeStyle": "Ares_Crimson",
    "keywords": [
      "貫穿",
      "破盾專精"
    ],
    "rulesText": "進場：摧毀敵方前排目標的所有護甲值，並對其造成 2 點傷害。狂戰：每當此卡受到傷害且存活時，永久獲得 +2 攻擊力。",
    "flavorText": "所謂的絕對防禦，在等離子矛刃面前不過是一層薄紙。"
  },
  {
    "id": "DC02-002",
    "expansion": "DC02",
    "name": "赤紅災厄·戰神阿瑞斯",
    "cardType": "覺醒隨從",
    "subtype": "統帥",
    "faction": "戰火陣營",
    "manaCost": 7,
    "attack": "8",
    "health": "6",
    "rarity": "UR",
    "themeStyle": "Ares_Crimson",
    "keywords": [
      "超速攻",
      "貫穿"
    ],
    "rulesText": "進場：消滅敵方全場所有攻擊力 ≤ 2 的隨從與屏障。連攜：荷米斯發動回手效果時，阿瑞斯立即獲得 +2 攻擊力並免費攻擊一次。",
    "flavorText": "當第七裝甲連的戰鼓響起，整條運河封鎖線都將化為焦土。"
  },
  {
    "id": "DC02-003",
    "expansion": "DC02",
    "name": "破城動能長矛",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "戰火陣營",
    "manaCost": 2,
    "attack": "+2",
    "health": "+1",
    "rarity": "SSR",
    "themeStyle": "Ares_Crimson",
    "keywords": [
      "破甲倍擊"
    ],
    "rulesText": "攻擊帶有【護甲】或【嘲諷】的目標時，本次攻擊力翻倍，且無視目標的減傷被動。",
    "flavorText": "長矛貫穿力場的瞬間，連埃癸斯之壁也會發出不堪重負的哀鳴。"
  },
  {
    "id": "DC02-004",
    "expansion": "DC02",
    "name": "第七裝甲連：重裝突擊兵",
    "cardType": "機械隨從",
    "subtype": "造物",
    "faction": "戰火陣營",
    "manaCost": 2,
    "attack": "3",
    "health": "2",
    "rarity": "R",
    "themeStyle": "Ares_Crimson",
    "keywords": [
      "速攻"
    ],
    "rulesText": "攻擊後，強制將目標向後推移 1 格；若目標無法移動，改為使其永久失去【嘲諷】。",
    "flavorText": "清道夫指令已下達，任何阻擋在第七號石橋前的目標一律清除。"
  },
  {
    "id": "DC02-005",
    "expansion": "DC02",
    "name": "重力錨點：強制接戰",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "戰火陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Ares_Crimson",
    "keywords": [],
    "rulesText": "將敵方後排 1 個隨從強行拉扯至敵方前排空格，使其本回合受到的所有傷害 +2。",
    "flavorText": "別想躲在後方放冷箭了，下來正面決鬥吧！"
  },
  {
    "id": "DC02-006",
    "expansion": "DC02",
    "name": "烈焰反衝地雷",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "戰火陣營",
    "manaCost": 1,
    "attack": null,
    "health": null,
    "rarity": "R",
    "themeStyle": "Ares_Crimson",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方隨從在格位間發生移動或橫移時觸發：對其造成 3 點火焰傷害並使其本回合無法攻擊。",
    "flavorText": "你以為橫移一步就能躲開彈道？這片街區早就被埋滿了感應雷。"
  },
  {
    "id": "DC02-007",
    "expansion": "DC02",
    "name": "新亞歷山大·暴雨封鎖夜",
    "cardType": "戰場環境",
    "subtype": "天氣",
    "faction": "中立陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Urban_Green",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "所有【遠程】攻擊射程縮短（無法直接打擊後排）；所有具備【隱匿】或【水星】標籤的單位費用 -1。",
    "flavorText": "凌晨兩點四十五分的冷雨，是特派信使最好的天然掩護。"
  },
  {
    "id": "DC02-008",
    "expansion": "DC02",
    "name": "平流層·烈日日冕風暴",
    "cardType": "戰場環境",
    "subtype": "天氣",
    "faction": "日光陣營",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "每回合結束時，對雙方場上所有無護甲的隨從造成 1 點灼燒傷害；所有日光與戰火陣營隨從攻擊力 +1。",
    "flavorText": "當太陽神不再收斂光芒，整座都會的空氣都開始燃燒。"
  },
  {
    "id": "DC02-009",
    "expansion": "DC02",
    "name": "斯提克斯·數據靜默領域",
    "cardType": "戰場環境",
    "subtype": "結界",
    "faction": "冥界陣營",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "雙方手牌上限降為 7 張；任何玩家單回合內抽第 2 張牌時，必須隨機棄掉 1 張手牌。",
    "flavorText": "在靜默領域裡，過度的情報交換只會加速你的崩潰。"
  },
  {
    "id": "DC03-001",
    "expansion": "DC03",
    "name": "深海霸主·波塞頓",
    "cardType": "隨從",
    "subtype": "統帥",
    "faction": "海域陣營",
    "manaCost": 6,
    "attack": "4",
    "health": "7",
    "rarity": "SSR",
    "themeStyle": "Ocean_Abyssal",
    "keywords": [
      "潮汐領域",
      "威壓"
    ],
    "rulesText": "進場：使敵方前排最多 2 個格位陷入【淹沒 1】（該格位隨從下回合無法移動且攻擊力 -2）。潮湧：每當我方打出海域法術時，獲得 1 點臨時能量。",
    "flavorText": "運河的水位線由奧林匹斯海軍掌管，任何未經許可的渡橋者都將沉入深淵。"
  },
  {
    "id": "DC03-002",
    "expansion": "DC03",
    "name": "怒濤海皇·完全體波塞頓",
    "cardType": "覺醒隨從",
    "subtype": "海皇",
    "faction": "海域陣營",
    "manaCost": 8,
    "attack": "6",
    "health": "9",
    "rarity": "UR",
    "themeStyle": "Ocean_Abyssal",
    "keywords": [
      "全場淹沒",
      "海嘯貫穿"
    ],
    "rulesText": "進場：將敵方所有前排隨從推回後排（若後排已滿則直接回手），並對敵方全場造成 2 點水壓傷害。連攜：荷米斯或雅典娜觸發位移或護盾時，波塞頓免費發動 1 次 3 點傷害的潮汐衝擊。",
    "flavorText": "當三叉戟敲擊水面之時，整座新亞歷山大的排水系統都將化為我的武器。"
  },
  {
    "id": "DC03-003",
    "expansion": "DC03",
    "name": "海神三叉戟：亞特蘭提斯",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "海域陣營",
    "manaCost": 3,
    "attack": "+2",
    "health": "+2",
    "rarity": "SSR",
    "themeStyle": "Ocean_Abyssal",
    "keywords": [
      "深海濺射"
    ],
    "rulesText": "裝備者攻擊時，使目標所在格位陷入【淹沒 1】，並對該格位同列（前後排）的敵方單位造成 2 點濺射傷害。",
    "flavorText": "三叉所指之處，浪濤不僅會吞沒前鋒，連躲在後方的砲手也無處可逃。"
  },
  {
    "id": "DC03-004",
    "expansion": "DC03",
    "name": "特里同·潮汐先鋒",
    "cardType": "隨從",
    "subtype": "斥候",
    "faction": "海域陣營",
    "manaCost": 2,
    "attack": "2",
    "health": "3",
    "rarity": "R",
    "themeStyle": "Ocean_Abyssal",
    "keywords": [
      "速攻"
    ],
    "rulesText": "進場：若目標格位處於【淹沒】狀態，獲得 +2/+1 並抽 1 張牌。",
    "flavorText": "我們在暴雨與暗流中出生，陸地上的泥濘對我們而言只是加速的航道。"
  },
  {
    "id": "DC03-005",
    "expansion": "DC03",
    "name": "亞特蘭提斯·深海壓境",
    "cardType": "戰場環境",
    "subtype": "天氣",
    "faction": "海域陣營",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Ocean_Abyssal",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "所有【火屬性】與【灼燒】傷害減半；每回合結束時，雙方前排中央格位自動陷入【淹沒 1】。",
    "flavorText": "整座城市都建在運河之上——只要打開水閘，這裡就是亞特蘭提斯。"
  },
  {
    "id": "DC03-006",
    "expansion": "DC03",
    "name": "海嘯逆流：強制退潮",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "海域陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Ocean_Abyssal",
    "keywords": [],
    "rulesText": "將敵方前排 1 個隨從強制推回後排並使其陷入休眠 1 回合；若其身後無空格，改為使其召喚費用 +2 並移回手牌。",
    "flavorText": "退回你們的出發點去吧，這條防線不歡迎魯莽的衝鋒。"
  },
  {
    "id": "DC03-007",
    "expansion": "DC03",
    "name": "深淵漩渦陷阱",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "海域陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Ocean_Abyssal",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方隨從在【淹沒】格位發動攻擊或啟動技能時觸發：無效化該次行動，並將其拖入水底（暫時放逐 1 回合）。",
    "flavorText": "看似平靜的積水之下，往往藏著足以吞噬整支裝甲連的暗流。"
  },
  {
    "id": "DC04-001",
    "expansion": "DC04",
    "name": "星穹裁決·宙斯",
    "cardType": "隨從",
    "subtype": "統帥",
    "faction": "天穹陣營",
    "manaCost": 7,
    "attack": "5",
    "health": "7",
    "rarity": "SSR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "雷霆連鎖",
      "威壓"
    ],
    "rulesText": "進場：對敵方前排 1 個目標造成 4 點雷電傷害；若擊殺目標，剩餘傷害彈射至相鄰敵方單位。天穹共鳴：我方每回合首次觸發【雙神連攜】時，額外恢復 2 點能量水晶。",
    "flavorText": "當雷雲匯聚於鐘塔之上，整座都會的電力網都將聽從最高議會的號令。"
  },
  {
    "id": "DC04-002",
    "expansion": "DC04",
    "name": "萬神之王·天穹宙斯",
    "cardType": "覺醒隨從",
    "subtype": "神王",
    "faction": "天穹陣營",
    "manaCost": 9,
    "attack": "8",
    "health": "10",
    "rarity": "SEC",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "全場電弧",
      "絕對領域"
    ],
    "rulesText": "進場：對敵方全場隨從造成 3 點真實傷害，並清除敵方所有【環境卡】與【陷阱卡】。連攜：荷米斯或阿波羅在場時，宙斯的攻擊力翻倍並獲得【貫穿】。",
    "flavorText": "審判之雷從不偏袒任何一方，唯有堅守秩序者能沐浴在天穹的榮光之下。"
  },
  {
    "id": "DC04-003",
    "expansion": "DC04",
    "name": "雷霆權杖：奧林匹斯之巔",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "天穹陣營",
    "manaCost": 3,
    "attack": "+3",
    "health": "+1",
    "rarity": "SSR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "連鎖電弧"
    ],
    "rulesText": "裝備者攻擊時，對目標相鄰兩側格位造成 2 點連鎖電弧傷害，並使受擊目標下回合無法發動技能。",
    "flavorText": "一道電弧足以癱瘓整條街區的暗網節點，這便是天穹的絕對威懾。"
  },
  {
    "id": "DC04-004",
    "expansion": "DC04",
    "name": "天穹律法執行官",
    "cardType": "隨從",
    "subtype": "仲裁",
    "faction": "天穹陣營",
    "manaCost": 3,
    "attack": "3",
    "health": "3",
    "rarity": "R",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "速攻"
    ],
    "rulesText": "進場：若我方場上有其他主神在場，抽 1 張牌並獲得 1 點護甲。",
    "flavorText": "最高議會的先遣部隊已抵達現場，所有未經授權的通訊即刻中斷。"
  },
  {
    "id": "DC04-005",
    "expansion": "DC04",
    "name": "奧林匹斯·雷雲審判域",
    "cardType": "戰場環境",
    "subtype": "天氣",
    "faction": "天穹陣營",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "雙方每回合打出的第 1 張法術卡費用 -1；每回合結束時，對場上生命值最高的隨從造成 2 點雷電傷害。",
    "flavorText": "烏雲壓境之時，連空氣中的靜電都在預告著即將到來的裁決。"
  },
  {
    "id": "DC04-006",
    "expansion": "DC04",
    "name": "高壓電弧反制網",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "天穹陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方在同一回合內打出第 3 張牌時觸發：對敵方全場隨從造成 2 點傷害，並使敵方本回合剩餘可用能量歸零。",
    "flavorText": "過度的貪婪只會引來高壓電網的瞬間過載。"
  },
  {
    "id": "DC05-001",
    "expansion": "DC05",
    "name": "聖域守護者·赫斯提亞",
    "cardType": "隨從",
    "subtype": "祭司",
    "faction": "聖域陣營",
    "manaCost": 4,
    "attack": "2",
    "health": "6",
    "rarity": "SSR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "治癒光環",
      "淨化"
    ],
    "rulesText": "進場：移除我方全場隨從與手牌的所有負面狀態（含【封緘】），並為我方主將恢復 4 點生命值。回合結束：為我方受傷最重的隨從恢復 3 點生命值。",
    "flavorText": "無論外頭的暴雨與數據風暴多麼猛烈，特派局的壁爐永遠為歸來者亮著。"
  },
  {
    "id": "DC05-002",
    "expansion": "DC05",
    "name": "永恆聖火·爐灶女神赫斯提亞",
    "cardType": "覺醒隨從",
    "subtype": "聖母",
    "faction": "聖域陣營",
    "manaCost": 6,
    "attack": "3",
    "health": "8",
    "rarity": "UR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "聖火庇護",
      "永續循環"
    ],
    "rulesText": "進場：從墓地將最多 2 張非覺醒隨從洗回牌庫，並使我方主將獲得 5 點護盾。連攜：荷米斯或雅典娜受到致命傷害時，可消耗赫斯提亞 3 點生命值使其免死並保留 1 HP。",
    "flavorText": "只要還有一盞燈火尚未熄滅，奧林匹斯的希望便永遠不會斷絕。"
  },
  {
    "id": "DC05-003",
    "expansion": "DC05",
    "name": "永恆聖火提燈",
    "cardType": "專屬聖物",
    "subtype": "聖物",
    "faction": "聖域陣營",
    "manaCost": 2,
    "attack": "+0",
    "health": "+2",
    "rarity": "SSR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "聖火淨化"
    ],
    "rulesText": "裝備者所在排的所有友方單位免疫【灼燒】與【淹沒】負面狀態；每當我方主將恢復生命值時，抽 1 張牌（每回合限 1 次）。",
    "flavorText": "溫暖的光芒驅散了深海的寒意與暗網的陰霾，指引著迷途者的歸途。"
  },
  {
    "id": "DC05-004",
    "expansion": "DC05",
    "name": "奧林匹斯·聖火避難所",
    "cardType": "戰場環境",
    "subtype": "結界",
    "faction": "聖域陣營",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "雙方主將每次受到的戰鬥傷害最多為 4 點；每回合結束時，雙方主將各恢復 2 點生命值。",
    "flavorText": "在這道結界之內，所有的劍戟都將暫時收斂鋒芒。"
  },
  {
    "id": "DC05-005",
    "expansion": "DC05",
    "name": "光速神盾·赫爾墨斯＆雅典娜",
    "cardType": "雙神合體",
    "subtype": "傳說",
    "faction": "光輝·秩序",
    "manaCost": 8,
    "attack": "6",
    "health": "10",
    "rarity": "SEC",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "超速攻",
      "全場嘲諷",
      "雙重打擊"
    ],
    "rulesText": "進場：全場友方獲得 4 點護甲，敵方手牌費用最高的 2 張牌獲得【封緘 2】。攻擊時不受反擊，並將溢出傷害同時轉化為我方主將的護盾值。",
    "flavorText": "絕對的速度與無懈可擊的防禦在此刻合而為一，化作穿梭戰場的奇蹟。"
  },
  {
    "id": "DC05-006",
    "expansion": "DC05",
    "name": "日冕雷霆·宙斯＆阿波羅",
    "cardType": "雙神合體",
    "subtype": "傳說",
    "faction": "天穹·日光",
    "manaCost": 10,
    "attack": "10",
    "health": "10",
    "rarity": "SEC",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "超遠程",
      "貫穿",
      "雷霆連鎖"
    ],
    "rulesText": "進場：消滅敵方全場所有生命值 ≤ 5 的隨從，並清除敵方後場所有陷阱與環境卡。每回合可免費對敵方主將發動一次 4 點真實傷害的軌道雷擊。",
    "flavorText": "當太陽的光輝與天穹的雷霆交匯，整片夜空都將被白晝徹底點亮。"
  },
  {
    "id": "NS01-001",
    "expansion": "NS01",
    "name": "獨眼智者·量子奧丁",
    "cardType": "隨從",
    "subtype": "統帥",
    "faction": "瓦爾哈拉",
    "manaCost": 7,
    "attack": "5",
    "health": "8",
    "rarity": "SSR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "符文超載 2",
      "全知視野"
    ],
    "rulesText": "進場：檢視對手手牌與牌庫頂 3 張牌，放逐其中 1 張卡牌；若我方有被鎖定的超載能量，抽 2 張牌。",
    "flavorText": "為了換取世界樹的終極演算法，他將右眼化作了解析未來的量子核心。"
  },
  {
    "id": "NS01-002",
    "expansion": "NS01",
    "name": "永恆之槍：昆古尼爾軌道系統",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "瓦爾哈拉",
    "manaCost": 3,
    "attack": "+3",
    "health": "+0",
    "rarity": "SSR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "必中貫穿"
    ],
    "rulesText": "攻擊無視【隱匿】、【閃避】與【陷阱卡】中斷；擊殺隨從後，對敵方主將造成 3 點真實傷害。",
    "flavorText": "一旦鎖定目標座標，即便穿梭於維度夾縫中也無法逃脫這道光矛。"
  },
  {
    "id": "NS01-003",
    "expansion": "NS01",
    "name": "雷霆重錘·機甲索爾",
    "cardType": "隨從",
    "subtype": "先鋒",
    "faction": "瓦爾哈拉",
    "manaCost": 5,
    "attack": "6",
    "health": "5",
    "rarity": "SSR",
    "themeStyle": "Ares_Crimson",
    "keywords": [
      "速攻",
      "符文超載 1"
    ],
    "rulesText": "進場：對敵方前排全體隨從造成 2 點電弧傷害，並摧毀目標的【力場護盾】。",
    "flavorText": "高能反應爐過載的轟鳴，正是阿斯嘉特鋼鐵要塞最響亮的戰歌。"
  },
  {
    "id": "NS01-004",
    "expansion": "NS01",
    "name": "女武神機甲·布倫希爾德",
    "cardType": "隨從",
    "subtype": "刺客",
    "faction": "瓦爾哈拉",
    "manaCost": 4,
    "attack": "4",
    "health": "3",
    "rarity": "SR",
    "themeStyle": "Silver_Mono",
    "keywords": [
      "飛行",
      "先攻"
    ],
    "rulesText": "每當我方隨從陣亡時，從墓地檢索 1 張費用 ≤ 3 的隨從加入手牌並使其費用 -1。",
    "flavorText": "銀翼掠過冰原戰場，將英靈的數據核心引渡回英靈殿主機。"
  },
  {
    "id": "NS01-005",
    "expansion": "NS01",
    "name": "詭計駭客·暗影洛基",
    "cardType": "隨從",
    "subtype": "密探",
    "faction": "瓦爾哈拉",
    "manaCost": 3,
    "attack": "3",
    "health": "3",
    "rarity": "UR",
    "themeStyle": "Urban_Green",
    "keywords": [
      "隱匿",
      "數據偽裝"
    ],
    "rulesText": "進場：變身為場上任意 1 個其他隨從的複製體（保留【隱匿】），並使敵方手牌隨機 1 張牌與我方手牌交換 1 回合。",
    "flavorText": "你確定站在你身旁的指揮官，真的是剛才那位特派員嗎？"
  },
  {
    "id": "NS01-006",
    "expansion": "NS01",
    "name": "極地特派·防寒裝荷米斯",
    "cardType": "隨從",
    "subtype": "神使",
    "faction": "光輝·跨界",
    "manaCost": 4,
    "attack": "4",
    "health": "3",
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "超速攻",
      "抗寒護盾"
    ],
    "rulesText": "進場：解除我方所有被「符文超載」鎖定的能量水晶；若成功解除，立即抽 1 張牌並獲得【先攻】。",
    "flavorText": "哪怕是零下七十度的極地暴風雪，也凍結不了特快專遞的腳步。"
  },
  {
    "id": "NS01-007",
    "expansion": "NS01",
    "name": "彩虹橋·跨維度傳送陣",
    "cardType": "戰場環境",
    "subtype": "結界",
    "faction": "瓦爾哈拉",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "雙方每回合首次召喚隨從時，可將其直接部署至任意空格（無視前後排限制）並賦予【速攻】。",
    "flavorText": "七彩光束貫穿雲層的瞬間，兩個神域的戰場正式連為一體。"
  },
  {
    "id": "NS01-008",
    "expansion": "NS01",
    "name": "諸神黃昏：最終防禦協議",
    "cardType": "指揮官指令",
    "subtype": "指令",
    "faction": "瓦爾哈拉",
    "manaCost": 6,
    "attack": null,
    "health": null,
    "rarity": "SEC",
    "themeStyle": "Ares_Crimson",
    "keywords": [
      "符文超載 3"
    ],
    "rulesText": "消滅雙方場上所有非統帥隨從；每以此法消滅 1 個單位，為我方主將恢復 2 點生命值並獲得 1 點護甲。",
    "flavorText": "當舊代碼在烈焰中燃盡，新的世界樹將在灰燼之上重新啟動。"
  },
  {
    "id": "NS01-009",
    "expansion": "NS01",
    "name": "彩虹橋守望者·海姆達爾",
    "cardType": "隨從",
    "subtype": "守衛",
    "faction": "瓦爾哈拉",
    "manaCost": 4,
    "attack": "3",
    "health": "6",
    "rarity": "SSR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "全場嘲諷",
      "破隱雷達"
    ],
    "rulesText": "敵方所有【隱匿】單位失去隱匿效果；每當敵方從手牌以外召喚隨從時，抽 1 張牌。",
    "flavorText": "號角尚未吹響之前，跨越光橋的每一個腳步早已映入守望者的黃金瞳中。"
  },
  {
    "id": "NS01-010",
    "expansion": "NS01",
    "name": "豐收與戰車·芙蕾雅",
    "cardType": "隨從",
    "subtype": "祭司",
    "faction": "瓦爾哈拉",
    "manaCost": 4,
    "attack": "3",
    "health": "4",
    "rarity": "SSR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "治癒光環",
      "能量協律"
    ],
    "rulesText": "進場：解除我方 1 點【符文超載】鎖定，並為我方全場機械隨從恢復 2 點生命值與賦予 1 點護甲。",
    "flavorText": "戰車駛過冰封的軍工廠，為過熱的裝甲帶來春風般的冷卻與新生。"
  },
  {
    "id": "NS01-011",
    "expansion": "NS01",
    "name": "塵世巨蟒·耶夢加得",
    "cardType": "隨從",
    "subtype": "巨獸",
    "faction": "深淵病毒",
    "manaCost": 8,
    "attack": "8",
    "health": "8",
    "rarity": "UR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "劇毒代碼",
      "貫穿"
    ],
    "rulesText": "進場：使敵方全場隨從獲得【數據腐蝕】（每回合結束時永久 -1/-1）；每當敵方打出法術時，此卡獲得 +1/+1。",
    "flavorText": "纏繞在世界樹主幹上的黑色數據巨蟒，正一點一滴吞噬著整座要塞的算力。"
  },
  {
    "id": "NS01-012",
    "expansion": "NS01",
    "name": "噬日巨狼·芬里爾",
    "cardType": "隨從",
    "subtype": "刺客",
    "faction": "深淵病毒",
    "manaCost": 6,
    "attack": "6",
    "health": "4",
    "rarity": "UR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "超速攻",
      "符文超載 2"
    ],
    "rulesText": "進場：吞噬敵方前排 1 個攻擊力 ≤ 4 的隨從並獲得其全部攻擊力；離場時將被吞噬的隨從歸還至敵方手牌。",
    "flavorText": "鎖鏈已經崩斷，即便是恆星的光輝也無法逃脫巨狼的利齒。"
  },
  {
    "id": "NS01-013",
    "expansion": "NS01",
    "name": "世界樹·量子主機核心",
    "cardType": "專屬聖物",
    "subtype": "聖物",
    "faction": "瓦爾哈拉",
    "manaCost": 3,
    "attack": "+0",
    "health": "+4",
    "rarity": "SSR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "過載轉化"
    ],
    "rulesText": "裝備者所在格位免疫位移；每當我方觸發【符文超載】鎖定能量時，對敵方主將造成等量真實傷害。",
    "flavorText": "每一縷過載的廢熱，都將通過世界樹的根系轉化為摧毀敵陣的雷霆。"
  },
  {
    "id": "NS01-014",
    "expansion": "NS01",
    "name": "奧林匹斯遠征軍：日輪空降艙",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "日光·跨界",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Solar_Amber",
    "keywords": [],
    "rulesText": "若場上有【荷米斯】，從牌庫直接召喚 1 個費用 ≤ 4 的【日光】或【光輝】隨從至前排，並為其賦予 2 點護甲。",
    "flavorText": "來自平流層的緊急空投——特派信使從來不是孤軍奮戰。"
  },
  {
    "id": "NS01-015",
    "expansion": "NS01",
    "name": "世界樹的枝椏：系統重置密鑰",
    "cardType": "專屬寶具",
    "subtype": "飾品",
    "faction": "光輝·跨界",
    "manaCost": 1,
    "attack": null,
    "health": null,
    "rarity": "SEC",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "唯一密鑰"
    ],
    "rulesText": "裝備者獲得【免疫病毒與腐蝕】；消耗 2 點能量可將場上任意 1 張【環境卡】或【異常狀態】完全清除並抽 1 張牌。",
    "flavorText": "這枚封存在白金公事包最深處的金色密鑰，是平息諸神黃昏的唯一希望。"
  },
  {
    "id": "NS01-016",
    "expansion": "NS01",
    "name": "英靈殿召喚協議：瓦爾基里之歌",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "瓦爾哈拉",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Silver_Mono",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "我方隨從在敵方回合被擊殺時觸發：立即從牌庫召喚 1 個費用低於陣亡者且同名不同的瓦爾哈拉隨從至原格位。",
    "flavorText": "倒下的機甲不會白白報廢，女武神將引導下一位戰士接替防線。"
  },
  {
    "id": "EG01-001",
    "expansion": "EG01",
    "name": "太陽船領航者·量子拉",
    "cardType": "隨從",
    "subtype": "統帥",
    "faction": "星辰古國",
    "manaCost": 7,
    "attack": "6",
    "health": "7",
    "rarity": "SSR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "星辰充能",
      "耀斑貫穿"
    ],
    "rulesText": "進場：獲得 2 點星輝；每累積 3 點星輝時，自動對敵方全場造成 2 點神聖灼燒傷害並為我方主將恢復 2 點生命值。",
    "flavorText": "當黃金太陽船駛過量子星軌，黑夜中的一切陰霾都將無所遁形。"
  },
  {
    "id": "EG01-002",
    "expansion": "EG01",
    "name": "太陽神之眼：荷魯斯全息目鏡",
    "cardType": "專屬寶具",
    "subtype": "飾品",
    "faction": "星辰古國",
    "manaCost": 2,
    "attack": "+1",
    "health": "+1",
    "rarity": "SSR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "真實視界"
    ],
    "rulesText": "裝備者無視敵方【隱匿】與【迷霧】；每當敵方覆蓋【陷阱卡】時，立即抽 1 張牌並使其該陷阱費用 +1。",
    "flavorText": "全知之眼不僅能看穿沙暴中的海市蜃樓，更能洞悉對手暗置的每一張底牌。"
  },
  {
    "id": "EG01-003",
    "expansion": "EG01",
    "name": "天空戰隼·機動荷魯斯",
    "cardType": "隨從",
    "subtype": "先鋒",
    "faction": "星辰古國",
    "manaCost": 4,
    "attack": "4",
    "health": "3",
    "rarity": "SSR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "飛行",
      "超速攻"
    ],
    "rulesText": "進場：對敵方後排 1 個隨從造成 2 點傷害；若目標被擊殺，獲得【先攻】並升入【軌道滯空區】。",
    "flavorText": "銀翼掠過金字塔尖端，從平流層俯衝而下的獵隼從不失手。"
  },
  {
    "id": "EG01-004",
    "expansion": "EG01",
    "name": "冥界審判官·量子阿努比斯",
    "cardType": "隨從",
    "subtype": "仲裁",
    "faction": "冥界審判",
    "manaCost": 5,
    "attack": "4",
    "health": "6",
    "rarity": "UR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "靈魂天秤",
      "死線鎖定"
    ],
    "rulesText": "進場：比較雙方手牌數量，手牌較多的一方必須隨機放逐手牌至與對方數量相同；【天秤均衡】時獲得【貫穿】與 +2/+2。",
    "flavorText": "在真理與數據的天秤面前，多餘的貪婪只會成為壓垮自己的砝碼。"
  },
  {
    "id": "EG01-005",
    "expansion": "EG01",
    "name": "真理之羽·瑪阿特",
    "cardType": "隨從",
    "subtype": "祭司",
    "faction": "冥界審判",
    "manaCost": 3,
    "attack": "2",
    "health": "4",
    "rarity": "SR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "天秤均衡"
    ],
    "rulesText": "進場：若雙方場上隨從數相同，抽 2 張牌並使我方全場隨從獲得 2 點護甲。",
    "flavorText": "唯有保持絕對的秩序與對等，星辰古國的方尖碑才會賜予庇佑。"
  },
  {
    "id": "EG01-006",
    "expansion": "EG01",
    "name": "沙海特派·沙漠風衣荷米斯",
    "cardType": "隨從",
    "subtype": "神使",
    "faction": "光輝·跨界",
    "manaCost": 3,
    "attack": "3",
    "health": "3",
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "速攻",
      "沙暴隱匿"
    ],
    "rulesText": "進場：為我方獲得 2 點星輝，並使敵方前排 1 個隨從本回合攻擊力 -2；攻擊後可免費橫移至相鄰空格。",
    "flavorText": "哪怕置身於無邊無際的黃金沙海，特快專遞依然能精準找到每一座綠洲座標。"
  },
  {
    "id": "EG01-007",
    "expansion": "EG01",
    "name": "阿波菲斯·混沌暗影巨蛇",
    "cardType": "隨從",
    "subtype": "巨獸",
    "faction": "深淵病毒",
    "manaCost": 8,
    "attack": "9",
    "health": "7",
    "rarity": "SEC",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "吞日蝕月",
      "貫穿"
    ],
    "rulesText": "進場：吞噬雙方所有星輝與能量護盾；每回合結束時，對敵方主將造成等同於被吞噬點數的真實傷害。",
    "flavorText": "潛伏在日蝕陰影中的混沌巨蛇，正試圖將太陽船拖入永恆的黑暗迴圈。"
  },
  {
    "id": "EG01-008",
    "expansion": "EG01",
    "name": "赫利奧波利斯·黃金方尖碑陣",
    "cardType": "戰場環境",
    "subtype": "結界",
    "faction": "星辰古國",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "雙方每回合首次施放法術時，獲得 1 點星輝；場上所有【飛行】與【遠程】單位攻擊力 +1。",
    "flavorText": "十二座方尖碑同時點亮金色象形代碼，將整片沙漠轉化為巨大的星象運算陣列。"
  },
  {
    "id": "EG01-009",
    "expansion": "EG01",
    "name": "阿努比斯的靈魂天秤",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "冥界審判",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [],
    "rulesText": "選擇場上 2 個隨從，將兩者的攻擊力與生命值調整為兩者總和的平均值（向上取整）。",
    "flavorText": "強者與弱者的界線，在天秤指針歸零的瞬間徹底抹平。"
  },
  {
    "id": "EG01-010",
    "expansion": "EG01",
    "name": "流沙金字塔陷阱",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "星辰古國",
    "manaCost": 1,
    "attack": null,
    "health": null,
    "rarity": "R",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方隨從發動直接攻擊時觸發：使該隨從陷入【流沙束縛】（下回合無法攻擊且無法移動），並為我方獲得 1 點星輝。",
    "flavorText": "踏錯一步方位，腳下的黃金石板便會化作吞噬裝甲的流沙陷阱。"
  },
  {
    "id": "EG01-011",
    "expansion": "EG01",
    "name": "真理書記官·量子托特",
    "cardType": "隨從",
    "subtype": "仲裁",
    "faction": "星辰古國",
    "manaCost": 4,
    "attack": "2",
    "health": "5",
    "rarity": "SSR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "星辰運算"
    ],
    "rulesText": "進場：檢視牌庫頂 4 張牌，將其中 1 張法術加入手牌並獲得 1 點星輝，其餘洗回牌庫。每當我方達成【天秤均衡】時，抽 1 張牌。",
    "flavorText": "每一顆星辰的運行軌跡，都被精確記錄在翡翠石板的量子矩陣之中。"
  },
  {
    "id": "EG01-012",
    "expansion": "EG01",
    "name": "赫利奧波利斯·聖甲蟲護衛隊",
    "cardType": "隨從",
    "subtype": "造物",
    "faction": "星辰古國",
    "manaCost": 2,
    "attack": "2",
    "health": "3",
    "rarity": "R",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "嘲諷",
      "星輝護甲"
    ],
    "rulesText": "進場：若我方擁有至少 1 點星輝，獲得 +2 護甲；亡語：為我方主將恢復 2 點生命值。",
    "flavorText": "黃金甲殼折射著正午的烈日，構成神殿前最堅不可摧的移動壁壘。"
  },
  {
    "id": "EG01-013",
    "expansion": "EG01",
    "name": "太陽神之舟：赫利奧波利斯號",
    "cardType": "覺醒隨從",
    "subtype": "傳說",
    "faction": "星辰古國",
    "manaCost": 9,
    "attack": "8",
    "health": "10",
    "rarity": "SEC",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "全場耀斑",
      "絕對航道"
    ],
    "rulesText": "進場：消耗我方全部星輝，每消耗 1 點便對敵方全場隨從造成 2 點神聖真實傷害。連攜：荷米斯或量子拉在場時，我方全場隨從獲得【免疫負面狀態】。",
    "flavorText": "白晝的黃金巨艦撕裂日蝕陰影，載著永恆的光輝重返天頂軌道。"
  },
  {
    "id": "EG01-014",
    "expansion": "EG01",
    "name": "阿努比斯的冥界權杖",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "冥界審判",
    "manaCost": 3,
    "attack": "+2",
    "health": "+1",
    "rarity": "SSR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "均衡裁決"
    ],
    "rulesText": "裝備者攻擊時，若雙方場上隨從數相同，本次攻擊忽略目標護甲並直接放逐被擊殺的單位（不觸發亡語）。",
    "flavorText": "當指針停留在絕對水平的刻度上，任何虛妄的防禦都將失去意義。"
  },
  {
    "id": "EG01-015",
    "expansion": "EG01",
    "name": "星軌校準羅盤：三重協議",
    "cardType": "專屬寶具",
    "subtype": "飾品",
    "faction": "光輝·跨界",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "跨界共鳴"
    ],
    "rulesText": "裝備者同時視為【光輝】、【瓦爾哈拉】與【星辰古國】陣營；每回合首次施放法術時，獲得 1 點星輝並解除 1 點超載鎖定。",
    "flavorText": "融合三大神域演算法的黃金羅盤，無論身處哪個維度都能指明正北航向。"
  },
  {
    "id": "EG01-016",
    "expansion": "EG01",
    "name": "日蝕逆轉：沙暴海市蜃樓",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "星辰古國",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方隨從發動攻擊或施放單體指定法術時觸發：將目標隨機轉移至我方場上另一個友方隨從，並獲得 1 點星輝。",
    "flavorText": "你瞄準的究竟是真身，還是熱浪折射出的虛幻倒影？"
  },
  {
    "id": "TK01-001",
    "expansion": "TK01",
    "name": "天照大御神·光輝女皇",
    "cardType": "隨從",
    "subtype": "統帥",
    "faction": "高天原幕府",
    "manaCost": 7,
    "attack": "5",
    "health": "7",
    "rarity": "SSR",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "神樂結界",
      "天岩戶破除"
    ],
    "rulesText": "進場：解除敵方全場所有【隱匿】與負面環境效果，並為我方全場隨從賦予 2 點護甲與抽 2 張牌。",
    "flavorText": "當八咫鏡重新折射出純白晨曦，籠罩天岩戶的永夜終將退散。"
  },
  {
    "id": "TK01-002",
    "expansion": "TK01",
    "name": "八咫鏡：全息反射矩陣",
    "cardType": "專屬寶具",
    "subtype": "飾品",
    "faction": "高天原幕府",
    "manaCost": 2,
    "attack": "+0",
    "health": "+3",
    "rarity": "SSR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "鏡像反制"
    ],
    "rulesText": "每當敵方對裝備者施放單體法術或發動遠程攻擊時，將該效果複製一份並反彈給隨機敵方單位。",
    "flavorText": "一切惡意與數據干擾，在絕對平滑的量子鏡面前都將原封不動地奉還。"
  },
  {
    "id": "TK01-003",
    "expansion": "TK01",
    "name": "須佐之男·雷鳴劍豪",
    "cardType": "隨從",
    "subtype": "先鋒",
    "faction": "高天原幕府",
    "manaCost": 5,
    "attack": "5",
    "health": "4",
    "rarity": "SSR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "劍氣拔刀",
      "貫穿"
    ],
    "rulesText": "進場：對敵方前排全體造成 2 點雷電斬擊傷害；若擊殺任何隨從，立即重新獲得拔刀狀態並可再次攻擊。",
    "flavorText": "刀鋒出鞘的瞬間，連落下的雨滴都被高頻電弧一分為二。"
  },
  {
    "id": "TK01-004",
    "expansion": "TK01",
    "name": "天叢雲劍：高頻電磁太刀",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "高天原幕府",
    "manaCost": 3,
    "attack": "+3",
    "health": "+0",
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "電磁裂甲"
    ],
    "rulesText": "裝備者發動【劍氣拔刀】攻擊時，無視目標所有護甲與減傷被動，並使目標相鄰格位陷入休眠 1 回合。",
    "flavorText": "斬斷八岐核心的傳說神刃，如今以百萬伏特的等離子刀鋒重現於世。"
  },
  {
    "id": "TK01-005",
    "expansion": "TK01",
    "name": "月讀命·夜幕暗影刺客",
    "cardType": "隨從",
    "subtype": "刺客",
    "faction": "黃泉暗影眾",
    "manaCost": 4,
    "attack": "4",
    "health": "3",
    "rarity": "UR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "隱匿",
      "劍氣拔刀"
    ],
    "rulesText": "進場：使敵方手牌中費用最低的 2 張牌獲得【封緘 1】；在夜晚或暗影環境下，攻擊力永久 +2。",
    "flavorText": "月影之下無聲無息，等敵人察覺寒光時，通訊頻道早已陷入死寂。"
  },
  {
    "id": "TK01-006",
    "expansion": "TK01",
    "name": "八尺瓊勾玉：靈能增幅器",
    "cardType": "專屬寶具",
    "subtype": "飾品",
    "faction": "高天原幕府",
    "manaCost": 2,
    "attack": "+1",
    "health": "+1",
    "rarity": "SR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "神樂共鳴"
    ],
    "rulesText": "我方每回合首次覆蓋【符文陷阱卡】時，立即恢復 1 點能量水晶並為我方主將恢復 2 點生命值。",
    "flavorText": "勾玉流轉的翠綠光輝，將每一道陷阱結界轉化為生生不息的靈能。"
  },
  {
    "id": "TK01-007",
    "expansion": "TK01",
    "name": "和風特派·羽織風衣荷米斯",
    "cardType": "隨從",
    "subtype": "神使",
    "faction": "光輝·跨界",
    "manaCost": 3,
    "attack": "3",
    "health": "3",
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "速攻",
      "劍氣拔刀"
    ],
    "rulesText": "進場：從牌庫檢索 1 張【符文陷阱卡】直接覆蓋至我方後場（不消耗費用），並使對手手牌最高費卡牌獲得【封緘 1】。",
    "flavorText": "換上大正風情的白金羽織，跨越千重鳥居的特快專遞準時抵達。"
  },
  {
    "id": "TK01-008",
    "expansion": "TK01",
    "name": "八岐大蛇·八首數據巨獸",
    "cardType": "隨從",
    "subtype": "巨獸",
    "faction": "深淵病毒",
    "manaCost": 9,
    "attack": "8",
    "health": "8",
    "rarity": "SEC",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "八重核心",
      "貫穿"
    ],
    "rulesText": "進場時獲得 3 層【再生護盾】；每當此卡失去 1 層護盾時，隨機摧毀敵方 1 個隨從或 1 張後場陷阱卡。",
    "flavorText": "八顆機械蛇首同時運算著毀滅代碼，吞噬著整座浮空島的能源中樞。"
  },
  {
    "id": "TK01-009",
    "expansion": "TK01",
    "name": "高天原·霓虹千本鳥居",
    "cardType": "戰場環境",
    "subtype": "結界",
    "faction": "高天原幕府",
    "manaCost": 3,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "雙方後場陷阱卡的覆蓋上限提升至 4 張；每當任意玩家觸發【陷阱卡】時，該玩家抽 1 張牌。",
    "flavorText": "朱紅色的古典木柱上流動著青藍全息符文，每穿過一座鳥居便踏入一層新的結界。"
  },
  {
    "id": "TK01-010",
    "expansion": "TK01",
    "name": "式神召喚：全息紙鶴陣",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "高天原幕府",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "R",
    "themeStyle": "Platinum_Teal",
    "keywords": [],
    "rulesText": "在我方前排空格召喚 2 隻 1/2 具備【飛行】與【嘲諷】的電磁紙鶴式神；若場上有【荷米斯】，額外抽 1 張牌。",
    "flavorText": "折紙化翼，數據成靈，千百隻光學紙鶴在夜空中織出守護陣列。"
  },
  {
    "id": "TK01-011",
    "expansion": "TK01",
    "name": "居合反擊：櫻吹雪幻影",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "高天原幕府",
    "manaCost": 1,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方隨從宣告攻擊我方隨從時觸發：使我方被攻擊單位立即獲得【劍氣拔刀】（先攻且攻擊力 +2）並優先反擊。",
    "flavorText": "櫻花瓣落地的剎那，後發制人的拔刀斬早已貫穿了進攻者的破綻。"
  },
  {
    "id": "TK01-012",
    "expansion": "TK01",
    "name": "天岩戶封印：永夜隔絕",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "黃泉暗影眾",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方在單回合內累計抽牌或檢索達到 2 張時觸發：將敵方手牌全部暫時封鎖至下回合準備階段（本回合不可再打出任何手牌）。",
    "flavorText": "厚重的量子石門轟然閉合，將一切援軍與情報徹底隔絕在黑暗之外。"
  },
  {
    "id": "TK01-013",
    "expansion": "TK01",
    "name": "稻荷神使·全息狐巫女",
    "cardType": "隨從",
    "subtype": "祭司",
    "faction": "高天原幕府",
    "manaCost": 2,
    "attack": "2",
    "health": "2",
    "rarity": "R",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "神樂共鳴"
    ],
    "rulesText": "進場：若我方後場有覆蓋的【符文陷阱卡】，抽 1 張牌並為我方主將恢復 2 點生命值。",
    "flavorText": "千本鳥居的燈火搖曳之際，電子狐火為遠征的將士指引著平安的歸途。"
  },
  {
    "id": "TK01-014",
    "expansion": "TK01",
    "name": "建御雷神·電磁重裝將軍",
    "cardType": "隨從",
    "subtype": "先鋒",
    "faction": "高天原幕府",
    "manaCost": 6,
    "attack": "6",
    "health": "5",
    "rarity": "SSR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "劍氣拔刀",
      "霸體"
    ],
    "rulesText": "進場：摧毀敵方前排 1 個隨從的所有護甲，並對該格位同列（前後排）造成 3 點電磁貫穿傷害。",
    "flavorText": "重裝鎧甲蓄滿高壓電弧，一記居合便足以貫穿整條裝甲縱深。"
  },
  {
    "id": "TK01-015",
    "expansion": "TK01",
    "name": "天照·日輪神樂完全體",
    "cardType": "覺醒隨從",
    "subtype": "神皇",
    "faction": "高天原幕府",
    "manaCost": 8,
    "attack": "6",
    "health": "9",
    "rarity": "SEC",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "全場神樂",
      "永夜淨化"
    ],
    "rulesText": "進場：從牌庫或墓地直接將最多 2 張【符文陷阱卡】覆蓋至後場（不消耗費用），並使敵方全場隨從攻擊力永久 -2。連攜：荷米斯或須佐之男發動【劍氣拔刀】時，天照免費對敵方主將造成 3 點神聖傷害。",
    "flavorText": "天岩戶的石門轟然洞開，純白神樂之光照亮了整片東方海域。"
  },
  {
    "id": "TK01-016",
    "expansion": "TK01",
    "name": "光譜解碼卷軸：四神域協定",
    "cardType": "專屬寶具",
    "subtype": "飾品",
    "faction": "光輝·跨界",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "全維度通行"
    ],
    "rulesText": "裝備者同時視為所有陣營；每當我方觸發【符文陷阱卡】或【協議覆寫】時，從牌庫抽 1 張牌並使該牌費用 -1。",
    "flavorText": "集結四大神域最高算力的加密卷軸，無論身處哪個戰場皆能無礙通行。"
  },
  {
    "id": "OM01-001",
    "expansion": "OM01",
    "name": "混沌原初·克洛諾斯",
    "cardType": "隨從",
    "subtype": "首領",
    "faction": "創世病毒",
    "manaCost": 9,
    "attack": "8",
    "health": "10",
    "rarity": "SEC",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "時間回滾",
      "絕對霸體"
    ],
    "rulesText": "進場：將雙方場上所有其他隨從與裝備洗回各自牌庫，並使雙方可用能量水晶上限重置為 5 點。",
    "flavorText": "當時間的齒輪開始逆向轉動，一切文明與歷史都將歸零為空白的初始代碼。"
  },
  {
    "id": "OM01-002",
    "expansion": "OM01",
    "name": "時間沙漏：熵增逆轉儀",
    "cardType": "專屬聖物",
    "subtype": "聖物",
    "faction": "創世病毒",
    "manaCost": 3,
    "attack": "+2",
    "health": "+2",
    "rarity": "UR",
    "themeStyle": "Styx_Obsidian",
    "keywords": [
      "時空停滯"
    ],
    "rulesText": "裝備者攻擊時，使目標及其相鄰格位的敵方隨從陷入【休眠 2 回合】；每當敵方抽牌時，使其手牌隨機 1 張費用 +1。",
    "flavorText": "沙粒向上飄浮的瞬間，連光速信使的步伐也陷入了凝固的時空琥珀。"
  },
  {
    "id": "OM01-003",
    "expansion": "OM01",
    "name": "創世特派·全維度使徒荷米斯",
    "cardType": "覺醒隨從",
    "subtype": "神使",
    "faction": "光輝·全同調",
    "manaCost": 6,
    "attack": "5",
    "health": "5",
    "rarity": "SEC",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "超速攻",
      "先攻",
      "維度同調 4"
    ],
    "rulesText": "進場：解除我方所有異常狀態與超載鎖定，獲得 2 點星輝並覆蓋 1 張陷阱卡；【同調 4】達成時，本回合獲得【雙重打擊】且攻擊力翻倍。",
    "flavorText": "匯聚四大神域的信標與盟約，此刻他便是穿梭於所有維度的唯一奇蹟。"
  },
  {
    "id": "OM01-004",
    "expansion": "OM01",
    "name": "萬能權杖：原初雙蛇終極型",
    "cardType": "專屬武器",
    "subtype": "武器",
    "faction": "光輝·全同調",
    "manaCost": 3,
    "attack": "+3",
    "health": "+1",
    "rarity": "SEC",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "全協議解放"
    ],
    "rulesText": "裝備者同時視為所有陣營，攻擊無視護甲、隱匿與陷阱中斷；擊殺隨從後，為我方主將恢復 3 點生命值並抽 1 張牌。",
    "flavorText": "雙蛇纏繞著創世核心的光輝，一擊便足以斬斷封鎖時間的枷鎖。"
  },
  {
    "id": "OM01-005",
    "expansion": "OM01",
    "name": "四神域聯合軍：彩虹橋空降陣",
    "cardType": "戰術法術",
    "subtype": "指令",
    "faction": "跨界聯合",
    "manaCost": 4,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "維度同調 3"
    ],
    "rulesText": "從牌庫檢索最多 2 張不同陣營的隨從加入手牌；若達成【同調 3】，改為直接將它們召喚至我方空格並賦予【速攻】。",
    "flavorText": "光橋橫跨天際，來自四個神域的援軍在鐘塔上空同時降臨。"
  },
  {
    "id": "OM01-006",
    "expansion": "OM01",
    "name": "奧丁 × 宙斯：雙王雷霆裁決",
    "cardType": "雙神合體",
    "subtype": "傳說",
    "faction": "天穹·瓦爾哈拉",
    "manaCost": 9,
    "attack": "9",
    "health": "9",
    "rarity": "SEC",
    "themeStyle": "Auric_Gold",
    "keywords": [
      "雷霆連鎖",
      "符文超載 2"
    ],
    "rulesText": "進場：對敵方全場造成 4 點真實傷害並放逐敵方手牌中費用最高的 2 張牌；我方每有 1 點超載鎖定，此卡攻擊力 +2。",
    "flavorText": "昆古尼爾的軌道光束與奧林匹斯的審判之雷交織，轟碎了時間的壁壘。"
  },
  {
    "id": "OM01-007",
    "expansion": "OM01",
    "name": "拉 × 天照：雙日永恆耀斑",
    "cardType": "雙神合體",
    "subtype": "傳說",
    "faction": "日光·星辰·高天原",
    "manaCost": 9,
    "attack": "8",
    "health": "10",
    "rarity": "SEC",
    "themeStyle": "Solar_Amber",
    "keywords": [
      "全場神樂",
      "星辰充能"
    ],
    "rulesText": "進場：獲得 3 點星輝並從墓地覆蓋 2 張陷阱卡；每回合結束時，對敵方全場造成 3 點神聖傷害並為我方全場賦予 2 點護甲。",
    "flavorText": "東西方兩輪烈日同時升起，永夜與混沌在無盡的光輝中徹底蒸發。"
  },
  {
    "id": "OM01-008",
    "expansion": "OM01",
    "name": "雅典娜 × 阿努比斯：絕對秩序天秤",
    "cardType": "雙神合體",
    "subtype": "傳說",
    "faction": "秩序·冥界審判",
    "manaCost": 8,
    "attack": "5",
    "health": "11",
    "rarity": "UR",
    "themeStyle": "Aegis_Indigo",
    "keywords": [
      "全場嘲諷",
      "靈魂天秤"
    ],
    "rulesText": "進場：將雙方手牌與場上隨從數量調整至與較少方一致，並為我方全場賦予 4 點護甲與【免疫單體指定】。",
    "flavorText": "埃癸斯之壁守護著現在，靈魂天秤衡量著因果——秩序在此刻無懈可擊。"
  },
  {
    "id": "OM01-009",
    "expansion": "OM01",
    "name": "阿瑞斯 × 須佐之男：雷炎破陣雙刃",
    "cardType": "雙神合體",
    "subtype": "傳說",
    "faction": "戰火·高天原",
    "manaCost": 8,
    "attack": "8",
    "health": "7",
    "rarity": "UR",
    "themeStyle": "Ares_Crimson",
    "keywords": [
      "劍氣拔刀",
      "貫穿"
    ],
    "rulesText": "進場：摧毀敵方全場所有護甲與屏障；每次擊殺敵方隨從後，立即重置【劍氣拔刀】狀態並可再次發動攻擊。",
    "flavorText": "赤紅等離子長矛與高頻電磁太刀並肩揮斬，沒有任何防線能夠抵擋這股狂潮。"
  },
  {
    "id": "OM01-010",
    "expansion": "OM01",
    "name": "新亞歷山大·零號創世機房",
    "cardType": "戰場環境",
    "subtype": "結界",
    "faction": "創世中樞",
    "manaCost": 4,
    "attack": null,
    "health": null,
    "rarity": "UR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "全域環境"
    ],
    "rulesText": "雙方每回合打出的第 1 張不同陣營卡牌費用 -2；每當達成【維度同調 4】時，該玩家立即恢復 3 點能量水晶並抽 2 張牌。",
    "flavorText": "整座宇宙的底層代碼在此交匯，每一次共振都將改寫戰局的法則。"
  },
  {
    "id": "OM01-011",
    "expansion": "OM01",
    "name": "時空錨定：拒絕回滾",
    "cardType": "瞬發法術",
    "subtype": "指令",
    "faction": "跨界聯合",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Platinum_Teal",
    "keywords": [],
    "rulesText": "使我方全場隨從與裝備在本回合內免疫「洗回牌庫」、「放逐」與「回手」效果，並抽 1 張牌。",
    "flavorText": "我們的記憶與羈絆早已刻入底層邏輯，絕不允許任何人將其輕易刪除。"
  },
  {
    "id": "OM01-012",
    "expansion": "OM01",
    "name": "四維鏡像反射陣",
    "cardType": "符文陷阱",
    "subtype": "奧秘",
    "faction": "跨界聯合",
    "manaCost": 2,
    "attack": null,
    "health": null,
    "rarity": "SR",
    "themeStyle": "Platinum_Teal",
    "keywords": [
      "陷阱"
    ],
    "rulesText": "敵方發動全場清場效果或首領進場技能時觸發：使我方全場隨從免疫該次效果，並對敵方主將造成 3 點真實傷害。",
    "flavorText": "四面全息鏡像同時展開，將毀滅的衝擊波原封不動地彈回給施法者。"
  }
] as const;
