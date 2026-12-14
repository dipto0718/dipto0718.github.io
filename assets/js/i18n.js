/*!
 * Village of Code · language switch (English · Benglish · Hinglish)
 * © 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT
 * Benglish = Bengali written in English letters, Hinglish = Hindi written in English letters.
 */
export const LANGS = { en: "English", bn: "Benglish", hi: "Hinglish" };

// page text: key → { bn, hi }. English always comes from the HTML itself.
const T = {
  "reveal.tap1": { bn: "Tap koro, egiye cholo ›", hi: "Tap karo, aage chalo ›" },
  "reveal.tap2": { bn: "Tap koro, grame dhoko ›", hi: "Tap karo, gaon mein aao ›" },
  "guide.scroll": { bn: "Scroll koro, gram ghuro", hi: "Scroll karo, gaon ghumo" },
  "intro.hint": { bn: "Agun-e tap koro, bhetore esho 🔥", hi: "Flame pe tap karo, andar aao 🔥" },
  "hero.eyebrow": { bn: "Nomoskar 🙏 amar gram-e swagatam", hi: "Namaste 🙏 mere gaon mein swagat hai" },
  "hero.lead": {
    bn: "Gram theke asha ekta developer chele. <b>Python amar bhalobasha.</b> Ami emon automation banai je choto dokan, clinic ba school-o boro brand-er moto kaaj kore.",
    hi: "Gaon se aaya ek developer ladka. <b>Python mera pyaar hai.</b> Main aise automations banata hoon jisse chhoti dukaan, clinic ya school bhi bade brand ki tarah kaam kare.",
  },
  "hero.cta1": { bn: "Gram ghora shuru koro ↓", hi: "Gaon ka tour shuru karo ↓" },
  "hero.cta2": { bn: "Fosol dekho 🌾", hi: "Fasal dekho 🌾" },
  "tag.ghar": { bn: "Stop 1 · <b>Ghar</b> (amar bari)", hi: "Stop 1 · <b>Ghar</b> (mera ghar)" },
  "tag.pond": { bn: "Stop 2 · <b>Pukur</b> (Python-er pukur)", hi: "Stop 2 · <b>Pukur</b> (Python ka talaab)" },
  "tag.khet": { bn: "Stop 3 · <b>Khet</b> (maath)", hi: "Stop 3 · <b>Khet</b> (khet)" },
  "tag.pathsala": { bn: "Stop 4 · <b>Pathsala</b> (gramer school)", hi: "Stop 4 · <b>Pathsala</b> (gaon ka school)" },
  "tag.rasta": { bn: "Stop 5 · <b>Rasta</b> (ekhon obdhi pothchola)", hi: "Stop 5 · <b>Rasta</b> (ab tak ka safar)" },
  "tag.haat": { bn: "Stop 6 · <b>Haat</b> (gramer bajar)", hi: "Stop 6 · <b>Haat</b> (gaon ka bazaar)" },
  "tag.dak": { bn: "Stop 7 · <b>Dak ghar</b> (post office)", hi: "Stop 7 · <b>Dak ghar</b> (post office)" },
  "ghar.h": { bn: "Gram theke, <span class=\"py\">Python</span>-er shathe ❤️", hi: "Gaon se, <span class=\"py\">Python</span> ke saath ❤️" },
  "ghar.q": { bn: "Amar mul gun", hi: "Meri khaas qualities" },
  "pond.h": { bn: "Amar khomota, pahara dey <span class=\"py\">Pip</span>", hi: "Meri capabilities, pehredaar hai <span class=\"py\">Pip</span>" },
  "pond.sub": {
    bn: "Skill mane ami tomar jonno ki korte pari. Pip egulo dhaar diye rakhe. (Pip-ke tap koro, oor onek mot ache.)",
    hi: "Skills matlab main aapke liye kya kar sakta hoon. Pip inhe tez rakhta hai. (Pip pe tap karo, uski bahut raay hai.)",
  },
  "khet.h": {
    bn: "Onyo khet-e dhaan ar shorshe hoy. <span class=\"nowrap\">Amar khet-e hoy project.</span>",
    hi: "Doosre kheton mein dhaan aur sarson ugte hain. <span class=\"nowrap\">Mere khet mein project ugte hain.</span>",
  },
  "khet.sub": {
    bn: "Je kono fosol-e tap koro, dekho ki kaaj kore. Beshirbhag-e <b>live bot</b> ache, kotha bolte paro.",
    hi: "Kisi bhi fasal pe tap karo aur dekho woh kya karti hai. Zyadatar mein <b>live bot</b> hai, baat kar sakte ho.",
  },
  "khet.choose": { bn: "Kon fosol-ta tomar, bujhte parcho na? Pip-ke bolo tumi ki byabsha koro:", hi: "Samajh nahi aa raha kaunsi fasal aapki hai? Pip ko batao aap kya chalate ho:" },
  "rasta.h": { bn: "Amar gramer rastar protiti milestone", hi: "Mere gaon ki sadak ka har milestone" },
  "haat.h": { bn: "Amar banano website", hi: "Maine banayi websites" },
  "haat.sub": { bn: "Protiti dokan ekta live site. Notun banale notun dokan khole.", hi: "Har stall ek live site hai. Jaise jaise banata hoon, nayi stalls khulti hain." },
  "dak.post": { bn: "✉️ Post box-e tap koro, amake chithi lekho", hi: "✉️ Post box pe tap karo, mujhe chitthi likho" },
  "dak.h": { bn: "Tomar byabshar jonno eta chao?", hi: "Apne business ke liye yeh chahiye?" },
  "dak.p": {
    bn: "Clinic, gym, restaurant, salon, coaching ba real-estate office: bolo customer kothay hariye jacche, ami tar jonno ekta automation folabo.",
    hi: "Clinic, gym, restaurant, salon, coaching ya real-estate office: batao customers kahan chhoot rahe hain, main uske liye ek automation uga dunga.",
  },
};

