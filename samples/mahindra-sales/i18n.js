// Every visible word in English and Bengali. Keys match data-i18n / data-i18n-ph in index.html.
export const STR = {
  en: {
    title: "Anirban Sarkar · SUV Sales Consultant · Raghunathganj, Murshidabad (sample)",
    name: "ANIRBAN SARKAR", short: "Anirban", menu: "MENU", close: "CLOSE", chapters: "CHAPTERS", langBtn: "বাংলা", langLabel: "বাংলায় পড়ুন",
    heroEye: "SUV SALES CONSULTANT · S.N. MOTORS, UMARPUR",
    heroH: "Your next SUV,<br /><em>driven to your door.</em>",
    heroLead: "I'm Anirban. I help families and first-time buyers across Murshidabad pick the right SUV, get the best on-road deal and drive home stress-free.",
    fact1: "🚙 Selling Mahindra SUVs since 2021", fact2: "📍 Umarpur, near Satsang Mandir", fact3: "🏠 From Raghunathganj",
    bookBtn: "Book a test drive →", bookBtnShort: "Book a test drive", findBtn: "Find my SUV", scroll: "SCROLL",
    lineEye: "02 · THE LINEUP", lineH: "Pick a key.",
    lineFine: "Names for reference only. Ask me for current variants, colours and on-road price in Murshidabad.",
    findEye: "03 · SUV FINDER", findH: "Three taps. One answer.",
    q1: "Who rides with you?", q1a: "Just me / us two", q1b: "Family of 4–5", q1c: "6–7 people",
    q2: "Where do you drive most?", q2a: "Town traffic", q2b: "Highways", q2c: "Village roads & off-road",
    q3: "What runs your SUV?", q3a: "Petrol / Diesel", q3b: "Electric",
    whyEye: "04 · WHY BUY FROM ME", whyH: "The boring parts, handled.",
    p1h: "🏷️ Clear on-road price", p1: "Ex-showroom, insurance, RTO and accessories on one sheet.",
    p2h: "🔁 Exchange your old car", p2: "Free valuation at your home, best exchange offer I can get.",
    p3h: "🏦 Easy loan", p3: "Tie-ups with banks; I fill the forms with you.",
    p4h: "🚚 Doorstep test drive", p4: "Pick a slot; the car comes to your para.",
    p5h: "🔑 Delivery day", p5: "Ribbon, photos and a full walkthrough of every feature.",
    p6h: "📞 After sale", p6: "Service reminders and one number to call: mine.",
    keysEye: "05 · DELIVERY DIARY", keysH: "Delivery done.",
    keysLead: "Four real handovers from my Facebook page. Tap a photo and watch the moment again.",
    keysFine: "Scenes are redrawn as cartoons, so customers keep their privacy. The real photos are on Facebook.",
    seePost: "See the real post ↗", replay: "🎉 Play it again", stamp: "DELIVERED",
    driveEye: "06 · BOOK A TEST DRIVE", driveH: "Book your <em>test drive.</em>",
    f1: "01 Your name", f1ph: "Who's driving?", f2: "02 Area", f2ph: "Where should the car come?",
    f3: "03 The SUV", f4: "04 Pick a day", f5: "05 Pick a time", send: "Send on WhatsApp →",
    sendFine: "Opens WhatsApp with your request filled in. Nothing is stored on this site.",
    nameNeeded: "Your name, please 🙂",
    wrapH: "Drive safe.<br /><em>Drive home happy.</em>",
    disclaimer: "Sample website concept by <a href=\"https://dipto0718.github.io\" target=\"_blank\" rel=\"noopener\">Aflame-d-Blue</a>. Not an official Mahindra website. Mahindra and the model names belong to their owners. Work details and deliveries come from Anirban's public Facebook posts.",
    waEye: "WHATSAPP PREVIEW", waP: "On the real site this opens WhatsApp to Anirban's number with:", ok: "OK",
    match: "YOUR MATCH", noEv7: "No 7-seat electric in this list yet, so here's the roomiest EV.",
    alsoLook: (n, t) => `Also worth a look: <b>${n}</b>, ${t.toLowerCase()}.`, tryBtn: (n) => `Test drive the ${n} →`,
    seats: (s) => (s === 7 ? "up to 7 seats" : "5 seats"), suv: "SUV", electric: "ELECTRIC",
    days: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"], months: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
    times: ["10:00 AM", "12:00 PM", "3:00 PM", "5:00 PM", "7:00 PM"], locale: "en-IN",
    wa: (o) => `Namaste Anirban! I'm ${o.name}${o.area ? " from " + o.area : ""}.\nI'd like a test drive of the ${o.model}${o.day ? " on " + o.day : ""}${o.time ? " at " + o.time : ""}.`,
  },
  bn: {
    title: "অনির্বাণ সরকার · এসইউভি সেলস কনসালট্যান্ট · রঘুনাথগঞ্জ, মুর্শিদাবাদ (নমুনা)",
    name: "অনির্বাণ সরকার", short: "অনির্বাণ", menu: "মেনু", close: "বন্ধ", chapters: "অধ্যায়", langBtn: "English", langLabel: "Read in English",
    heroEye: "এসইউভি সেলস কনসালট্যান্ট · এস.এন. মোটরস, উমরপুর",
    heroH: "আপনার পরের এসইউভি,<br /><em>পৌঁছে যাবে আপনার দোরগোড়ায়।</em>",
    heroLead: "আমি অনির্বাণ। মুর্শিদাবাদ জুড়ে পরিবার আর প্রথমবার গাড়ি কিনছেন এমন মানুষদের সঠিক এসইউভি বাছতে, সেরা অন-রোড দাম পেতে আর নিশ্চিন্তে গাড়ি বাড়ি নিয়ে যেতে সাহায্য করি।",
    fact1: "🚙 ২০২১ থেকে মাহিন্দ্রা এসইউভি বিক্রি করছি", fact2: "📍 উমরপুর, সৎসঙ্গ মন্দিরের কাছে", fact3: "🏠 বাড়ি রঘুনাথগঞ্জ",
    bookBtn: "টেস্ট ড্রাইভ বুক করুন →", bookBtnShort: "টেস্ট ড্রাইভ বুক করুন", findBtn: "আমার এসইউভি খুঁজুন", scroll: "স্ক্রোল করুন",
    lineEye: "০২ · গাড়ির সারি", lineH: "একটা চাবি বেছে নিন।",
    lineFine: "নামগুলো শুধু রেফারেন্সের জন্য। এখনকার ভ্যারিয়েন্ট, রং আর মুর্শিদাবাদে অন-রোড দাম জানতে আমাকে জিজ্ঞেস করুন।",
    findEye: "০৩ · এসইউভি ফাইন্ডার", findH: "তিনটে ট্যাপ। একটাই উত্তর।",
    q1: "আপনার সাথে কারা যাবেন?", q1a: "শুধু আমি / আমরা দুজন", q1b: "৪–৫ জনের পরিবার", q1c: "৬–৭ জন",
    q2: "বেশি কোথায় চালান?", q2a: "শহরের ভিড়ে", q2b: "হাইওয়েতে", q2c: "গ্রামের রাস্তা আর কাঁচা পথে",
    q3: "কোন জ্বালানিতে চলবে?", q3a: "পেট্রোল / ডিজেল", q3b: "ইলেকট্রিক",
    whyEye: "০৪ · কেন আমার কাছ থেকে কিনবেন", whyH: "ঝামেলার কাজগুলো আমার।",
    p1h: "🏷️ স্পষ্ট অন-রোড দাম", p1: "এক্স-শোরুম, ইনস্যুরেন্স, আরটিও আর অ্যাক্সেসরিজ, সব এক পাতায়।",
    p2h: "🔁 পুরনো গাড়ি এক্সচেঞ্জ", p2: "বাড়িতে এসে বিনামূল্যে দাম যাচাই, যতটা সম্ভব ভালো এক্সচেঞ্জ অফার।",
    p3h: "🏦 সহজ লোন", p3: "ব্যাংকের সাথে যোগাযোগ আছে; ফর্ম আপনার সাথে বসে আমিই ভরে দিই।",
    p4h: "🚚 বাড়ির দরজায় টেস্ট ড্রাইভ", p4: "সময় বেছে নিন; গাড়ি পৌঁছে যাবে আপনার পাড়ায়।",
    p5h: "🔑 ডেলিভারির দিন", p5: "ফিতে, ছবি আর গাড়ির প্রতিটা ফিচার হাতে-কলমে বুঝিয়ে দেওয়া।",
    p6h: "📞 কেনার পরেও", p6: "সার্ভিসের রিমাইন্ডার আর ফোন করার একটাই নম্বর: আমার।",
    keysEye: "০৫ · ডেলিভারি ডায়েরি", keysH: "ডেলিভারি হয়ে গেছে।",
    keysLead: "আমার ফেসবুক থেকে চারটে আসল ডেলিভারি। ছবিতে ট্যাপ করুন, মুহূর্তটা আবার দেখুন।",
    keysFine: "দৃশ্যগুলো কার্টুনে আঁকা, যাতে গ্রাহকদের গোপনীয়তা থাকে। আসল ছবি ফেসবুকে আছে।",
    seePost: "আসল পোস্ট দেখুন ↗", replay: "🎉 আবার চালান", stamp: "ডেলিভার্ড",
    driveEye: "০৬ · টেস্ট ড্রাইভ বুকিং", driveH: "আপনার <em>টেস্ট ড্রাইভ</em> বুক করুন।",
    f1: "০১ আপনার নাম", f1ph: "কে চালাবেন?", f2: "০২ এলাকা", f2ph: "গাড়ি কোথায় পাঠাব?",
    f3: "০৩ গাড়ি", f4: "০৪ দিন বাছুন", f5: "০৫ সময় বাছুন", send: "হোয়াটসঅ্যাপে পাঠান →",
    sendFine: "আপনার অনুরোধ লেখা অবস্থায় হোয়াটসঅ্যাপ খুলবে। এই সাইটে কিছুই জমা থাকে না।",
    nameNeeded: "আপনার নামটা লিখুন 🙂",
    wrapH: "সাবধানে চালান।<br /><em>খুশি মনে বাড়ি ফিরুন।</em>",
    disclaimer: "<a href=\"https://dipto0718.github.io\" target=\"_blank\" rel=\"noopener\">Aflame-d-Blue</a>-এর তৈরি নমুনা ওয়েবসাইট। এটি মাহিন্দ্রার অফিসিয়াল ওয়েবসাইট নয়। মাহিন্দ্রা ও গাড়ির নামগুলো তাদের মালিকদের। কাজের তথ্য আর ডেলিভারিগুলো অনির্বাণের পাবলিক ফেসবুক পোস্ট থেকে নেওয়া।",
    waEye: "হোয়াটসঅ্যাপ প্রিভিউ", waP: "আসল সাইটে এটা সরাসরি অনির্বাণের হোয়াটসঅ্যাপে এই মেসেজ নিয়ে খুলবে:", ok: "ঠিক আছে",
    match: "আপনার জন্য সেরা", noEv7: "এই তালিকায় এখনো ৭ সিটের ইলেকট্রিক নেই, তাই সবচেয়ে বড় ইভি দিলাম।",
    alsoLook: (n, t) => `এটাও দেখতে পারেন: <b>${n}</b>, ${t}।`, tryBtn: (n) => `${n}-এর টেস্ট ড্রাইভ নিন →`,
    seats: (s) => (s === 7 ? "৭ সিট পর্যন্ত" : "৫ সিট"), suv: "এসইউভি", electric: "ইলেকট্রিক",
    days: ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"], months: ["জানু", "ফেব্রু", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টে", "অক্টো", "নভে", "ডিসে"],
    times: ["সকাল ১০টা", "দুপুর ১২টা", "বিকেল ৩টে", "বিকেল ৫টা", "সন্ধ্যা ৭টা"], locale: "bn-IN",
    wa: (o) => `নমস্কার অনির্বাণদা! আমি ${o.name}${o.area ? ", " + o.area + " থেকে" : ""}।\n${o.model}-এর টেস্ট ড্রাইভ চাই${o.day ? ", " + o.day : ""}${o.time ? ", " + o.time : ""}।`,
  },
};

