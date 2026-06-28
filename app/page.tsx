"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import Akigif from "./components/Akigif";
import Netogif from "./components/Netogif";
import Takimigif from "./components/Takimigif";
import Umeegif from "./components/Umeegif";
import EdEndingScreen from "./ending/EndingScreen";
import { stage1AllowedGuesses } from "./stage1Dictionary";

type Screen = "start" | "map" | "stage" | "boss" | "ending";
type StageId = 1 | 2 | 3 | 4 | 5 | 6;
type SaveKey =
  | "stage1Cleared"
  | "stage2Cleared"
  | "stage3Cleared"
  | "stage4Cleared"
  | "stage5Cleared"
  | "stage6Cleared"
  | "bossCleared"
  | "endingUnlocked"
  | "endingViewed";

type SaveData = Record<SaveKey, boolean>;
type Language = "ja" | "en";
type LetterStatus = "correct" | "present" | "absent";
type GameStatus = "intro" | "playing" | "clear" | "failed";
type CraftActionId = "cut" | "paste" | "fold" | "check";
type CraftStatus = "intro" | "playing" | "completing" | "clear" | "failed";
type CraftFeedback = "idle" | "correct" | "miss";
type PancakeStatus = "intro" | "playing" | "clear" | "failed";
type PancakePanState = "back" | "success" | "failed";
type ColorCatchStatus = "intro" | "playing" | "completing" | "clear" | "failed";
type PizzaStatus = "intro" | "playing" | "baking" | "complete" | "failed" | "burning" | "burnt" | "clear";
type PizzaSymbol = {
  name: string;
  icon: string;
  kind: "dough" | "topping" | "mantle" | "lucky" | "miss";
  asset?: string;
};
type SchoolSortStatus = "intro" | "playing" | "clear" | "failed";
type SortCategory = "school" | "mantle" | "other";
type BossPhase = "intro" | "boss-intro" | "playing" | "defeat" | "victory";

const defaultSave: SaveData = {
  stage1Cleared: false,
  stage2Cleared: false,
  stage3Cleared: false,
  stage4Cleared: false,
  stage5Cleared: false,
  stage6Cleared: false,
  bossCleared: false,
  endingUnlocked: false,
  endingViewed: false,
};

const saveKeys = Object.keys(defaultSave) as SaveKey[];
const castleRevealSeenKey = "mantleCastleRevealSeen";
const musicEnabledKey = "mantleMusicEnabled";
const languageKey = "mantleLanguage";
const stageMusicTracks: Partial<Record<StageId, string>> = {
  1: "/assets/audio/mantle_stage1.mp3",
  2: "/assets/audio/mantle_stage2.mp3",
  3: "/assets/audio/mantle_stage3.mp3",
  4: "/assets/audio/mantle_stage4.mp3",
  5: "/assets/audio/mantle_stage5.mp3",
  6: "/assets/audio/mantle_stage6.mp3",
};
const stageClearIconPaths: Partial<Record<StageId, string>> = {
  1: "/assets/map/clear-icons/stage1.png",
  2: "/assets/map/clear-icons/stage2.png",
  3: "/assets/map/clear-icons/stage3.png",
  4: "/assets/map/clear-icons/stage4.png",
  5: "/assets/map/clear-icons/stage5.png",
  6: "/assets/map/clear-icons/stage6.png",
};
const keyboardRows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"].map((row) => row.split(""));
const craftActions: Array<{ id: CraftActionId; label: string; icon: string }> = [
  { id: "cut", label: "切る", icon: "✂️" },
  { id: "paste", label: "貼る", icon: "☝️" },
  { id: "fold", label: "折る", icon: "📃" },
  { id: "check", label: "確認", icon: "👀" },
];
const craftActionLabels: Record<Language, Record<CraftActionId, string>> = {
  ja: {
    cut: "切る",
    paste: "貼る",
    fold: "折る",
    check: "確認",
  },
  en: {
    cut: "CUT",
    paste: "PASTE",
    fold: "FOLD",
    check: "CHECK",
  },
};
const colorDrops = [
  { name: "RED", color: "#ff4d4d" },
  { name: "BLUE", color: "#3b82f6" },
  { name: "YELLOW", color: "#facc15" },
  { name: "GREEN", color: "#00ff88" },
  { name: "WHITE", color: "#f8fafc" },
];
type ColorDropDefinition = (typeof colorDrops)[number];
type ColorCellophaneDrop = {
  id: number;
  color: ColorDropDefinition;
  x: number;
  y: number;
  wobbleAmplitude: number;
  wobbleSpeed: number;
  tiltAmplitude: number;
  tiltSpeed: number;
  width: number;
  height: number;
  skew: number;
  phase: number;
};

function createColorCellophaneDrop(
  choices: ColorDropDefinition[],
  fixedX?: number,
  fixedColor?: ColorDropDefinition,
): ColorCellophaneDrop {
  const color = fixedColor ?? choices[Math.floor(Math.random() * choices.length)] ?? colorDrops[0];

  return {
    id: Date.now() + Math.floor(Math.random() * 100000),
    color,
    x: fixedX ?? 12 + Math.floor(Math.random() * 76),
    y: -10,
    wobbleAmplitude: 8 + Math.random() * 16,
    wobbleSpeed: 0.045 + Math.random() * 0.055,
    tiltAmplitude: 8 + Math.random() * 8,
    tiltSpeed: 0.04 + Math.random() * 0.05,
    width: 34 + Math.floor(Math.random() * 12),
    height: 42 + Math.floor(Math.random() * 16),
    skew: -8 + Math.random() * 16,
    phase: Math.random() * Math.PI * 2,
  };
}

function getStainedProgressImage(successes: number) {
  if (successes >= 10) {
    return "/assets/stage4/stained-100.png";
  }
  if (successes >= 8) {
    return "/assets/stage4/stained-90.png";
  }
  if (successes >= 6) {
    return "/assets/stage4/stained-60.png";
  }
  if (successes >= 3) {
    return "/assets/stage4/stained-30.png";
  }
  return "/assets/stage4/stained-0.png";
}
const pizzaIngredients = [
  { name: "Tomato", icon: "🍅" },
  { name: "Cheese", icon: "🧀" },
  { name: "Basil", icon: "🌿" },
  { name: "Bacon", icon: "🥓" },
  { name: "Mushroom", icon: "🍄" },
  { name: "Salami", icon: "🍖" },
  { name: "Paprika", icon: "🫑" },
  { name: "Olive", icon: "🫒" },
  { name: "Onion", icon: "🧅" },
];
const pizzaSlotSymbols: PizzaSymbol[] = [
  { name: "DOUGH", icon: "🫓", kind: "dough", asset: "/assets/stage5/pizza_1.png" },
  { name: "TOMATO", icon: "🍅", kind: "miss" },
  { name: "CHEESE", icon: "🧀", kind: "topping" },
  { name: "BASIL", icon: "🌿", kind: "topping" },
  { name: "MANTLE", icon: "🟢", kind: "mantle", asset: "/assets/stage5/mantle-logo.png" },
  { name: "LUCKY", icon: "😼", kind: "lucky", asset: "/assets/stage5/lucky-cat.png" },
  { name: "ONION", icon: "🧅", kind: "miss" },
  { name: "OLIVE", icon: "🫒", kind: "miss" },
];
const pizzaRoundTargets: Array<{
  title: string;
  hint: Record<Language, string>;
  kind: PizzaSymbol["kind"];
  reels: number;
  targetName: string;
  icon: string;
}> = [
  {
    title: "DOUGH",
    hint: { ja: "生地を集めよう", en: "Collect the dough!" },
    kind: "dough",
    reels: 1,
    targetName: "DOUGH",
    icon: "🫓",
  },
  {
    title: "CHEESE",
    hint: { ja: "チーズを2つ揃えよう", en: "Match 2 cheeses!" },
    kind: "topping",
    reels: 2,
    targetName: "CHEESE",
    icon: "🧀",
  },
  {
    title: "MANTLE",
    hint: { ja: "Mantleを3つ揃えよう", en: "Match 3 Mantle marks!" },
    kind: "mantle",
    reels: 3,
    targetName: "MANTLE",
    icon: "🟢",
  },
];
const schoolSortItems: Array<{ label: string; icon: string; category: SortCategory }> = [
  { label: "Book", icon: "📘", category: "school" },
  { label: "Pencil", icon: "✏️", category: "school" },
  { label: "Chalk", icon: "🧑‍🏫", category: "school" },
  { label: "Eraser", icon: "🧽", category: "school" },
  { label: "Desk", icon: "🪑", category: "school" },
  { label: "Bell", icon: "🔔", category: "school" },
  { label: "MNT", icon: "🟢", category: "mantle" },
  { label: "Wallet", icon: "👛", category: "mantle" },
  { label: "Chain", icon: "⛓️", category: "mantle" },
  { label: "Bridge", icon: "🌉", category: "mantle" },
  { label: "Token", icon: "🪙", category: "mantle" },
  { label: "Gas", icon: "⛽", category: "mantle" },
  { label: "Pizza", icon: "🍕", category: "other" },
  { label: "Banana", icon: "🍌", category: "other" },
  { label: "Coffee", icon: "☕", category: "other" },
  { label: "Guitar", icon: "🎸", category: "other" },
  { label: "Umbrella", icon: "☂️", category: "other" },
  { label: "Socks", icon: "🧦", category: "other" },
];
const schoolSortHints: Record<Language, Record<string, string>> = {
  ja: {
    Book: "学校で使う本",
    Pencil: "学校で使う鉛筆",
    Chalk: "黒板に書く道具",
    Eraser: "学校で使う消しゴム",
    Desk: "教室にある机",
    Bell: "学校のチャイム",
    MNT: "Mantleの通貨",
    Wallet: "暗号資産を保管するもの",
    Chain: "ブロックチェーン",
    Bridge: "チェーン同士をつなぐもの",
    Token: "暗号資産のトークン",
    Gas: "取引に必要な手数料",
    Pizza: "食べ物",
    Banana: "果物",
    Coffee: "飲み物",
    Guitar: "楽器",
    Umbrella: "雨の日に使うもの",
    Socks: "衣類",
  },
  en: {
    Book: "Used at school",
    Pencil: "Used for writing",
    Chalk: "Used on a blackboard",
    Eraser: "Used to erase mistakes",
    Desk: "Found in a classroom",
    Bell: "School chime",
    MNT: "Mantle currency",
    Wallet: "Stores crypto assets",
    Chain: "Blockchain network",
    Bridge: "Connects chains",
    Token: "Crypto asset token",
    Gas: "Transaction fee",
    Pizza: "Food",
    Banana: "Fruit",
    Coffee: "Drink",
    Guitar: "Musical instrument",
    Umbrella: "Used on rainy days",
    Socks: "Clothing",
  },
};
const bosses = [
  { name: "Aki", speed: 0.9, ballSpeed: 2, racketScale: 1, icon: "🧑‍💼" },
  { name: "takimi", speed: 0.9, ballSpeed: 2, racketScale: 0.7, icon: "🧑‍🎨" },
  { name: "うめぇ", speed: 0.9, ballSpeed: 2, racketScale: 0.5, icon: "🧑‍🚀" },
];
const bossVictoryDialogues = [
  {
    speaker: "Aki",
    text: { ja: "わぁ、とてもがんばりましたね！", en: "Wow, you worked so hard!" },
  },
  {
    speaker: "takimi",
    text: {
      ja: "正直、あなたの成長には驚かされました。",
      en: "Honestly, your growth surprised me.",
    },
  },
  {
    speaker: "うめぇ",
    text: { ja: "これからも頑張れよ！", en: "Keep going from here!" },
  },
  {
    speaker: "Aki・takimi・うめぇ",
    text: {
      ja: "これからも、一緒にMantleJPを盛り上げていきましょう！",
      en: "Let's keep making Mantle JP exciting together!",
    },
  },
  {
    speaker: "Aki",
    text: { ja: "これをあなたに…", en: "This is for you..." },
  },
  {
    speaker: "ITEM GET",
    text: { ja: "宝箱を手に入れた", en: "You got a treasure chest!" },
  },
] as const;
const stage1Words = [
  "TOKEN",
  "CHAIN",
  "BLOCK",
  "VALUE",
  "TRADE",
  "PRICE",
  "SHARE",
  "ASSET",
  "STAKE",
  "MONEY",
  "COINS",
  "FUNDS",
  "STOCK",
  "BONDS",
  "TRUST",
  "VAULT",
  "LOANS",
  "BANKS",
  "TITLE",
  "OWNER",
  "PROOF",
  "YIELD",
  "MINTS",
  "MINER",
  "NODES",
  "ETHER",
  "LAYER",
  "SMART",
  "MERGE",
  "INDEX",
  "SWAPS",
  "CLAIM",
  "LEGAL",
  "PAPER",
  "POWER",
  "RENTS",
  "DEEDS",
  "GOODS",
  "SALES",
  "BUYER",
  "RATIO",
  "TAXES",
  "RATES",
  "GAINS",
  "RISKS",
  "ORDER",
  "FLOWS",
  "GRANT",
  "SCALE",
  "TRACE",
];
const stage1AllowedGuessSet = new Set<string>([...stage1AllowedGuesses, ...stage1Words]);

const stages: Array<{
  id: StageId;
  icon: string;
  title: string;
  shortTitle: string;
}> = [
  {
    id: 1,
    icon: "📖",
    title: "Mantle × RWA：来たれ、新時代のクリエイター\n— RWAがある日常を描け —",
    shortTitle: "RWA Word Puzzle",
  },
  {
    id: 2,
    icon: "🎎",
    title: "🎎ひな祭りイベント\nーMantleインターンの妹をアートで表現しようー その1",
    shortTitle: "Craft Combo",
  },
  {
    id: 3,
    icon: "🥞",
    title: "🎎ひな祭りイベント\nーMantleインターンの妹をアートで表現しようー その2",
    shortTitle: "Pancake Flip",
  },
  {
    id: 4,
    icon: "🌈",
    title: "Mantle Spring Creative Marathon",
    shortTitle: "Color Catch",
  },
  {
    id: 5,
    icon: "🍕",
    title: "Celebrating Bitcoin Pizza Day by eating a pizza?",
    shortTitle: "Pizza Slot",
  },
  {
    id: 6,
    icon: "🐱",
    title: "🌸新学期応援キャンペーン\nーMantleスクールの先生になろうー",
    shortTitle: "School Sort",
  },
];

const stageEnglishTitles: Record<StageId, string> = {
  1: "Mantle × RWA: Calling New-Era Creators\n— Imagine Daily Life with RWA —",
  2: "Hinamatsuri Event\n— Create Art for the Mantle Intern's Sister —\nPart 1",
  3: "Hinamatsuri Event\n— Create Art for the Mantle Intern's Sister —\nPart 2",
  4: "Mantle Spring Creative Marathon",
  5: "Celebrating Bitcoin Pizza Day by eating a pizza?",
  6: "New Semester Support Campaign\n— Become a Teacher at Mantle School —",
};

function getStageTitle(stageId: StageId, language: Language) {
  return language === "en" ? stageEnglishTitles[stageId] : stages[stageId - 1]?.title;
}

const stageClearContent: Record<
  StageId,
  {
    comment: Record<Language, string>;
    result: Record<Language, string>;
  }
> = {
  1: {
    comment: {
      ja: "私にとってMantleとの出会いがこのキャンペーンでした。RWAの知識も「ポケカのやつ？」くらいしかなく、RWAとは何かと学び、考える機会になりました。ショートストーリーにも初チャレンジでした。",
      en: "This campaign was my first encounter with Mantle. At the time, my understanding of RWA was basically, \"Is that like Pokemon cards?\" It became a chance for me to learn what RWA really means and think about it more deeply. It was also my first attempt at writing a short story.",
    },
    result: {
      ja: "参加賞　50USDT",
      en: "Participation Prize 50 USDT",
    },
  },
  2: {
    comment: {
      ja: "このキャンペーンを教えてくれた友人が、「ここのコミュニティにぬいぐるみと万博好きな子がいるよ」と教えてくれ、仲良くなりたい下心で参加しました（笑）ぬいぐるみだとネタ被りになるので、初めてパペット作りに挑みました。動画もここまでしっかり作ったのは初だったかも！ポップアップカードとぬいぐるみをどうストーリーで繋げるかにはとても悩みました。ちなみに冒頭のお雛様は、4歳の娘の作品です😁",
      en: "A friend who told me about this campaign said, \"There is someone in this community who loves plushies and Expo stuff,\" so I joined with the very honest hidden motive of wanting to become friends. Since plushies would overlap with their idea, I challenged myself to make a puppet for the first time. This may also have been the first time I made a video this seriously. I struggled a lot with how to connect the pop-up card and the plushie in one story. The hina dolls at the beginning were made by my 4-year-old daughter.",
    },
    result: {
      ja: "ベストアート賞　100USDT",
      en: "Best Art Award 100 USDT",
    },
  },
  3: {
    comment: {
      ja: "ひな祭りキャンペーンの2投稿目。周りのレベルが高すぎたのに焦りを感じて作りました（笑）まぁ、純粋にパンケーキを作りたかったってのもありますが…ありがたいことに、このパンケーキはグローバルの方でコミュニティアートとして取り上げて頂き、その後の各国コミュニティの翻訳でたくさんの国の人に見て頂けました。",
      en: "This was my second post for the Hinamatsuri campaign. I felt rushed because everyone around me was creating at such a high level. To be honest, I also simply wanted to make pancakes. Thankfully, this pancake was featured globally as community art, and through translations by communities in many countries, people around the world got to see it.",
    },
    result: {
      ja: "なし",
      en: "None",
    },
  },
  4: {
    comment: {
      ja: "グローバルのキャンペーン、初参加作品です。ステンドグラス風の作品は、黒い画用紙と5色のカラーセロファンの組み合わせで作っています。切り絵からの貼り付けなので、ほかの作品よりもシンプルですが時間はめちゃくちゃかかりました…晴れた日に光を通すとすごくキレイなのですが、なかなか晴れ間に出会えず動画が綺麗に撮れなかったのが心残りです。",
      en: "This was my first entry in a global campaign. The stained-glass style artwork was made with black construction paper and five colors of cellophane. The process was simpler than some of my other works because it was cut paper and pasted cellophane, but it took a huge amount of time. It looks beautiful when sunlight passes through it, so I only wish I had been able to film it on a sunnier day.",
    },
    result: {
      ja: "Lucky Draw　$50(MNT)",
      en: "Lucky Draw $50 (MNT)",
    },
  },
  5: {
    comment: {
      ja: "最初、ポップアップカードだけ作ってたのですが、途中から「ピザデーなんやから、リアルピザいれたいぞ！」と思い、リアルピザシーンを入れました。実は、映像のピザの前にサイ●リアでピザとパペットの撮影したんですが、「宅配に見えないじゃん！」ということと「注文したピザには₿マークついてるじゃん」ってこだわりが爆発し、家族に頼み込んで夕飯にピザを買いに行きました（笑）無事₿マークもチーズで作れて満足しましたが、その後、メインだったはずのポップアップカードとのストーリーが繋がらず、結局ポップアップカードはおまけみたいな位置になってしまいました😂",
      en: "At first, I was only making a pop-up card, but partway through I thought, \"It is Pizza Day, so I need a real pizza scene!\" I actually filmed a puppet with pizza at Saizeriya before the pizza scene in the final video, but then my obsession kicked in: \"That does not look like delivery!\" and \"The ordered pizza should have a Bitcoin mark!\" So I begged my family to go buy pizza for dinner. I was happy that I managed to make the Bitcoin mark with cheese, but after that, I could not connect the story back to the pop-up card that was supposed to be the main part. In the end, the pop-up card became almost like a bonus.",
    },
    result: {
      ja: "4-6位　$30 in MNT",
      en: "4th-6th Place $30 in MNT",
    },
  },
  6: {
    comment: {
      ja: "1番苦しかったのはこの作品かもってくらい悩みながら作りました。AIに詳しくない人間がAIについて先生のフリして語るとか…ハードル高すぎ！結果、AI関連なのに画用紙を駆使したフィジカルアートと手入力のスライド、ずんだもんメーカーでイントネーションを調整しながら音声入力…と、AIとは程遠いアナログな作り方をした作品が出来上がりました😂内容に不安もあったものの、作品は過去一の反響を頂き、約7000インプとたくさんの人に見て頂けました！",
      en: "This may have been the hardest piece for me because I struggled with it so much. Pretending to teach about AI when I am not an AI expert felt like an impossibly high hurdle. In the end, even though the theme was AI, I made something very analog: physical art with construction paper, manually typed slides, and voice recording with Zundamon Maker while carefully adjusting the intonation. It was far from an AI-like workflow. I was nervous about the content, but it received the strongest response of any of my works so far, reaching about 7,000 impressions.",
    },
    result: {
      ja: "AI部門最優秀賞　200USDT",
      en: "AI Category Grand Prize 200 USDT",
    },
  },
};

