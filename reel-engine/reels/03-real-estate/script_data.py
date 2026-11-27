# Reel 03: Real estate. Amit's 1 AM lead, qualified, visited, booked.
# Token = (caption_roman, spoken_devanagari[, marker]). "sN" markers start scene N.
SENTENCES = [
    # 1 hook
    [("Agar", "अगर", "s1"), ("aap", "आप"), ("real", "रियल", "m_real"), ("estate", "एस्टेट"), ("mein", "में"),
     ("ho,", "हो,"), ("toh", "तो"), ("ads", "ऐड्स", "m_ads"), ("pe", "पे"), ("leads", "लीड्स"), ("toh", "तो"),
     ("aati", "आती"), ("hain,", "हैं,"), ("par", "पर"), ("aadhi", "आधी", "m_aadhi"), ("leads", "लीड्स"),
     ("phone", "फ़ोन"), ("hi", "ही"), ("nahi", "नहीं", "m_nahi"), ("uthati.", "उठातीं।")],
    # 2 why
    [("Kyunki", "क्योंकि", "s2"), ("aap", "आप"), ("der", "देर", "m_der"), ("se", "से"), ("call", "कॉल"),
     ("karte", "करते"), ("ho.", "हो।", "m_ho")],
    [("Dekho,", "देखो,", "m_dekho"), ("automation", "ऑटोमेशन"), ("kya", "क्या"), ("karta", "करता"),
     ("hai.", "है।")],
    # 3 1 AM lead
    [("Raat", "रात", "s3"), ("1", "एक"), ("baje,", "बजे,"), ("Amit", "अमित", "m_amit"), ("ne", "ने"),
     ("aapka", "आपका"), ("2BHK", "टू बीएचके", "m_2bhk"), ("ka", "का"), ("ad", "ऐड"), ("dekha,", "देखा,"),
     ("aur", "और"), ("form", "फ़ॉर्म", "m_form"), ("bhara.", "भरा।")],
    [("Usi", "उसी", "m_usi"), ("second", "सेकंड"), ("WhatsApp", "व्हाट्सऐप", "m_wa"), ("pe", "पे"),
     ("brochure,", "ब्रोशर,", "m_bro"), ("price", "प्राइस", "m_price"), ("list", "लिस्ट"), ("aur", "और"),
     ("location", "लोकेशन", "m_loc"), ("pahunch", "पहुँच"), ("gayi.", "गई।")],
    # 4 qualification
    [("Bot", "बॉट", "s4"), ("ne", "ने"), ("poocha:", "पूछा,", "m_poocha"), ("budget", "बजट", "m_budget"),
     ("kitna", "कितना"), ("hai,", "है,"), ("kab", "कब", "m_kab"), ("tak", "तक"), ("shift", "शिफ़्ट"),
     ("karna", "करना"), ("hai?", "है?")],
    [("Amit", "अमित", "m_amit2"), ("ne", "ने"), ("jawab", "जवाब", "m_jawab"), ("diya.", "दिया।")],
    # 5 hot lead, visit booked
    [("Lead", "लीड", "s5"), ("score:", "स्कोर,"), ("hot.", "हॉट।", "m_hot")],
    [("Aapko", "आपको", "m_aapko"), ("turant", "तुरंत"), ("alert", "अलर्ट", "m_alert"), ("mila,", "मिला,"),
     ("aur", "और"), ("Sunday", "संडे", "m_sunday"), ("11", "ग्यारह"), ("baje", "बजे"), ("site", "साइट", "m_site"),
     ("visit", "विज़िट"), ("book", "बुक", "m_book"), ("ho", "हो"), ("gayi.", "गई।")],
    # 6 reminder
    [("Visit", "विज़िट", "s6"), ("se", "से"), ("ek", "एक"), ("din", "दिन"), ("pehle", "पहले"),
     ("reminder", "रिमाइंडर", "m_rem"), ("aur", "और"), ("location,", "लोकेशन,", "m_loc2"), ("toh", "तो"),
     ("Amit", "अमित"), ("time", "टाइम"), ("pe", "पे"), ("pahuncha.", "पहुँचा।", "m_pahuncha")],
    # 7 follow-up -> booking
    [("Visit", "विज़िट", "s7"), ("ke", "के"), ("baad", "बाद"), ("follow-up", "फ़ॉलो अप", "m_follow"),
     ("messages:", "मैसेजेस,"), ("floor", "फ़्लोर", "m_floor"), ("plan,", "प्लान,"), ("loan", "लोन", "m_loan"),
     ("options,", "ऑप्शंस,"), ("aur", "और"), ("offer.", "ऑफ़र।", "m_offer")],
    [("Do", "दो", "m_2hafte"), ("hafte", "हफ़्ते"), ("mein", "में"), ("booking", "बुकिंग", "m_booking"),
     ("ho", "हो"), ("gayi.", "गई।")],
    # 8 growth
    [("Kyunki", "क्योंकि", "s8"), ("real", "रियल"), ("estate", "एस्टेट"), ("mein", "में"), ("deal", "डील", "m_deal"),
     ("wahi", "वही"), ("karta", "करता"), ("hai,", "है,"), ("jo", "जो"), ("sabse", "सबसे", "m_sabse"),
     ("pehle", "पहले"), ("reply", "रिप्लाई", "m_reply"), ("karta", "करता"), ("hai.", "है।")],
    # 9 CTA
    [("Aapke", "आपके", "s9"), ("real", "रियल"), ("estate", "एस्टेट"), ("business", "बिज़नेस"), ("ke", "के"),
     ("liye", "लिए"), ("bhi", "भी"), ("chahiye?", "चाहिए?", "m_chahiye")],
    [("Comment", "कमेंट", "m_comment"), ("karo", "करो"), ("\"AUTOMATE\",", "ऑटोमेट,", "m_automate"),
     ("saari", "सारी"), ("details", "डिटेल्स", "m_details"), ("DM", "डीएम"), ("mein.", "में।", "m_end")],
]
