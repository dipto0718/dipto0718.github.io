/*!
 * Village of Code · language switch (English · বাংলা · Benglish · Hinglish)
 * © 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT
 * বাংলা = Bengali in Bengali script, Benglish = Bengali written in English letters, Hinglish = Hindi written in English letters.
 */
export const LANGS = { en: "English", bng: "বাংলা", bn: "Benglish", hi: "Hinglish" };

// page text: key → { bng, bn, hi } (a missing language falls back to English). English always comes from the HTML itself.
const T = {
  "reveal.tap1": { bng: "ট্যাপ করো, এগিয়ে চলো ›", bn: "Tap koro, egiye cholo ›", hi: "Tap karo, aage chalo ›" },
  "reveal.tap2": { bng: "ট্যাপ করো, গ্রামে ঢোকো ›", bn: "Tap koro, grame dhoko ›", hi: "Tap karo, gaon mein aao ›" },
  "guide.scroll": { bng: "স্ক্রল করো, গ্রাম ঘোরো", bn: "Scroll koro, gram ghuro", hi: "Scroll karo, gaon ghumo" },
  "intro.hint": { bng: "আগুনে ট্যাপ করো, ভেতরে এসো 🔥", bn: "Agun-e tap koro, bhetore esho 🔥", hi: "Flame pe tap karo, andar aao 🔥" },
  "hero.eyebrow": { bng: "নমস্কার 🙏 আমার গ্রামে স্বাগতম", bn: "Nomoskar 🙏 amar gram-e swagatam", hi: "Namaste 🙏 mere gaon mein swagat hai" },
  "hero.lead": { bng: "গ্রাম থেকে আসা এক ডেভেলপার ছেলে। <b>পাইথন আমার ভালোবাসা।</b> আমি এমন অটোমেশন বানাই যাতে ছোট দোকান, ক্লিনিক বা স্কুলও বড় ব্র্যান্ডের মতো কাজ করে।",
    bn: "Gram theke asha ekta developer chele. <b>Python amar bhalobasha.</b> Ami emon automation banai je choto dokan, clinic ba school-o boro brand-er moto kaaj kore.",
    hi: "Gaon se aaya ek developer ladka. <b>Python mera pyaar hai.</b> Main aise automations banata hoon jisse chhoti dukaan, clinic ya school bhi bade brand ki tarah kaam kare.",
  },
  "hero.cta1": { bng: "গ্রাম ঘোরা শুরু করো ↓", bn: "Gram ghora shuru koro ↓", hi: "Gaon ka tour shuru karo ↓" },
  "hero.cta2": { bng: "ফসল দেখো 🌾", bn: "Fosol dekho 🌾", hi: "Fasal dekho 🌾" },
  "tag.ghar": { bng: "স্টপ ১ · <b>ঘর</b> (আমার বাড়ি)", bn: "Stop 1 · <b>Ghar</b> (amar bari)", hi: "Stop 1 · <b>Ghar</b> (mera ghar)" },
  "tag.pond": { bng: "স্টপ ২ · <b>পুকুর</b> (পাইথনের পুকুর)", bn: "Stop 2 · <b>Pukur</b> (Python-er pukur)", hi: "Stop 2 · <b>Pukur</b> (Python ka talaab)" },
  "tag.khet": { bng: "স্টপ ৩ · <b>খেত</b> (মাঠ)", bn: "Stop 3 · <b>Khet</b> (maath)", hi: "Stop 3 · <b>Khet</b> (khet)" },
  "tag.pathsala": { bng: "স্টপ ৪ · <b>মাস্টারমশাইয়ের পাঠশালা</b> (গ্রামের স্কুল)", bn: "Stop 4 · <b>Mastermosai er Pathshala</b> (gramer school)", hi: "Stop 4 · <b>Mastermosai (School Master) er Pathshala</b> (gaon ka school)" },
  "pathsala.h": { bng: "মাস্টারমশাইয়ের পাঠশালা", bn: "Mastermosai er Pathshala <span class=\"bn\" lang=\"bn\">মাস্টারমশাইয়ের পাঠশালা</span>", hi: "Mastermosai (School Master) er Pathshala <span class=\"bn\" lang=\"bn\">মাস্টারমশাইয়ের পাঠশালা</span>" },
  "tag.rasta": { bng: "স্টপ ৫ · <b>রাস্তা</b> (এখন অবধি পথচলা)", bn: "Stop 5 · <b>Rasta</b> (ekhon obdhi pothchola)", hi: "Stop 5 · <b>Rasta</b> (ab tak ka safar)" },
  "tag.haat": { bng: "স্টপ ৬ · <b>হাট</b> (গ্রামের বাজার)", bn: "Stop 6 · <b>Haat</b> (gramer bajar)", hi: "Stop 6 · <b>Haat</b> (gaon ka bazaar)" },
  "tag.dak": { bng: "স্টপ ৭ · <b>ডাকঘর</b> (পোস্ট অফিস)", bn: "Stop 7 · <b>Dak ghar</b> (post office)", hi: "Stop 7 · <b>Dak ghar</b> (post office)" },
  "ghar.h": { bng: "গ্রাম থেকে, <span class=\"py\">পাইথন</span>-এর সাথে ❤️", bn: "Gram theke, <span class=\"py\">Python</span>-er shathe ❤️", hi: "Gaon se, <span class=\"py\">Python</span> ke saath ❤️" },
  "ghar.q": { bng: "আমার মূল গুণ", bn: "Amar mul gun", hi: "Meri khaas qualities" },
  "pond.h": { bng: "আমার ক্ষমতা, পাহারা দেয় <span class=\"py\">Pip</span>", bn: "Amar khomota, pahara dey <span class=\"py\">Pip</span>", hi: "Meri capabilities, pehredaar hai <span class=\"py\">Pip</span>" },
  "pond.sub": { bng: "স্কিল মানে আমি তোমার জন্য কী করতে পারি। Pip এগুলোকে ধারালো রাখে। (Pip-কে ট্যাপ করো, ওর অনেক মত আছে।)",
    bn: "Skill mane ami tomar jonno ki korte pari. Pip egulo dhaar diye rakhe. (Pip-ke tap koro, oor onek mot ache.)",
    hi: "Skills matlab main aapke liye kya kar sakta hoon. Pip inhe tez rakhta hai. (Pip pe tap karo, uski bahut raay hai.)",
  },
  "khet.h": { bng: "অন্য খেতে ধান আর সর্ষে হয়। <span class=\"nowrap\">আমার খেতে হয় প্রজেক্ট।</span>",
    bn: "Onyo khet-e dhaan ar shorshe hoy. <span class=\"nowrap\">Amar khet-e hoy project.</span>",
    hi: "Doosre kheton mein dhaan aur sarson ugte hain. <span class=\"nowrap\">Mere khet mein project ugte hain.</span>",
  },
  "khet.sub": { bng: "যেকোনো ফসলে ট্যাপ করো, দেখো কী কাজ করে। বেশিরভাগেই <b>লাইভ বট</b> আছে, কথা বলতে পারো।",
    bn: "Je kono fosol-e tap koro, dekho ki kaaj kore. Beshirbhag-e <b>live bot</b> ache, kotha bolte paro.",
    hi: "Kisi bhi fasal pe tap karo aur dekho woh kya karti hai. Zyadatar mein <b>live bot</b> hai, baat kar sakte ho.",
  },
  "khet.choose": { bng: "কোন ফসলটা তোমার, বুঝতে পারছ না? Pip-কে বলো তুমি কী ব্যবসা করো:", bn: "Kon fosol-ta tomar, bujhte parcho na? Pip-ke bolo tumi ki byabsha koro:", hi: "Samajh nahi aa raha kaunsi fasal aapki hai? Pip ko batao aap kya chalate ho:" },
  "mile.1": { bng: "<span class=\"km\">২০২৬</span><div><h3>Aflame-d-Blue · আমার স্টুডিও</h3><p>স্থানীয় ব্যবসার জন্য WhatsApp অটোমেশন, AI রিল আর ওয়েবসাইট। এই পাতার সবকিছুই।</p></div>" },
  "mile.2": { bng: "<span class=\"km\">এপ্রিল ২০২৫ – মার্চ ২০২৬</span><div><h3>ওয়েব ডেভেলপার ও ডিজিটাল মার্কেটিং ম্যানেজার</h3><p class=\"org\">SAS (OPC) Pvt. Ltd.</p><p>রেসপন্সিভ ব্যবসায়িক ওয়েবসাইট (HTML, CSS, JavaScript) বানিয়েছি ও দেখভাল করেছি, সোশ্যাল মিডিয়া ক্যাম্পেন চালিয়েছি, আর ক্লায়েন্টদের সঙ্গে মিলে সাইটের গতি বাড়িয়েছি।</p></div>" },
  "mile.3": { bng: "<span class=\"km\">মে–ডিসেম্বর ২০২৩</span><div><h3>ক্লায়েন্ট সার্ভিস ও BTL কোঅর্ডিনেটর</h3><p class=\"org\">Eden Media Pvt. Ltd. · ক্লায়েন্ট: <b class=\"hl\">Mahindra Group</b></p><p>পশ্চিমবঙ্গের ৩টি জোনে <b class=\"hl\">Mahindra Group</b>-এর ১০টিরও বেশি প্রোমোশনাল অ্যাক্টিভেশন সামলেছি, আর কাজ ও প্রজেক্ট ডেলিভারির জন্য স্বীকৃতি পেয়েছি।</p></div>" },
  "mile.4": { bng: "<span class=\"km\">যাদবপুর</span><div><h3>বিশেষ প্রশিক্ষণ · AI ও ডেটা সায়েন্স</h3><p class=\"org\">যাদবপুর বিশ্ববিদ্যালয়</p><p>এখানে প্রজেক্ট হিসেবে <a href=\"#crop-interior\">AI Interior Designer</a> বানিয়েছি: একটা ছবি আর একটা লেখা দিয়ে ঘর নতুন করে সাজায়, Stable Diffusion XL আর Gradio দিয়ে।</p></div>" },
  "mile.5": { bng: "<span class=\"km\">২০২৩</span><div><h3>বি.টেক, কম্পিউটার সায়েন্স ও ইঞ্জিনিয়ারিং</h3><p class=\"org\">MAKAUT · CGPA ৮.৭৩</p><p>সঙ্গে Microsoft-এর ডেটা অ্যানালিসিস সার্টিফিকেশন।</p></div>" },
  "mile.6": { bng: "<span class=\"km\">দ্বাদশ</span><div><h3>উচ্চ মাধ্যমিক</h3><p class=\"org\">রামপুরহাট হাই স্কুল</p></div>" },
  "mile.7": { bng: "<span class=\"km\">দশম</span><div><h3>মাধ্যমিক</h3><p class=\"org\">মোরগ্রাম হাই স্কুল</p></div>" },
  "rasta.h": { bng: "আমার গ্রামের রাস্তার প্রতিটি মাইলফলক", bn: "Amar gramer rastar protiti milestone", hi: "Mere gaon ki sadak ka har milestone" },
  "haat.h": { bng: "আমার বানানো ওয়েবসাইট", bn: "Amar banano website", hi: "Maine banayi websites" },
  "haat.sub": { bng: "প্রতিটি দোকান একটি লাইভ সাইট। নতুন বানালে নতুন দোকান খোলে।", bn: "Protiti dokan ekta live site. Notun banale notun dokan khole.", hi: "Har stall ek live site hai. Jaise jaise banata hoon, nayi stalls khulti hain." },
  "dak.post": { bng: "✉️ পোস্ট বক্সে ট্যাপ করো, আমাকে চিঠি লেখো", bn: "✉️ Post box-e tap koro, amake chithi lekho", hi: "✉️ Post box pe tap karo, mujhe chitthi likho" },
  "dak.h": { bng: "তোমার ব্যবসার জন্য এটা চাও?", bn: "Tomar byabshar jonno eta chao?", hi: "Apne business ke liye yeh chahiye?" },
  "dak.p": { bng: "ক্লিনিক, জিম, রেস্তোরাঁ, সেলুন, কোচিং বা রিয়েল-এস্টেট অফিস: বলো কোথায় খদ্দের হারিয়ে যাচ্ছে, আমি তার জন্য একটা অটোমেশন ফলাব।",
    bn: "Clinic, gym, restaurant, salon, coaching ba real-estate office: bolo customer kothay hariye jacche, ami tar jonno ekta automation folabo.",
    hi: "Clinic, gym, restaurant, salon, coaching ya real-estate office: batao customers kahan chhoot rahe hain, main uske liye ek automation uga dunga.",
  },
  "hero.loc": { bng: "📍 মোরগ্রাম, মুর্শিদাবাদ, পশ্চিমবঙ্গ · English · বাংলা · हिन्दी", bn: "📍 Moregram, Murshidabad, West Bengal · English · বাংলা · हिन्दी", hi: "📍 Moregram, Murshidabad, West Bengal · English · বাংলা · हिन्दी", },
  "ghar.cap": { bng: "আমার ঘর পড়াশোনা দিয়ে গড়া, ইটের পর ইট।", },
  "ghar.p1": { bng: "আমি <b>দীপ্তনীল চক্রবর্তী</b>, গ্রামের ছেলে, কম্পিউটার সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং গ্র্যাজুয়েট (বি.টেক, ম্যাকাউট · সিজিপিএ ৮.৭৩), এখন কলকাতায় কাজ করি। আমার কাজ <b>পাইথন, ওয়েব ডেভেলপমেন্ট, AI/ML আর IT সাপোর্ট</b> জুড়ে, আর ক্লায়েন্টদের সাথে টেকনিক্যাল কোঅর্ডিনেশনও করেছি।", },
  "ghar.p2": { bng: "আমি যেখান থেকে এসেছি, সেখানে সেরা ব্যবসাগুলো ছোট: বড় রাস্তার ক্লিনিক, স্টেশনের পাশের বিরিয়ানির দোকান, বাজারের উপরের কোচিং সেন্টার। ওরা খুব খাটে, কিন্তু মিসড কল, দেরিতে উত্তর আর ভুলে যাওয়া ফলো-আপে খদ্দের হারায়। <b>তাই আমি এমন কোড লিখি যা ওদের হয়ে মনে রাখে।</b>", },
  "ghar.p3": { bng: "<b class=\"brand-inline\">Aflame<i>-d-</i>Blue</b> আমার স্টুডিও। নীল শিখা আগুনের সবচেয়ে গরম অংশ, আর আমার বানানো প্রতিটি বট, ওয়েবসাইট আর রিলে একটা ছোট্ট নীল শিখা থাকে।", },
  "ghar.facts": { bng: "<li><b>বি.টেক সিএসই</b><span>ম্যাকাউট · ২০২৩ · সিজিপিএ ৮.৭৩</span></li><li><b>স্কুল</b><span>দ্বাদশ · রামপুরহাট হাই স্কুল · দশম · মোরগ্রাম হাই স্কুল</span></li><li><b>যাদবপুর বিশ্ববিদ্যালয়</b><span>AI ও ডেটা সায়েন্সে বিশেষ প্রশিক্ষণ · প্রজেক্ট: AI ইন্টেরিয়র ডিজাইনার (Stable Diffusion XL)</span></li><li><b>সার্টিফায়েড</b><span>ডেটা অ্যানালিসিস (Microsoft)</span></li><li><b>২× পুরস্কার</b><span>সেরা বিরোধী দলনেতা, মক ইয়ুথ পার্লামেন্ট</span></li><li><b>ভাষা</b><span>ইংরেজি · বাংলা · হিন্দি</span></li>", },
  "ghar.quals": { bng: "<li><b>🧭 নেতা</b><span>২× সেরা বিরোধী দলনেতা, মক ইয়ুথ পার্লামেন্ট</span></li><li><b>🧯 বিপদে ঠান্ডা মাথা</b><span>পশ্চিমবঙ্গের ৩টি জোনে ১০+ লাইভ ব্র্যান্ড অ্যাক্টিভেশন চালিয়েছি</span></li><li><b>💪 পরিশ্রমী</b><span>গ্রামের স্কুল থেকে সিজিপিএ ৮.৭৩ নিয়ে বি.টেক সিএসই</span></li><li><b>🤝 ক্লায়েন্ট-বান্ধব</b><span>বহু বছরের ক্লায়েন্ট কোঅর্ডিনেশন আর মার্কেটিংয়ের কাজ</span></li><li><b>⚡ দ্রুত শিখি</b><span>যাদবপুর বিশ্ববিদ্যালয়ে AI ও ডেটা সায়েন্স প্রশিক্ষণ, একটা প্রজেক্ট শেষ করেছি</span></li><li><b>🎯 সমস্যার সমাধানকারী</b><span>ব্যবসা ঠিক যেখানে খদ্দের হারায়, সেখানেই অটোমেশন বানাই</span></li>", },
  "dak.svc": { bng: "<div class=\"svc\"><span aria-hidden=\"true\">💬</span><div><b>হোয়াটসঅ্যাপ বট</b><small>২ সেকেন্ডে উত্তর, বুকিং, রিমাইন্ডার, রিভিউ আর মালিকের জন্য রোজকার রিপোর্ট</small></div></div><div class=\"svc\"><span aria-hidden=\"true\">🌐</span><div><b>ওয়েবসাইট</b><small>দ্রুত, মোবাইল-ফার্স্ট ব্যবসার সাইট আর অনলাইন দোকান, হোয়াটসঅ্যাপ বোতাম সহ</small></div></div><div class=\"svc\"><span aria-hidden=\"true\">🎬</span><div><b>AI এক্সপ্লেনার রিল</b><small>তোমার ব্যবসার গল্প-রিল, ক্যাপশন আর হিন্দি ভয়েস সহ</small></div></div><div class=\"svc free\"><span aria-hidden=\"true\">🔍</span><div><b>ফ্রি মিসড-কাস্টমার অডিট</b><small>তোমার ব্যবসা কত তাড়াতাড়ি উত্তর দেয় পরীক্ষা করি, তারপর লাইভ ডেমো দেখাই। কোনো খরচ নেই।</small></div></div>", },
  "dak.small": { bng: "অথবা যেকোনো Aflame-d-Blue রিলে কমেন্ট করো <b>AUTOMATE</b>।", },
  "dak.addr": { bng: "<b>ডাকে চিঠি পাঠাও 📮</b>গ্রাম ও পোঃ মোরগ্রাম, জেলা মুর্শিদাবাদ, পশ্চিমবঙ্গ, ভারত · পিন ৭৪২২২৬", bn: "<b>Post-e chithi pathao 📮</b>Gram + Dak: Moregram, Jela Murshidabad, West Bengal, India · PIN 742226", hi: "<b>Dak se chitthi bhejo 📮</b>Gaon + P.O. Moregram, Zila Murshidabad, West Bengal, India · PIN 742226", },
  "foot.p": { bng: "হাতে আঁকা গ্রাম, হাতে লেখা কোড।<br>© <span id=\"yr\">2026</span> <b>দীপ্তনীল চক্রবর্তী</b> · <b class=\"brand-inline\">Aflame<i>-d-</i>Blue</b> · কোড MIT লাইসেন্সে", },
  "foot.up": { bng: "গেটে ফিরে চলো ↑", },
};