function getStageClearText(stageId: StageId, language: Language) {
  return {
    comment: stageClearContent[stageId].comment[language],
    result: stageClearContent[stageId].result[language],
    resultLabel: language === "en" ? "Result" : "作品結果",
    postLink: language === "en" ? "View original post" : "投稿内容はこちら",
    backToMap: "BACK TO MAP",
  };
}

function readSave(): SaveData {
  if (typeof window === "undefined") {
    return defaultSave;
  }

  return saveKeys.reduce<SaveData>((data, key) => {
    data[key] = window.localStorage.getItem(key) === "true";
    return data;
  }, { ...defaultSave });
}

function hasAnySave(): boolean {
  if (typeof window === "undefined") {
    return false;
  }

  return saveKeys.some((key) => window.localStorage.getItem(key) !== null);
}

function writeSave(nextSave: SaveData) {
  saveKeys.forEach((key) => {
    window.localStorage.setItem(key, String(nextSave[key]));
  });
}

function clearSave() {
  saveKeys.forEach((key) => window.localStorage.removeItem(key));
  window.localStorage.removeItem(castleRevealSeenKey);
}

function getStageCleared(save: SaveData, id: StageId) {
  return save[`stage${id}Cleared` as SaveKey];
}

function getStageUnlocked(save: SaveData, id: StageId, demoMode: boolean) {
  if (demoMode || id === 1) {
    return true;
  }

  return getStageCleared(save, (id - 1) as StageId);
}

function allStagesCleared(save: SaveData) {
  return stages.every((stage) => getStageCleared(save, stage.id));
}

function pickStage1Word() {
  return stage1Words[Math.floor(Math.random() * stage1Words.length)];
}

function scoreGuess(guess: string, answer: string): LetterStatus[] {
  const result: LetterStatus[] = Array(5).fill("absent");
  const remaining = answer.split("");

  for (let index = 0; index < 5; index += 1) {
    if (guess[index] === answer[index]) {
      result[index] = "correct";
      remaining[index] = "";
    }
  }

  for (let index = 0; index < 5; index += 1) {
    if (result[index] === "correct") {
      continue;
    }

    const foundIndex = remaining.indexOf(guess[index]);
    if (foundIndex !== -1) {
      result[index] = "present";
      remaining[foundIndex] = "";
    }
  }

  return result;
}

function Sprite({
  label,
  mood = "idle",
}: {
  label: string;
  mood?: "idle" | "guide" | "boss";
}) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className={[
          "grid h-20 w-16 place-items-center border-2 border-white bg-black text-4xl shadow-[0_0_0_2px_#000]",
          mood === "guide" ? "text-yellow-200" : "",
          mood === "boss" ? "text-red-300" : "",
        ].join(" ")}
      >
        {mood === "guide" ? (
          <span className="text-xs font-black">GUIDE</span>
        ) : mood === "boss" ? (
          "👤"
        ) : (
          <Netogif className="h-full w-full" />
        )}
      </div>
      <span className="text-xs uppercase tracking-normal text-white/70">{label}</span>
    </div>
  );
}

function PortraitLock() {
  return (
    <div className="portrait-lock">
      <div className="mx-auto mb-4 max-w-sm border-2 border-[#00ff88] bg-black p-3 text-center">
        <p className="text-sm font-black text-[#00ff88]">↻ PLEASE ROTATE</p>
        <p className="mt-1 text-xs leading-5 text-white/75">
          Mantle Questは横向きプレイ用です。スマホを横向きにしてください。
        </p>
      </div>
    </div>
  );
}

function StartScreen({
  hasSave,
  language,
  musicEnabled,
  onStart,
  onContinue,
  onDemo,
  onToggleLanguage,
  onToggleMusic,
}: {
  hasSave: boolean;
  language: Language;
  musicEnabled: boolean;
  onStart: () => void;
  onContinue: () => void;
  onDemo: () => void;
  onToggleLanguage: () => void;
  onToggleMusic: () => void;
}) {
  const openDemoMode = () => {
    if (window.confirm("DEMO MODEを開きますか？\n通常のセーブデータには影響しません。")) {
      onDemo();
    }
  };

  return (
    <main className="phone-page">
      <section className="phone-viewport start-screen flex flex-col items-center px-7 py-6 text-center">
        <div className="start-corner start-corner-left" />
        <div className="start-corner start-corner-right" />

        <header className="flex h-[32%] w-full items-center justify-center pt-5">
          <img
            alt="MANTLE QUEST FIRST HALF 2026"
            className="h-[150%] w-[150%] max-w-none object-contain"
            draggable={false}
            src="/assets/title/mantle_quest_title.png"
          />
        </header>

        <div className="flex h-[32%] w-full items-center justify-center">
          <div className="relative flex flex-col items-center">
            <button
              aria-label="DEMO MODEを開く"
              className="pixel-character flex h-36 w-28 items-end justify-center overflow-visible bg-transparent p-0 active:translate-y-px"
              title="DEMO MODE"
              type="button"
              onClick={openDemoMode}
            >
              <Netogif className="max-h-[138px] w-auto max-w-[124px] drop-shadow-[3px_3px_0_rgba(0,0,0,0.75)]" />
            </button>
            <div className="h-2 w-24 bg-[#00ff88]/35" />
            <p className="mt-3 text-[9px] font-bold text-white/65">Created by nato-san</p>
          </div>
        </div>

        <nav className="retro-menu flex h-[31%] w-full flex-col justify-center gap-3">
          <button className="pixel-button w-full font-black" type="button" onClick={onStart}>
            START
          </button>
          {hasSave ? (
            <button className="pixel-button w-full font-black" type="button" onClick={onContinue}>
              CONTINUE
            </button>
          ) : null}
          <button
            aria-label={musicEnabled ? "すべての曲をオフにする" : "すべての曲をオンにする"}
            aria-pressed={musicEnabled}
            className="pixel-button w-full font-black"
            title={musicEnabled ? "SOUND OFFにする" : "SOUND ONにする"}
            type="button"
            onClick={onToggleMusic}
          >
            <span className="mr-2" aria-hidden="true">{musicEnabled ? "🔊" : "🔇"}</span>
            SOUND {musicEnabled ? "ON" : "OFF"}
          </button>
          <button
            aria-label={language === "ja" ? "Switch language to English" : "日本語表示に切り替える"}
            aria-pressed={language === "en"}
            className="pixel-button w-full font-black"
            title={language === "ja" ? "Englishに切り替える" : "日本語に切り替える"}
            type="button"
            onClick={onToggleLanguage}
          >
            LANGUAGE {language === "ja" ? "JP" : "EN"}
          </button>
        </nav>

        <footer className="flex h-[5%] shrink-0 items-end justify-center text-[7px] text-white/35">
          © 2026 NATO-SAN × MANTLE JP
        </footer>
      </section>
    </main>
  );
}

