import { synthesizeSpeech } from "@/lib/mockSpeech";
import { computeSummary, monthKey } from "@/services/mock/mockData";
import type { AssistantResponse, ExtractedTransaction, FinancialData, Lang, Transaction } from "@/types";

/**
 * DEMO-MODE "AI ENGINE".
 *
 * Stand-in for `ai-engine/main.py :: process_user_voice(audio_path, transactions,
 * monthly_budget)` so the frontend can be developed/demonstrated without the
 * backend. It returns exactly the same shape as the real engine and never runs
 * when a live backend is configured. The rule-based NLU below is intentionally
 * simple: intent → expense extraction / financial answer / conversation / unclear.
 */

export interface MockEngineContext {
  transactions: Transaction[];
  monthlyBudget: number;
  userName: string;
}

export interface MockEngineInput {
  text?: string;
  audio?: { mime?: string; size: number; duration?: number };
  /** Transcript captured locally (Web Speech API) in demo mode. */
  localTranscript?: string;
  language: Lang;
  pendingDraft?: Partial<ExtractedTransaction> | null;
}

/* ------------------------------------------------------------------ *
 * Text utilities
 * ------------------------------------------------------------------ */

const DEV_DIGITS: Record<string, string> = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

function normalize(input: string): string {
  return input
    .replace(/[०-९]/g, (d) => DEV_DIGITS[d] ?? d)
    .replace(/\s+/g, " ")
    .trim();
}

function extractAmounts(text: string): Array<{ value: number; index: number }> {
  const source = normalize(text);
  const hits: Array<{ value: number; index: number }> = [];
  // NOTE: `k` must not be followed by a letter, otherwise "200 kharcha" is
  // mis-read as "200k". Same guard keeps "kharcha/hajar" from absorbing words.
  const re =
    /(?:₹\s*)?(\d+(?:\.\d+)?)\s*(thousand|hazaar|hajar|हज़ार|हजार|lakh|lac|लाख|crore|करोड़|k(?![a-zA-Z]))?/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(source)) !== null) {
    const base = Number.parseFloat(match[1]);
    const suffix = (match[2] ?? "").toLowerCase().trim();
    let value = base;
    if (/^(k|thousand|hazaar|hajar|हज़ार|हजार)$/.test(suffix)) value = base * 1000;
    else if (/^(lakh|lac|लाख)$/.test(suffix)) value = base * 100_000;
    else if (/^(crore|करोड़)$/.test(suffix)) value = base * 10_000_000;
    if (!Number.isFinite(value) || value <= 0) continue;
    hits.push({ value: Math.round(value * 100) / 100, index: match.index });
  }
  return hits;
}

const CATEGORY_KEYWORDS: Array<[string, string[]]> = [
  [
    "Groceries",
    ["grocery", "groceries", "kirana", "sabzi", "sabji", "vegetable", "vegetables", "fruit", "fruits", "doodh", "milk", "अनाज", "सब्जी", "फल"],
  ],
  [
    "Food & Dining",
    ["food", "khana", "khaya", "khaana", "lunch", "dinner", "breakfast", "nashta", "restaurant", "hotel", "cafe", "chai", "coffee", "pizza", "burger", "biryani", "zomato", "swiggy", "snack", "खाना", "भोजन", "नाश्ता", "चाय"],
  ],
  [
    "Transport",
    ["transport", "auto", "bus", "metro", "train", "cab", "taxi", "uber", "ola", "petrol", "diesel", "fuel", "parking", "सवारी", "पेट्रोल", "बस"],
  ],
  [
    "Shopping",
    ["shopping", "clothes", "clothing", "kapde", "kurta", "saree", "shoes", "juta", "mobile", "phone", "laptop", "electronics", "amazon", "flipkart", "gift", "कपड़े", "खरीद"],
  ],
  [
    "Bills & Utilities",
    ["bill", "bills", "bijli", "electricity", "light bill", "recharge", "wifi", "internet", "broadband", "gas", "water", "mobile recharge", "बिजली", "बिल", "रिचार्ज"],
  ],
  [
    "Rent & Housing",
    ["rent", "kiraya", "kiray", "housing", "flat", "maintenance", "किराया", "मकान"],
  ],
  [
    "Entertainment",
    ["movie", "film", "cinema", "netflix", "hotstar", "game", "gaming", "concert", "party", "trip", "tour", "travel", "vacation", "मनोरंजन", "घूमना"],
  ],
  [
    "Health",
    ["health", "medical", "doctor", "medicine", "dawai", "hospital", "pharmacy", "clinic", "gym", "yoga", "इलाज", "दवा"],
  ],
  [
    "Education",
    ["education", "fees", "fee", "tuition", "course", "books", "school", "college", "exam", "पढ़ाई", "कोर्स", "किताब"],
  ],
  ["Personal Care", ["salon", "haircut", "hair", "grooming", "cosmetic", "parlour", "spa", "सलून"]],
  ["Salary", ["salary", "payroll", "tankhwa", "tankhwah", "वेतन", "तनख्वाह"]],
  ["Freelance", ["freelance", "client", "project", "milestone", "side income"]],
  ["Investment", ["investment", "invest", "mutual fund", "sip", "stock", "shares", "fd", "निवेश"]],
];

