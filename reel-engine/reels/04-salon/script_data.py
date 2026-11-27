# Reel 04: Salon / bridal. Priya's 10 PM bridal enquiry -> booked -> a customer for the whole year.
# Token = (caption_roman, spoken_devanagari[, marker]). "sN" markers start scene N.
SENTENCES = [
    # 1 hook
    [("Agar", "अगर", "s1"), ("aapka", "आपका"), ("salon", "सैलून", "m_salon"), ("hai,", "है,"), ("toh", "तो"),
     ("wedding", "वेडिंग", "m_wedding"), ("season", "सीज़न"), ("mein", "में"), ("DMs", "डीएम्स", "m_dms"),
     ("ki", "की"), ("baarish", "बारिश"), ("hoti", "होती"), ("hai,", "है,"), ("par", "पर"),
     ("aadhe", "आधे", "m_aadhe"), ("log", "लोग"), ("sirf", "सिर्फ़"), ("price", "प्राइस", "m_price"),
     ("poochke", "पूछके"), ("gayab.", "ग़ायब।")],
    # 2 the real problem
    [("Problem", "प्रॉब्लम", "s2"), ("price", "प्राइस"), ("nahi,", "नहीं,"), ("reply", "रिप्लाई", "m_reply"),
     ("ki", "की"), ("speed", "स्पीड", "m_speed"), ("hai.", "है।")],
    [("Dekho", "देखो", "m_dekho"), ("kaise.", "कैसे।")],
    # 3 10 PM enquiry
    [("Raat", "रात", "s3"), ("10", "दस"), ("baje,", "बजे,"), ("Priya", "प्रिया", "m_priya"), ("ne", "ने"),
     ("aapke", "आपके"), ("Instagram", "इंस्टाग्राम", "m_insta"), ("pe", "पे"), ("DM", "डीएम"),
     ("kiya:", "किया,", "m_dm"), ("\"Bridal", "ब्राइडल", "m_bridal"), ("package", "पैकेज"), ("kitne", "कितने"),
     ("ka", "का"), ("hai?\"", "है?")],
    [("Do", "दो", "m_2sec"), ("second", "सेकंड"), ("mein", "में"), ("reply", "रिप्लाई"), ("aaya,", "आया,"),
     ("teen", "तीन", "m_teen"), ("packages", "पैकेजेस"), ("ke", "के"), ("saath.", "साथ।")],
    # 4 date -> sessions -> advance
    [("Bot", "बॉट", "s4"), ("ne", "ने"), ("wedding", "वेडिंग"), ("date", "डेट", "m_date"), ("poochi,", "पूछी,"),
     ("trial", "ट्रायल", "m_trial"), ("aur", "और"), ("pre-bridal", "प्री ब्राइडल"), ("sessions", "सेशंस"),
     ("book", "बुक", "m_book"), ("kiye,", "किए,"), ("aur", "और"), ("UPI", "यूपीआई", "m_upi"), ("se", "से"),
     ("advance", "एडवांस"), ("aa", "आ"), ("gaya.", "गया।", "m_gaya")],
    # 5 reminders + checklist
    [("Har", "हर", "s5"), ("session", "सेशन"), ("se", "से"), ("ek", "एक"), ("din", "दिन"), ("pehle", "पहले"),
     ("reminder.", "रिमाइंडर।", "m_rem")],
    [("Shaadi", "शादी", "m_shaadi"), ("se", "से"), ("ek", "एक"), ("din", "दिन"), ("pehle,", "पहले,"),
     ("poori", "पूरी"), ("checklist.", "चेकलिस्ट।", "m_check")],
    # 6 after the wedding
    [("Shaadi", "शादी", "s6"), ("ke", "के"), ("baad,", "बाद,"), ("thank", "थैंक", "m_thank"), ("you", "यू"),
     ("message", "मैसेज"), ("aur", "और"), ("review", "रिव्यू", "m_review"), ("link.", "लिंक।")],
    [("Priya", "प्रिया"), ("ne", "ने"), ("5", "पाँच", "m_paanch"), ("star", "स्टार"), ("diye,", "दिए,"),
     ("photos", "फ़ोटोज़", "m_photos"), ("ke", "के"), ("saath.", "साथ।")],
    # 7 every month
    [("Aur", "और", "s7"), ("har", "हर"), ("mahine,", "महीने,", "m_mahine"), ("hair", "हेयर", "m_hair"),
     ("spa", "स्पा"), ("aur", "और"), ("facial", "फ़ेशियल", "m_facial"), ("ka", "का"), ("reminder.", "रिमाइंडर।")],
    # 8 growth
    [("Ek", "एक", "s8"), ("bride,", "ब्राइड,"), ("saal", "साल", "m_saal"), ("bhar", "भर"), ("ki", "की"),
     ("customer.", "कस्टमर।", "m_cust")],
    # 9 CTA
    [("Aapke", "आपके", "s9"), ("salon", "सैलून"), ("ke", "के"), ("liye", "लिए"), ("bhi", "भी"),
     ("chahiye?", "चाहिए?", "m_chahiye")],
    [("Comment", "कमेंट", "m_comment"), ("karo", "करो"), ("\"AUTOMATE\",", "ऑटोमेट,", "m_automate"),
     ("saari", "सारी"), ("details", "डिटेल्स", "m_details"), ("DM", "डीएम"), ("mein.", "में।", "m_end")],
]