// Pip's lines at each 3D stop (English lives in village3d.js)
// Pip's answer when a visitor picks their business in the khet
export const PICK = {
  en: (p) => `${p.title}. ${p.short} It's glowing in the field now, tap it to see how it works${p.flow ? " and chat with the live bot" : ""}!`,
  bn: (p) => `${p.title}. Tomar jonno eta-i! Maath-e jwalchhe, tap kore dekho kivabe kaaj kore${p.flow ? ", live bot-er shathe kotha-o bolo" : ""}!`,
  bng: (p) => `${p.title}। তোমার জন্য এটাই! মাঠে জ্বলছে, ট্যাপ করে দেখো কীভাবে কাজ করে${p.flow ? ", লাইভ বটের সাথে কথাও বলো" : ""}!`,
  hi: (p) => `${p.title}. Aapke liye yahi hai! Khet mein chamak rahi hai, tap karke dekho kaise kaam karti hai${p.flow ? ", live bot se baat bhi karo" : ""}!`,
};

export const PIP = {
  bng: {
    intro: "নমস্কার! 🙏 আমি Pip, দীপ্তনীলের পাইথন। মহাদেবের গলায় যেমন বাসুকি, ওর গলায় তেমনি আমি। আজ আমি তোমার গাইড, ওর গ্রাম ঘোরাব। ট্যাপ করো, আমার পিছনে এসো!",
    gate: "এসো, এটা গ্রামের গেট! 🚪 আমি গলা থেকে নেমে আগেই চলে এসেছি। স্ক্রল করো, প্রথম স্টপ ওর ঘর। আমার পিছনে এসো!",
    ghar: "এটা ওর ঘর। গেটে দাঁড়িয়ে প্রীতি মা, এই বাড়ির “শৃঙ্খলার শিক্ষিকা”! 📏 নাও, ওর বাড়ির সাইকেলটা নাও 🚲, একসাথে গ্রাম ঘুরব! দেয়ালগুলো ওর পড়াশোনা, এক একটা ইট: মোরগ্রাম হাই স্কুল, রামপুরহাট হাই স্কুল, তারপর বি.টেক সিএসই, সিজিপিএ ৮.৭৩। 💪",
    pond: "এই পুকুর আমার ঘর! 🪷 এখানে আমি ওর ক্ষমতা পাহারা দিই। সবার আগে পাইথন, সবসময়। 🐍",
    khet: "অন্য খেতে ধান হয়, ওর খেতে প্রজেক্ট! কোনটা তোমার জন্য? কার্ডে বলো তুমি কী ব্যবসা করো, আমি ঠিক ফসলটা দেখিয়ে দেব। 🌾",
    pathsala: "মাস্টারমশাইয়ের পাঠশালা! গেটে বই হাতে দাঁড়িয়ে আকাশ মাস্টার। সামনে সাদা ইউনিফর্মে বাচ্চারা ছুটোছুটি করছে। শ্‌শ্‌, আস্তে সাইকেল চালাও!",
    rasta: "এখন অবধি পথচলা। প্রতিটি মাইলফলক পাথর ওর যাত্রার এক একটা ধাপ।",
    haat: "গ্রামের হাট! প্রতিটি দোকান একটা আসল ব্যবসার জন্য বানানো ওয়েবসাইট।",
    dak: "শেষ স্টপ, ডাকঘর। 📮 ঠিকানা: গ্রাম ও পোঃ মোরগ্রাম, মুর্শিদাবাদ, পিন ৭৪২২২৬। তোমার ব্যবসার জন্য এরকম কিছু চাই? পোস্ট বক্সে ট্যাপ করে ওকে চিঠি লেখো!",
  },
  bn: {
    intro: "Nomoskar! 🙏 Ami Pip, Diptanil-er Python. Mahadev-er golay jemon Basuki, oor golay temni ami. Aaj ami tomar guide, oor gram ghurabo. Tap koro, amar pichhe esho!",
    gate: "Esho, eta gramer gate! 🚪 Ami gola theke neme agei chole eshechi. Scroll koro, prothom stop oor ghar. Amar pichhe esho!",
    ghar: "Eta oor ghar. Gate-e dariye Priti Mom, ei barir “Teacher of Discipline”! 📏 Nao, oor barir cycle-ta nao 🚲, eksathe gram ghurbo! Deyal gulo oor porashona, ek ek ta int: Moregram High School, Rampurhat High School, tarpor B.Tech CSE, CGPA 8.73. 💪",
    pond: "Ei pukur amar ghor! 🪷 Ekhane ami oor khomota pahara di. Shobar age Python, shob shomoy. 🐍",
    khet: "Onyo khet-e dhaan hoy, oor khet-e project! Kon-ta tomar jonno? Card-e bolo tumi ki byabsha koro, ami thik fosol-ta dekhiye debo. 🌾",
    pathsala: "Mastermosai er Pathshala! Gate-e boi hate dariye Akash Master. Samne shada uniform pore bachchara chhutochhuti korchhe. Shh, aste cycle chalao!",
    rasta: "Ekhon obdhi pothchola. Protiti milestone pathor oor journey-r ek ek ta dhaap.",
    haat: "Gramer haat! Protiti dokan ekta asol byabshar jonno banano website.",
    dak: "Shesh stop, dak ghar. 📮 Thikana: Gram + Dak Moregram, Murshidabad, PIN 742226. Tomar byabshar jonno erokom kichu chai? Post box-e tap kore oke chithi lekho!",
  },
  hi: {
    intro: "Namaste! 🙏 Main Pip hoon, Diptanil ka Python. Jaise Mahadev ke gale mein Vasuki, waise iske gale mein main. Aaj main aapka guide hoon, iska gaon ghumaunga. Tap karo, mere peeche aao!",
    gate: "Aao, yeh gaon ka gate hai! 🚪 Main gale se utar ke pehle hi aa gaya. Scroll karo, pehla stop iska ghar. Mere peeche aao!",
    ghar: "Yeh uska ghar hai. Gate pe khadi hain Priti Mom, is ghar ki “Teacher of Discipline”! 📏 Lo, uske ghar ki cycle le lo 🚲, saath mein gaon ghumenge! Deewarein uski padhai hain, eent dar eent: Moregram High School, Rampurhat High School, phir B.Tech CSE, CGPA 8.73. 💪",
    pond: "Ye pukur mera ghar hai! 🪷 Yahan main uski capabilities ki pehredaari karta hoon. Sabse pehle Python, hamesha. 🐍",
    khet: "Doosre kheton mein dhaan, iske khet mein project! Aapke liye kaunsa? Card mein batao aap kya chalate ho, main sahi fasal dikha dunga. 🌾",
    pathsala: "Mastermosai (School Master) er Pathshala! Gate pe kitaab liye khade hain Akash Master. Saamne safed uniform mein bachche daud-bhaag kar rahe hain. Shh, dheere cycle chalao!",
    rasta: "Ab tak ka safar. Har milestone patthar uske journey ka ek kadam hai.",
    haat: "Gaon ka haat! Har stall ek asli business ke liye bani website hai.",
    dak: "Aakhri stop, dak ghar. 📮 Pata: Gaon + P.O. Moregram, Murshidabad, PIN 742226. Apne business ke liye aisa kuch chahiye? Post box pe tap karke use chitthi likho!",
  },
};

const orig = new Map();
export function getLang() {
  try { const l = localStorage.getItem("village-lang"); if (l && LANGS[l]) return l; } catch (e) { /* private mode */ }
  return "en";
}
export function applyLang(lang) {
  if (!LANGS[lang]) lang = "en";
  try { localStorage.setItem("village-lang", lang); } catch (e) { /* private mode */ }
  document.documentElement.dataset.lang = lang;
  document.documentElement.lang = lang === "bng" ? "bn" : "en";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    if (!orig.has(el)) orig.set(el, el.innerHTML);
    const tr = T[el.dataset.i18n];
    el.innerHTML = lang === "en" || !tr || !tr[lang] ? orig.get(el) : tr[lang];
  });
  return lang;
}
