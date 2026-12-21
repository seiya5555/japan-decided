// English meaning of each card's Japanese line, so the traveller knows what they are showing.
// Translations of the fixed catalog text (data/catalog.json, show_ja).
export const SHOW_EN: Record<string, string> = {
  connectivity: "Where can I buy a SIM card or a Wi-Fi router?",
  cash_atm: "Where is an ATM that accepts foreign cards?",
  route: "I want to go here. Which train should I take?",
  ic_card: "I'd like to buy an IC card. Where can I get one?",
  last_train: "What time is the last train?",
  taxi: "Please take me here.",
  lost_on_train: "I left something on the train. Could you look for it?",
  ticket_machine: "I don't know how to buy a meal ticket. Could you show me?",
  allergy: "I have a food allergy. Do you have dishes without this ingredient?",
  diet: "I can't eat meat or fish. Is there anything I can eat?",
  taxfree_refund: "I'd like the tax-free procedure, please.",
  card_declined: "Can I use this card? Is there another way to pay?",
  coin_locker: "Where are the coin lockers?",
  luggage_delivery: "I'd like to send this luggage to my hotel.",
  trash: "Where is a trash bin?",
  trash_sorting: "Could you tell me how to sort the trash?",
  toilet: "Where is the toilet?",
  onsen: "I have a tattoo. May I use the bath?",
  smoking: "Where is the smoking area?",
  medical_find: "I need a hospital. Could you tell me a nearby one?",
  pharmacy: "I feel unwell. Could you recommend medicine for my symptoms?",
  lost_item: "I lost something. Could you check whether it was handed in?",
  theft: "I was robbed. I'd like to file a theft report.",
  embassy: "I lost my passport. I'd like to file a loss report.",
  typhoon: "Is this train running?",
  heat: "I feel sick from the heat. Is there somewhere I can rest?",
  taxfree_airport: "Where is the tax-free procedure kiosk?",
  leftover_cash: "Can I pay in cash and put the rest on a card?",
  ask_help: "Excuse me, I'm in trouble. Could you help me?",
  tourist_info: "Where is the tourist information center?",
  hotel_luggage: "Could you keep my bags until check-in?",
  phone_charge: "Is there somewhere I can charge my phone?",
  jr_pass: "I'd like to use my Japan Rail Pass.",
  shinkansen: "A reserved shinkansen seat, please.",
  bus_ride: "Does this bus go here?",
  delay_certificate: "Could I have a delay certificate?",
  reservation: "Can I book a table for today?",
  tipping: "Thank you for the meal.",
  post_office: "I'd like to send this parcel abroad.",
  coin_laundry: "Where is a coin laundry?",
  photo_ask: "Could you take our photo?",
  police_box: "Where is the police box?",
  earthquake: "Where is the evacuation site?",
};

// Lines to show people around you in an emergency (SOS screen).
export const SOS_PHRASES: { ja: string; en: string }[] = [
  { ja: "救急車を呼んでください。", en: "Please call an ambulance." },
  { ja: "警察を呼んでください。", en: "Please call the police." },
  { ja: "助けてください。", en: "Please help me." },
  { ja: "日本語が話せません。英語を話せる人はいますか？", en: "I can't speak Japanese. Does anyone speak English?" },
  { ja: "ここの住所を教えてください。", en: "Please tell me the address of this place." },
];

// ---------- Phrase builders: the traveller fills a blank from a fixed list; nothing is generated ----------
export type Opt = { id: string; ja: string; en: string };