// chapter title · place line · film caption
export const CHAPTERS = {
  en: [
    ["Ignition", "Dusk · NH12, Raghunathganj", "Every drive starts with one turn of the key."],
    ["The Lineup", "Night · the showroom row", "Seven keys on the board. One of them is yours."],
    ["SUV Finder", "Midnight · Bhagirathi bridge, Jangipur", "Tell me how you drive. I'll tell you what to drive."],
    ["Why Me", "Sunrise · the road to Farakka", "A good deal is quiet. No surprises after signing."],
    ["Delivery Diary", "Morning · delivery bay", "The best part of the job: handing over the keys."],
    ["Book a Drive", "Your para · your time", "That driver's seat is yours. Let's book it."],
    ["That's a Wrap", "Night · the open road", "See you on the road."],
  ],
  bn: [
    ["স্টার্ট", "গোধূলি · এনএইচ ১২, রঘুনাথগঞ্জ", "প্রতিটা যাত্রা শুরু হয় চাবির একটা মোচড়ে।"],
    ["গাড়ির সারি", "রাত · শোরুমের সারি", "বোর্ডে সাতটা চাবি। একটা আপনার।"],
    ["এসইউভি ফাইন্ডার", "মাঝরাত · ভাগীরথী সেতু, জঙ্গিপুর", "বলুন কেমন চালান। বলে দেব কোনটা চালাবেন।"],
    ["কেন আমি", "ভোর · ফরাক্কার পথে", "ভালো ডিল চুপচাপ হয়। সই করার পরে কোনো চমক নেই।"],
    ["ডেলিভারি ডায়েরি", "সকাল · ডেলিভারি বে", "এই কাজের সেরা মুহূর্ত: চাবি হাতে তুলে দেওয়া।"],
    ["টেস্ট ড্রাইভ", "আপনার পাড়া · আপনার সময়", "ড্রাইভারের সিটটা আপনার। চলুন বুক করি।"],
    ["শেষ দৃশ্য", "রাত · খোলা রাস্তা", "দেখা হবে রাস্তায়।"],
  ],
};