function StageSelectMap({
  save,
  demoMode,
  revealCastle,
  onCastleRevealDone,
  onBackToTitle,
  onSelectStage,
  onSelectBoss,
  onSelectEnding,
}: {
  save: SaveData;
  demoMode: boolean;
  revealCastle: boolean;
  onCastleRevealDone: () => void;
  onBackToTitle: () => void;
  onSelectStage: (stageId: StageId) => void;
  onSelectBoss: () => void;
  onSelectEnding: () => void;
}) {
  const clearedCount = stages.filter((stage) => getStageCleared(save, stage.id)).length;
  const bossUnlocked = demoMode || clearedCount === 6;
  const memoryUnlocked = demoMode || save.endingUnlocked;
  const [showCastle, setShowCastle] = useState(bossUnlocked && !revealCastle);
  const [castlePopup, setCastlePopup] = useState(false);
  const [memoryChestOpen, setMemoryChestOpen] = useState(false);
  const stagePositions = [
    { left: 50, top: 75 },
    { left: 61, top: 65 },
    { left: 39, top: 56 },
    { left: 60, top: 48 },
    { left: 38, top: 40 },
    { left: 50, top: 32 },
  ];
  const currentStage = stages.find(
    (stage) => getStageUnlocked(save, stage.id, demoMode) && !getStageCleared(save, stage.id),
  );

  function openMemoryChest() {
    if (memoryChestOpen) {
      return;
    }
    setMemoryChestOpen(true);
    window.setTimeout(onSelectEnding, 500);
  }

  useEffect(() => {
    if (!revealCastle) {
      setShowCastle(bossUnlocked);
      return;
    }

    setShowCastle(false);
    setCastlePopup(false);
    let flips = 0;
    const blinkTimer = window.setInterval(() => {
      flips += 1;
      setShowCastle(flips % 2 === 1);
      if (flips >= 6) {
        window.clearInterval(blinkTimer);
        setShowCastle(true);
        window.setTimeout(() => setCastlePopup(true), 250);
      }
    }, 320);

    return () => window.clearInterval(blinkTimer);
  }, [bossUnlocked, revealCastle]);

  return (
    <main className="phone-page">
      <section className="phone-viewport flex flex-col bg-[#082a14] text-white">
        <header className="flex h-[11%] shrink-0 items-center justify-between border-b-2 border-white bg-black px-4">
          <div>
            <p className="text-[9px] text-[#00ff88]">STAGE SELECT</p>
            <h1 className="text-lg font-black">MANTLE FIELD</h1>
          </div>
          <div className="flex items-center gap-2">
            {demoMode ? (
              <span className="border border-[#00ff88] px-2 py-1 text-[8px] text-[#00ff88]">DEMO</span>
            ) : null}
            <button className="pixel-button min-h-9 px-2 py-1 text-[9px]" type="button" onClick={onBackToTitle}>
              TITLE
            </button>
          </div>
        </header>

        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black">
          <div className="relative aspect-[1024/1535] h-auto max-h-full w-full max-w-full overflow-hidden">
            <img
              alt="Mantle Field map"
              className="absolute inset-0 h-full w-full object-fill"
              src="/assets/map/map.png"
            />

            <button
              className="absolute left-1/2 top-[3%] w-[34%] -translate-x-1/2 disabled:cursor-default"
              disabled={!bossUnlocked || revealCastle || castlePopup}
              type="button"
              onClick={onSelectBoss}
            >
              <img
                alt={showCastle ? "Mantle Castle" : "Castle foundation"}
                className="h-auto w-full drop-shadow-[0_4px_3px_rgba(0,0,0,0.55)]"
                src={showCastle ? "/assets/map/mantle_castle.png" : "/assets/map/castle_base.png"}
              />
              {save.bossCleared ? <span className="absolute right-0 top-0 text-xl">★</span> : null}
            </button>

            {clearedCount === 6 ? (
              <span className="pointer-events-none absolute left-[32%] top-[22%] z-10 block h-14 w-14 -translate-x-1/2 drop-shadow-[2px_3px_0_#000]">
                <Netogif className="h-full w-full object-contain" />
              </span>
            ) : null}

            {stages.map((stage, index) => {
              const unlocked = getStageUnlocked(save, stage.id, demoMode);
              const cleared = getStageCleared(save, stage.id);
              const position = stagePositions[index];
              const isCurrent = currentStage?.id === stage.id;
              const clearIconPath = stageClearIconPaths[stage.id];
              return (
                <div
                  key={stage.id}
                  className="absolute w-[20%] -translate-x-1/2 -translate-y-1/2 text-center"
                  style={{ left: `${position.left}%`, top: `${position.top}%` }}
                >
                  {isCurrent ? (
                    <span className="pointer-events-none absolute -top-10 left-1/2 z-10 block h-14 w-14 -translate-x-1/2 drop-shadow-[2px_3px_0_#000]">
                      <Netogif className="h-full w-full object-contain" />
                    </span>
                  ) : null}
                  <button
                    className={[
                      "relative block w-full transition active:scale-95",
                      unlocked ? "" : "grayscale brightness-[0.42]",
                      cleared ? "drop-shadow-[0_0_7px_rgba(0,255,136,0.95)]" : "",
                    ].join(" ")}
                    disabled={!unlocked}
                    type="button"
                    onClick={() => onSelectStage(stage.id)}
                  >
                    <img alt={`Stage ${stage.id}`} className="h-auto w-full" src="/assets/map/stage.png" />
                    {cleared ? (
                      clearIconPath ? (
                        <img
                          alt={`Stage ${stage.id} clear icon`}
                          className="absolute left-1/2 top-1/2 w-[52%] -translate-x-1/2 -translate-y-[58%] object-contain drop-shadow-[1px_2px_1px_#000]"
                          src={clearIconPath}
                        />
                      ) : (
                        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[58%] text-sm drop-shadow-[1px_1px_0_#000]">
                          {stage.icon}
                        </span>
                      )
                    ) : null}
                  </button>
                </div>
              );
            })}

            {memoryUnlocked ? (
              <button
                aria-label={memoryChestOpen ? "宝箱が開きました" : "宝箱を開く"}
                className="absolute left-[68%] top-[21%] w-[15%] -translate-x-1/2 text-center transition active:scale-95"
                disabled={memoryChestOpen}
                type="button"
                onClick={openMemoryChest}
              >
                <img
                  alt={memoryChestOpen ? "開いた宝箱" : "閉じた宝箱"}
                  className="block h-auto w-full object-contain drop-shadow-[2px_3px_1px_#000]"
                  src={memoryChestOpen ? "/assets/chest/chest_open.png" : "/assets/chest/chest_closed.png"}
                />
              </button>
            ) : null}
          </div>

          {castlePopup ? (
            <div className="absolute inset-0 z-30 grid place-items-center bg-black/65 px-6">
              <div className="w-full border-4 border-white bg-black p-5 text-center shadow-[6px_6px_0_rgba(0,0,0,0.7)]">
                <p className="text-4xl">🏰</p>
                <p className="mt-4 text-lg font-black text-[#00ff88]">Mantle城が現れた！</p>
                <button
                  className="pixel-button mt-5 w-full"
                  type="button"
                  onClick={() => {
                    setCastlePopup(false);
                    onCastleRevealDone();
                  }}
                >
                  OK
                </button>
              </div>
            </div>
          ) : null}
        </div>

        <footer className="flex h-[7%] shrink-0 items-center justify-between border-t-2 border-white bg-black px-4 text-[10px] text-white/80">
          <span>PROGRESS</span>
          <span className="text-[#00ff88]">{demoMode ? "ALL UNLOCKED" : `${clearedCount} / 6`}</span>
        </footer>
      </section>
    </main>
  );
}

function PlaceholderStage({
  stageId,
  demoMode,
  onClear,
  onBack,
}: {
  stageId: StageId;
  demoMode: boolean;
  onClear: () => void;
  onBack: () => void;
}) {
  const stage = stages.find((item) => item.id === stageId)!;

  return (
    <main className="min-h-dvh bg-black px-4 py-5 text-white">
      <PortraitLock />
      <div className="mx-auto grid max-w-6xl grid-cols-[96px_1fr_96px] gap-5">
        <aside className="flex justify-center">
          <Sprite label="nato-san" />
        </aside>
        <section className="pixel-panel flex min-h-[70dvh] flex-col items-center justify-center gap-6 bg-black p-5 text-center">
          <p className="text-[#00ff88]">STAGE {stage.id}</p>
          <h1 className="whitespace-pre-line text-2xl font-black leading-relaxed">{stage.title}</h1>
          <div className="grid h-44 w-full max-w-md place-items-center border-2 border-dashed border-white/60 text-6xl">
            {stage.icon}
          </div>
          <p className="max-w-xl text-sm leading-6 text-white/75">
            ここに「{stage.shortTitle}」のミニゲームを入れていきます。今は全体の流れを確認するための仮画面です。
          </p>
          {demoMode ? <p className="text-xs text-[#00ff88]">DEMO MODE: save disabled</p> : null}
          <div className="flex flex-wrap justify-center gap-3">
            <button className="pixel-button" type="button" onClick={onClear}>
              TEST CLEAR
            </button>
            <button className="pixel-button" type="button" onClick={onBack}>
              BACK TO MAP
            </button>
          </div>
        </section>
        <aside className="flex justify-center">
          <Sprite label="Intern Cat" mood="guide" />
        </aside>
      </div>
    </main>
  );
}

function StageClearReward({
  icon,
  title,
  demoMode,
  onBack,
}: {
  icon: string;
  title: string;
  demoMode: boolean;
  onBack: () => void;
}) {
  return (
    <section className="pixel-panel flex min-h-[70dvh] flex-col items-center justify-center gap-5 bg-black p-5 text-center">
      <p className="text-3xl font-black text-[#00ff88] mantle-glow">STAGE CLEAR!</p>
      <h1 className="whitespace-pre-line text-xl font-black leading-relaxed">{title}</h1>
      <div className="grid h-36 w-full max-w-md place-items-center border-2 border-dashed border-white/60 text-6xl">
        {icon}
      </div>
      <div className="max-w-xl border-2 border-white p-4 text-left text-sm leading-6 text-white/80">
        <p className="mb-2 text-[#00ff88]">UNLOCKED SUBMISSION</p>
        <p>ここにnato-sanの投稿画像・コメント・Xリンクを後で入れます。</p>
      </div>
      {demoMode ? <p className="text-xs text-[#00ff88]">DEMO MODE: save disabled</p> : null}
      <button className="pixel-button" type="button" onClick={onBack}>
        BACK TO MAP
      </button>
    </section>
  );
}

function WordleRules({ language }: { language: Language }) {
  const isEn = language === "en";

  return (
    <div className="stage1-rules grid grid-cols-3 gap-2 border-2 border-white/70 bg-black/90 p-3 text-center">
      <p className="col-span-3 text-left text-[9px] font-black text-[#00ff88]">LETTER GUIDE</p>
      <div className="grid place-items-center gap-1 border-r border-white/20 pr-2">
        <span className="grid h-7 w-7 place-items-center border-2 border-[#00ff88] bg-[#00ff88] text-xs font-black text-black">
          A
        </span>
        <span className="text-[9px] font-black text-[#00ff88]">MATCH</span>
        <span className="text-[8px] leading-3 text-white/65">
          {isEn ? (
            <>
              Right letter
              <br />
              right place
            </>
          ) : (
            <>
              文字・場所
              <br />
              どちらも正解
            </>
          )}
        </span>
      </div>
      <div className="grid place-items-center gap-1 border-r border-white/20 pr-2">
        <span className="grid h-7 w-7 place-items-center border-2 border-yellow-300 bg-yellow-300 text-xs font-black text-black">
          A
        </span>
        <span className="text-[9px] font-black text-yellow-300">MOVE</span>
        <span className="text-[8px] leading-3 text-white/65">
          {isEn ? (
            <>
              Right letter
              <br />
              wrong place
            </>
          ) : (
            <>
              文字は正解
              <br />
              場所が違う
            </>
          )}
        </span>
      </div>
      <div className="grid place-items-center gap-1">
        <span className="grid h-7 w-7 place-items-center border-2 border-[#666] bg-[#444] text-xs font-black text-white">
          A
        </span>
        <span className="text-[9px] font-black text-white/60">MISS</span>
        <span className="text-[8px] leading-3 text-white/65">
          {isEn ? (
            <>
              Not in
              <br />
              the word
            </>
          ) : (
            <>
              答えには
              <br />
              入っていない
            </>
          )}
        </span>
      </div>
    </div>
  );
}

function QuestHeader({
  stage,
  label,
  onBack,
}: {
  stage: StageId;
  label: string;
  onBack: () => void;
}) {
  return (
    <header className="stage1-topbar shrink-0 border-b-2 border-[#00ff88] pb-2">
      <div className="grid grid-cols-[56px_1fr_48px] items-center gap-2">
        <button
          className="h-9 border-2 border-white bg-black px-2 text-[9px] font-black shadow-[2px_2px_0_#333] active:translate-y-px"
          type="button"
          onClick={onBack}
        >
          MAP
        </button>
        <div>
          <p className="text-[8px] font-black text-[#00ff88]">STAGE {stage}</p>
          <p className="mt-0.5 text-[10px] font-black text-white">{label}</p>
        </div>
        <div className="grid h-9 place-items-center border border-white/40 bg-black text-[8px] text-white/70">
          {stage} / 6
        </div>
      </div>
    </header>
  );
}

function QuestTitle({ children }: { children: ReactNode }) {
  return (
    <div className="bg-black/70 px-3 py-2">
      <p className="text-[8px] font-black text-[#00ff88]">QUEST TITLE</p>
      <h1 className="mt-1 whitespace-pre-line text-[10px] font-black leading-4 text-white">{children}</h1>
    </div>
  );
}

function QuestGuide({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-[58px_1fr] items-center gap-2 text-left">
      <div className="grid h-14 place-items-center bg-[#07140e]">
        <Netogif className="h-12 w-12 object-contain" />
      </div>
      <div className="relative border-2 border-white bg-black px-3 py-2 text-[9px] leading-4 text-white/80">
        <span className="absolute -left-2 top-5 h-3 w-3 rotate-45 border-b-2 border-l-2 border-white bg-black" />
        {children}
      </div>
    </div>
  );
}

function QuestStartButtons({
  demoMode,
  onStart,
  onSkip,
}: {
  demoMode: boolean;
  onStart: () => void;
  onSkip: () => void;
}) {
  return (
    <div className={`mt-auto ${demoMode ? "grid grid-cols-2 gap-2" : "grid"}`}>
      <button
        className="stage1-start-button w-full border-2 border-[#00ff88] bg-[#00ff88] py-3 text-xs font-black text-black shadow-[4px_4px_0_#145c3a] active:translate-y-px"
        type="button"
        onClick={onStart}
      >
        START QUEST
      </button>
      {demoMode ? (
        <button
          className="w-full border-2 border-[#00ff88] bg-black px-2 py-3 text-[10px] font-black text-[#00ff88]"
          type="button"
          onClick={onSkip}
        >
          SKIP GAME
        </button>
      ) : null}
    </div>
  );
}

function Stage1WordPuzzle({
  demoMode,
  language,
  onClear,
  onBack,
}: {
  demoMode: boolean;
  language: Language;
  onClear: () => void;
  onBack: () => void;
}) {
  const isEn = language === "en";
  const [answer, setAnswer] = useState("");
  const [status, setStatus] = useState<GameStatus>("intro");
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState("");
  const [message, setMessage] = useState(() => (language === "en" ? "Guess the word!" : "RWAワードを当てよう"));

  const stage1Text = {
    introMessage: isEn ? "Guess the word!" : "RWAワードを当てよう",
    startMessage: isEn ? "Enter a 5-letter word, then press ENTER" : "5文字の英単語を入れてENTER",
    readyMessage: isEn ? "Press ENTER to submit" : "ENTERで回答できます",
    shortGuess: isEn ? "Enter all 5 letters first" : "5文字そろえてから回答してください",
    invalidWord: isEn ? "Not in the dictionary" : "辞書にない単語です",
    correct: isEn ? "Correct!" : "正解！",
    answerWas: (word: string) => (isEn ? `The answer was ${word}` : `正解は ${word} でした`),
    nextTry: isEn ? "Next row. Try again!" : "次の行へ進みました。もう一度！",
    legendCorrect: isEn ? "Right letter, right place" : "文字・場所が正解",
    legendPresent: isEn ? "Right letter, wrong place" : "場所が違う",
    legendAbsent: isEn ? "Not in the answer" : "含まれない",
    deleteLabel: isEn ? "Delete one letter" : "1文字消す",
  };

  const scoredGuesses = useMemo(
    () =>
      guesses.map((guess) => ({
        guess,
        score: scoreGuess(guess, answer),
      })),
    [answer, guesses],
  );

  const keyboardStatus = useMemo(() => {
    const rank: Record<LetterStatus, number> = {
      absent: 1,
      present: 2,
      correct: 3,
    };
    const next: Partial<Record<string, LetterStatus>> = {};

    scoredGuesses.forEach(({ guess, score }) => {
      score.forEach((letterStatus, index) => {
        const letter = guess[index];
        if (!next[letter] || rank[letterStatus] > rank[next[letter]]) {
          next[letter] = letterStatus;
        }
      });
    });

    return next;
  }, [scoredGuesses]);

  function startPuzzle() {
    setAnswer(pickStage1Word());
    setStatus("playing");
    setGuesses([]);
    setCurrentGuess("");
    setMessage(stage1Text.startMessage);
  }

  function addLetter(letter: string) {
    if (status !== "playing" || currentGuess.length >= 5) {
      return;
    }

    setCurrentGuess((current) => `${current}${letter}`);
    setMessage(stage1Text.readyMessage);
  }

  function deleteLetter() {
    if (status !== "playing") {
      return;
    }

    setCurrentGuess((current) => current.slice(0, -1));
  }

  function submitGuess() {
    if (status !== "playing") {
      return;
    }

    if (currentGuess.length !== 5) {
      setMessage(stage1Text.shortGuess);
      return;
    }

    if (!stage1AllowedGuessSet.has(currentGuess)) {
      setMessage(stage1Text.invalidWord);
      return;
    }

    const nextGuesses = [...guesses, currentGuess];
    setGuesses(nextGuesses);

    if (currentGuess === answer) {
      setStatus("clear");
      setMessage(stage1Text.correct);
      return;
    }

    if (nextGuesses.length >= 6) {
      setStatus("failed");
      setMessage(stage1Text.answerWas(answer));
      return;
    }

    setCurrentGuess("");
    setMessage(stage1Text.nextTry);
  }

  function handleKeyPress(key: string) {
    if (key === "ENTER") {
      submitGuess();
      return;
    }

    if (key === "BACK") {
      deleteLetter();
      return;
    }

    addLetter(key);
  }

  useEffect(() => {
    function handlePhysicalKeyboard(event: KeyboardEvent) {
      if (status !== "playing") {
        return;
      }

      if (/^[a-zA-Z]$/.test(event.key)) {
        event.preventDefault();
        addLetter(event.key.toUpperCase());
      } else if (event.key === "Enter") {
        event.preventDefault();
        submitGuess();
      } else if (event.key === "Backspace") {
        event.preventDefault();
        deleteLetter();
      }
    }

    window.addEventListener("keydown", handlePhysicalKeyboard);
    return () => window.removeEventListener("keydown", handlePhysicalKeyboard);
  });

  useEffect(() => {
    if (status === "intro") {
      setMessage(stage1Text.introMessage);
    }
  }, [language, status]);

  const boardRows = Array.from({ length: 6 }, (_, rowIndex) => {
    const submitted = scoredGuesses[rowIndex];
    const rowWord = submitted?.guess ?? (rowIndex === guesses.length ? currentGuess : "");
    return Array.from({ length: 5 }, (_, colIndex) => ({
      letter: rowWord[colIndex] ?? "",
      status: submitted?.score[colIndex],
    }));
  });

  if (status === "clear") {
    return (
      <main className="phone-page">
        <section className="phone-viewport phone-grid-bg clear-safe-area flex flex-col items-center px-4 text-center">
          <p className="text-[9px] text-[#00ff88]">STAGE 1 COMPLETE</p>
          <h1 className="mt-1 text-2xl font-black text-[#00ff88] mantle-glow">STAGE CLEAR!</h1>
          <p className="mt-2 whitespace-pre-line text-[10px] font-black leading-4">{getStageTitle(1, language)}</p>

          <img
            alt="ステージ1 RWAショートストーリー作品"
            className="my-3 aspect-square w-[62%] border-2 border-white object-cover"
            src="/assets/clear/stage1_clear.jpg"
          />

          <div className="w-full border-2 border-white bg-black p-3 text-left text-[10px] leading-[1.7] text-white/80">
            <p className="mb-1 text-[#00ff88]">COMMENT</p>
            <p>{getStageClearText(1, language).comment}</p>
          </div>

          <div className="mt-2 flex w-full items-center justify-between border-2 border-[#00ff88] bg-black px-3 py-2 text-[10px]">
            <span className="text-white/65">{getStageClearText(1, language).resultLabel}</span>
            <span className="font-black text-[#00ff88]">{getStageClearText(1, language).result}</span>
          </div>

          <a
            className="mt-2 w-full border-2 border-white bg-white py-2 text-[11px] font-black text-black active:bg-black active:text-white"
            href="https://x.com/namiki5678/status/2022554001016000838?s=46"
            rel="noreferrer"
            target="_blank"
          >
            {getStageClearText(1, language).postLink}
          </a>

          {demoMode ? <p className="mt-1 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p> : null}
          <button className="pixel-button mt-auto w-full text-xs" type="button" onClick={onClear}>
            {getStageClearText(1, language).backToMap}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="phone-page">
      <section className="phone-viewport phone-grid-bg stage1-screen flex flex-col px-3 py-3 text-center">
        <header className="stage1-topbar shrink-0 border-b-2 border-[#00ff88] pb-2">
          <div className="grid grid-cols-[56px_1fr_48px] items-center gap-2">
            <button
              className="h-9 border-2 border-white bg-black px-2 text-[9px] font-black shadow-[2px_2px_0_#333] active:translate-y-px"
              type="button"
              onClick={onBack}
            >
              MAP
            </button>
            <div>
              <p className="text-[8px] font-black text-[#00ff88]">STAGE 1</p>
              <p className="mt-0.5 text-[10px] font-black text-white">RWA WORD PUZZLE</p>
            </div>
            <div className="grid h-9 place-items-center border border-white/40 bg-black text-[8px] text-white/70">
              1 / 6
            </div>
          </div>
        </header>

        {status === "intro" ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 py-2">
            <div className="bg-black/70 px-3 py-2">
              <p className="text-[8px] font-black text-[#00ff88]">QUEST TITLE</p>
              <h1 className="mt-1 whitespace-pre-line text-[10px] font-black leading-4 text-white">
                {getStageTitle(1, language)}
              </h1>
            </div>

            <figure className="stage1-campaign-frame relative shrink-0 overflow-hidden bg-black">
              <img
                alt="RWAクリエイターキャンペーン"
                className="block h-auto w-full"
                src="/assets/campaigns/stage1.jpg"
              />
            </figure>

            <div className="grid grid-cols-[58px_1fr] items-center gap-2 text-left">
              <div className="grid h-14 place-items-center bg-[#07140e]">
                <Netogif className="h-12 w-12 object-contain" />
              </div>
              <div className="relative border-2 border-white bg-black px-3 py-2 text-[9px] leading-4 text-white/80">
                <span className="absolute -left-2 top-5 h-3 w-3 rotate-45 border-b-2 border-l-2 border-white bg-black" />
                {isEn ? "Guess the 5-letter English word in 6 tries!" : "5文字の英単語を、6回以内に当てよう！"}
              </div>
            </div>

            <WordleRules language={language} />
            <div className={`mt-auto ${demoMode ? "grid grid-cols-2 gap-2" : "grid"}`}>
              <button className="stage1-start-button w-full border-2 border-[#00ff88] bg-[#00ff88] py-3 text-xs font-black text-black shadow-[4px_4px_0_#145c3a] active:translate-y-px" type="button" onClick={startPuzzle}>START QUEST</button>
              {demoMode ? (
                <button
                  className="w-full border-2 border-[#00ff88] bg-black px-2 py-3 text-[10px] font-black text-[#00ff88]"
                  type="button"
                  onClick={() => setStatus("clear")}
                >
                  SKIP GAME
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          <>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center py-2">
              <div className="mb-2 flex w-full items-center justify-between border-y border-white/30 bg-black/80 px-3 py-2 text-[9px]">
                <span className="text-white/60">ATTEMPT</span>
                <span className="font-black text-[#00ff88]">{Math.min(guesses.length + 1, 6)} / 6</span>
                <span className="text-white/60">5 LETTERS</span>
              </div>

              <div className="stage1-board-shell grid gap-1 border-2 border-white bg-[#07110c] p-3 shadow-[4px_4px_0_#123c2a]">
                {boardRows.map((row, rowIndex) => (
                  <div key={`row-${rowIndex}`} className="grid grid-cols-5 gap-1">
                    {row.map((cell, colIndex) => (
                      <div
                        key={`${rowIndex}-${colIndex}`}
                        className={[
                          "grid h-10 w-10 place-items-center border-2 text-lg font-black",
                          cell.status === "correct" ? "border-[#00ff88] bg-[#00ff88] text-black" : "",
                          cell.status === "present" ? "border-yellow-300 bg-yellow-300 text-black" : "",
                          cell.status === "absent" ? "border-[#555] bg-[#444] text-white" : "",
                          !cell.status ? "border-white bg-black text-white" : "",
                        ].join(" ")}
                      >
                        {cell.letter}
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div className="mt-3 w-full border-l-4 border-[#00ff88] bg-[#07140e] px-3 py-2 text-left">
                <p className="text-[7px] font-black text-white/45">INTERN CAT</p>
                <p className="mt-1 min-h-4 text-[10px] font-black text-[#00ff88]">{message}</p>
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[8px] text-white/70">
                <span><b className="text-[#00ff88]">■</b> {stage1Text.legendCorrect}</span>
                <span><b className="text-yellow-300">■</b> {stage1Text.legendPresent}</span>
                <span><b className="text-[#777]">■</b> {stage1Text.legendAbsent}</span>
              </div>
            </div>

            {status === "failed" ? (
              <div className="grid shrink-0 grid-cols-2 gap-2 pb-2">
                <button className="pixel-button text-xs" type="button" onClick={startPuzzle}>TRY AGAIN</button>
                <button className="pixel-button text-xs" type="button" onClick={onBack}>BACK TO MAP</button>
              </div>
            ) : (
              <div className="flex shrink-0 flex-col gap-1 pb-1">
                {keyboardRows.map((row, rowIndex) => (
                  <div
                    key={`keyboard-row-${rowIndex}`}
                    className={[
                      "mx-auto grid gap-1",
                      rowIndex === 0 ? "w-full grid-cols-10" : "",
                      rowIndex === 1 ? "w-[90%] grid-cols-9" : "",
                      rowIndex === 2 ? "w-full" : "",
                    ].join(" ")}
                    style={
                      rowIndex === 2
                        ? { gridTemplateColumns: "58px repeat(7, minmax(0, 1fr)) 44px" }
                        : undefined
                    }
                  >
                    {rowIndex === 2 ? (
                      <button
                        className="h-11 w-full border-2 border-[#00ff88] bg-[#00ff88] text-[9px] font-black text-black"
                        type="button"
                        onClick={() => handleKeyPress("ENTER")}
                      >ENTER</button>
                    ) : null}
                    {row.map((letter) => (
                      <button
                        key={letter}
                        className={[
                          "h-11 min-w-0 w-full border-2 px-0 text-xs font-black",
                          keyboardStatus[letter] === "correct" ? "border-[#00ff88] bg-[#00ff88] text-black" : "",
                          keyboardStatus[letter] === "present" ? "border-yellow-300 bg-yellow-300 text-black" : "",
                          keyboardStatus[letter] === "absent" ? "border-[#555] bg-[#444] text-white" : "",
                          !keyboardStatus[letter] ? "border-white bg-white text-black" : "",
                        ].join(" ")}
                        type="button"
                        onClick={() => handleKeyPress(letter)}
                      >{letter}</button>
                    ))}
                    {rowIndex === 2 ? (
                      <button
                        aria-label={stage1Text.deleteLabel}
                        className="h-11 w-full border-2 border-white bg-white text-sm font-black text-black"
                        type="button"
                        onClick={() => handleKeyPress("BACK")}
                      >⌫</button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        {demoMode ? <p className="shrink-0 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p> : null}
      </section>
    </main>
  );
}

function Stage2CraftCombo({
  demoMode,
  language,
  onClear,
  onBack,
}: {
  demoMode: boolean;
  language: Language;
  onClear: () => void;
  onBack: () => void;
}) {
  const isEn = language === "en";
  const [status, setStatus] = useState<CraftStatus>("intro");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [currentAction, setCurrentAction] = useState(craftActions[0]);
  const [message, setMessage] = useState(() =>
    language === "en" ? "Complete the craft actions quickly!" : "クラフト作業を素早くこなそう",
  );
  const [progress, setProgress] = useState(0);
  const [feedback, setFeedback] = useState<CraftFeedback>("idle");
  const timeoutRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const stage2Text = {
    introMessage: isEn ? "Complete the craft actions quickly!" : "クラフト作業を素早くこなそう",
    startMessage: isEn ? "Tap the matching action!" : "表示された行動を押してね",
    timeout: isEn ? "Time up! -5" : "時間切れ！ -5",
    complete: isEn ? "Craft complete!" : "クラフト完成！",
    miss: isEn ? "Miss! -5" : "ミス！ -5",
    guide: isEn ? "Quickly tap the same craft action shown on screen!" : "表示されたクラフト行動と同じボタンを素早く押そう！",
    howToPlay: isEn ? "HOW TO PLAY" : "あそびかた",
    timeLimit: isEn ? "Time limit" : "制限時間",
    correctMiss: isEn ? "Correct / Miss" : "正解 / ミス",
    clear: isEn ? "Clear" : "クリア",
    craftCompleteLabel: isEn ? "CRAFT COMPLETE" : "クラフト完成",
    nextAction: isEn ? "NEXT ACTION" : "次の行動",
    finished: isEn ? "COMPLETE!" : "完成！",
  };

  function clearCraftTimers() {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }

  function showFeedback(nextFeedback: Exclude<CraftFeedback, "idle">) {
    setFeedback(nextFeedback);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback("idle");
      feedbackTimerRef.current = null;
    }, 320);
  }

  function getActionLimitMs() {
    const elapsed = Math.max(0, (Date.now() - startTimeRef.current) / 1000);
    return Math.max(750, 1900 - elapsed * 55);
  }

  function pickNextAction(previousId?: CraftActionId) {
    const candidates = craftActions.filter((action) => action.id !== previousId);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function scheduleActionTimeout(actionId: CraftActionId) {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = window.setTimeout(() => {
      setScore((current) => Math.max(0, current - 5));
      setMessage(stage2Text.timeout);
      showFeedback("miss");
      setProgress((current) => Math.max(0, current - 1));
      const next = pickNextAction(actionId);
      setCurrentAction(next);
      scheduleActionTimeout(next.id);
    }, getActionLimitMs());
  }

  function startCraft() {
    clearCraftTimers();
    const firstAction = pickNextAction();
    startTimeRef.current = Date.now();
    scoreRef.current = 0;
    setStatus("playing");
    setScore(0);
    setTimeLeft(20);
    setProgress(0);
    setFeedback("idle");
    setCurrentAction(firstAction);
    setMessage(stage2Text.startMessage);

    intervalRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const nextTimeLeft = Math.max(0, 20 - elapsed);
      setTimeLeft(nextTimeLeft);

      if (nextTimeLeft <= 0) {
        clearCraftTimers();
        if (scoreRef.current >= 80) {
          setStatus("completing");
          setMessage(stage2Text.complete);
          timeoutRef.current = window.setTimeout(() => setStatus("clear"), 2000);
        } else {
          setStatus("failed");
        }
      }
    }, 150);

    scheduleActionTimeout(firstAction.id);
  }

  const scoreRef = useRef(score);
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    return clearCraftTimers;
  }, []);

  function chooseAction(actionId: CraftActionId) {
    if (status !== "playing") {
      return;
    }

    if (actionId === currentAction.id) {
      setScore((current) => current + 10);
      setProgress((current) => Math.min(10, current + 1));
      setMessage("Nice combo! +10");
      showFeedback("correct");
    } else {
      setScore((current) => Math.max(0, current - 5));
      setProgress((current) => Math.max(0, current - 1));
      setMessage(stage2Text.miss);
      showFeedback("miss");
    }

    const next = pickNextAction(currentAction.id);
    setCurrentAction(next);
    scheduleActionTimeout(next.id);
  }

  if (status === "clear") {
    return (
      <main className="phone-page">
        <section className="phone-viewport phone-grid-bg clear-safe-area flex flex-col items-center px-4 text-center">
          <p className="text-[9px] text-[#00ff88]">STAGE 2 COMPLETE</p>
          <h1 className="mt-1 text-2xl font-black text-[#00ff88] mantle-glow">STAGE CLEAR!</h1>
          <p className="mt-2 whitespace-pre-line text-[10px] font-black leading-4">{getStageTitle(2, language)}</p>

          <div className="mt-3 aspect-video w-full shrink-0 overflow-hidden border-2 border-white bg-black">
            <iframe
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              src="https://www.youtube-nocookie.com/embed/xCU87VgTGlw"
              title="ステージ2 ひな祭りポップアップカード作品"
            />
          </div>

          <div className="mt-3 w-full border-2 border-white bg-black p-3 text-left text-[10px] leading-[1.7] text-white/80">
            <p className="mb-1 text-[#00ff88]">COMMENT</p>
            <div className="clear-comment-scroll h-20 overflow-y-auto pr-2">
              <p>{getStageClearText(2, language).comment}</p>
            </div>
          </div>

          <div className="mt-2 flex w-full items-center justify-between border-2 border-[#00ff88] bg-black px-3 py-2 text-[10px]">
            <span className="text-white/65">{getStageClearText(2, language).resultLabel}</span>
            <span className="font-black text-[#00ff88]">{getStageClearText(2, language).result}</span>
          </div>

          <a
            className="mt-2 w-full border-2 border-white bg-white py-2 text-[11px] font-black text-black active:bg-black active:text-white"
            href="https://x.com/namiki5678/status/2032121554663084114?s=46"
            rel="noreferrer"
            target="_blank"
          >
            {getStageClearText(2, language).postLink}
          </a>

          {demoMode ? <p className="mt-1 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p> : null}
          <button className="pixel-button mt-auto w-full shrink-0 text-xs" type="button" onClick={onClear}>
            {getStageClearText(2, language).backToMap}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="phone-page">
      <section className="phone-viewport phone-grid-bg flex flex-col bg-black px-3 py-3 text-center">
        <QuestHeader stage={2} label="CRAFT COMBO" onBack={onBack} />

        {status === "intro" ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 py-2">
            <QuestTitle>{getStageTitle(2, language)}</QuestTitle>
            <figure className="shrink-0 overflow-hidden bg-black">
              <img alt="ひな祭りイベント キャンペーン" className="block h-auto w-full" src="/assets/campaigns/stage2-3.jpg" />
            </figure>
            <QuestGuide>
              {stage2Text.guide}
            </QuestGuide>
            <div className="grid grid-cols-3 gap-2 border-2 border-white/70 bg-black/90 p-3 text-center">
              <p className="col-span-3 text-left text-[9px] font-black text-[#00ff88]">{stage2Text.howToPlay}</p>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black">20 SEC</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{stage2Text.timeLimit}</p>
              </div>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black text-[#00ff88]">+10 / -5</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{stage2Text.correctMiss}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-[#00ff88]">80 PT</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{stage2Text.clear}</p>
              </div>
            </div>
            <QuestStartButtons demoMode={demoMode} onStart={startCraft} onSkip={() => setStatus("clear")} />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col py-2">
            <div className="grid shrink-0 grid-cols-3 border-2 border-white py-2 text-[11px] font-bold">
              <span>TIME {timeLeft}</span>
              <span className="text-[#00ff88]">SCORE {score}</span>
              <span>GOAL 80</span>
            </div>

            <div
              className={`craft-workspace my-2 flex min-h-0 flex-1 flex-col items-center justify-end overflow-hidden px-3 pb-3 pt-2 ${
                feedback === "correct" ? "craft-feedback-correct" : feedback === "miss" ? "craft-feedback-miss" : ""
              }`}
            >
              {status === "failed" ? (
                <div className="relative z-10 m-auto">
                  <p className="text-4xl">💦</p>
                  <p className="mt-3 text-2xl font-black">FAILED</p>
                  <p className="mt-2 text-xs text-white/70">SCORE {score} / 80</p>
                </div>
              ) : (
                <>
                  <div className="relative z-10 grid min-h-0 w-full flex-1 place-items-center">
                    <img
                      alt="ひな祭りクラフトの完成進捗"
                      className={`craft-progress-image ${score < 30 ? "craft-progress-silhouette" : ""}`}
                      src={
                        status === "completing"
                          ? "/assets/stage2/hina-progress-clear.png"
                          : score >= 90
                            ? "/assets/stage2/hina-progress-90.png"
                            : score >= 60
                              ? "/assets/stage2/hina-progress-60.png"
                              : "/assets/stage2/hina-progress-30.png"
                      }
                    />
                  </div>
                  <div className="craft-action-card relative z-10 w-full shrink-0">
                    <span aria-hidden="true" className="craft-note-pin" />
                    <p className="text-[9px] font-bold text-black/50">
                      {status === "completing" ? stage2Text.craftCompleteLabel : stage2Text.nextAction}
                    </p>
                    <div className="mt-1 flex items-center justify-center gap-3">
                      <span className="text-3xl leading-none">{status === "completing" ? "✨" : currentAction.icon}</span>
                      <span className="text-xl font-black text-[#006b3a]">
                        {status === "completing" ? stage2Text.finished : craftActionLabels[language][currentAction.id]}
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="craft-ruler relative h-5 shrink-0 overflow-hidden">
              <div
                className="craft-ruler-fill h-full transition-[width] duration-150"
                style={{ width: `${Math.min(100, progress * 10)}%` }}
              />
              <span className="craft-ruler-label left-[3%]">0</span>
              <span className="craft-ruler-label left-[30%]">30</span>
              <span className="craft-ruler-label left-[60%]">60</span>
              <span className="craft-ruler-label left-[88%]">90</span>
            </div>
            <p className="my-2 min-h-5 shrink-0 text-[11px] font-bold text-[#00ff88]">{message}</p>

            {status === "failed" ? (
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button className="pixel-button text-xs" type="button" onClick={startCraft}>
                  TRY AGAIN
                </button>
                <button className="pixel-button text-xs" type="button" onClick={onBack}>
                  BACK TO MAP
                </button>
              </div>
            ) : status === "completing" ? (
              <div className="grid h-32 shrink-0 place-items-center border-2 border-[#00ff88]/60 bg-[#02170e] text-sm font-black text-[#00ff88]">
                STAGE CLEAR!
              </div>
            ) : (
              <div className="grid shrink-0 grid-cols-2 gap-2">
                {craftActions.map((action) => (
                  <button
                    key={action.id}
                    className="craft-action-button flex h-16 flex-col items-center justify-center"
                    type="button"
                    onClick={() => chooseAction(action.id)}
                  >
                    <span className="text-2xl leading-none">{action.icon}</span>
                    <span className="mt-1 text-sm font-black">{craftActionLabels[language][action.id]}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {demoMode ? (
          <p className="shrink-0 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p>
        ) : null}
      </section>
    </main>
  );
}

function Stage3PancakeFlip({
  demoMode,
  language,
  onClear,
  onBack,
}: {
  demoMode: boolean;
  language: Language;
  onClear: () => void;
  onBack: () => void;
}) {
  const isEn = language === "en";
  const [status, setStatus] = useState<PancakeStatus>("intro");
  const [successes, setSuccesses] = useState(0);
  const [fails, setFails] = useState(0);
  const [indicator, setIndicator] = useState(0);
  const [direction, setDirection] = useState(1);
  const [message, setMessage] = useState(() =>
    language === "en" ? "Flip the pancake with perfect timing!" : "タイミングよくパンケーキを返そう",
  );
  const [panState, setPanState] = useState<PancakePanState>("back");
  const [showFinalPlate, setShowFinalPlate] = useState(false);
  const gaugeTimerRef = useRef<number | null>(null);
  const resultTimerRef = useRef<number | null>(null);
  const roundLockedRef = useRef(false);
  const stage3Text = {
    introMessage: isEn ? "Flip the pancake with perfect timing!" : "タイミングよくパンケーキを返そう",
    startMessage: isEn ? "FLIP inside the center success zone!" : "中央の成功ゾーンでFLIP！",
    speedUp: isEn ? "Good flip! Speed up!" : "成功！スピードアップ",
    pancakeDropped: isEn ? "The pancake fell!" : "パンケーキが落ちた！",
    tryAgain: isEn ? "So close! Try again" : "惜しい！もう一回",
    guide: isEn ? "Flip inside the green zone. Land 3 good flips!" : "ゲージ中央の緑色でFLIP！3回成功させよう。",
    howToPlay: isEn ? "HOW TO PLAY" : "あそびかた",
    clearToWin: isEn ? "Clear to win" : "成功でクリア",
    gameOver: isEn ? "Game over" : "失敗で終了",
    fasterEachFlip: isEn ? "Faster each flip" : "成功ごとに加速",
    gaugeHint: isEn ? "FLIP when the pointer enters PERFECT!" : "ポインターがPERFECTに入ったらFLIP！",
  };

  function clearGaugeTimer() {
    if (gaugeTimerRef.current !== null) {
      window.clearInterval(gaugeTimerRef.current);
      gaugeTimerRef.current = null;
    }
  }

  function clearPancakeTimers() {
    clearGaugeTimer();
    if (resultTimerRef.current !== null) {
      window.clearTimeout(resultTimerRef.current);
      resultTimerRef.current = null;
    }
  }

  function getGaugeStep(nextSuccesses = successes) {
    if (nextSuccesses === 0) {
      return 4;
    }
    if (nextSuccesses === 1) {
      return 6;
    }
    return 8;
  }

  function startGauge(nextSuccesses = successes) {
    clearGaugeTimer();
    setIndicator(0);
    setDirection(1);

    gaugeTimerRef.current = window.setInterval(() => {
      setIndicator((current) => {
        let next = current + directionRef.current * getGaugeStep(successRef.current);
        if (next >= 100) {
          next = 100;
          directionRef.current = -1;
          setDirection(-1);
        } else if (next <= 0) {
          next = 0;
          directionRef.current = 1;
          setDirection(1);
        }
        return next;
      });
    }, 45);
  }

  const successRef = useRef(successes);
  const directionRef = useRef(direction);

  useEffect(() => {
    successRef.current = successes;
  }, [successes]);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    return clearPancakeTimers;
  }, []);

  function startPancake() {
    clearPancakeTimers();
    setStatus("playing");
    setSuccesses(0);
    setFails(0);
    successRef.current = 0;
    roundLockedRef.current = false;
    setPanState("back");
    setShowFinalPlate(false);
    setMessage(stage3Text.startMessage);
    startGauge(0);
  }

  function flipPancake() {
    if (status !== "playing" || roundLockedRef.current) {
      return;
    }

    roundLockedRef.current = true;
    clearGaugeTimer();
    setShowFinalPlate(false);
    const isSuccess = indicator >= 42 && indicator <= 58;

    if (isSuccess) {
      const nextSuccesses = successes + 1;
      setSuccesses(nextSuccesses);
      successRef.current = nextSuccesses;
      setPanState("success");
      setMessage(nextSuccesses >= 3 ? "PERFECT FLIP!" : stage3Text.speedUp);

      resultTimerRef.current = window.setTimeout(() => {
        resultTimerRef.current = null;
        if (nextSuccesses >= 3) {
          setShowFinalPlate(true);
          resultTimerRef.current = window.setTimeout(() => {
            resultTimerRef.current = null;
            setStatus("clear");
          }, 2000);
          return;
        }
        setPanState("back");
        roundLockedRef.current = false;
        startGauge(nextSuccesses);
      }, nextSuccesses >= 3 ? 1000 : 2000);
      return;
    }

    const nextFails = fails + 1;
    setFails(nextFails);
    setPanState("failed");
    setMessage(nextFails >= 3 ? stage3Text.pancakeDropped : stage3Text.tryAgain);

    resultTimerRef.current = window.setTimeout(() => {
      resultTimerRef.current = null;
      if (nextFails >= 3) {
        setStatus("failed");
        return;
      }
      setPanState("back");
      setShowFinalPlate(false);
      roundLockedRef.current = false;
      startGauge(successes);
    }, nextFails >= 3 ? 1200 : 850);
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (status !== "playing") {
        return;
      }

      if (event.code === "Space" || event.key === "Enter") {
        event.preventDefault();
        flipPancake();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  useEffect(() => {
    if (status === "intro") {
      setMessage(stage3Text.introMessage);
    }
  }, [language, status]);

  if (status === "clear") {
    return (
      <main className="phone-page">
        <section className="phone-viewport phone-grid-bg clear-safe-area flex flex-col items-center px-4 text-center">
          <p className="text-[9px] text-[#00ff88]">STAGE 3 COMPLETE</p>
          <h1 className="mt-1 text-2xl font-black text-[#00ff88] mantle-glow">STAGE CLEAR!</h1>
          <p className="mt-2 whitespace-pre-line text-[10px] font-black leading-4">{getStageTitle(3, language)}</p>

          <div className="mt-3 aspect-video w-full shrink-0 overflow-hidden border-2 border-white bg-black">
            <iframe
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              src="https://www.youtube-nocookie.com/embed/PETN7jZAY0U"
              title="ステージ3 猫パンケーキ作品"
            />
          </div>

          <div className="mt-3 w-full border-2 border-white bg-black p-3 text-left text-[10px] leading-[1.7] text-white/80">
            <p className="mb-1 text-[#00ff88]">COMMENT</p>
            <div className="clear-comment-scroll h-20 overflow-y-auto pr-2">
              <p>{getStageClearText(3, language).comment}</p>
            </div>
          </div>

          <div className="mt-2 flex w-full items-center justify-between border-2 border-[#00ff88] bg-black px-3 py-2 text-[10px]">
            <span className="text-white/65">{getStageClearText(3, language).resultLabel}</span>
            <span className="font-black text-[#00ff88]">{getStageClearText(3, language).result}</span>
          </div>

          <a
            className="mt-2 w-full border-2 border-white bg-white py-2 text-[11px] font-black text-black active:bg-black active:text-white"
            href="https://x.com/namiki5678/status/2033172454580142447?s=46"
            rel="noreferrer"
            target="_blank"
          >
            {getStageClearText(3, language).postLink}
          </a>

          {demoMode ? <p className="mt-1 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p> : null}
          <button className="pixel-button mt-auto w-full shrink-0 text-xs" type="button" onClick={onClear}>
            {getStageClearText(3, language).backToMap}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="phone-page">
      <section className="phone-viewport phone-grid-bg flex flex-col bg-black px-3 py-3 text-center">
        <QuestHeader stage={3} label="PANCAKE FLIP" onBack={onBack} />

        {status === "intro" ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 py-2">
            <QuestTitle>{getStageTitle(3, language)}</QuestTitle>
            <figure className="shrink-0 overflow-hidden bg-black">
              <img alt="ひな祭りイベント キャンペーン" className="block h-auto w-full" src="/assets/campaigns/stage2-3.jpg" />
            </figure>
            <QuestGuide>{stage3Text.guide}</QuestGuide>
            <div className="grid grid-cols-3 gap-2 border-2 border-white/70 bg-black/90 p-3 text-center">
              <p className="col-span-3 text-left text-[9px] font-black text-[#00ff88]">{stage3Text.howToPlay}</p>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black text-[#00ff88]">3 FLIPS</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{stage3Text.clearToWin}</p>
              </div>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black">3 MISS</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{stage3Text.gameOver}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-yellow-300">SPEED UP</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{stage3Text.fasterEachFlip}</p>
              </div>
            </div>
            <QuestStartButtons demoMode={demoMode} onStart={startPancake} onSkip={() => setStatus("clear")} />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col py-2">
            <div className="grid shrink-0 grid-cols-3 border-2 border-white py-2 text-[10px] font-bold">
              <span>SUCCESS {successes}/3</span>
              <span className="text-[#00ff88]">FAIL {fails}/3</span>
              <span>SPEED {successes + 1}</span>
            </div>

            <div className="pancake-kitchen my-2 grid min-h-0 flex-1 place-items-center overflow-hidden">
              {status === "failed" ? (
                <div className="pancake-failed-final relative h-full w-full">
                  <img
                    alt="崩れてしまった猫パンケーキ"
                    className="h-full w-full object-contain"
                    src="/assets/stage3/pancake-pan-failed.png"
                  />
                  <p className="pancake-failed-label">FAILED</p>
                </div>
              ) : (
                <div className="pancake-pan-stage relative h-full w-full">
                  <img
                    key={panState}
                    alt={
                      panState === "success"
                        ? "きれいに焼けた猫パンケーキ"
                        : panState === "failed"
                          ? "フライパンからはみ出したパンケーキ"
                          : "裏面を焼いている猫パンケーキ"
                    }
                    className={`pancake-pan-image pancake-pan-${panState} ${
                      panState === "success" && showFinalPlate ? "pancake-pan-final-success" : ""
                    }`}
                    src={
                      panState === "back"
                        ? "/assets/stage3/pancake-pan-back.png"
                        : panState === "success" && showFinalPlate
                          ? "/assets/stage3/pancake-pan-success.png"
                          : `/assets/stage3/pancake-pan-play-${panState}.png`
                    }
                  />
                  {panState === "success" && showFinalPlate ? <p className="pancake-success-label">SUCCESS!</p> : null}
                </div>
              )}
            </div>

            <p className="mb-2 min-h-5 shrink-0 text-[11px] font-bold text-[#00ff88]">{message}</p>
            <div className="pancake-gauge shrink-0">
              <div className="pancake-gauge-track">
                <div className="pancake-gauge-zone pancake-gauge-early" />
                <div className="pancake-gauge-zone pancake-gauge-perfect" />
                <div className="pancake-gauge-zone pancake-gauge-late" />
                <div className="pancake-gauge-ticks" />
              </div>
              <div
                className="pancake-gauge-pointer"
                style={{ left: `${indicator}%` }}
              />
              <div className="pancake-gauge-labels">
                <span>EARLY</span>
                <span>PERFECT</span>
                <span>LATE</span>
              </div>
            </div>
            <p className="mt-1 shrink-0 text-[9px] text-white/55">{stage3Text.gaugeHint}</p>

            {status === "failed" ? (
              <div className="mt-2 grid shrink-0 grid-cols-2 gap-2">
                <button className="pixel-button text-xs" type="button" onClick={startPancake}>
                  TRY AGAIN
                </button>
                <button className="pixel-button text-xs" type="button" onClick={onBack}>
                  BACK TO MAP
                </button>
              </div>
            ) : (
              <button
                className="pancake-flip-button mt-2 h-16 w-full shrink-0 text-xl"
                type="button"
                onClick={flipPancake}
              >
                FLIP
              </button>
            )}
          </div>
        )}

        {demoMode ? (
          <p className="shrink-0 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p>
        ) : null}
      </section>
    </main>
  );
}

function Stage4ColorCatch({
  demoMode,
  language,
  onClear,
  onBack,
}: {
  demoMode: boolean;
  language: Language;
  onClear: () => void;
  onBack: () => void;
}) {
  const isEn = language === "en";
  const [status, setStatus] = useState<ColorCatchStatus>("intro");
  const [successes, setSuccesses] = useState(0);
  const [misses, setMisses] = useState(0);
  const [target, setTarget] = useState(colorDrops[0]);
  const [drops, setDrops] = useState<ColorCellophaneDrop[]>(() => [
    createColorCellophaneDrop([colorDrops[0]], 50),
  ]);
  const [catcherX, setCatcherX] = useState(50);
  const [timeLeft, setTimeLeft] = useState(30);
  const [message, setMessage] = useState(() =>
    language === "en" ? "Collect the target color!" : "指定された色を集めよう",
  );
  const [feedback, setFeedback] = useState<{ kind: "get" | "miss"; id: number } | null>(null);
  const [artPulse, setArtPulse] = useState(false);
  const [missFlash, setMissFlash] = useState(false);
  const [clearFading, setClearFading] = useState(false);
  const fallTimerRef = useRef<number | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const artPulseTimerRef = useRef<number | null>(null);
  const missFlashTimerRef = useRef<number | null>(null);
  const clearRevealTimerRef = useRef<number | null>(null);
  const clearFadeTimerRef = useRef<number | null>(null);
  const gameClockTimerRef = useRef<number | null>(null);
  const targetCounterRef = useRef(0);
  const turnsSinceTargetDropRef = useRef(0);
  const activeCountRef = useRef(1);
  const successRef = useRef(successes);
  const missRef = useRef(misses);
  const timeLeftRef = useRef(timeLeft);
  const stage4Text = {
    introMessage: isEn ? "Collect the target color!" : "指定された色を集めよう",
    startMessage: isEn ? "Get 10 films in 30 seconds!" : "30秒以内に10GETを目指そう！",
    timeUp: isEn ? "Time up!" : "時間切れ！",
    targetLabel: isEn ? "TARGET COLOR" : "この色を取る",
    completeCaption: isEn ? "Stained glass complete!" : "ステンドグラス完成！",
  };

  useEffect(() => {
    successRef.current = successes;
  }, [successes]);

  useEffect(() => {
    if (status === "intro") {
      setMessage(stage4Text.introMessage);
    }
  }, [language, status, stage4Text.introMessage]);

  useEffect(() => {
    missRef.current = misses;
  }, [misses]);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  function clearFallTimer() {
    if (fallTimerRef.current !== null) {
      window.clearInterval(fallTimerRef.current);
      fallTimerRef.current = null;
    }
    if (gameClockTimerRef.current !== null) {
      window.clearInterval(gameClockTimerRef.current);
      gameClockTimerRef.current = null;
    }
  }

  function clearColorCatchTimers() {
    clearFallTimer();
    [feedbackTimerRef, artPulseTimerRef, missFlashTimerRef, clearRevealTimerRef, clearFadeTimerRef].forEach(
      (timerRef) => {
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
          timerRef.current = null;
        }
      },
    );
  }

  function showColorFeedback(kind: "get" | "miss") {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }

    setFeedback({ kind, id: Date.now() });
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, 520);

    if (kind === "get") {
      if (artPulseTimerRef.current !== null) {
        window.clearTimeout(artPulseTimerRef.current);
      }
      setArtPulse(true);
      artPulseTimerRef.current = window.setTimeout(() => {
        setArtPulse(false);
        artPulseTimerRef.current = null;
      }, 180);
      return;
    }

    if (missFlashTimerRef.current !== null) {
      window.clearTimeout(missFlashTimerRef.current);
    }
    setMissFlash(true);
    missFlashTimerRef.current = window.setTimeout(() => {
      setMissFlash(false);
      missFlashTimerRef.current = null;
    }, 180);
  }

  function pickVisibleColors(nextSuccesses = successes) {
    if (nextSuccesses < 4) {
      return colorDrops.slice(0, 3);
    }
    if (nextSuccesses < 7) {
      return colorDrops.slice(0, 5);
    }
    return colorDrops;
  }

  function pickNextDropColor(choices: ColorDropDefinition[]) {
    if (turnsSinceTargetDropRef.current >= 4) {
      turnsSinceTargetDropRef.current = 0;
      return targetRef.current;
    }

    const color = choices[Math.floor(Math.random() * choices.length)] ?? colorDrops[0];
    if (color.name === targetRef.current.name) {
      turnsSinceTargetDropRef.current = 0;
      return color;
    }

    turnsSinceTargetDropRef.current += 1;
    return color;
  }

  function createDropPair(choices: ColorDropDefinition[]) {
    const firstX = 18 + Math.floor(Math.random() * 28);
    const secondX = 58 + Math.floor(Math.random() * 24);
    return [
      createColorCellophaneDrop(choices, firstX, pickNextDropColor(choices)),
      createColorCellophaneDrop(choices, secondX, pickNextDropColor(choices)),
    ];
  }

  function spawnDrops(nextSuccesses = successes, forceCount?: number) {
    const choices = pickVisibleColors(nextSuccesses);
    const count = forceCount ?? activeCountRef.current;
    setDrops(count >= 2 ? createDropPair(choices) : [createColorCellophaneDrop(choices, undefined, pickNextDropColor(choices))]);
  }

  function maybeSwitchTarget(nextSuccesses: number) {
    targetCounterRef.current += 1;
    if (targetCounterRef.current >= 3) {
      const choices = pickVisibleColors(nextSuccesses);
      const nextTarget = choices[Math.floor(Math.random() * choices.length)];
      setTarget(nextTarget);
      targetCounterRef.current = 0;
    }
  }

  function startColorCatch() {
    clearColorCatchTimers();
    const firstTarget = colorDrops[Math.floor(Math.random() * 3)];
    setStatus("playing");
    setSuccesses(0);
    setMisses(0);
    setTimeLeft(30);
    setFeedback(null);
    setArtPulse(false);
    setMissFlash(false);
    setClearFading(false);
    successRef.current = 0;
    missRef.current = 0;
    timeLeftRef.current = 30;
    targetCounterRef.current = 0;
    turnsSinceTargetDropRef.current = 0;
    activeCountRef.current = 1;
    setTarget(firstTarget);
    setCatcherX(50);
    setMessage(stage4Text.startMessage);
    setDrops([createColorCellophaneDrop(colorDrops.slice(0, 3), undefined, firstTarget)]);

    gameClockTimerRef.current = window.setInterval(() => {
      const nextTime = timeLeftRef.current - 1;
      timeLeftRef.current = nextTime;
      setTimeLeft(nextTime);

      if (nextTime <= 0) {
        clearFallTimer();
        if (successRef.current >= 10) {
          setStatus("completing");
          setClearFading(false);
          clearRevealTimerRef.current = window.setTimeout(() => {
            setClearFading(true);
            clearRevealTimerRef.current = null;
            clearFadeTimerRef.current = window.setTimeout(() => {
              setStatus("clear");
              clearFadeTimerRef.current = null;
            }, 600);
          }, 2000);
          return;
        }

        setStatus("failed");
        setMessage(stage4Text.timeUp);
      }
    }, 1000);

    fallTimerRef.current = window.setInterval(() => {
      setDrops((currentDrops) => {
        const desiredCount = timeLeftRef.current <= 15 || successRef.current >= 5 ? 2 : 1;
        activeCountRef.current = desiredCount;
        const speed = timeLeftRef.current > 20 ? 2.3 : timeLeftRef.current > 10 ? 3.1 : 3.8;
        let nextDrops = currentDrops.map((currentDrop) => ({
          ...currentDrop,
          y: currentDrop.y + speed,
        }));

        const remainingDrops: ColorCellophaneDrop[] = [];
        let judged = false;

        nextDrops.forEach((currentDrop) => {
          if (currentDrop.y < 104) {
            remainingDrops.push(currentDrop);
            return;
          }

          judged = true;
          const caught = Math.abs(currentDrop.x - catcherRef.current) <= 12;
          const isTarget = currentDrop.color.name === targetRef.current.name;

          if (caught && isTarget) {
            const nextSuccesses = successRef.current + 1;
            successRef.current = nextSuccesses;
            setSuccesses(nextSuccesses);
            setMessage("Nice catch!");
            showColorFeedback("get");
            maybeSwitchTarget(nextSuccesses);
            return;
          }

          if (caught && !isTarget) {
            const nextMisses = missRef.current + 1;
            missRef.current = nextMisses;
            setMisses(nextMisses);
            setMessage("Wrong color!");
            showColorFeedback("miss");

            if (nextMisses >= 3) {
              clearFallTimer();
              setStatus("failed");
            }
            return;
          }

          if (!caught && isTarget) {
            const nextMisses = missRef.current + 1;
            missRef.current = nextMisses;
            setMisses(nextMisses);
            setMessage("Missed target!");
            showColorFeedback("miss");

            if (nextMisses >= 3) {
              clearFallTimer();
              setStatus("failed");
            }
          }
        });

        if (missRef.current >= 3 || timeLeftRef.current <= 0) {
          return remainingDrops;
        }

        if (remainingDrops.length >= desiredCount) {
          return remainingDrops;
        }

        const choices = pickVisibleColors(successRef.current);
        const neededCount = desiredCount - remainingDrops.length;
        const newDrops = neededCount >= 2 ? createDropPair(choices) : [createColorCellophaneDrop(choices, undefined, pickNextDropColor(choices))];

        if (judged) {
          return [...remainingDrops, ...newDrops.slice(0, neededCount)];
        }

        return [...remainingDrops, ...newDrops.slice(0, neededCount)];
      });
    }, 50);
  }

  const catcherRef = useRef(catcherX);
  const targetRef = useRef(target);

  useEffect(() => {
    catcherRef.current = catcherX;
  }, [catcherX]);

  useEffect(() => {
    targetRef.current = target;
  }, [target]);

  useEffect(() => {
    return clearColorCatchTimers;
  }, []);

  function moveCatcher(directionAmount: number) {
    if (status !== "playing") {
      return;
    }

    setCatcherX((current) => Math.max(8, Math.min(92, current + directionAmount)));
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (status !== "playing") {
        return;
      }

      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        event.preventDefault();
        moveCatcher(-8);
      }
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        event.preventDefault();
        moveCatcher(8);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  if (status === "clear") {
    return (
      <main className="phone-page">
        <section className="phone-viewport phone-grid-bg clear-safe-area flex flex-col items-center px-4 text-center">
          <p className="text-[9px] text-[#00ff88]">STAGE 4 COMPLETE</p>
          <h1 className="mt-1 text-2xl font-black text-[#00ff88] mantle-glow">STAGE CLEAR!</h1>
          <p className="mt-2 whitespace-pre-line text-[10px] font-black leading-4">{getStageTitle(4, language)}</p>

          <div className="mt-3 aspect-video w-full shrink-0 overflow-hidden border-2 border-white bg-black">
            <iframe
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              src="https://www.youtube-nocookie.com/embed/YNMlG30xPCw"
              title="ステージ4 ステンドグラス作品"
            />
          </div>

          <div className="mt-3 w-full border-2 border-white bg-black p-3 text-left text-[10px] leading-[1.7] text-white/80">
            <p className="mb-1 text-[#00ff88]">COMMENT</p>
            <div className="clear-comment-scroll h-20 overflow-y-auto pr-2">
              <p>{getStageClearText(4, language).comment}</p>
            </div>
          </div>

          <div className="mt-2 flex w-full items-center justify-between border-2 border-[#00ff88] bg-black px-3 py-2 text-[10px]">
            <span className="text-white/65">{getStageClearText(4, language).resultLabel}</span>
            <span className="font-black text-[#00ff88]">{getStageClearText(4, language).result}</span>
          </div>

          <a
            className="mt-2 w-full border-2 border-white bg-white py-2 text-[11px] font-black text-black active:bg-black active:text-white"
            href="https://x.com/namiki5678/status/2050584371422445793?s=46"
            rel="noreferrer"
            target="_blank"
          >
            {getStageClearText(4, language).postLink}
          </a>

          {demoMode ? <p className="mt-1 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p> : null}
          <button className="pixel-button mt-auto w-full shrink-0 text-xs" type="button" onClick={onClear}>
            {getStageClearText(4, language).backToMap}
          </button>
        </section>
      </main>
    );
  }

  const stainedProgressSrc = getStainedProgressImage(status === "completing" ? 10 : successes);

  return (
    <main className="phone-page">
      <section className="phone-viewport phone-grid-bg flex flex-col bg-black px-3 py-3 text-center">
        <QuestHeader stage={4} label="COLOR CATCH" onBack={onBack} />

        {status === "intro" ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 py-2">
            <QuestTitle>{getStageTitle(4, language)}</QuestTitle>
            <figure className="shrink-0 overflow-hidden bg-black">
              <img alt="Mantle Spring Creative Marathon" className="block h-auto w-full" src="/assets/campaigns/stage4.jpg" />
            </figure>
            <QuestGuide>{isEn ? "Catch only the target color film!" : "指定されたTARGET COLORだけをキャッチしよう！"}</QuestGuide>
            <div className="grid grid-cols-3 gap-2 border-2 border-white/70 bg-black/90 p-3 text-center">
              <p className="col-span-3 text-left text-[9px] font-black text-[#00ff88]">HOW TO PLAY</p>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black text-[#00ff88]">10 GET</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{isEn ? "Clear to win" : "正解でクリア"}</p>
              </div>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black">TARGET</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{isEn ? "Target only" : "指定色だけ取る"}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-yellow-300">TIME</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{isEn ? "30 sec challenge" : "30秒チャレンジ"}</p>
              </div>
            </div>
            <QuestStartButtons demoMode={demoMode} onStart={startColorCatch} onSkip={() => setStatus("clear")} />
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col py-2">
            <div className="stage4-hud shrink-0">
              <div>
                <span className="stage4-hud-label">TIME</span>
                <b>{timeLeft}</b>
              </div>
              <div className="stage4-target-chip">
                <span className="stage4-hud-label">{stage4Text.targetLabel}</span>
                <span className="stage4-target-main">
                  <span
                    className="stage4-target-swatch"
                    style={{ background: target.color, boxShadow: `0 0 16px ${target.color}` }}
                  />
                  <b>{target.name}</b>
                </span>
              </div>
            </div>

            <div className={`stage4-playfield relative my-2 min-h-0 flex-1 overflow-hidden ${missFlash ? "stage4-miss-flash" : ""}`}>
              <img
                key={stainedProgressSrc}
                alt="ステンドグラス進捗"
                className={`stage4-progress-art ${artPulse ? "is-pulse" : ""}`}
                src={stainedProgressSrc}
              />

              {status === "completing" ? (
                <div className={`stage4-clear-reveal ${clearFading ? "is-fading" : ""}`}>
                  <div className="stage4-clear-dim" />
                  <img alt="完成したステンドグラス" src="/assets/stage4/stained-100.png" />
                  <span className="stage4-sparkle stage4-sparkle-1" />
                  <span className="stage4-sparkle stage4-sparkle-2" />
                  <span className="stage4-sparkle stage4-sparkle-3" />
                  <p>ART COMPLETE!</p>
                </div>
              ) : null}

              {status === "failed" ? (
                <div className="absolute inset-0 z-10 grid place-items-center bg-black/85">
                  <div>
                    <p className="text-5xl">🎨💦</p>
                    <p className="mt-3 text-2xl font-black">FAILED</p>
                  </div>
                </div>
              ) : null}
              {status === "playing"
                ? drops.map((currentDrop) => {
                    const cellophaneWobble =
                      Math.sin(currentDrop.y * currentDrop.wobbleSpeed + currentDrop.phase) *
                      currentDrop.wobbleAmplitude;
                    const cellophaneRotation =
                      Math.sin(currentDrop.y * currentDrop.tiltSpeed + currentDrop.phase) *
                      currentDrop.tiltAmplitude;
                    const cellophaneTransform = `translate3d(${cellophaneWobble}px, 0, 0) rotate(${cellophaneRotation}deg) skew(${currentDrop.skew}deg, -3deg)`;

                    return (
                      <div
                        key={currentDrop.id}
                        className="color-cellophane-sheet"
                        style={{
                          background: `linear-gradient(135deg, ${currentDrop.color.color} 0%, ${currentDrop.color.color}d9 48%, ${currentDrop.color.color} 100%)`,
                          borderColor: currentDrop.color.name === "WHITE" ? "#ffffff" : `${currentDrop.color.color}`,
                          boxShadow:
                            currentDrop.color.name === "WHITE"
                              ? "0 0 16px rgba(255,255,255,0.86), inset 0 0 10px rgba(255,255,255,0.55)"
                              : `0 0 16px ${currentDrop.color.color}cc, inset 0 0 10px rgba(255,255,255,0.42)`,
                          height: `${currentDrop.height}px`,
                          left: `calc(${currentDrop.x}% - ${currentDrop.width / 2}px)`,
                          top: `calc(${currentDrop.y}% - ${currentDrop.height / 2}px)`,
                          transform: cellophaneTransform,
                          width: `${currentDrop.width}px`,
                        }}
                      />
                    );
                  })
                : null}
              {feedback ? (
                <div
                  key={feedback.id}
                  className={`stage4-feedback-pop ${feedback.kind === "get" ? "is-get" : "is-miss"}`}
                >
                  {feedback.kind === "get" ? "+1" : "MISS"}
                </div>
              ) : null}
              <div
                className="stage4-catcher"
                style={{ left: `calc(${catcherX}% - 40px)` }}
              />
              <div className="stage4-floor-line" />
            </div>

            <div className="h-3 shrink-0 border-2 border-white">
              <div
                className="h-full bg-[#00ff88]"
                style={{ width: `${Math.min(100, (timeLeft / 30) * 100)}%` }}
              />
            </div>
            <p className="my-1 min-h-5 shrink-0 text-[10px] font-bold text-[#00ff88]">{message}</p>

            {status === "failed" ? (
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button className="pixel-button text-xs" type="button" onClick={startColorCatch}>
                  TRY AGAIN
                </button>
                <button className="pixel-button text-xs" type="button" onClick={onBack}>
                  BACK TO MAP
                </button>
              </div>
            ) : status === "completing" ? (
              <div className="stage4-completing-caption shrink-0">{stage4Text.completeCaption}</div>
            ) : (
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button
                  className="pixel-button h-16 text-lg"
                  type="button"
                  onClick={() => moveCatcher(-8)}
                >
                  ◀ LEFT
                </button>
                <button
                  className="pixel-button h-16 text-lg"
                  type="button"
                  onClick={() => moveCatcher(8)}
                >
                  RIGHT ▶
                </button>
              </div>
            )}
          </div>
        )}

        {demoMode ? (
          <p className="shrink-0 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p>
        ) : null}
      </section>
    </main>
  );
}

function Stage5PizzaSlot({
  demoMode,
  language,
  onClear,
  onBack,
}: {
  demoMode: boolean;
  language: Language;
  onClear: () => void;
  onBack: () => void;
}) {
  const isEn = language === "en";
  const [status, setStatus] = useState<PizzaStatus>("intro");
  const [round, setRound] = useState(1);
  const [tryCount, setTryCount] = useState(1);
  const [maxTries, setMaxTries] = useState(3);
  const [pizzaProgress, setPizzaProgress] = useState(0);
  const [reels, setReels] = useState<PizzaSymbol[]>([
    pizzaSlotSymbols[0],
    pizzaSlotSymbols[1],
    pizzaSlotSymbols[4],
  ]);
  const [stopped, setStopped] = useState([false, false, false]);
  const [message, setMessage] = useState(() =>
    language === "en" ? "Complete the pizza order!" : "ピザの注文を完成させよう",
  );
  const [luckyPopup, setLuckyPopup] = useState(false);
  const [ovenClosed, setOvenClosed] = useState(false);
  const spinTimerRef = useRef<number | null>(null);
  const sequenceTimerRef = useRef<number | null>(null);

  function clearSpinTimer() {
    if (spinTimerRef.current !== null) {
      window.clearInterval(spinTimerRef.current);
      spinTimerRef.current = null;
    }
  }

  function clearPizzaTimers() {
    clearSpinTimer();
    if (sequenceTimerRef.current !== null) {
      window.clearTimeout(sequenceTimerRef.current);
      sequenceTimerRef.current = null;
    }
  }

  function activeReelCount(nextRound = round) {
    return pizzaRoundTargets[nextRound - 1]?.reels ?? 1;
  }

  function currentTarget(nextRound = round) {
    return pizzaRoundTargets[nextRound - 1] ?? pizzaRoundTargets[0];
  }

  function currentTargetHint(nextRound = round) {
    return currentTarget(nextRound).hint[language];
  }

  const stage5Text = {
    introMessage: isEn ? "Complete the pizza order!" : "ピザの注文を完成させよう",
    retry: isEn ? "One more try!" : "もう一回！",
    bonus: isEn ? "InternCat gives +1" : "InternCatが出たら+1",
    footer: isEn
      ? "Match the same symbols. InternCat adds one extra try!"
      : "同じ種類のシンボルをそろえよう。猫が出たらチャンス追加！",
  };

  function randomPizzaSymbol(nextRound = round) {
    const target = currentTarget(nextRound);
    const pool = pizzaSlotSymbols.filter((symbol) => {
      if (target.kind === "topping") {
        return symbol.name === target.targetName || symbol.kind === "lucky" || symbol.kind === "miss";
      }
      return symbol.kind === target.kind || symbol.kind === "lucky" || symbol.kind === "miss";
    });
    return pool[Math.floor(Math.random() * pool.length)] ?? pizzaSlotSymbols[0];
  }

  function landingSymbol(nextRound = round) {
    const target = currentTarget(nextRound);
    if (Math.random() < 0.13) {
      return pizzaSlotSymbols.find((symbol) => symbol.kind === "lucky") ?? pizzaSlotSymbols[5];
    }
    if (Math.random() < 0.62) {
      const matching = pizzaSlotSymbols.filter((symbol) => {
        if (target.kind === "topping") {
          return symbol.name === target.targetName;
        }
        return symbol.kind === target.kind;
      });
      return matching[Math.floor(Math.random() * matching.length)] ?? pizzaSlotSymbols[0];
    }
    const misses = pizzaSlotSymbols.filter((symbol) => symbol.kind === "miss");
    return misses[Math.floor(Math.random() * misses.length)] ?? pizzaSlotSymbols[6];
  }

  function startSpin(nextRound = round) {
    clearSpinTimer();
    spinTimerRef.current = window.setInterval(() => {
      setReels((current) =>
        current.map((item, index) =>
          stoppedRef.current[index] ? item : randomPizzaSymbol(nextRound),
        ),
      );
    }, 170);
  }

  const stoppedRef = useRef(stopped);
  useEffect(() => {
    stoppedRef.current = stopped;
  }, [stopped]);

  useEffect(() => {
    return clearPizzaTimers;
  }, []);

  useEffect(() => {
    if (status === "intro") {
      setMessage(stage5Text.introMessage);
    }
  }, [language, status, stage5Text.introMessage]);

  function resetAttempt(nextRound = round) {
    const initialReels = [randomPizzaSymbol(nextRound), randomPizzaSymbol(nextRound), randomPizzaSymbol(nextRound)];
    setReels(initialReels);
    setStopped([false, false, false]);
    stoppedRef.current = [false, false, false];
    setMessage(currentTargetHint(nextRound));
    startSpin(nextRound);
  }

  function startPizza() {
    clearPizzaTimers();
    setStatus("playing");
    setRound(1);
    setTryCount(1);
    setMaxTries(3);
    setPizzaProgress(0);
    setMessage(pizzaRoundTargets[0].hint[language]);
    setLuckyPopup(false);
    setOvenClosed(false);
    setReels([randomPizzaSymbol(1), randomPizzaSymbol(1), randomPizzaSymbol(1)]);
    setStopped([false, false, false]);
    stoppedRef.current = [false, false, false];
    startSpin(1);
  }

  function roundMatched(nextReels: PizzaSymbol[]) {
    const target = currentTarget(round);
    return nextReels.slice(0, activeReelCount()).every((symbol) => {
      if (target.kind === "topping") {
        return symbol.name === target.targetName;
      }
      return symbol.kind === target.kind;
    });
  }

  function advanceRound() {
    if (round >= 3) {
      clearPizzaTimers();
      setPizzaProgress(3);
      setOvenClosed(true);
      setStatus("baking");
      setMessage("BAKING...");
      sequenceTimerRef.current = window.setTimeout(() => {
        setStatus("complete");
        setOvenClosed(false);
        setMessage("PIZZA COMPLETE!");
        sequenceTimerRef.current = window.setTimeout(() => {
          setStatus("clear");
          sequenceTimerRef.current = null;
        }, 2000);
      }, 3000);
      return;
    }

    const nextRound = round + 1;
    setRound(nextRound);
    setTryCount(1);
    setMaxTries(3);
    setPizzaProgress(round);
    setMessage(pizzaRoundTargets[nextRound - 1].hint[language]);
    setReels([randomPizzaSymbol(nextRound), randomPizzaSymbol(nextRound), randomPizzaSymbol(nextRound)]);
    setStopped([false, false, false]);
    stoppedRef.current = [false, false, false];
    startSpin(nextRound);
  }

  function failPizza() {
    clearPizzaTimers();
    setStatus("failed");
    setMessage("FAILED!");
    sequenceTimerRef.current = window.setTimeout(() => {
      setOvenClosed(true);
      setStatus("burning");
      setMessage("BURNING...");
      sequenceTimerRef.current = window.setTimeout(() => {
        setOvenClosed(false);
        setStatus("burnt");
        setMessage("BURNT PIZZA...");
        sequenceTimerRef.current = null;
      }, 2000);
    }, 1000);
  }

  function stopReel(index: number) {
    if (status !== "playing" || stopped[index]) {
      return;
    }

    const activeCount = activeReelCount();
    const finalSymbol = landingSymbol(round);
    const nextReels = reels.map((item, itemIndex) => (itemIndex === index ? finalSymbol : item));
    const nextMaxTries = finalSymbol.kind === "lucky" ? maxTries + 1 : maxTries;
    setReels(nextReels);

    if (finalSymbol.kind === "lucky") {
      setMaxTries(nextMaxTries);
      setLuckyPopup(true);
      window.setTimeout(() => setLuckyPopup(false), 1000);
    }

    const nextStopped = stopped.map((item, itemIndex) => (itemIndex === index ? true : item));
    setStopped(nextStopped);
    stoppedRef.current = nextStopped;

    if (nextStopped.slice(0, activeCount).every(Boolean)) {
      clearSpinTimer();

      if (roundMatched(nextReels)) {
        setMessage("GOOD!");
        window.setTimeout(advanceRound, 700);
        return;
      }

      if (tryCount >= nextMaxTries) {
        failPizza();
        return;
      }

      setTryCount((current) => current + 1);
      setMessage(stage5Text.retry);
      window.setTimeout(() => resetAttempt(round), 700);
      return;
    }
  }

  if (status === "clear") {
    return (
      <main className="phone-page">
        <section className="phone-viewport phone-grid-bg clear-safe-area flex flex-col items-center px-4 text-center">
          <p className="text-[9px] text-[#00ff88]">STAGE 5 COMPLETE</p>
          <h1 className="mt-1 text-2xl font-black text-[#00ff88] mantle-glow">STAGE CLEAR!</h1>
          <p className="mt-2 whitespace-pre-line text-[10px] font-black leading-4">{getStageTitle(5, language)}</p>

          <div className="mt-3 aspect-video w-full shrink-0 overflow-hidden border-2 border-white bg-black">
            <iframe
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              src="https://www.youtube-nocookie.com/embed/bynJzAmr0gQ"
              title="ステージ5 Bitcoin Pizza Day作品"
            />
          </div>

          <div className="mt-3 w-full border-2 border-white bg-black p-3 text-left text-[10px] leading-[1.7] text-white/80">
            <p className="mb-1 text-[#00ff88]">COMMENT</p>
            <div className="clear-comment-scroll h-20 overflow-y-auto pr-2">
              <p>{getStageClearText(5, language).comment}</p>
            </div>
          </div>

          <div className="mt-2 flex w-full items-center justify-between border-2 border-[#00ff88] bg-black px-3 py-2 text-[10px]">
            <span className="text-white/65">{getStageClearText(5, language).resultLabel}</span>
            <span className="font-black text-[#00ff88]">{getStageClearText(5, language).result}</span>
          </div>

          <a
            className="mt-2 w-full border-2 border-white bg-white py-2 text-[11px] font-black text-black active:bg-black active:text-white"
            href="https://x.com/namiki5678/status/2057863471186980873?s=46"
            rel="noreferrer"
            target="_blank"
          >
            {getStageClearText(5, language).postLink}
          </a>

          {demoMode ? <p className="mt-1 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p> : null}
          <button className="pixel-button mt-auto w-full shrink-0 text-xs" type="button" onClick={onClear}>
            {getStageClearText(5, language).backToMap}
          </button>
        </section>
      </main>
    );
  }

  const stage5ActiveReels = activeReelCount();
  const stage5Target = currentTarget();
  const visibleReels = reels.slice(0, stage5ActiveReels);
  const pizzaProgressImage =
    pizzaProgress === 1
      ? "/assets/stage5/pizza_1.png"
      : pizzaProgress === 2
        ? "/assets/stage5/pizza_2.png"
        : pizzaProgress >= 3
          ? "/assets/stage5/pizza_3.png"
          : "";
  const stage5TargetVisual =
    round === 1
      ? { type: "image", value: "/assets/stage5/pizza_1.png", label: "生地" }
      : round === 2
        ? { type: "text", value: "🧀", label: "チーズ" }
        : { type: "image", value: "/assets/stage5/mantle-logo.png", label: "Mantle" };

  return (
    <main className="phone-page">
      <section className="phone-viewport phone-grid-bg flex flex-col bg-black px-3 py-3 text-center">
        <QuestHeader stage={5} label="PIZZA SLOT" onBack={onBack} />

        {status === "intro" ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 py-2">
            <QuestTitle>{getStageTitle(5, language)}</QuestTitle>
            <figure className="shrink-0 overflow-hidden bg-black">
              <img alt="Bitcoin Pizza Day キャンペーン" className="block h-auto w-full" src="/assets/campaigns/stage5.png" />
            </figure>
            <QuestGuide>{isEn ? "Collect dough, cheese, and the Mantle finish to complete the pizza!" : "生地、具材、Mantle仕上げをそろえてピザを完成させよう！"}</QuestGuide>
            <div className="grid grid-cols-3 gap-2 border-2 border-white/70 bg-black/90 p-3 text-center">
              <p className="col-span-3 text-left text-[9px] font-black text-[#00ff88]">HOW TO PLAY</p>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black text-[#00ff88]">ROUND 1</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{isEn ? "Dough" : "生地"}</p>
              </div>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black">ROUND 2</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{isEn ? "Cheese" : "具材"}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-yellow-300">ROUND 3</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{isEn ? "Mantle mark" : "Mantle印"}</p>
              </div>
            </div>
            <QuestStartButtons demoMode={demoMode} onStart={startPizza} onSkip={() => setStatus("clear")} />
          </div>
        ) : (
          <div className="stage5-game flex min-h-0 flex-1 flex-col py-2">
            <div className="stage5-top-hud shrink-0">
              <span>ROUND {round}/3</span>
              <strong>{stage5Target.title}</strong>
              <span>TRY {tryCount}/{maxTries}</span>
            </div>

            <div className="stage5-target-panel shrink-0">
              <div className="stage5-target-main">
                <span className="stage5-target-icon">
                  {stage5TargetVisual.type === "image" ? (
                    <img alt={stage5TargetVisual.label} src={stage5TargetVisual.value} />
                  ) : (
                    <span className="stage5-target-text-icon" aria-label={stage5TargetVisual.label}>
                      {stage5TargetVisual.value}
                    </span>
                  )}
                </span>
                <strong>{stage5Target.hint[language]}</strong>
              </div>
              <div className="stage5-bonus-hint">
                <span className="stage5-bonus-cat">
                  <img alt="InternCat" src="/assets/stage5/lucky-cat.png" />
                </span>
                <b>{stage5Text.bonus}</b>
              </div>
            </div>

            <div className={`stage5-oven ${ovenClosed ? "is-closed" : ""} ${status}`}>
              <div className="stage5-oven-mouth">
                <div className={`stage5-reels stage5-reels-${stage5ActiveReels}`}>
                  {visibleReels.map((item, index) => (
                    <button
                      key={`reel-${index}`}
                      className={[
                        "stage5-reel",
                        stopped[index] ? "is-stopped" : "",
                      ].join(" ")}
                      disabled={status !== "playing" || stopped[index]}
                      type="button"
                      onClick={() => stopReel(index)}
                      aria-label={`STOP REEL ${index + 1}`}
                    >
                      <span>
                        {item.asset ? <img alt={item.name} className="stage5-reel-image" src={item.asset} /> : item.icon}
                      </span>
                      <small>{item.name}</small>
                    </button>
                  ))}
                </div>
                <div className="stage5-oven-door" />
                {status === "baking" || status === "burning" ? (
                  <div className="stage5-oven-text">{message}</div>
                ) : null}
              </div>
            </div>

            <div className="stage5-progress-area">
              <img
                alt="ピザピールを持つインターン猫"
                className="stage5-cat"
                src="/assets/stage5/intern-cat-peel.png"
              />
              {pizzaProgressImage ? (
                <img
                  alt="ピザの進捗"
                  className={`stage5-pizza-on-peel stage5-pizza-${pizzaProgress}`}
                  src={pizzaProgressImage}
                />
              ) : null}
              {status === "complete" ? (
                <div className="stage5-complete-card">
                  <p>PIZZA COMPLETE!</p>
                  <img alt="完成したMantleピザ" className="stage5-result-pizza" src="/assets/stage5/pizza_success.png" />
                </div>
              ) : null}
              {status === "burnt" ? (
                <div className="stage5-burnt-card">
                  <img alt="焦げたピザ" className="stage5-result-pizza" src="/assets/stage5/pizza_fail.png" />
                  <p>BURNT PIZZA...</p>
                  <small>Too crispy...</small>
                </div>
              ) : null}
            </div>

            <div className="stage5-lucky-area">{luckyPopup ? <span>Lucky! +1 Spin</span> : null}</div>

            {status === "playing" ? (
              <button
                className="stage5-big-stop"
                type="button"
                onClick={() => {
                  const nextOpen = stopped.findIndex((isStopped, index) => index < stage5ActiveReels && !isStopped);
                  if (nextOpen >= 0) {
                    stopReel(nextOpen);
                  }
                }}
              >
                STOP
              </button>
            ) : null}

            <p className="mb-2 min-h-5 shrink-0 text-[10px] font-bold text-[#00ff88]">{message}</p>
            {status === "burnt" ? (
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button className="pixel-button text-xs" type="button" onClick={startPizza}>
                  TRY AGAIN
                </button>
                <button className="pixel-button text-xs" type="button" onClick={onBack}>
                  BACK TO MAP
                </button>
              </div>
            ) : (
              <p className="shrink-0 text-[8px] text-white/55">{stage5Text.footer}</p>
            )}
          </div>
        )}

        {demoMode ? (
          <p className="shrink-0 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p>
        ) : null}
      </section>
    </main>
  );
}

function Stage6SchoolSort({
  demoMode,
  language,
  onClear,
  onBack,
}: {
  demoMode: boolean;
  language: Language;
  onClear: () => void;
  onBack: () => void;
}) {
  const isEn = language === "en";
  const [status, setStatus] = useState<SchoolSortStatus>("intro");
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [currentItem, setCurrentItem] = useState(schoolSortItems[0]);
  const [message, setMessage] = useState(() =>
    language === "en" ? "Sort each item into the right category!" : "アイテムを正しいカテゴリへ仕分けよう",
  );
  const [reaction, setReaction] = useState("Class starts!");
  const [fallKey, setFallKey] = useState(0);
  const timerRef = useRef<number | null>(null);
  const itemTimeoutRef = useRef<number | null>(null);
  const sortStartRef = useRef(0);
  const sortScoreRef = useRef(score);
  const stage6Text = {
    introMessage: isEn ? "Sort each item into the right category!" : "アイテムを正しいカテゴリへ仕分けよう",
    playGuide: isEn ? "Use A/S/D keys, or tap the buttons to sort!" : "A/S/Dキー、またはボタンで仕分けよう",
    question: isEn ? "Which category?" : "どのカテゴリかな？",
    itemPrompt: (itemLabel: string) => (isEn ? `Sort ${itemLabel} into the right box!` : `${itemLabel} を正しい箱へ！`),
    blackboardHint: isEn ? "Sort with A / S / D" : "A / S / Dで仕分けよう",
    timeUpMessage: (correctLabel: string) => (isEn ? `Time up! Answer: ${correctLabel} -1` : `時間切れ！ 正解は「${correctLabel}」 -1`),
    wrongMessage: (correctLabel: string) => (isEn ? `Wrong. Answer: ${correctLabel} -1` : `ちがいます。正解は「${correctLabel}」 -1`),
  };

  useEffect(() => {
    sortScoreRef.current = score;
  }, [score]);

  useEffect(() => {
    if (status === "intro") {
      setMessage(stage6Text.introMessage);
    }
  }, [language, status, stage6Text.introMessage]);

  function getSortCategoryLabel(category?: SortCategory) {
    if (category === "school") {
      return isEn ? "SCHOOL" : "学校";
    }
    if (category === "mantle") {
      return "MANTLE";
    }
    return isEn ? "OTHER" : "その他";
  }

  function clearSortTimers() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (itemTimeoutRef.current !== null) {
      window.clearTimeout(itemTimeoutRef.current);
      itemTimeoutRef.current = null;
    }
  }

  function getSortLimitMs() {
    const elapsed = Math.max(0, (Date.now() - sortStartRef.current) / 1000);
    if (elapsed < 5) {
      return 2800;
    }
    if (elapsed < 10) {
      return 2400;
    }
    if (elapsed < 15) {
      return 2000;
    }
    return 1700;
  }

  function pickSortItem(previousLabel?: string) {
    const candidates = schoolSortItems.filter((item) => item.label !== previousLabel);
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  function scheduleSortTimeout(itemLabel: string) {
    if (itemTimeoutRef.current !== null) {
      window.clearTimeout(itemTimeoutRef.current);
    }

    itemTimeoutRef.current = window.setTimeout(() => {
      setScore((current) => current - 1);
      sortScoreRef.current -= 1;
      const timedOutItem = schoolSortItems.find((item) => item.label === itemLabel);
      const correctLabel = getSortCategoryLabel(timedOutItem?.category);
      setMessage(stage6Text.timeUpMessage(correctLabel));
      setReaction("Oops!");
      const nextItem = pickSortItem(itemLabel);
      setCurrentItem(nextItem);
      setFallKey((current) => current + 1);
      scheduleSortTimeout(nextItem.label);
    }, getSortLimitMs());
  }

  function startSchoolSort() {
    clearSortTimers();
    const firstItem = pickSortItem();
    sortStartRef.current = Date.now();
    sortScoreRef.current = 0;
    setStatus("playing");
    setScore(0);
    setTimeLeft(20);
    setCurrentItem(firstItem);
    setFallKey(0);
    setMessage(stage6Text.playGuide);
    setReaction("Class starts!");

    timerRef.current = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - sortStartRef.current) / 1000);
      const nextTimeLeft = Math.max(0, 20 - elapsed);
      setTimeLeft(nextTimeLeft);

      if (nextTimeLeft <= 0) {
        clearSortTimers();
        setStatus(sortScoreRef.current >= 8 ? "clear" : "failed");
      }
    }, 150);

    scheduleSortTimeout(firstItem.label);
  }

  useEffect(() => {
    return clearSortTimers;
  }, []);

  function sortItem(category: SortCategory) {
    if (status !== "playing") {
      return;
    }

    if (category === currentItem.category) {
      setScore((current) => current + 1);
      sortScoreRef.current += 1;
      setMessage("Good job! +1");
      setReaction("Good!");
    } else {
      setScore((current) => current - 1);
      sortScoreRef.current -= 1;
      const correctLabel = getSortCategoryLabel(currentItem.category);
      setMessage(stage6Text.wrongMessage(correctLabel));
      setReaction("Oops!");
    }

    const nextItem = pickSortItem(currentItem.label);
    setCurrentItem(nextItem);
    setFallKey((current) => current + 1);
    scheduleSortTimeout(nextItem.label);
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (status !== "playing") {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "a") {
        event.preventDefault();
        sortItem("school");
      }
      if (key === "s") {
        event.preventDefault();
        sortItem("mantle");
      }
      if (key === "d") {
        event.preventDefault();
        sortItem("other");
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  if (status === "clear") {
    return (
      <main className="phone-page">
        <section className="phone-viewport phone-grid-bg clear-safe-area flex flex-col items-center px-4 text-center">
          <p className="text-[9px] text-[#00ff88]">STAGE 6 COMPLETE</p>
          <h1 className="mt-1 text-2xl font-black text-[#00ff88] mantle-glow">STAGE CLEAR!</h1>
          <p className="mt-2 whitespace-pre-line text-[10px] font-black leading-4">{getStageTitle(6, language)}</p>

          <div className="mt-3 aspect-video w-full shrink-0 overflow-hidden border-2 border-white bg-black">
            <iframe
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              src="https://www.youtube-nocookie.com/embed/zUAfNVVLcV8"
              title="ステージ6 Mantle School作品"
            />
          </div>

          <div className="mt-3 w-full border-2 border-white bg-black p-3 text-left text-[10px] leading-[1.7] text-white/80">
            <p className="mb-1 text-[#00ff88]">COMMENT</p>
            <div className="clear-comment-scroll h-20 overflow-y-auto pr-2">
              <p>{getStageClearText(6, language).comment}</p>
            </div>
          </div>

          <div className="mt-2 flex w-full items-center justify-between border-2 border-[#00ff88] bg-black px-3 py-2 text-[10px]">
            <span className="text-white/65">{getStageClearText(6, language).resultLabel}</span>
            <span className="font-black text-[#00ff88]">{getStageClearText(6, language).result}</span>
          </div>

          <a
            className="mt-2 w-full border-2 border-white bg-white py-2 text-[11px] font-black text-black active:bg-black active:text-white"
            href="https://x.com/namiki5678/status/2052931740596154689?s=46"
            rel="noreferrer"
            target="_blank"
          >
            {getStageClearText(6, language).postLink}
          </a>

          {demoMode ? <p className="mt-1 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p> : null}
          <button className="pixel-button mt-auto w-full shrink-0 text-xs" type="button" onClick={onClear}>
            {getStageClearText(6, language).backToMap}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="phone-page">
      <section className="phone-viewport phone-grid-bg flex flex-col bg-black px-3 py-3 text-center">
        <QuestHeader stage={6} label="SCHOOL SORT" onBack={onBack} />

        {status === "intro" ? (
          <div className="flex min-h-0 flex-1 flex-col gap-2 py-2">
            <QuestTitle>{getStageTitle(6, language)}</QuestTitle>
            <figure className="shrink-0 overflow-hidden bg-black">
              <img alt="Mantle School キャンペーン" className="block h-auto w-full" src="/assets/campaigns/stage6.jpg" />
            </figure>
            <QuestGuide>{isEn ? "Sort each item into SCHOOL, MANTLE, or OTHER!" : "アイテムをSCHOOL・MANTLE・OTHERへ仕分けよう！"}</QuestGuide>
            <div className="grid grid-cols-3 gap-2 border-2 border-white/70 bg-black/90 p-3 text-center">
              <p className="col-span-3 text-left text-[9px] font-black text-[#00ff88]">HOW TO PLAY</p>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black text-[#00ff88]">20 SEC</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{isEn ? "Time limit" : "制限時間"}</p>
              </div>
              <div className="border-r border-white/20 pr-2">
                <p className="text-[9px] font-black">+1 / -1</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{isEn ? "Correct / Miss" : "正解 / ミス"}</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-yellow-300">8 PT</p>
                <p className="mt-1 text-[8px] leading-3 text-white/60">{isEn ? "Clear" : "クリア"}</p>
              </div>
            </div>
            <QuestStartButtons demoMode={demoMode} onStart={startSchoolSort} onSkip={() => setStatus("clear")} />
          </div>
        ) : (
          <div className="stage6-play-shell">
            <div className="stage6-topbar">
              <button className="stage6-map-button" type="button" onClick={onBack}>
                MAP
              </button>
              <div className="stage6-top-title">
                <span>STAGE 6</span>
                <strong>SCHOOL SORT</strong>
              </div>
              <div className={`stage6-timer ${timeLeft <= 5 ? "is-danger" : ""}`}>{timeLeft}s</div>
            </div>

            <div className="stage6-blackboard">
              <span>QUESTION</span>
              <strong>{status === "failed" ? "TIME UP!" : stage6Text.question}</strong>
              <p>{status === "failed" ? `SCORE ${score} / 8` : stage6Text.itemPrompt(currentItem.label)}</p>
            </div>

            <div className={`stage6-classroom ${status === "failed" ? "is-failed" : ""}`}>
              <div className="stage6-teacher-wrap">
                <img alt="Mantle Schoolの先生猫" className="stage6-teacher-cat" src="/assets/stage6/teacher-cat.png" />
                <p className="stage6-speech">{status === "failed" ? "Try again!" : reaction}</p>
              </div>

              <div className="stage6-fall-zone">
                {status === "failed" ? (
                  <div className="stage6-timeup-card">
                    <p>TIME UP!</p>
                    <span>SCORE {score} / 8</span>
                  </div>
                ) : (
                  <div key={`${currentItem.label}-${fallKey}`} className="stage6-side-blackboard">
                    <span>ITEM</span>
                    <div className="stage6-side-item">
                      <span>{currentItem.icon}</span>
                      <strong>{currentItem.label}</strong>
                      <small>{schoolSortHints[language][currentItem.label]}</small>
                    </div>
                    <p>{stage6Text.blackboardHint}</p>
                  </div>
                )}
              </div>
            </div>

            <p className="stage6-message">{message}</p>
            {status === "failed" ? (
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button className="pixel-button text-xs" type="button" onClick={startSchoolSort}>
                  TRY AGAIN
                </button>
                <button className="pixel-button text-xs" type="button" onClick={onBack}>
                  BACK TO MAP
                </button>
              </div>
            ) : (
              <div className="stage6-sort-grid">
                <button
                  className="stage6-sort-box"
                  type="button"
                  onClick={() => sortItem("school")}
                >
                  <span>A</span>
                  <strong>SCHOOL</strong>
                </button>
                <button
                  className="stage6-sort-box is-mantle"
                  type="button"
                  onClick={() => sortItem("mantle")}
                >
                  <span>S</span>
                  <strong>MANTLE</strong>
                </button>
                <button
                  className="stage6-sort-box"
                  type="button"
                  onClick={() => sortItem("other")}
                >
                  <span>D</span>
                  <strong>OTHER</strong>
                </button>
              </div>
            )}
            <div className="stage6-bottom-score">
              <span>SCORE {score}</span>
              <span>GOAL 8</span>
            </div>
          </div>
        )}

        {demoMode ? (
          <p className="shrink-0 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p>
        ) : null}
      </section>
    </main>
  );
}

function BossStage({
  demoMode,
  language,
  onBattleClear,
  onClear,
  onBack,
}: {
  demoMode: boolean;
  language: Language;
  onBattleClear: () => void;
  onClear: () => void;
  onBack: () => void;
}) {
  const isEn = language === "en";
  const [phase, setPhase] = useState<BossPhase>("intro");
  const [bossIndex, setBossIndex] = useState(0);
  const [playerScore, setPlayerScore] = useState(0);
  const [bossScore, setBossScore] = useState(0);
  const [playerX, setPlayerX] = useState(50);
  const [bossX, setBossX] = useState(50);
  const [ball, setBall] = useState({ x: 50, y: 50, vx: 2.4, vy: 2.6 });
  const [message, setMessage] = useState(() =>
    language === "en" ? "The three Mantle JP bosses appeared!" : "Mantle JPの3人が現れた！",
  );
  const [countdown, setCountdown] = useState<number | null>(null);
  const [victoryDialogueIndex, setVictoryDialogueIndex] = useState(0);
  const [victoryChestOpen, setVictoryChestOpen] = useState(false);
  const battleTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const rallyTimerRef = useRef<number | null>(null);
  const serveReleaseTimerRef = useRef<number | null>(null);
  const playerXRef = useRef(playerX);
  const bossXRef = useRef(bossX);
  const playerScoreRef = useRef(playerScore);
  const bossScoreRef = useRef(bossScore);
  const bossIndexRef = useRef(bossIndex);
  const rallyPausedRef = useRef(false);
  const rallyIdRef = useRef(0);
  const scoredRallyIdRef = useRef(-1);
  const bossText = {
    appeared: isEn ? "The three Mantle JP bosses appeared!" : "Mantle JPの3人が現れた！",
    defeatedAll: isEn ? "You defeated the three Mantle JP bosses!" : "Mantle JPの3人を倒した！",
    retryFrom: (name: string) => (isEn ? `Retry from ${name}` : `${name}から再挑戦`),
    chestOpened: isEn ? "Chest opened" : "宝箱が開きました",
    openChestLabel: isEn ? "Open chest" : "宝箱を開く",
    chestOpenAlt: isEn ? "Opened treasure chest" : "開いた宝箱",
    chestClosedAlt: isEn ? "Closed treasure chest" : "閉じた宝箱",
    toEnding: isEn ? "To the ending..." : "エンディングへ…",
    openChest: isEn ? "Open chest ▶" : "宝箱を開く ▶",
  };

  useEffect(() => {
    if (phase === "intro") {
      setMessage(bossText.appeared);
    }
  }, [bossText.appeared, phase]);

  function openVictoryChest() {
    if (victoryChestOpen) {
      return;
    }
    setVictoryChestOpen(true);
    window.setTimeout(onClear, 500);
  }

  useEffect(() => {
    playerXRef.current = playerX;
  }, [playerX]);

  useEffect(() => {
    bossXRef.current = bossX;
  }, [bossX]);

  useEffect(() => {
    playerScoreRef.current = playerScore;
  }, [playerScore]);

  useEffect(() => {
    bossScoreRef.current = bossScore;
  }, [bossScore]);

  useEffect(() => {
    bossIndexRef.current = bossIndex;
  }, [bossIndex]);

  function clearBattleTimer() {
    if (battleTimerRef.current !== null) {
      window.clearInterval(battleTimerRef.current);
      battleTimerRef.current = null;
    }
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (rallyTimerRef.current !== null) {
      window.clearTimeout(rallyTimerRef.current);
      rallyTimerRef.current = null;
    }
    if (serveReleaseTimerRef.current !== null) {
      window.clearTimeout(serveReleaseTimerRef.current);
      serveReleaseTimerRef.current = null;
    }
  }

  function resetBall(towardPlayer = true, gentleServe = false) {
    const currentBoss = bosses[bossIndexRef.current];
    const serveX = towardPlayer ? playerXRef.current : bossXRef.current;
    const angle = (Math.random() > 0.5 ? 1 : -1) * 1.1;
    rallyPausedRef.current = true;
    rallyIdRef.current += 1;
    scoredRallyIdRef.current = -1;
    setBall({
      x: serveX,
      y: 50,
      vx: angle,
      vy: towardPlayer
        ? currentBoss.ballSpeed
        : -currentBoss.ballSpeed,
    });
    if (serveReleaseTimerRef.current !== null) {
      window.clearTimeout(serveReleaseTimerRef.current);
    }
    serveReleaseTimerRef.current = window.setTimeout(() => {
      rallyPausedRef.current = false;
      serveReleaseTimerRef.current = null;
    }, 100);
  }

  function scorePoint(winner: "player" | "boss") {
    const currentRallyId = rallyIdRef.current;
    if (rallyPausedRef.current || scoredRallyIdRef.current === currentRallyId) {
      return;
    }
    scoredRallyIdRef.current = currentRallyId;
    rallyPausedRef.current = true;

    if (winner === "player") {
      const nextScore = playerScoreRef.current + 1;
      playerScoreRef.current = nextScore;
      setPlayerScore(nextScore);
      setMessage("YOU SCORED!");
      if (nextScore >= 1) {
        clearBattleTimer();
        if (bossIndexRef.current >= bosses.length - 1) {
          onBattleClear();
          setPhase("victory");
          setVictoryDialogueIndex(0);
          setVictoryChestOpen(false);
          setMessage(bossText.defeatedAll);
          return;
        }
        const nextBoss = bossIndexRef.current + 1;
        bossIndexRef.current = nextBoss;
        setBossIndex(nextBoss);
        setPlayerScore(0);
        setBossScore(0);
        playerScoreRef.current = 0;
        bossScoreRef.current = 0;
        showBossIntro(nextBoss);
        return;
      }
      rallyTimerRef.current = window.setTimeout(() => resetBall(false), 650);
      return;
    }

    const nextScore = bossScoreRef.current + 1;
    bossScoreRef.current = nextScore;
    setBossScore(nextScore);
    setMessage(`${bosses[bossIndexRef.current].name} SCORED!`);
    if (nextScore >= 3) {
      clearBattleTimer();
      setPhase("defeat");
      setMessage("DEFEAT");
      return;
    }
    rallyTimerRef.current = window.setTimeout(() => resetBall(true, true), 650);
  }

  function showBossIntro(nextBossIndex: number) {
    clearBattleTimer();
    bossIndexRef.current = nextBossIndex;
    setBossIndex(nextBossIndex);
    setPlayerScore(0);
    setBossScore(0);
    playerScoreRef.current = 0;
    bossScoreRef.current = 0;
    setCountdown(null);
    setBall({ x: 50, y: 50, vx: 0, vy: 0 });
    scoredRallyIdRef.current = rallyIdRef.current;
    setMessage(`${bosses[nextBossIndex].name} READY?`);
    setPhase("boss-intro");
  }

  function startBattle(nextBossIndex = bossIndex, beginImmediately = false) {
    clearBattleTimer();
    bossIndexRef.current = nextBossIndex;
    setBossIndex(nextBossIndex);
    setPhase("playing");
    setPlayerScore(0);
    setBossScore(0);
    playerScoreRef.current = 0;
    bossScoreRef.current = 0;
    setPlayerX(50);
    setBossX(50);
    playerXRef.current = 50;
    bossXRef.current = 50;

    if (!beginImmediately) {
      let nextCount = 3;
      setCountdown(nextCount);
      setBall({ x: 50, y: 50, vx: 0, vy: 0 });
      rallyPausedRef.current = true;
      scoredRallyIdRef.current = rallyIdRef.current;
      setMessage(`${bosses[nextBossIndex].name} READY?`);
      countdownTimerRef.current = window.setInterval(() => {
        nextCount -= 1;
        if (nextCount > 0) {
          setCountdown(nextCount);
          return;
        }

        if (countdownTimerRef.current !== null) {
          window.clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        startBattle(nextBossIndex, true);
      }, 1000);
      return;
    }

    setCountdown(null);
    setMessage("FIGHT!");
    resetBall(true, true);

    battleTimerRef.current = window.setInterval(() => {
      setBall((current) => {
        if (rallyPausedRef.current) {
          return current;
        }
        const currentBoss = bosses[bossIndexRef.current];
        const targetBossX = current.x;
        const bossDirection = targetBossX > bossXRef.current ? 1 : -1;
        const nextBossX =
          Math.abs(targetBossX - bossXRef.current) < currentBoss.speed
            ? targetBossX
            : bossXRef.current + bossDirection * currentBoss.speed;
        const clampedBossX = Math.max(10, Math.min(90, nextBossX));
        bossXRef.current = clampedBossX;
        setBossX(clampedBossX);

        let nextX = current.x + current.vx;
        let nextY = current.y + current.vy;
        let nextVx = current.vx;
        let nextVy = current.vy;

        if (nextX <= 3 || nextX >= 97) {
          nextVx *= -1;
          nextX = Math.max(3, Math.min(97, nextX));
        }

        if (nextY >= 88 && nextVy > 0) {
          const racketReach = 13 * currentBoss.racketScale;
          const hitDistance = nextX - playerXRef.current;
          const hit = Math.abs(hitDistance) <= racketReach;
          if (hit) {
            const impactPosition = Math.max(-1, Math.min(1, hitDistance / racketReach));
            const curve = impactPosition * 3.1;
            nextVx = Math.max(-3.4, Math.min(3.4, nextVx * 0.2 + curve));
            if (Math.abs(nextVx) < 0.5) {
              nextVx = (nextVx < 0 ? -1 : 1) * 0.5;
            }
            nextVy = -Math.min(3.1, Math.abs(nextVy) * 1.04);
            nextY = 88;
            setMessage(Math.abs(impactPosition) >= 0.55 ? "CURVE SHOT!" : "NICE RETURN!");
          }
        }

        if (nextY <= 12 && nextVy < 0) {
          const racketReach = 13 * currentBoss.racketScale;
          const hitDistance = nextX - bossXRef.current;
          const hit = Math.abs(hitDistance) <= racketReach;
          if (hit) {
            const impactPosition = Math.max(-1, Math.min(1, hitDistance / racketReach));
            const bossVariation = (Math.random() - 0.5) * 0.7;
            const curve = impactPosition * 2.8 + bossVariation;
            nextVx = Math.max(-3.4, Math.min(3.4, nextVx * 0.2 + curve));
            if (Math.abs(nextVx) < 0.5) {
              nextVx = (Math.random() > 0.5 ? 1 : -1) * 0.5;
            }
            nextVy = Math.min(3.1, Math.abs(nextVy) * 1.04);
            nextY = 12;
            setMessage(Math.abs(impactPosition) >= 0.55 ? `${currentBoss.name} CURVE!` : "RETURN!");
          }
        }

        if (nextY < 0) {
          scorePoint("player");
          return current;
        }

        if (nextY > 100) {
          scorePoint("boss");
          return current;
        }

        return { x: nextX, y: nextY, vx: nextVx, vy: nextVy };
      });
    }, 35);
  }

  useEffect(() => {
    return clearBattleTimer;
  }, []);

  function movePlayer(amount: number) {
    if (phase !== "playing" || countdown !== null) {
      return;
    }
    setPlayerX((current) => Math.max(10, Math.min(90, current + amount)));
  }

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (phase !== "playing") {
        return;
      }
      if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        event.preventDefault();
        movePlayer(-7);
      }
      if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        event.preventDefault();
        movePlayer(7);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const currentBoss = bosses[bossIndex];

  return (
    <main className="phone-page">
      <section className="phone-viewport flex flex-col bg-black px-3 py-3 text-center">
        <header className="shrink-0">
          <div className="flex items-center justify-between">
            <button
              className="border-2 border-white bg-black px-2 py-1 text-[10px] font-bold text-white"
              type="button"
              onClick={onBack}
            >
              MAP
            </button>
            <span className="text-xl">🏰</span>
          </div>
          <p className="mt-1 text-[10px] text-[#00ff88]">MANTLE CASTLE</p>
          <h1 className="mt-1 text-lg font-black">Boss Stage — Final Battle</h1>
        </header>

        {phase === "intro" ? (
          <div className="flex flex-1 flex-col justify-center gap-4 py-4">
            <img
              alt="Mantle JP"
              className="max-h-28 w-full shrink-0 object-contain"
              draggable={false}
              src="/assets/boss/mantle_jp_banner.png"
            />
            <div className="grid grid-cols-3 gap-3">
              {bosses.map((boss, index) => (
                <div key={boss.name} className="text-center">
                  <div className="grid h-24 place-items-center overflow-hidden border-2 border-white bg-[#111] text-4xl">
                    {index === 0 ? (
                      <Akigif className="h-full w-full" />
                    ) : index === 1 ? (
                      <Takimigif className="h-full w-full" />
                    ) : index === 2 ? (
                      <Umeegif className="h-full w-full" />
                    ) : (
                      boss.icon
                    )}
                  </div>
                  <p className="mt-2 text-[10px] font-bold">{boss.name}</p>
                  <p className="text-[8px] text-[#00ff88]">{["EASY", "NORMAL", "HARD"][index]}</p>
                </div>
              ))}
            </div>
            <div className="border-2 border-white p-4 text-left text-[11px] leading-6">
              {isEn ? (
                <>
                  <p className="text-[#00ff88]">The three Mantle JP bosses appeared!</p>
                  <p>Aki: "You made it this far! Amazing!"</p>
                  <p>Takimi: "Now, show me how much you've grown."</p>
                  <p>Umee: "Let's battle!"</p>
                </>
              ) : (
                <>
                  <p className="text-[#00ff88]">Mantle JPの3人が現れた！</p>
                  <p>Aki「ここまでくるとは！すごいです！」</p>
                  <p>Takimi「さぁ、君の成長を見せてくれ。」</p>
                  <p>うめぇ「勝負だ！」</p>
                </>
              )}
            </div>
            <div className="text-[10px] leading-5 text-white/60">
              <p>{isEn ? "Score 1 point against each boss to win. You have 3 chances." : "各Bossから1点取れば勝利。失敗できるのは3回まで。"}</p>
              <p className="font-black text-[#00ff88]">
                {isEn ? "Hit with the edge of your racket to curve the ball harder." : "ラケットの端で返すほど、鋭い変化球になります。"}
              </p>
            </div>
            <button className="pixel-button w-full" type="button" onClick={() => showBossIntro(0)}>
              START BATTLE
            </button>
          </div>
        ) : null}

        {phase === "boss-intro" ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 py-4">
            <div>
              <p className="text-[11px] font-black text-white/60">BOSS {bossIndex + 1}</p>
              <p className="mt-1 text-3xl font-black text-[#00ff88] mantle-glow">{currentBoss.name}</p>
            </div>
            <div className="h-64 w-64 max-w-full overflow-hidden border-2 border-[#00ff88] bg-[#07120c]">
              {bossIndex === 0 ? <Akigif className="h-full w-full" /> : null}
              {bossIndex === 1 ? <Takimigif className="h-full w-full" /> : null}
              {bossIndex === 2 ? <Umeegif className="h-full w-full" /> : null}
            </div>
            <p className="text-[10px] text-white/65">
              RACKET SIZE {Math.round(currentBoss.racketScale * 100)}%
            </p>
            <button className="pixel-button w-full" type="button" onClick={() => startBattle(bossIndex)}>
              FIGHT!
            </button>
          </div>
        ) : null}

        {phase === "playing" || phase === "defeat" ? (
          <div className="flex min-h-0 flex-1 flex-col py-2">
            <div className="grid shrink-0 grid-cols-3 border-2 border-white py-2 text-[11px] font-bold">
              <span>HIT {playerScore}/1</span>
              <span className="text-[#00ff88]">{currentBoss.name}</span>
              <span>CHANCE {Math.max(0, 3 - bossScore)}/3</span>
            </div>
            <div className="tennis-court relative my-2 min-h-0 flex-1 overflow-hidden border-4 border-white bg-[#126b3a]">
              {phase === "playing" && countdown !== null ? (
                <div className="absolute inset-0 z-30 grid place-items-center bg-black/75">
                  <div>
                    <p className="text-xs font-black text-[#00ff88]">READY</p>
                    <p className="mt-2 text-8xl font-black text-white mantle-glow">{countdown}</p>
                  </div>
                </div>
              ) : null}
              {phase === "defeat" ? (
                <div className="absolute inset-0 z-20 grid place-items-center bg-black/85">
                  <div>
                    <p className="text-6xl">⚔️</p>
                    <p className="mt-3 text-3xl font-black">DEFEAT</p>
                    <p className="mt-2 text-xs text-[#00ff88]">{bossText.retryFrom(currentBoss.name)}</p>
                  </div>
                </div>
              ) : null}
              <div className="pointer-events-none absolute inset-[6%] z-0 border-2 border-white/90">
                <div className="absolute left-0 right-0 top-1/4 border-t-2 border-white/80" />
                <div className="absolute bottom-1/4 left-0 right-0 border-t-2 border-white/80" />
                <div className="absolute bottom-1/4 left-1/2 top-1/4 border-l-2 border-white/80" />
              </div>
              <div className="tennis-net pointer-events-none absolute left-0 right-0 top-1/2 z-[5] h-5 -translate-y-1/2 border-y-2 border-white" />
              <span className="pointer-events-none absolute left-1/2 top-[7%] z-[1] -translate-x-1/2 text-[7px] font-black text-white/45">
                BOSS SIDE
              </span>
              <span className="pointer-events-none absolute bottom-[7%] left-1/2 z-[1] -translate-x-1/2 text-[7px] font-black text-white/45">
                YOUR SIDE
              </span>
              <div className="absolute left-2 top-2 z-10 h-16 w-16">
                {bossIndex === 0 ? (
                  <Akigif className="h-full w-full" />
                ) : bossIndex === 1 ? (
                  <Takimigif className="h-full w-full" />
                ) : bossIndex === 2 ? (
                  <Umeegif className="h-full w-full" />
                ) : (
                  <span className="text-3xl">{currentBoss.icon}</span>
                )}
              </div>
              <div className="absolute bottom-2 left-2 z-10 h-16 w-16">
                <Netogif className="h-full w-full object-contain" />
              </div>
              <div
                className="tennis-racket tennis-racket-boss absolute z-10 h-5 border-2 border-white bg-red-400/90"
                style={{
                  left: `calc(${bossX}% - ${48 * currentBoss.racketScale}px)`,
                  top: "38px",
                  width: `${96 * currentBoss.racketScale}px`,
                }}
              />
              <div
                className="tennis-racket tennis-racket-player absolute z-10 h-5 border-2 border-white bg-[#00ff88]/90"
                style={{
                  bottom: "38px",
                  left: `calc(${playerX}% - ${48 * currentBoss.racketScale}px)`,
                  width: `${96 * currentBoss.racketScale}px`,
                }}
              />
              <div
                className="tennis-ball absolute z-20 h-6 w-6 rounded-full border-2 border-white/90 bg-[#dfff00] shadow-[0_2px_8px_rgba(0,0,0,0.65)]"
                style={{ left: `calc(${ball.x}% - 12px)`, top: `calc(${ball.y}% - 12px)` }}
              />
            </div>
            <p className="mb-2 min-h-5 shrink-0 text-[10px] font-bold text-[#00ff88]">{message}</p>

            {phase === "defeat" ? (
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button className="pixel-button text-xs" type="button" onClick={() => startBattle(bossIndex)}>
                  TRY AGAIN
                </button>
                <button className="pixel-button text-xs" type="button" onClick={onBack}>
                  BACK TO MAP
                </button>
              </div>
            ) : (
              <div className="grid shrink-0 grid-cols-2 gap-2">
                <button className="pixel-button h-16 text-lg" type="button" onClick={() => movePlayer(-9)}>
                  ◀ LEFT
                </button>
                <button className="pixel-button h-16 text-lg" type="button" onClick={() => movePlayer(9)}>
                  RIGHT ▶
                </button>
              </div>
            )}
          </div>
        ) : null}

        {phase === "victory" ? (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-5 py-4">
            <div>
              <p className="text-[9px] text-white/55">MANTLE CASTLE COMPLETE</p>
              <p className="mt-1 text-2xl font-black text-[#00ff88] mantle-glow">BOSS STAGE CLEAR!</p>
            </div>

            <div className="grid w-full grid-cols-3 gap-2">
              {["Aki", "takimi", "うめぇ"].map((name, index) => {
                const currentSpeaker =
                  victoryDialogueIndex === 3 ||
                  victoryDialogueIndex === 5 ||
                  (victoryDialogueIndex === 4 ? index === 0 : victoryDialogueIndex === index);
                return (
                  <div
                    key={name}
                    className={`flex min-w-0 flex-col items-center transition-opacity ${currentSpeaker ? "opacity-100" : "opacity-45"}`}
                  >
                    <div className="h-32 w-full overflow-hidden">
                      {index === 0 ? <Akigif className="h-full w-full" /> : null}
                      {index === 1 ? <Takimigif className="h-full w-full" /> : null}
                      {index === 2 ? <Umeegif className="h-full w-full" /> : null}
                    </div>
                    <p className="mt-1 text-[10px] font-black text-white">{name}</p>
                  </div>
                );
              })}
            </div>

            <div className="grid h-24 w-full shrink-0 place-items-center">
              {victoryDialogueIndex >= 4 ? (
                <button
                  aria-label={victoryChestOpen ? bossText.chestOpened : bossText.openChestLabel}
                  className="w-28 transition active:scale-95"
                  disabled={victoryChestOpen}
                  type="button"
                  onClick={() => {
                    if (victoryDialogueIndex < bossVictoryDialogues.length - 1) {
                      setVictoryDialogueIndex((current) => current + 1);
                      return;
                    }
                    openVictoryChest();
                  }}
                >
                  <img
                    alt={victoryChestOpen ? bossText.chestOpenAlt : bossText.chestClosedAlt}
                    className="block h-auto w-full object-contain drop-shadow-[0_5px_5px_#000]"
                    src={victoryChestOpen ? "/assets/chest/chest_open.png" : "/assets/chest/chest_closed.png"}
                  />
                </button>
              ) : null}
            </div>

            <button
              className="relative w-full border-4 border-white bg-black p-5 text-left shadow-[5px_5px_0_#333] active:translate-y-px"
              disabled={victoryChestOpen}
              type="button"
              onClick={() => {
                if (victoryDialogueIndex < bossVictoryDialogues.length - 1) {
                  setVictoryDialogueIndex((current) => current + 1);
                  return;
                }
                openVictoryChest();
              }}
            >
              <span className="block text-[10px] font-black text-[#00ff88]">
                {bossVictoryDialogues[victoryDialogueIndex].speaker}
              </span>
              <span className="mt-3 block min-h-12 text-[12px] font-bold leading-6 text-white" aria-live="polite">
                {bossVictoryDialogues[victoryDialogueIndex].text[language]}
              </span>
              <span className="absolute bottom-2 right-3 animate-pulse text-[10px] text-[#00ff88]">
                {victoryDialogueIndex === bossVictoryDialogues.length - 1
                  ? victoryChestOpen
                    ? bossText.toEnding
                    : bossText.openChest
                  : "▼"}
              </span>
            </button>
          </div>
        ) : null}

        {demoMode ? (
          <p className="shrink-0 text-[8px] text-[#00ff88]">DEMO MODE: SAVE DISABLED</p>
        ) : null}
      </section>
    </main>
  );
}

export default function Home() {
  const [screen, setScreen] = useState<Screen>("start");
  const [save, setSave] = useState<SaveData>(defaultSave);
  const [saveExists, setSaveExists] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [activeStage, setActiveStage] = useState<StageId>(1);
  const [castleRevealPending, setCastleRevealPending] = useState(false);
  const [language, setLanguage] = useState<Language>("ja");
  const [musicEnabled, setMusicEnabled] = useState(true);
  const gameMusicRef = useRef<HTMLAudioElement | null>(null);
  const musicTrackRef = useRef("");

  useEffect(() => {
    const loadedSave = readSave();
    setSave(loadedSave);
    setSaveExists(hasAnySave());
    setMusicEnabled(window.localStorage.getItem(musicEnabledKey) !== "false");
    setLanguage(window.localStorage.getItem(languageKey) === "en" ? "en" : "ja");
    if (
      allStagesCleared(loadedSave) &&
      !loadedSave.bossCleared &&
      window.localStorage.getItem(castleRevealSeenKey) !== "true"
    ) {
      setCastleRevealPending(true);
    }
  }, []);

  function toggleMusic() {
    setMusicEnabled((current) => {
      const next = !current;
      window.localStorage.setItem(musicEnabledKey, String(next));
      if (!next && gameMusicRef.current) {
        gameMusicRef.current.pause();
        gameMusicRef.current.currentTime = 0;
      }
      return next;
    });
  }

  function toggleLanguage() {
    setLanguage((current) => {
      const next: Language = current === "ja" ? "en" : "ja";
      window.localStorage.setItem(languageKey, next);
      return next;
    });
  }

  function stopMusic() {
    if (gameMusicRef.current) {
      gameMusicRef.current.pause();
      gameMusicRef.current.currentTime = 0;
    }
  }

  function playMusic(track: string) {
    if (!musicEnabled) {
      stopMusic();
      return;
    }

    if (!gameMusicRef.current || musicTrackRef.current !== track) {
      stopMusic();
      const music = new Audio(track);
      music.loop = true;
      music.volume = 0.55;
      gameMusicRef.current = music;
      musicTrackRef.current = track;
    }

    gameMusicRef.current.currentTime = 0;
    void gameMusicRef.current.play().catch(() => undefined);
  }

  function openMap() {
    playMusic("/assets/audio/mantle_map.mp3");
    setScreen("map");
  }

  function openEnding() {
    playMusic("/assets/audio/mantle_quest_op_ed.mp3");
    setScreen("ending");
  }

  function closeEnding() {
    openMap();
  }

  const appSave = useMemo(() => {
    if (!demoMode) {
      return save;
    }

    return saveKeys.reduce<SaveData>((data, key) => {
      data[key] = true;
      return data;
    }, { ...defaultSave });
  }, [demoMode, save]);

  function startNewGame() {
    if (saveExists) {
      const ok = window.confirm("セーブデータがありますがよろしいでしょうか？");
      if (!ok) {
        return;
      }
    }

    clearSave();
    setSave(defaultSave);
    setSaveExists(false);
    setDemoMode(false);
    setCastleRevealPending(false);
    openMap();
  }

  function continueGame() {
    const loadedSave = readSave();
    setSave(loadedSave);
    setDemoMode(false);
    setCastleRevealPending(
      allStagesCleared(loadedSave) &&
        !loadedSave.bossCleared &&
        window.localStorage.getItem(castleRevealSeenKey) !== "true",
    );
    openMap();
  }

  function startDemoMode() {
    setDemoMode(true);
    setCastleRevealPending(false);
    openMap();
  }

  function clearStage(stageId: StageId) {
    if (!demoMode) {
      const key = `stage${stageId}Cleared` as SaveKey;
      const nextSave = { ...save, [key]: true };
      setSave(nextSave);
      writeSave(nextSave);
      setSaveExists(true);
      if (stageId === 6 && !save.stage6Cleared) {
        setCastleRevealPending(true);
      }
    }

    openMap();
  }

  function clearBoss() {
    if (!demoMode) {
      const nextSave = {
        ...save,
        bossCleared: true,
        endingUnlocked: true,
        endingViewed: true,
      };
      setSave(nextSave);
      writeSave(nextSave);
      setSaveExists(true);
    }

    openEnding();
  }

  if (screen === "start") {
    return (
      <StartScreen
        hasSave={saveExists}
        language={language}
        musicEnabled={musicEnabled}
        onContinue={continueGame}
        onDemo={startDemoMode}
        onStart={startNewGame}
        onToggleLanguage={toggleLanguage}
        onToggleMusic={toggleMusic}
      />
    );
  }

  if (screen === "map") {
    return (
      <StageSelectMap
        demoMode={demoMode}
        revealCastle={castleRevealPending}
        save={appSave}
        onCastleRevealDone={() => {
          window.localStorage.setItem(castleRevealSeenKey, "true");
          setCastleRevealPending(false);
        }}
        onBackToTitle={() => {
          stopMusic();
          setScreen("start");
        }}
        onSelectBoss={() => {
          playMusic("/assets/audio/mantle_boss.mp3");
          setScreen("boss");
        }}
        onSelectEnding={openEnding}
        onSelectStage={(stageId) => {
          const stageTrack = stageMusicTracks[stageId];
          if (stageTrack) {
            playMusic(stageTrack);
          } else {
            stopMusic();
          }
          setActiveStage(stageId);
          setScreen("stage");
        }}
      />
    );
  }

  if (screen === "stage") {
    if (activeStage === 1) {
      return (
        <Stage1WordPuzzle
          demoMode={demoMode}
          language={language}
          onBack={openMap}
          onClear={() => clearStage(1)}
        />
      );
    }

    if (activeStage === 2) {
      return (
        <Stage2CraftCombo
          demoMode={demoMode}
          language={language}
          onBack={openMap}
          onClear={() => clearStage(2)}
        />
      );
    }

    if (activeStage === 3) {
      return (
        <Stage3PancakeFlip
          demoMode={demoMode}
          language={language}
          onBack={openMap}
          onClear={() => clearStage(3)}
        />
      );
    }

    if (activeStage === 4) {
      return (
        <Stage4ColorCatch
          demoMode={demoMode}
          language={language}
          onBack={openMap}
          onClear={() => clearStage(4)}
        />
      );
    }

    if (activeStage === 5) {
      return (
        <Stage5PizzaSlot
          demoMode={demoMode}
          language={language}
          onBack={openMap}
          onClear={() => clearStage(5)}
        />
      );
    }

    if (activeStage === 6) {
      return (
        <Stage6SchoolSort
          demoMode={demoMode}
          language={language}
          onBack={openMap}
          onClear={() => clearStage(6)}
        />
      );
    }

    return (
      <PlaceholderStage
        demoMode={demoMode}
        stageId={activeStage}
        onBack={openMap}
        onClear={() => clearStage(activeStage)}
      />
    );
  }

  if (screen === "boss") {
    return (
      <BossStage
        demoMode={demoMode}
        language={language}
        onBack={openMap}
        onBattleClear={() => playMusic("/assets/audio/mantle_win.mp3")}
        onClear={clearBoss}
      />
    );
  }

  return <EdEndingScreen language={language} onBack={closeEnding} />;
}
