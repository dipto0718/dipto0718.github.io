# Reel 01: Restaurant / cloud kitchen. Rahul's Friday-night biryani.
# Token = (caption_roman, spoken_devanagari[, marker]). "sN" markers start scene N.
SENTENCES = [
    # 1 hook
    [("Agar", "अगर", "s1"), ("aapka", "आपका"), ("restaurant", "रेस्टोरेंट", "m_rest"), ("hai,", "है,"),
     ("aur", "और"), ("saare", "सारे"), ("orders", "ऑर्डर्स"), ("food", "फ़ूड", "m_apps"), ("apps", "ऐप्स"),
     ("se", "से"), ("aate", "आते"), ("hain,", "हैं,"), ("toh", "तो"), ("har", "हर"), ("order", "ऑर्डर"),
     ("pe", "पे"), ("mota", "मोटा", "m_mota"), ("commission", "कमीशन"), ("jaata", "जाता"), ("hai.", "है।")],
    [("Aur", "और"), ("customer", "कस्टमर", "m_cust"), ("bhi", "भी"), ("aapka", "आपका"), ("nahi,", "नहीं,"),
     ("app", "ऐप", "m_appka"), ("ka", "का"), ("hota", "होता"), ("hai.", "है।")],
    # 2 promise
    [("Automation", "ऑटोमेशन", "s2"), ("se", "से"), ("apna", "अपना"), ("order,", "ऑर्डर,", "m_order"),
     ("apna", "अपना"), ("customer.", "कस्टमर।", "m_customer"), ("Dekho", "देखो", "m_dekho"), ("kaise.", "कैसे।")],
    # 3 Friday night
    [("Shukravar", "शुक्रवार", "s3"), ("raat", "रात"), ("9", "नौ"), ("baje,", "बजे,"), ("Rahul", "राहुल", "m_rahul"),
     ("ko", "को"), ("biryani", "बिरयानी", "m_biryani"), ("khaani", "खानी"), ("thi.", "थी।")],
    [("Usne", "उसने"), ("aapka", "आपका"), ("Instagram", "इंस्टाग्राम", "m_insta"), ("dekha,", "देखा,"),
     ("aur", "और"), ("seedha", "सीधा", "m_seedha"), ("WhatsApp", "व्हाट्सऐप", "m_wa"), ("kiya.", "किया।")],
    # 4 bot takes the order
    [("Bot", "बॉट", "s4"), ("ne", "ने"), ("turant", "तुरंत"), ("menu", "मेन्यू", "m_menu"), ("bheja.", "भेजा।")],
    [("Rahul", "राहुल"), ("ne", "ने"), ("do", "दो", "m_do"), ("chicken", "चिकन"), ("biryani", "बिरयानी"),
     ("select", "सेलेक्ट", "m_select"), ("ki,", "की,"), ("aur", "और"), ("UPI", "यूपीआई", "m_upi"), ("se", "से"),
     ("payment", "पेमेंट"), ("ho", "हो"), ("gaya.", "गया।", "m_paid")],
    # 5 live updates
    [("Order", "ऑर्डर", "s5"), ("seedha", "सीधा"), ("kitchen", "किचन", "m_kitchen"), ("mein,", "में,"),
     ("aur", "और"), ("Rahul", "राहुल"), ("ko", "को"), ("live", "लाइव", "m_live"), ("update:", "अपडेट,"),
     ("order", "ऑर्डर"), ("ready,", "रेडी,", "m_ready"), ("out", "आउट", "m_out"), ("for", "फ़ॉर"),
     ("delivery.", "डिलीवरी।")],
    [("Koi", "कोई", "m_koi"), ("phone", "फ़ोन"), ("call", "कॉल"), ("nahi.", "नहीं।")],
    # 6 review
    [("Khaane", "खाने", "s6"), ("ke", "के"), ("baad", "बाद"), ("ek", "एक"), ("message:", "मैसेज,", "m_msg"),
     ("\"Khaana", "खाना"), ("kaisa", "कैसा"), ("laga?\"", "लगा?", "m_laga")],
    [("Rahul", "राहुल"), ("ne", "ने"), ("5", "पाँच", "m_paanch"), ("star", "स्टार"), ("de", "दे"),
     ("diye.", "दिए।", "m_diye")],
    # 7 next Friday
    [("Agle", "अगले", "s7"), ("shukravar,", "शुक्रवार,"), ("automatic", "ऑटोमैटिक", "m_auto"),
     ("message:", "मैसेज,"), ("weekend", "वीकेंड", "m_weekend"), ("special,", "स्पेशल,"), ("biryani", "बिरयानी"),
     ("pe", "पे"), ("10%", "दस परसेंट", "m_off"), ("off.", "ऑफ़।")],
    [("Rahul", "राहुल", "m_rahul2"), ("ne", "ने"), ("phir", "फिर", "m_phir"), ("order", "ऑर्डर"),
     ("kiya.", "किया।")],
    # 8 growth
    [("Na", "न", "s8"), ("commission,", "कमीशन,"), ("na", "न"), ("bhool.", "भूल।", "m_bhool")],
    [("Har", "हर", "m_har"), ("customer", "कस्टमर"), ("aapka", "आपका"), ("apna,", "अपना,"), ("aur", "और"),
     ("har", "हर"), ("hafte", "हफ़्ते"), ("wapas", "वापस", "m_wapas"), ("aata", "आता"), ("hai.", "है।")],
    # 9 CTA
    [("Aapke", "आपके", "s9"), ("restaurant", "रेस्टोरेंट"), ("ke", "के"), ("liye", "लिए"), ("bhi", "भी"),
     ("chahiye?", "चाहिए?", "m_chahiye")],
    [("Comment", "कमेंट", "m_comment"), ("karo", "करो"), ("\"AUTOMATE\",", "ऑटोमेट,", "m_automate"),
     ("saari", "सारी"), ("details", "डिटेल्स", "m_details"), ("DM", "डीएम"), ("mein.", "में।", "m_end")],
]
