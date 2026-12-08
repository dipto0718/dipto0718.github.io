/*!
 * Village of Code · language switch (English · Benglish · Hinglish)
 * © 2026 Diptanil Chakraborty · Aflame-d-Blue · MIT
 * Benglish = Bengali written in English letters, Hinglish = Hindi written in English letters.
 */
export const LANGS = { en: "English", bn: "Benglish", hi: "Hinglish" };

// page text: key → { bn, hi }. English always comes from the HTML itself.
const T = {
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
  "rasta.h": { bn: "Amar gramer rastar protiti milestone", hi: "Mere gaon ki sadak ka har milestone" },
  "haat.h": { bn: "Amar banano website", hi: "Maine banayi websites" },
  "haat.sub": { bn: "Protiti dokan ekta live site. Notun banale notun dokan khole.", hi: "Har stall ek live site hai. Jaise jaise banata hoon, nayi stalls khulti hain." },
  "dak.h": { bn: "Tomar byabshar jonno eta chao?", hi: "Apne business ke liye yeh chahiye?" },
  "dak.p": {
    bn: "Clinic, gym, restaurant, salon, coaching ba real-estate office: bolo customer kothay hariye jacche, ami tar jonno ekta automation folabo.",
    hi: "Clinic, gym, restaurant, salon, coaching ya real-estate office: batao customers kahan chhoot rahe hain, main uske liye ek automation uga dunga.",
  },
};

// Pip's lines at each 3D stop (English lives in village3d.js)
export const PIP = {
  bn: {
    gate: "Nomoskar! 🙏 Ami Pip, Diptanil-er Python. Bari-te atithi esheche, tai aaj ami tomar guide. Scroll koro, amar pichhe esho!",
    ghar: "Eta oor ghar. Deyal gulo oor porashona, ek ek ta int: Moregram High School, Rampurhat High School, tarpor B.Tech CSE, CGPA 8.73…",
    pond: "Amar pukur! 🪷 Ekhane ami oor khomota pahara di. Shobar age Python, shob shomoy. 🐍",
    khet: "Onyo khet-e dhaan hoy. Oor khet-e hoy project! Ei page-e je kono fosol-e tap koro, onek gulote live bot ache.",
    pathsala: "Mastermosai er Pathsala. Akash Master poran, Priti ma'am niyom dekhen. Shh, aste hato!",
    rasta: "Ekhon obdhi pothchola. Protiti milestone pathor oor journey-r ek ek ta dhaap.",
    haat: "Gramer haat! Protiti dokan ekta asol byabshar jonno banano website.",
    dak: "Shesh stop, dak ghar. 📮 Tomar byabshar jonno erokom kichu chai? Oke ekta chithi pathao!",
  },
  hi: {
    gate: "Namaste! 🙏 Main Pip hoon, Diptanil ka Python. Ghar pe mehmaan aaye hain, toh aaj main aapka guide hoon. Scroll karo, mere peeche aao!",
    ghar: "Yeh uska ghar hai. Deewarein uski padhai hain, eent dar eent: Moregram High School, Rampurhat High School, phir B.Tech CSE, CGPA 8.73…",
    pond: "Mera talaab! 🪷 Yahan main uski capabilities ki pehredaari karta hoon. Sabse pehle Python, hamesha. 🐍",
    khet: "Doosre kheton mein dhaan ugta hai. Iske khet mein project ugte hain! Is page pe kisi bhi fasal pe tap karo, kai mein live bot hai.",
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
