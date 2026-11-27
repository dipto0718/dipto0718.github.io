# Reel 06: Diagnostic centre / clinic. Banerjee uncle's quarterly sugar test: missed call -> home collection ->
# report on WhatsApp -> auto reminder every 3 months.
# Token = (caption_roman, spoken_devanagari[, marker]). "sN" markers start scene N.
SENTENCES = [
    # 1 hook
    [("Agar", "अगर", "s1"), ("aapka", "आपका"), ("diagnostic", "डायग्नोस्टिक", "m_diag"), ("center", "सेंटर"),
     ("ya", "या"), ("clinic", "क्लिनिक"), ("hai,", "है,"), ("toh", "तो"), ("reception", "रिसेप्शन", "m_recep"),
     ("ka", "का"), ("phone", "फ़ोन"), ("din", "दिन"), ("bhar", "भर"), ("busy", "बिज़ी", "m_busy"),
     ("rehta", "रहता"), ("hai,", "है,"), ("aur", "और"), ("missed", "मिस्ड", "m_missed"), ("calls", "कॉल्स"),
     ("matlab", "मतलब"), ("missed", "मिस्ड"), ("patients.", "पेशेंट्स।", "m_patients")],
    # 2 promise
    [("Reception", "रिसेप्शन", "s2"), ("busy", "बिज़ी"), ("ho", "हो"), ("sakta", "सकता"), ("hai,", "है,"),
     ("business", "बिज़नेस", "m_biz"), ("nahi.", "नहीं।", "m_nahi2")],
    [("Dekho", "देखो", "m_dekho"), ("kaise.", "कैसे।")],
    # 3 uncle calls, line busy
    [("Banerjee", "बनर्जी", "s3"), ("uncle", "अंकल"), ("ko", "को"), ("har", "हर"), ("3", "तीन"), ("mahine", "महीने"),
     ("sugar", "शुगर", "m_sugar"), ("test", "टेस्ट"), ("karwana", "करवाना"), ("hota", "होता"), ("hai.", "है।")],
    [("Unhone", "उन्होंने", "m_unhone"), ("call", "कॉल", "m_call"), ("kiya,", "किया,"), ("line", "लाइन"),
     ("busy", "बिज़ी", "m_busy2"), ("thi.", "थी।")],
    # 4 missed call -> WhatsApp -> booking
    [("Par", "पर", "s4"), ("usi", "उसी"), ("second,", "सेकंड,"), ("missed", "मिस्ड", "m_mc"), ("call", "कॉल"),
     ("pe", "पे"), ("WhatsApp", "व्हाट्सऐप", "m_wa"), ("aaya:", "आया,"), ("\"Home", "होम", "m_home"),
     ("sample", "सैंपल"), ("collection", "कलेक्शन"), ("book", "बुक"), ("karein?\"", "करें?")],
    [("Uncle", "अंकल", "m_uncle"), ("ne", "ने"), ("kal", "कल"), ("subah", "सुबह"), ("7", "सात", "m_7"),
     ("baje", "बजे"), ("ka", "का"), ("slot", "स्लॉट"), ("chuna.", "चुना।", "m_chuna")],
    # 5 reminder + live location
    [("Raat", "रात", "s5"), ("ko", "को"), ("reminder:", "रिमाइंडर,", "m_rem"), ("subah", "सुबह"),
     ("khaali", "ख़ाली"), ("pet", "पेट"), ("rehna", "रहना"), ("hai.", "है।")],
    [("Subah", "सुबह", "m_subah"), ("technician", "टेक्नीशियन"), ("ki", "की"), ("live", "लाइव", "m_live"),
     ("location.", "लोकेशन।", "m_locend")],
    # 6 report on WhatsApp
    [("Shaam", "शाम", "s6"), ("tak", "तक"), ("report", "रिपोर्ट", "m_report"), ("WhatsApp", "व्हाट्सऐप"),
     ("pe,", "पे,"), ("PDF", "पीडीएफ़"), ("mein.", "में।")],
    [("Ek", "एक", "m_ek"), ("click", "क्लिक"), ("mein", "में"), ("doctor", "डॉक्टर", "m_doctor"), ("ko", "को"),
     ("forward.", "फ़ॉरवर्ड।", "m_fwd")],
    # 7 three months later
    [("Aur", "और", "s7"), ("3", "तीन"), ("mahine", "महीने"), ("baad,", "बाद,"), ("automatic", "ऑटोमैटिक", "m_auto"),
     ("reminder:", "रिमाइंडर,"), ("agla", "अगला"), ("test", "टेस्ट"), ("due", "ड्यू"), ("hai.", "है।", "m_due")],
    [("Uncle", "अंकल", "m_uncle2"), ("phir", "फिर", "m_phir"), ("se", "से"), ("aaye.", "आए।")],
    # 8 growth
    [("Ek", "एक", "s8"), ("patient,", "पेशेंट,"), ("har", "हर"), ("saal", "साल", "m_saal"), ("4", "चार", "m_4"),
     ("baar.", "बार।")],
    [("Yahi", "यही", "m_yahi"), ("hai", "है"), ("asli", "असली"), ("growth.", "ग्रोथ।", "m_growth")],
    # 9 CTA
    [("Aapke", "आपके", "s9"), ("clinic", "क्लिनिक"), ("ke", "के"), ("liye", "लिए"), ("bhi", "भी"),
     ("chahiye?", "चाहिए?", "m_chahiye")],
    [("Comment", "कमेंट", "m_comment"), ("karo", "करो"), ("\"AUTOMATE\",", "ऑटोमेट,", "m_automate"),
     ("saari", "सारी"), ("details", "डिटेल्स", "m_details"), ("DM", "डीएम"), ("mein.", "में।", "m_end")],
]
