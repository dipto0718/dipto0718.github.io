# Reel 05: Coaching / tuition. Aarav's mummy's 10 PM message -> demo -> admission -> reports -> referrals.
# Token = (caption_roman, spoken_devanagari[, marker]). "sN" markers start scene N.
SENTENCES = [
    # 1 hook
    [("Agar", "अगर", "s1"), ("aapka", "आपका"), ("coaching", "कोचिंग", "m_coaching"), ("center", "सेंटर"),
     ("hai,", "है,"), ("toh", "तो"), ("admission", "एडमिशन", "m_adm"), ("ke", "के"), ("time", "टाइम"),
     ("enquiries", "एन्क्वायरीज़", "m_enq"), ("aati", "आती"), ("hain,", "हैं,"), ("par", "पर"),
     ("fees", "फ़ीस", "m_fees"), ("aur", "और"), ("follow-up", "फ़ॉलो अप"), ("mein", "में"),
     ("aadha", "आधा", "m_aadha"), ("din", "दिन"), ("nikal", "निकल"), ("jaata", "जाता"), ("hai.", "है।")],
    # 2 promise
    [("Padhana", "पढ़ाना", "s2"), ("aapka", "आपका"), ("kaam", "काम"), ("hai.", "है।", "m_kaam")],
    [("Baaki", "बाक़ी", "m_baaki"), ("sab", "सब"), ("automation", "ऑटोमेशन"), ("ka.", "का।", "m_ka")],
    [("Dekho", "देखो", "m_dekho"), ("kaise.", "कैसे।")],
    # 3 10 PM message
    [("Raat", "रात", "s3"), ("10", "दस"), ("baje,", "बजे,"), ("Aarav", "आरव", "m_aarav"), ("ki", "की"),
     ("mummy", "मम्मी"), ("ne", "ने"), ("WhatsApp", "व्हाट्सऐप", "m_wa"), ("kiya:", "किया,"),
     ("\"Class", "क्लास", "m_class"), ("10", "टेन"), ("maths", "मैथ्स"), ("ki", "की"), ("tuition", "ट्यूशन"),
     ("hai?\"", "है?")],
    # 4 instant reply + demo booked
    [("Turant", "तुरंत", "s4"), ("batch", "बैच", "m_batch"), ("timing,", "टाइमिंग,"), ("fees,", "फ़ीस,", "m_fee1"),
     ("aur", "और"), ("free", "फ़्री"), ("demo", "डेमो", "m_demo"), ("class", "क्लास"), ("ka", "का"),
     ("option", "ऑप्शन"), ("aaya.", "आया।")],
    [("Mummy", "मम्मी", "m_mummy"), ("ne", "ने"), ("Saturday", "सैटरडे", "m_sat"), ("ka", "का"), ("demo", "डेमो"),
     ("book", "बुक", "m_book"), ("kar", "कर"), ("liya.", "लिया।")],
    # 5 admission
    [("Demo", "डेमो", "s5"), ("ke", "के"), ("baad", "बाद"), ("admission", "एडमिशन", "m_form"), ("form", "फ़ॉर्म"),
     ("aur", "और"), ("fee", "फ़ी", "m_feelink"), ("link.", "लिंक।")],
    [("Aarav", "आरव", "m_aarav2"), ("ne", "ने"), ("join", "जॉइन", "m_join"), ("kar", "कर"), ("liya.", "लिया।")],
    # 6 weekly report
    [("Har", "हर", "s6"), ("Sunday,", "संडे,"), ("test", "टेस्ट", "m_test"), ("ke", "के"), ("marks", "मार्क्स"),
     ("aur", "और"), ("attendance", "अटेंडेंस", "m_att"), ("seedha", "सीधा"), ("mummy", "मम्मी"), ("ke", "के"),
     ("WhatsApp", "व्हाट्सऐप"), ("pe.", "पे।", "m_pe")],
    # 7 fee reminder
    [("Mahine", "महीने", "s7"), ("ki", "की"), ("5", "पाँच"), ("tareekh", "तारीख़"), ("ko", "को"),
     ("fee", "फ़ी", "m_fee2"), ("reminder,", "रिमाइंडर,"), ("aur", "और"), ("payment", "पेमेंट", "m_pay"),
     ("ek", "एक"), ("click", "क्लिक"), ("mein.", "में।", "m_click")],
    # 8 referrals / growth
    [("Mummy", "मम्मी", "s8"), ("itni", "इतनी"), ("khush", "ख़ुश"), ("thi,", "थीं,"), ("ki", "कि"),
     ("unhone", "उन्होंने"), ("2", "दो", "m_do"), ("aur", "और"), ("bachchon", "बच्चों"), ("ko", "को"),
     ("refer", "रेफ़र", "m_refer"), ("kar", "कर"), ("diya.", "दिया।", "m_diya")],
    [("Parents", "पेरेंट्स", "m_parents"), ("ko", "को"), ("bharosa,", "भरोसा,", "m_bharosa"), ("aapko", "आपको"),
     ("admission.", "एडमिशन।", "m_admission")],
    # 9 CTA
    [("Aapke", "आपके", "s9"), ("coaching", "कोचिंग"), ("ke", "के"), ("liye", "लिए"), ("bhi", "भी"),
     ("chahiye?", "चाहिए?", "m_chahiye")],
    [("Comment", "कमेंट", "m_comment"), ("karo", "करो"), ("\"AUTOMATE\",", "ऑटोमेट,", "m_automate"),
     ("saari", "सारी"), ("details", "डिटेल्स", "m_details"), ("DM", "डीएम"), ("mein.", "में।", "m_end")],
]