// tagline · why, per model id
export const MODEL_TEXT = {
  en: {
    "thar-roxx": ["Five-door off-roader", "Boxy legend with room for the whole family and real 4x4 grit."],
    "scorpio-n": ["Tall, tough 6–7 seater", "Commanding seat and space for 6–7 on long family trips."],
    xuv700: ["Feature-loaded family SUV", "Big screens, driver-assist tech and a calm highway ride, in 5 or 7 seats."],
    xuv3xo: ["Compact town SUV", "Easy to park, quick in traffic, comfortable for a small family."],
    "bolero-neo": ["No-nonsense workhorse", "Rugged, simple to own, seats seven on any road."],
    be6: ["Electric, sporty", "Futuristic electric SUV: silent, quick and cheap to run."],
    xev9e: ["Electric, premium", "Roomy electric SUV with a cabin full of screens for long, quiet drives."],
  },
  bn: {
    "thar-roxx": ["পাঁচ দরজার অফ-রোডার", "বক্সি লুকের কিংবদন্তি, এখন পুরো পরিবারের জায়গা আর আসল ৪x৪ ক্ষমতা নিয়ে।"],
    "scorpio-n": ["লম্বা, মজবুত ৬–৭ সিটার", "উঁচু আসন, লম্বা পারিবারিক সফরে ৬–৭ জনের জায়গা।"],
    xuv700: ["ফিচারে ভরা পারিবারিক এসইউভি", "বড় স্ক্রিন, ড্রাইভার-অ্যাসিস্ট প্রযুক্তি আর শান্ত হাইওয়ে রাইড, ৫ বা ৭ সিটে।"],
    xuv3xo: ["শহরের কমপ্যাক্ট এসইউভি", "পার্ক করা সহজ, ভিড়ে চটপটে, ছোট পরিবারের জন্য আরামদায়ক।"],
    "bolero-neo": ["ঝামেলাহীন কাজের সাথী", "মজবুত, রাখা সহজ, যে কোনো রাস্তায় সাতজন।"],
    be6: ["ইলেকট্রিক, স্পোর্টি", "ভবিষ্যতের ডিজাইনের ইলেকট্রিক এসইউভি: নিঃশব্দ, দ্রুত, চালানোর খরচ কম।"],
    xev9e: ["ইলেকট্রিক, প্রিমিয়াম", "লম্বা নিঃশব্দ সফরের জন্য স্ক্রিনে ভরা কেবিনের বড় ইলেকট্রিক এসইউভি।"],
  },
};