// Pip's lines at each 3D stop (English lives in village3d.js)
// Pip's answer when a visitor picks their business in the khet
export const PICK = {
  en: (p) => `${p.title}. ${p.short} It's glowing in the field now, tap it to see how it works${p.flow ? " and chat with the live bot" : ""}!`,
  bn: (p) => `${p.title}. Tomar jonno eta-i! Maath-e jwalchhe, tap kore dekho kivabe kaaj kore${p.flow ? ", live bot-er shathe kotha-o bolo" : ""}!`,
  hi: (p) => `${p.title}. Aapke liye yahi hai! Khet mein chamak rahi hai, tap karke dekho kaise kaam karti hai${p.flow ? ", live bot se baat bhi karo" : ""}!`,
};

export const PIP = {
  bn: {
    intro: "Nomoskar! 🙏 Ami Pip, Diptanil-er Python. Mahadev-er golay jemon Basuki, oor golay temni ami. Aaj ami tomar guide, oor gram ghurabo. Tap koro, amar pichhe esho!",
    gate: "Esho, eta gramer gate! 🚪 Ami gola theke neme agei chole eshechi. Scroll koro, prothom stop oor ghar. Amar pichhe esho!",
    ghar: "Eta oor ghar. Deyal gulo oor porashona, ek ek ta int: Moregram High School, Rampurhat High School, tarpor B.Tech CSE, CGPA 8.73. Signboard gulo? Oi to o: leader, bipode thanda matha, ar khub porishromi. 💪",
    pond: "Amar pukur! 🪷 Ekhane ami oor khomota pahara di. Shobar age Python, shob shomoy. 🐍",
    khet: "Onyo khet-e dhaan hoy, oor khet-e project! Kon-ta tomar jonno? Card-e bolo tumi ki byabsha koro, ami thik fosol-ta dekhiye debo. 🌾",
    pathsala: "Mastermosai er Pathsala. Akash Master poran, Priti ma'am niyom dekhen. Shh, aste hato!",
    rasta: "Ekhon obdhi pothchola. Protiti milestone pathor oor journey-r ek ek ta dhaap.",
    haat: "Gramer haat! Protiti dokan ekta asol byabshar jonno banano website.",
    dak: "Shesh stop, dak ghar. 📮 Tomar byabshar jonno erokom kichu chai? Oke ekta chithi pathao!",
  },
  hi: {
    intro: "Namaste! 🙏 Main Pip hoon, Diptanil ka Python. Jaise Mahadev ke gale mein Vasuki, waise iske gale mein main. Aaj main aapka guide hoon, iska gaon ghumaunga. Tap karo, mere peeche aao!",
    gate: "Aao, yeh gaon ka gate hai! 🚪 Main gale se utar ke pehle hi aa gaya. Scroll karo, pehla stop iska ghar. Mere peeche aao!",
    ghar: "Yeh uska ghar hai. Deewarein uski padhai hain, eent dar eent: Moregram High School, Rampurhat High School, phir B.Tech CSE, CGPA 8.73. Signboards? Wahi hai woh: leader, mushkil mein shaant dimaag, aur bahut mehnati. 💪",
    pond: "Mera talaab! 🪷 Yahan main uski capabilities ki pehredaari karta hoon. Sabse pehle Python, hamesha. 🐍",
    khet: "Doosre kheton mein dhaan, iske khet mein project! Aapke liye kaunsa? Card mein batao aap kya chalate ho, main sahi fasal dikha dunga. 🌾",
    pathsala: "Mastermosai er Pathsala. Akash Master padhate hain, Priti ma'am rules sambhalti hain. Shh, dheere chalo!",
    rasta: "Ab tak ka safar. Har milestone patthar uske journey ka ek kadam hai.",
    haat: "Gaon ka haat! Har stall ek asli business ke liye bani website hai.",
    dak: "Aakhri stop, dak ghar. 📮 Apne business ke liye aisa kuch chahiye? Use ek chitthi bhejo!",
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
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    if (!orig.has(el)) orig.set(el, el.innerHTML);
    const tr = T[el.dataset.i18n];
    el.innerHTML = lang === "en" || !tr || !tr[lang] ? orig.get(el) : tr[lang];
  });
  return lang;
}
