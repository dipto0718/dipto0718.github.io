# Reel 02: Gym. Rohit's trial, the 5-day dropout, and the renewal.
# Token = (caption_roman, spoken_devanagari[, marker]). "sN" markers start scene N.
SENTENCES = [
    # 1 hook
    [("Agar", "अगर", "s1"), ("aapka", "आपका"), ("gym", "जिम", "m_gym"), ("hai,", "है,"), ("toh", "तो"),
     ("January", "जनवरी", "m_jan"), ("mein", "में"), ("sab", "सब"), ("join", "जॉइन"), ("karte", "करते"),
     ("hain,", "हैं,"), ("aur", "और"), ("March", "मार्च", "m_march"), ("tak", "तक"), ("aadhe", "आधे", "m_aadhe"),
     ("gayab.", "ग़ायब।")],
    # 2 the real problem
    [("Problem", "प्रॉब्लम", "s2"), ("members", "मेंबर्स"), ("ki", "की"), ("nahi,", "नहीं,"),
     ("follow-up", "फ़ॉलो अप", "m_follow"), ("ki", "की"), ("hai.", "है।", "m_hai1")],
    [("Dekho", "देखो", "m_dekho"), ("kaise.", "कैसे।")],
    # 3 ad + form
    [("Rohit", "रोहित", "s3"), ("ne", "ने"), ("Instagram", "इंस्टाग्राम", "m_insta"), ("pe", "पे"),
     ("aapka", "आपका"), ("ad", "ऐड"), ("dekha,", "देखा,"), ("aur", "और"), ("free", "फ़्री", "m_free"),
     ("trial", "ट्रायल"), ("ka", "का"), ("form", "फ़ॉर्म", "m_form"), ("bhara.", "भरा।")],
    # 4 instant WhatsApp, trial booked
    [("Do", "दो", "s4"), ("minute", "मिनट"), ("mein", "में"), ("WhatsApp", "व्हाट्सऐप", "m_wa"), ("aaya,", "आया,"),
     ("aur", "और"), ("kal", "कल", "m_kal"), ("shaam", "शाम"), ("7", "सात", "m_7"), ("baje", "बजे"), ("ka", "का"),
     ("trial", "ट्रायल"), ("book", "बुक", "m_book"), ("ho", "हो"), ("gaya.", "गया।")],
    # 5 joins
    [("Trial", "ट्रायल", "s5"), ("ke", "के"), ("baad", "बाद"), ("membership", "मेंबरशिप", "m_member"),
     ("ka", "का"), ("offer", "ऑफ़र"), ("aaya,", "आया,"), ("aur", "और"), ("Rohit", "रोहित"), ("ne", "ने"),
     ("UPI", "यूपीआई", "m_upi"), ("se", "से"), ("join", "जॉइन", "m_join"), ("kar", "कर"), ("liya.", "लिया।")],
    # 6 drops off, gets pulled back
    [("Phir", "फिर", "s6"), ("Rohit", "रोहित"), ("5", "पाँच", "m_5din"), ("din", "दिन"), ("gym", "जिम"),
     ("nahi", "नहीं", "m_nahi"), ("aaya.", "आया।")],
    [("System", "सिस्टम", "m_system"), ("ne", "ने"), ("trainer", "ट्रेनर"), ("ko", "को"),
     ("alert", "अलर्ट", "m_alert"), ("bheja,", "भेजा,"), ("aur", "और"), ("Rohit", "रोहित"), ("ko", "को"),
     ("message:", "मैसेज,", "m_msg"), ("\"Sab", "सब"), ("theek?", "ठीक?"), ("Kal", "कल"), ("milte", "मिलते"),
     ("hain!\"", "हैं!", "m_milte")],
    [("Rohit", "रोहित", "m_rohit3"), ("wapas", "वापस", "m_wapas"), ("aaya.", "आया।")],
    # 7 renewal
    [("Membership", "मेंबरशिप", "s7"), ("khatam", "ख़त्म"), ("hone", "होने"), ("se", "से"), ("7", "सात", "m_7din"),
     ("din", "दिन"), ("pehle", "पहले"), ("renewal", "रिन्यूअल", "m_renewal"), ("reminder,", "रिमाइंडर,"),
     ("aur", "और"), ("Rohit", "रोहित"), ("ne", "ने"), ("renew", "रिन्यू", "m_renew"), ("kar", "कर"),
     ("diya.", "दिया।")],
    # 8 growth
    [("Kyunki", "क्योंकि", "s8"), ("gym", "जिम"), ("ka", "का"), ("growth", "ग्रोथ"), ("naye", "नए", "m_naye"),
     ("members", "मेंबर्स"), ("se", "से"), ("nahi,", "नहीं,"), ("purane", "पुराने", "m_purane"),
     ("members", "मेंबर्स"), ("ko", "को"), ("rok", "रोक"), ("ke", "के"), ("rakhne", "रखने"), ("se", "से"),
     ("hota", "होता"), ("hai.", "है।")],
    # 9 CTA
    [("Aapke", "आपके", "s9"), ("gym", "जिम"), ("ke", "के"), ("liye", "लिए"), ("bhi", "भी"),
     ("chahiye?", "चाहिए?", "m_chahiye")],
    [("Comment", "कमेंट", "m_comment"), ("karo", "करो"), ("\"AUTOMATE\",", "ऑटोमेट,", "m_automate"),
     ("saari", "सारी"), ("details", "डिटेल्स", "m_details"), ("DM", "डीएम"), ("mein.", "में।", "m_end")],
]