// delivery diary: date · car · one line about the day (facts from the public posts)
export const DELIVERY_TEXT = {
  en: {
    classic: ["Dec 2026", "Black · S11 · 7 seats", "Such a big key, it took two people to hold."],
    xuv3xo: ["Dec 2026", "White · AX5 diesel · 5 seats", "Balloons on the grille, a gift bag in hand."],
    thar: ["28 May 2025", "Black", "One giant key, four hands, one new Thar."],
    scorpio: ["22 Mar 2025", "White · Z6 diesel · 7 seats", "Pink and blue balloons, and a new family car."],
  },
  bn: {
    classic: ["ডিসে ২০২৬", "কালো · এস১১ · ৭ সিট", "এত বড় চাবি, ধরতে লাগল দুজন।"],
    xuv3xo: ["ডিসে ২০২৬", "সাদা · এএক্স৫ ডিজেল · ৫ সিট", "গ্রিলে বেলুন, হাতে উপহারের ব্যাগ।"],
    thar: ["২৮ মে ২০২৫", "কালো", "একটা বিরাট চাবি, চারটে হাত, একটা নতুন থার।"],
    scorpio: ["২২ মার্চ ২০২৫", "সাদা · জেড৬ ডিজেল · ৭ সিট", "গোলাপি আর নীল বেলুন, সাথে নতুন গাড়ি।"],
  },
};

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const num = (lang, n, pad = 0) => {
  const s = String(n).padStart(pad, "0");
  return lang === "bn" ? s.replace(/\d/g, (d) => BN_DIGITS[d]) : s;
};