// Japan's 9 mandatory allergen labels (incl. cashew from Apr 2026) + common extras.
export const ALLERGENS: Opt[] = [
  { id: "peanut", ja: "落花生（ピーナッツ）", en: "peanuts" },
  { id: "shrimp", ja: "えび", en: "shrimp" },
  { id: "crab", ja: "かに", en: "crab" },
  { id: "walnut", ja: "くるみ", en: "walnuts" },
  { id: "cashew", ja: "カシューナッツ", en: "cashews" },
  { id: "wheat", ja: "小麦", en: "wheat" },
  { id: "buckwheat", ja: "そば", en: "buckwheat (soba)" },
  { id: "egg", ja: "卵", en: "eggs" },
  { id: "milk", ja: "乳製品", en: "dairy" },
  { id: "soy", ja: "大豆", en: "soy" },
  { id: "sesame", ja: "ごま", en: "sesame" },
  { id: "fish", ja: "魚", en: "fish" },
  { id: "shellfish", ja: "貝類", en: "shellfish" },
  // from Japan's list of 20 recommended allergen labels
  { id: "squid", ja: "いか", en: "squid" },
  { id: "salmon_roe", ja: "いくら", en: "salmon roe" },
  { id: "salmon", ja: "さけ", en: "salmon" },
  { id: "mackerel", ja: "さば", en: "mackerel" },
  { id: "almond", ja: "アーモンド", en: "almonds" },
  { id: "beef", ja: "牛肉", en: "beef" },
  { id: "pork", ja: "豚肉", en: "pork" },
  { id: "chicken", ja: "鶏肉", en: "chicken" },
  { id: "gelatin", ja: "ゼラチン", en: "gelatin" },
  { id: "kiwi", ja: "キウイフルーツ", en: "kiwi" },
  { id: "banana", ja: "バナナ", en: "bananas" },
  { id: "apple", ja: "りんご", en: "apples" },
  { id: "peach", ja: "もも", en: "peaches" },
  { id: "yam", ja: "やまいも", en: "Japanese yam" },
];

export const DIETS: Opt[] = [
  { id: "vegetarian", ja: "肉と魚は食べられません。", en: "I can't eat meat or fish." },
  { id: "vegan", ja: "肉、魚、卵、乳製品は食べられません。", en: "I can't eat meat, fish, eggs or dairy." },
  { id: "halal", ja: "豚肉とアルコールは食べられません。", en: "I can't eat pork or anything with alcohol." },
  { id: "pescatarian", ja: "肉は食べられませんが、魚は食べられます。", en: "I don't eat meat, but fish is fine." },
  { id: "no_beef", ja: "牛肉は食べられません。", en: "I can't eat beef." },
  { id: "no_raw", ja: "生ものは食べられません。", en: "I can't eat raw food." },
  { id: "no_alcohol", ja: "アルコールが入ったものは食べられません。", en: "I can't have anything with alcohol in it." },
];

export type Built = { ja: string; en: string; big?: string };

export function buildAllergy(ids: string[], severe: boolean): Built | null {
  const picked = ALLERGENS.filter((a) => ids.includes(a.id));
  if (!picked.length) return null;
  const ja = picked.map((a) => a.ja).join("・");
  const en = picked.map((a) => a.en).join(", ");
  return {
    ja: `${ja}のアレルギーがあります。${severe ? "少量でも危険です。" : ""}${ja}を使っていない料理はありますか？`,
    en: `I'm allergic to ${en}.${severe ? " Even a small amount is dangerous." : ""} Do you have dishes without it?`,
  };
}

export function buildDiet(id: string): Built | null {
  const d = DIETS.find((x) => x.id === id);
  return d ? { ja: `${d.ja}食べられる料理はありますか？`, en: `${d.en} Is there anything I can eat?` } : null;
}

export function buildTaxi(dest: string): Built | null {
  const d = dest.trim();
  return d ? { ja: "ここまでお願いします。", en: "Please take me here.", big: d } : null;
}

// Staff answer by tapping; the traveller reads the English.
export const STAFF_REPLIES: Opt[] = [
  { id: "yes", ja: "はい", en: "Yes" },
  { id: "no", ja: "いいえ", en: "No" },
  { id: "wait", ja: "少々お待ちください", en: "Please wait a moment" },
  { id: "there", ja: "あちらです", en: "It's over there (follow their hand)" },
  { id: "none", ja: "ありません", en: "We don't have it" },
  { id: "unknown", ja: "わかりません", en: "I don't know" },
  { id: "ok", ja: "大丈夫です", en: "That's fine" },
  { id: "cant", ja: "できません", en: "We can't do that" },
];