function detectCategory(text: string): string | null {
  const source = normalize(text).toLowerCase();
  let best: { category: string; score: number } | null = null;
  for (const [category, words] of CATEGORY_KEYWORDS) {
    for (const word of words) {
      if (source.includes(word)) {
        const score = word.length;
        if (!best || score > best.score) best = { category, score };
      }
    }
  }
  return best?.category ?? null;
}

const INCOME_HINTS =
  /(mila|mile|milaa|kamaya|kamai|salary|tankhwa|vetan|income|aaya|aagaya|credited|received|bonus|cashback|prize|refund|earned|earn|भुगतान|मिले|मिला|कमाया|कमाई|वेतन|तनख्वाह|आया)/i;

const COMMAND_HINTS =
  /(add karo|add kar|add expense|record|save karo|save kar|daal do|daal de|dalo|likho|likh do|note kar|jod do|jodo|enter|log karo|register|जोड़ो|दर्ज|लिखो|सेव)/i;

const EXPENSE_HINTS =
  /(kharch|kharcha|kharach|spent|spend|paid|pay kiya|bought|buy kiya|kharida|kharid|liya|le liya|diya|de diya|bhara|bhar|recharge kiya|expense|outflow|खर्च|खरीदा|दिया|भरा|लिया)/i;

const QUESTION_HINTS =
  /(kitna|kitne|kitni|how much|how many|how many|what is|whats|what's|total|budget|bachat|saving|savings|bacha|baki|remaining|summary|report|analysis|insight|trend|pattern|compare|tell me|bata|batao|dikha|show me|कितना|कितने|कुल|बजट|बचत|बचा|बाकी|बता|दिखा)/i;

const GREETING_HINTS =
  /(hi|hello|hey|hlo|namaste|namaskar|namaskaram|good morning|good evening|good afternoon|kaise ho|kaise hai aap|how are you|thanks|thank you|shukriya|dhanyavad|dhanyawad|who are you|tum kaun|aap kaun|what can you do|help|नमस्ते|नमस्कार|धन्यवाद|शुक्रिया|कैसे हो|मदद)/i;

const SEGMENT_SPLIT =
  /\s*(?:,|;|\||\band\b|\baur\b|\bor\b|\bthen\b|\bphir\b|\balso\b|\bplus\b|और|तथा|फिर|एवं)\s*/gi;

/**
 * Filler words stripped from the AI's extracted description.
 * Token-based (never \b anchored) so Devanagari words filter correctly too.
 */
const STOP_TOKENS = new Set<string>([
  "i", "me", "my", "mine", "have", "had", "was", "were", "is", "am", "was",
  "spent", "spend", "kharch", "kharcha", "karcha", "harcha", "kiya", "kiye",
  "kardiya", "kar", "paid", "pay", "diya", "diye", "bought", "buy", "kharida",
  "kharid", "liya", "leliya", "aaya", "aagaya", "rupees", "rupaye", "rupaya",
  "rupya", "rs", "inr", "on", "for", "at", "in", "of", "the", "a", "an", "to",
  "pe", "par", "mein", "ka", "ki", "ke", "ko", "se", "bhi", "please", "plz",
  "today", "aaj", "kal", "yesterday", "this", "that", "month", "mahine",
  "mahina", "some", "thoda", "add", "karo", "do", "de", "record", "save",
  "daal", "dalo", "likho", "note", "maine", "main", "mera", "meri", "mere",
  "abhi", "hue", "expense", "income", "transaction",
  "के", "की", "का", "को", "पर", "पे", "में", "से", "और", "मैं", "मैंने",
  "मेरा", "मेरी", "मेरे", "खर्च", "किया", "किए", "कर", "रुपये", "रुपए",
  "रुपया", "आज", "कल", "हुआ", "हुए", "बिता", "था", "थे", "भी",
]);

/** Regex used to remove the amount (and its multiplier) from a phrase. */
const AMOUNT_STRIP = new RegExp(
  String.raw`(?:₹\s*)?\d+(?:\.\d+)?\s*(?:thousand|hazaar|hajar|हज़ार|हजार|lakh|lac|लाख|crore|करोड़|k(?![a-zA-Z]))?`,
  "gi",
);

function cleanDescription(segment: string, fallback: string): string {
  const tokens = normalize(segment)
    .replace(AMOUNT_STRIP, " ")
    .split(/[\s,.;:!?"'()\[\]]+/)
    .filter(Boolean)
    .map((token) => token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter((token) => token.length > 0 && !STOP_TOKENS.has(token.toLowerCase()));

  const text = tokens.join(" ").trim();
  if (text.length < 2) return fallback;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function splitSegments(text: string): string[] {
  return normalize(text)
    .split(SEGMENT_SPLIT)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
}

/* ------------------------------------------------------------------ *
 * Intent classification
 * ------------------------------------------------------------------ */

type Intent = AssistantResponse["intent"];

function classifyIntent(text: string): Intent {
  const source = normalize(text).toLowerCase();
  const hasCommand = COMMAND_HINTS.test(source);
  const hasExpense = EXPENSE_HINTS.test(source);
  const hasQuestion = QUESTION_HINTS.test(source);
  const hasGreeting = GREETING_HINTS.test(source);
  const hasAmount = extractAmounts(text).length > 0;
  const hasCategory = detectCategory(text) !== null;

  if (hasCommand) return "expense_recording";
  // An explicit question ("kitna kharcha hua?", "how much did I spend?") is a
  // financial question even when it contains expense vocabulary.
  const isInterrogative =
    /kitna|kitne|kitni|how much|how many|what is|whats|what's|kya hai|kya hua|bata|batao|tell me|show me|dikha|kaise|kahan|बता|कितना|कितने|क्या|कैसे|कहाँ/.test(
      source,
    );
  if (isInterrogative) return "financial_question";
  if (hasQuestion && !hasAmount && !hasExpense) return "financial_question";
  if (hasExpense || (hasAmount && hasCategory)) return "expense_recording";
  if (hasGreeting) return "general_conversation";
  if (hasQuestion) return "financial_question";
  if (source.endsWith("?")) return "financial_question";
  if (hasAmount) return "expense_recording";
  return "unclear";
}

/* ------------------------------------------------------------------ *
 * Language templates
 * ------------------------------------------------------------------ */

type PhraseKey =
  | "extracted_one"
  | "extracted_many"
  | "need_amount"
  | "need_category"
  | "need_type"
  | "unclear"
  | "greeting"
  | "thanks"
  | "identity"
  | "help"
  | "month_spend"
  | "budget"
  | "category_focus"
  | "income"
  | "savings"
  | "trend"
  | "overview"
  | "empty_data"
  | "over_budget"
  | "saved_done";

function inr(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

const T: Record<PhraseKey, Record<Lang, string>> = {
  extracted_one: {
    en: "Got it — I found {amount} for {category}. Please review the details and confirm to save it.",
    hi: "समझ गया — {category} के लिए {amount} का खर्च मिला। कृपया जानकारी जाँच कर इसे सेव करने की पुष्टि करें।",
    hinglish: "Samajh gaya — {category} ke liye {amount} ka kharcha mila. Details check karke confirm kar dijiye.",
  },
  extracted_many: {
    en: "I found {count} transactions in that. Review each one and confirm to save them.",
    hi: "इसमें मुझे {count} लेन-देन मिले। कृपया हर एक जाँच कर सेव की पुष्टि करें।",
    hinglish: "Isme mujhe {count} transactions mile. Har ek check karke confirm kar dijiye.",
  },
  need_amount: {
    en: "Sure — how much was the {category} expense?",
    hi: "ठीक है — {category} का खर्च कितना हुआ?",
    hinglish: "Theek hai — {category} ka kharcha kitne ka hua?",
  },
  need_category: {
    en: "I have the amount as {amount}. Which category should I put it under?",
    hi: "राशि {amount} है। इसे किस श्रेणी में डालूँ?",
    hinglish: "Amount {amount} mila. Ise kis category mein daalun?",
  },
  need_type: {
    en: "Was this money spent or received?",
    hi: "यह पैसा खर्च हुआ या आया?",
    hinglish: "Ye paisa kharcha hua ya aaya?",
  },
  unclear: {
    en: "I'm not sure I caught that. You can record an expense like \"spent 250 on lunch\" or ask \"how much did I spend this month?\"",
    hi: "मुझे समझ नहीं आया। आप कह सकते हैं \"250 रुपये खाने पर खर्च किए\" या पूछ सकते हैं \"इस महीने कितना खर्च हुआ?\"",
    hinglish: "Samajh nahi aaya. Aap keh sakte hain \"250 rupaye lunch pe kharch kiye\" ya pooch sakte hain \"is mahine kitna kharcha hua?\"",
  },
  greeting: {
    en: "Hello {name}! I'm PaisaBol — tell me what you spent or ask me about your money. Speak or type, both work.",
    hi: "नमस्ते {name}! मैं PaisaBol हूँ — अपने खर्च बताइए या पैसों के बारे में पूछिए। बोलिए या टाइप कीजिए।",
    hinglish: "Hello {name}! Main PaisaBol hoon — apne kharche bataiye ya paise ke baare mein poochhiye. Boliye ya type kijiye.",
  },
  thanks: {
    en: "Anytime! I'm here whenever you want to log an expense or check your budget.",
    hi: "कभी भी! जब चाहें खर्च दर्ज करें या बजट देखें।",
    hinglish: "Kabhi bhi! Jab chaha expense log kijiye ya budget check kijiye.",
  },
  identity: {
    en: "I'm PaisaBol, a voice-first finance assistant. I record your expenses, track budgets and explain your spending patterns.",
    hi: "मैं PaisaBol हूँ, एक वॉइस-आधारित वित्त सहायक। मैं खर्च दर्ज करता हूँ, बजट ट्रैक करता हूँ और खर्चों का विश्लेषण बताता हूँ।",
    hinglish: "Main PaisaBol hoon, voice-first finance assistant. Expense record karta hoon, budget track karta hoon aur spending samjhata hoon.",
  },
  help: {
    en: "Try: \"spent 500 on groceries\", \"auto 60 and chai 30\", \"how much did I spend this month?\" or \"how much budget is left?\"",
    hi: "आज़माएँ: \"500 रुपये सब्जी पर खर्च किए\", \"ऑटो 60 और चाय 30\", \"इस महीने कितना खर्च हुआ?\" या \"बजट में कितना बचा है?\"",
    hinglish: "Try kijiye: \"500 rupaye sabzi pe kharch kiye\", \"auto 60 aur chai 30\", \"is mahine kitna kharcha hua?\" ya \"budget mein kitna bacha?\"",
  },
  month_spend: {
    en: "This month you have spent {amount} across {count} transactions. {top}",
    hi: "इस महीने आपने {count} लेन-देन में {amount} खर्च किए। {top}",
    hinglish: "Is mahine aapne {count} transactions mein {amount} kharch kiye. {top}",
  },
  budget: {
    en: "Your monthly budget is {budget}. You have used {amount}, so {remaining} is left ({percent}% used).",
    hi: "आपका मासिक बजट {budget} है। आपने {amount} खर्च किए हैं, {remaining} बचा है ({percent}% उपयोग)।",
    hinglish: "Aapka monthly budget {budget} hai. {amount} kharch ho gaya, {remaining} bacha hai ({percent}% used).",
  },
  over_budget: {
    en: "Heads up — you are {amount} over your {budget} monthly budget.",
    hi: "ध्यान दें — आप {budget} के बजट से {amount} आगे निकल गए हैं।",
    hinglish: "Dhyan dijiye — aap {budget} budget se {amount} over ho gaye hain.",
  },
  category_focus: {
    en: "On {category} you have spent {amount} this month across {count} payments — {percent} of your total spending.",
    hi: "{category} पर इस महीने {count} भुगतान में {amount} खर्च हुए — कुल खर्च का {percent}।",
    hinglish: "{category} pe is mahine {count} payments mein {amount} kharch hua — total ka {percent}.",
  },
  income: {
    en: "You have received {amount} this month. Your expenses are {expense}, so net savings are {savings}.",
    hi: "इस महीने आपकी आय {amount} है। खर्च {expense} है, इसलिए शुद्ध बचत {savings} है।",
    hinglish: "Is mahine aapki income {amount} hai. Kharcha {expense}, toh net savings {savings}.",
  },
  savings: {
    en: "Your savings this month are {savings} — income {income} minus expenses {expense}.",
    hi: "इस महीने की बचत {savings} है — आय {income} और खर्च {expense}।",
    hinglish: "Is mahine ki savings {savings} hain — income {income} minus kharcha {expense}.",
  },
  trend: {
    en: "Over the last few months your expenses have been {trend}. Last month was {last}, this month so far is {current}.",
    hi: "पिछले कुछ महीनों में आपका खर्च {trend} रहा है। पिछले महीने {last} और इस महीने अब तक {current}।",
    hinglish: "Pichhle kuch mahino mein kharcha {trend} raha hai. Last month {last} aur is month ab tak {current}.",
  },
  overview: {
    en: "Here's your money snapshot: expenses {expense}, income {income}, budget left {remaining}. {top}",
    hi: "आपकी वित्तीय स्थिति: खर्च {expense}, आय {income}, बजट में बचा {remaining}। {top}",
    hinglish: "Aapka money snapshot: kharcha {expense}, income {income}, budget bacha {remaining}. {top}",
  },
  empty_data: {
    en: "I don't have any transactions for that period yet. Record one and I'll analyse it right away.",
    hi: "उस अवधि के लिए अभी कोई लेन-देन नहीं है। एक दर्ज कीजिए, मैं तुरंत विश्लेषण करूँगा।",
    hinglish: "Us period ka koi transaction nahi hai. Ek record kijiye, main turant analyse kar dunga.",
  },
  saved_done: {
    en: "Saved! Your transaction is now in the ledger.",
    hi: "सेव हो गया! लेन-देन अब रजिस्टर में है।",
    hinglish: "Save ho gaya! Transaction ab ledger mein hai.",
  },
};

function phrase(key: PhraseKey, lang: Lang, vars: Record<string, string> = {}): string {
  const template = T[key][lang] ?? T[key].en;
  return template.replace(/\{(\w+)\}/g, (_m, name: string) => vars[name] ?? "");
}

function topCategoryPhrase(breakdown: Array<{ category: string; amount: number; percentage?: number }>, lang: Lang): string {
  if (!breakdown.length) return "";
  const top = breakdown[0];
  const pct = top.percentage ? ` (${top.percentage.toFixed(0)}%)` : "";
  if (lang === "hi") return `सबसे बड़ा खर्च ${top.category} पर ${inr(top.amount)}${pct} है।`;
  if (lang === "hinglish")
    return `Sabse bada kharcha ${top.category} pe ${inr(top.amount)}${pct} hai.`;
  return `Biggest spend is ${top.category} at ${inr(top.amount)}${pct}.`;
}

/* ------------------------------------------------------------------ *
 * Draft extraction
 * ------------------------------------------------------------------ */

function buildDrafts(text: string, ctx: MockEngineContext): {
  drafts: ExtractedTransaction[];
  missing: "amount" | "category" | "type" | null;
  primary: Partial<ExtractedTransaction>;
} {
  const segments = splitSegments(text);
  const drafts: ExtractedTransaction[] = [];
  let lastAmount: number | null = null;

  for (const segment of segments) {
    const amounts = extractAmounts(segment);
    const category = detectCategory(segment);
    const type: ExtractedTransaction["type"] = INCOME_HINTS.test(normalize(segment))
      ? "income"
      : "expense";
    const amount = amounts.length ? amounts[0].value : lastAmount;
    if (amounts.length) lastAmount = amounts[0].value;

    if (amount === null && category === null) continue;
    if (amount === null) {
      return {
        drafts: [],
        missing: "amount",
        primary: { category: category ?? "Others", type, description: cleanDescription(segment, category ?? "Expense") },
      };
    }
    if (!category) {
      return {
        drafts: [],
        missing: "category",
        primary: { amount, type, description: cleanDescription(segment, "Expense") },
      };
    }
    if (amounts.length === 0) {
      return { drafts: [], missing: "amount", primary: { category, type } };
    }

    drafts.push({
      amount,
      category,
      description: cleanDescription(segment, category),
      type,
      date: new Date().toISOString().slice(0, 10),
      confidence: amounts.length && category ? 0.92 : 0.6,
    });
  }

  if (!drafts.length) {
    const amounts = extractAmounts(text);
    const category = detectCategory(text);
    const type = INCOME_HINTS.test(normalize(text)) ? "income" : "expense";
    const amount = amounts[0]?.value;
    if (amount === undefined) {
      return {
        drafts: [],
        missing: "amount",
        primary: { category: category ?? undefined, type },
      };
    }
    if (!category) return { drafts: [], missing: "category", primary: { amount, type } };
    drafts.push({
      amount,
      category,
      description: cleanDescription(text, category),
      type,
      date: new Date().toISOString().slice(0, 10),
      confidence: 0.85,
    });
  }

  void ctx;
  return { drafts, missing: null, primary: drafts[0] ?? {} };
}

/* ------------------------------------------------------------------ *
 * Financial answers
 * ------------------------------------------------------------------ */

function breakdownForMonth(ctx: MockEngineContext, key: string) {
  const monthTxns = ctx.transactions.filter((t) => monthKey(t.date) === key);
  const expense = monthTxns.filter((t) => t.type === "expense");
  const income = monthTxns.filter((t) => t.type === "income");
  const totals = expense.reduce((sum, t) => sum + t.amount, 0);
  const totalIncome = income.reduce((sum, t) => sum + t.amount, 0);
  const map = new Map<string, { amount: number; count: number }>();
  for (const t of expense) {
    const entry = map.get(t.category) ?? { amount: 0, count: 0 };
    entry.amount += t.amount;
    entry.count += 1;
    map.set(t.category, entry);
  }
  const breakdown = [...map.entries()]
    .map(([category, v]) => ({
      category,
      amount: v.amount,
      count: v.count,
      percentage: totals ? (v.amount / totals) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
  return { monthTxns, expense, income, totals, totalIncome, breakdown };
}

function financialAnswer(question: string, ctx: MockEngineContext, lang: Lang) {
  const now = new Date();
  const key = monthKey(now);
  const { expense, income, totals, totalIncome, breakdown } = breakdownForMonth(ctx, key);
  const remaining = ctx.monthlyBudget - totals;
  const usedPercent = ctx.monthlyBudget > 0 ? (totals / ctx.monthlyBudget) * 100 : 0;
  const q = normalize(question).toLowerCase();

  const financial = {
    period: now.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
    total_expense: totals,
    total_income: totalIncome,
    monthly_budget: ctx.monthlyBudget,
    remaining_budget: remaining,
    budget_used_percent: usedPercent,
    transaction_count: expense.length,
    category_breakdown: breakdown,
    insights: computeSummary(ctx.transactions, ctx.monthlyBudget).insights.map((i) => i.text),
  } satisfies FinancialData;

  const matchesCategory =
    breakdown.find((b) => q.includes(b.category.toLowerCase())) ??
    (detectCategory(question) ? breakdown.find((b) => b.category === detectCategory(question)) : undefined);

  let response: string;

  if (/budget|bacha|baki|remaining|बजट|बचा|बाकी/.test(q)) {
    const vars = {
      budget: inr(ctx.monthlyBudget),
      amount: inr(totals),
      remaining: inr(remaining),
      percent: usedPercent.toFixed(0),
    };
    response =
      remaining < 0
        ? phrase("over_budget", lang, { amount: inr(Math.abs(remaining)), budget: inr(ctx.monthlyBudget) })
        : phrase("budget", lang, vars);
    response += ` ${topCategoryPhrase(breakdown, lang)}`.trimEnd();
  } else if (matchesCategory) {
    response = phrase("category_focus", lang, {
      category: matchesCategory.category,
      amount: inr(matchesCategory.amount),
      count: String(matchesCategory.count),
      percent: `${(matchesCategory.percentage ?? 0).toFixed(0)}%`,
    });
  } else if (/income|kamai|salary|kamaya|आय|कमाई|तनख्वाह/.test(q)) {
    response = phrase("income", lang, {
      amount: inr(totalIncome),
      expense: inr(totals),
      savings: inr(totalIncome - totals),
    });
  } else if (/bachat|saving|save|बचत|बचाए/.test(q)) {
    response = phrase("savings", lang, {
      savings: inr(totalIncome - totals),
      income: inr(totalIncome),
      expense: inr(totals),
    });
  } else if (/trend|compare|pattern|last month|pichhle|पिछले|growth/.test(q)) {
    const trend = computeSummary(ctx.transactions, ctx.monthlyBudget).monthly_trend;
    const currentMonth = trend[trend.length - 1];
    const lastMonth = trend[trend.length - 2];
    const direction =
      lastMonth && currentMonth
        ? currentMonth.expense > lastMonth.expense
          ? lang === "hi"
            ? "बढ़ा है"
            : "going up"
          : lang === "hi"
            ? "घटा है"
            : "coming down"
        : "—";
    response = phrase("trend", lang, {
      trend: direction,
      last: inr(lastMonth?.expense ?? 0),
      current: inr(currentMonth?.expense ?? 0),
    });
  } else if (!expense.length && !income.length) {
    response = phrase("empty_data", lang);
  } else {
    response = phrase("month_spend", lang, {
      amount: inr(totals),
      count: String(expense.length),
      top: topCategoryPhrase(breakdown, lang),
    });
    if (ctx.monthlyBudget > 0) {
      response +=
        lang === "hi"
          ? ` बजट में ${inr(remaining)} बचा है।`
          : lang === "hinglish"
            ? ` Budget mein ${inr(remaining)} bacha hai.`
            : ` You have ${inr(remaining)} left in your budget.`;
    }
  }

  financial.total_expense = totals;
  financial.total_income = totalIncome;
  financial.remaining_budget = remaining;
  financial.monthly_budget = ctx.monthlyBudget;
  financial.budget_used_percent = usedPercent;
  void income;

  return { response, financial };
}

/* ------------------------------------------------------------------ *
 * Public entry points (mirror process_user_voice)
 * ------------------------------------------------------------------ */

function withAudio(response: string, language: Lang): { audio_url: string; audio_mime: string } {
  const { url } = synthesizeSpeech(response, language);
  return { audio_url: url, audio_mime: "audio/wav" };
}

export function mockProcessText(
  text: string,
  language: Lang,
  ctx: MockEngineContext,
  pendingDraft?: Partial<ExtractedTransaction> | null,
): AssistantResponse {
  const clean = normalize(text);
  const base: AssistantResponse = {
    success: true,
    intent: "unclear",
    transcription: clean,
    response: "",
    language,
    transactions: [],
    financial_data: null,
    clarification: null,
    message_id: `mock-${Date.now()}`,
    latency_ms: 420 + Math.round(Math.random() * 380),
  };

  // Continuation of a clarification exchange: the user supplied the missing field.
  if (pendingDraft && Object.keys(pendingDraft).length > 0) {
    const amounts = extractAmounts(clean);
    const category = detectCategory(clean);
    const draft: ExtractedTransaction = {
      amount: amounts[0]?.value ?? pendingDraft.amount ?? 0,
      category: category ?? pendingDraft.category ?? "Others",
      description: pendingDraft.description ?? cleanDescription(clean, category ?? "Expense"),
      type: pendingDraft.type ?? "expense",
      date: new Date().toISOString().slice(0, 10),
      confidence: 0.88,
    };
    if (!draft.amount) {
      const reply = phrase("need_amount", language, { category: draft.category ?? "this" });
      return {
        ...base,
        intent: "expense_recording",
        response: reply,
        clarification: { required: true, question: reply, missing_fields: ["amount"], draft },
        transactions: [],
        ...withAudio(reply, language),
      };
    }
    if (!draft.category || draft.category === "Others") {
      const reply = phrase("need_category", language, { amount: inr(draft.amount) });
      return {
        ...base,
        intent: "expense_recording",
        response: reply,
        clarification: { required: true, question: reply, missing_fields: ["category"], draft },
        transactions: [],
        ...withAudio(reply, language),
      };
    }
    const reply = phrase("extracted_one", language, {
      amount: inr(draft.amount),
      category: draft.category,
    });
    return {
      ...base,
      intent: "expense_recording",
      response: reply,
      transactions: [draft],
      clarification: null,
      ...withAudio(reply, language),
    };
  }

  const intent = classifyIntent(clean);

  if (intent === "expense_recording") {
    const { drafts, missing, primary } = buildDrafts(clean, ctx);
    if (missing === "amount") {
      const reply = phrase("need_amount", language, {
        category: primary.category ?? "this",
      });
      return {
        ...base,
        intent: "expense_recording",
        response: reply,
        clarification: {
          required: true,
          question: reply,
          missing_fields: ["amount"],
          draft: { ...primary, amount: undefined },
        },
        ...withAudio(reply, language),
      };
    }
    if (missing === "category") {
      const reply = phrase("need_category", language, {
        amount: inr(primary.amount ?? 0),
      });
      return {
        ...base,
        intent: "expense_recording",
        response: reply,
        clarification: {
          required: true,
          question: reply,
          missing_fields: ["category"],
          draft: { ...primary, category: undefined },
        },
        ...withAudio(reply, language),
      };
    }
    const reply =
      drafts.length > 1
        ? phrase("extracted_many", language, { count: String(drafts.length) })
        : phrase("extracted_one", language, {
            amount: inr(drafts[0]?.amount ?? 0),
            category: drafts[0]?.category ?? "Others",
          });
    return {
      ...base,
      intent: "expense_recording",
      response: reply,
      transactions: drafts,
      ...withAudio(reply, language),
    };
  }

  if (intent === "financial_question") {
    const { response, financial } = financialAnswer(clean, ctx, language);
    return {
      ...base,
      intent: "financial_question",
      response,
      financial_data: financial,
      ...withAudio(response, language),
    };
  }

  if (intent === "general_conversation") {
    const q = clean.toLowerCase();
    const reply = /thank|shukriya|dhanyavad|धन्यवाद|शुक्रिया/.test(q)
      ? phrase("thanks", language)
      : /who are you|kaun ho|what can you do|help|madad|कौन हो|मदद/.test(q)
        ? phrase("identity", language, { name: ctx.userName })
        : phrase("greeting", language, { name: ctx.userName });
    return {
      ...base,
      intent: "general_conversation",
      response: reply,
      ...withAudio(reply, language),
    };
  }

  const reply = phrase("unclear", language);
  return {
    ...base,
    intent: "unclear",
    response: reply,
    clarification: {
      required: true,
      question: reply,
      missing_fields: ["intent"],
    },
    ...withAudio(reply, language),
  };
}

export function mockProcessAudio(
  audio: { mime?: string; size: number; duration?: number },
  localTranscript: string | undefined,
  language: Lang,
  ctx: MockEngineContext,
  pendingDraft?: Partial<ExtractedTransaction> | null,
): AssistantResponse {
  void audio;
  if (localTranscript && localTranscript.trim().length > 1) {
    return mockProcessText(localTranscript, language, ctx, pendingDraft);
  }
  const reply =
    language === "hi"
      ? "डेमो मोड में ऑडियो ट्रांसक्रिप्शन उपलब्ध नहीं है — ब्राउज़र ट्रांसक्रिप्शन सपोर्ट नहीं मिला। कृपया अपना संदेश टाइप करें या लाइव बैकएंड जोड़ें।"
      : "Demo mode can't transcribe raw audio without the AI engine backend, and this browser has no local speech recognition. Please type your message, or connect the backend to use Sarvam Saaras v4.";
  return {
    success: true,
    intent: "unclear",
    transcription: "",
    response: reply,
    language,
    transactions: [],
    financial_data: null,
    clarification: { required: false },
    ...withAudio(reply, language),
    message_id: `mock-audio-${Date.now()}`,
    latency_ms: 500,
  };
}

export const MOCK_SUGGESTIONS: Record<Lang, string[]> = {
  en: [
    "I spent 500 rupees on groceries",
    "Auto 60 and chai 30",
    "How much did I spend this month?",
    "How much budget is left?",
    "What did I spend on food?",
    "How are my savings looking?",
  ],
  hi: [
    "मैंने सब्जी पर 500 रुपये खर्च किए",
    "ऑटो 60 और चाय 30",
    "इस महीने कितना खर्च हुआ?",
    "बजट में कितना बचा है?",
    "खाने पर कितना खर्च किया?",
    "मेरी बचत कैसी है?",
  ],
  hinglish: [
    "500 rupaye sabzi pe kharch kiye",
    "Auto 60 aur chai 30",
    "Is mahine kitna kharcha hua?",
    "Budget mein kitna bacha hai?",
    "Khane pe kitna kharch kiya?",
    "Meri bachat kaisi hai?",
  ],
};
