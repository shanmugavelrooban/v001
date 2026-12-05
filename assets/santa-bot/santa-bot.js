/* =========================================================
   Blooms & Flame Wax — Always-Animated Santa AI Bot (santa-bot.js)
   • Always visible & continuously animated (Walk + Run motion loop)
   • Interactive AI Assistant powered by Blooms & Flame Wax catalogue
   • Expressive poses, sparkles, gift bursts & Christmas Greeting Card
   ========================================================= */
(() => {
  "use strict";
  if (document.getElementById("christmas-santa-widget")) return;

  const scriptUrl = (document.currentScript && document.currentScript.src) || window.location.href;
  const asset = (rel) => new URL(rel, scriptUrl).href;

  const POSES = {
    base: asset("santa-mascot.png"),
    hi: asset("poses/santa-hi.png"),
    jump: asset("poses/santa-jump.png"),
    winkGift: asset("poses/santa-wink-gift.png"),
    dance: asset("poses/santa-dance.png"),
    scroll: asset("poses/santa-scroll.png"),
    party: asset("poses/santa-party.png"),
    secret: asset("poses/santa-secret.png"),
    walk: asset("santa-walk.gif"),
    walkPose: asset("poses/santa-walk.png"),
    cheer: asset("poses/santa-cheer.png"),
    angry: asset("poses/santa-angry.png")
  };
  Object.values(POSES).forEach((src) => { const im = new Image(); im.src = src; });

  const STORE = {
    name: "Blooms & Flame Wax",
    phone: "+91 78713 26620",
    whatsapp: (window.BFW_CONFIG && window.BFW_CONFIG.WHATSAPP_NUMBER) || "917871326620",
    address: "317 South Street, Kattangudi, Virudhunagar District, Tamil Nadu",
    est: "1999"
  };

  const GREETING_CARDS = [
    {
      badge: "Christmas Greeting Card",
      img: POSES.winkGift,
      title: "Merry Christmas from Blooms & Flame Wax!",
      msg: "Ho Ho Ho! May your home glow with handcrafted floral candles, cozy warmth, and joyful holiday moments from our Kattangudi studio."
    },
    {
      badge: "Holiday Gift Surprise",
      img: POSES.party,
      title: "Warmest Festive Wishes!",
      msg: "Looking for Christmas return gifts, festive candle hampers, or custom colours? Our handmade team is ready to craft them with care."
    }
  ];

  const ROAM_GREETINGS = [
    "Ho Ho Ho! Tap me to chat with Santa AI! ",
    "Looking for a floral candle or gift box? Ask me! ",
    "Hand-poured in Kattangudi since 1999! ",
    "Need wedding or Christmas return gifts? I can help! "
  ];

  const WAYPOINT_POSES = [
    { pose: POSES.hi, anim: "is-waving", emote: "" },
    { pose: POSES.cheer, anim: "is-jumping", emote: "" },
    { pose: POSES.winkGift, anim: "is-bouncing", emote: "" },
    { pose: POSES.dance, anim: "is-dancing", emote: "" }
  ];

  const QUICK_CHIPS = [
    { label: " Popular Candles", query: "Show me popular candles" },
    { label: " Gift Ideas", query: "Suggest Christmas and return gift candles" },
    { label: " Bulk / Wedding", query: "Tell me about custom wedding and bulk orders" },
    { label: " Location & Contact", query: "Where are you located and how to contact?" },
    { label: " Make Santa Run!", query: "run" },
    { label: "⏸ Stop Santa", query: "stop" }
  ];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function getProducts() {
    if (Array.isArray(window.BFW_PRODUCTS) && window.BFW_PRODUCTS.length) {
      return window.BFW_PRODUCTS;
    }
    return [
      { id: "aqua-rose", name: "Aqua Rose Bloom", category: "floral", badge: "Signature", featured: true, image: "assets/images/products/aqua-rose.jpg", description: "Full-petal rose sculpted in calm turquoise wax." },
      { id: "god-of-love", name: "God of Love Couple Rose", category: "love", badge: "Gift pick", featured: true, image: "assets/images/products/god-of-love.jpg", description: "Romantic couple beneath a blooming rose for weddings & anniversaries." },
      { id: "tulip-bouquet", name: "Tulip Bouquet", category: "floral", badge: "New", featured: true, image: "assets/images/products/tulip-bouquet.jpg", description: "Hand-poured bunch of crimson tulips on soft green stems." },
      { id: "festive-diya-gift-box", name: "Festive Diya Gift Box", category: "festive", badge: "Festive", featured: true, image: "assets/images/products/festive-diya-gift-box.jpg", description: "Six terracotta diyas filled with colourful wax in a window gift box." },
      { id: "mint-bubble-cube", name: "Mint Bubble Cube", category: "sculpted", badge: "Popular", featured: true, image: "assets/images/products/mint-bubble-cube.jpg", description: "Playful bubble-cube silhouette poured in small batches." },
      { id: "peony-heart", name: "Peony Heart", category: "love", badge: "Bestseller", featured: true, image: "assets/images/products/peony-heart.jpg", description: "Layered blush petals shaped into a romantic heart." }
    ];
  }

  function getTopPopularCandles(limit = 5) {
    const all = getProducts();
    const featured = all.filter((p) => p.featured);
    const pool = featured.length ? featured : all;
    return pool.slice(0, limit).map((item, idx) => ({
      ...item,
      rankLabel: `#${idx + 1} Top${item.badge ? " · " + item.badge : " Pick"}`
    }));
  }

  function buildWhatsAppUrl(text) {
    return `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(text)}`;
  }

  /* ---------------- 1. Build Roaming Santa Widget ---------------- */
  const root = document.createElement("div");
  root.id = "christmas-santa-widget";
  root.innerHTML = `
    <div id="christmas-santa-message" role="status" aria-live="polite">
      <span class="santa-msg-text">Ho Ho Ho! Tap me to chat with Santa AI! </span>
      <button type="button" class="santa-bubble-cta" data-open-santa-ai>Ask Santa AI </button>
    </div>
    <button id="christmas-santa-trigger" type="button" aria-label="Open Santa AI Assistant">
      <span id="christmas-santa-emotion" aria-hidden="true"></span>
      <img src="${POSES.walk}" alt="Animated Santa AI Bot walking and running" />
    </button>`;
  document.body.appendChild(root);

  /* ---------------- 2. Build Santa AI Chat Panel ---------------- */
  const aiPanel = document.createElement("aside");
  aiPanel.id = "santa-ai-panel";
  aiPanel.setAttribute("role", "dialog");
  aiPanel.setAttribute("aria-label", "Santa AI Assistant");
  aiPanel.setAttribute("aria-hidden", "true");
  aiPanel.inert = true;
  aiPanel.innerHTML = `
    <div class="santa-ai-header">
      <div class="santa-ai-brand">
        <img class="santa-ai-avatar" id="santa-ai-avatar" src="${POSES.hi}" alt="Santa AI Avatar" />
        <div class="santa-ai-title-wrap">
          <h3 class="santa-ai-title">Santa AI Bot</h3>
          <div class="santa-ai-sub">
            <span class="santa-ai-dot" aria-hidden="true"></span>
            <span>Online · Blooms &amp; Flame Wax</span>
          </div>
        </div>
      </div>
      <div class="santa-ai-controls">
        <button type="button" class="santa-ai-icon-btn" id="santa-header-stop" title="Stop or Resume Santa">⏸ Stop</button>
        <button type="button" class="santa-ai-icon-btn" id="santa-speed-toggle" title="Toggle Santa Walk / Run speed"> Run</button>
        <button type="button" class="santa-ai-icon-btn santa-ai-close" id="santa-ai-close" aria-label="Close Santa AI chat">&times;</button>
      </div>
    </div>
    <div class="santa-ai-toolbar">
      <label class="santa-ai-lang-wrap" for="santa-lang-select">
        <span aria-hidden="true"></span>
        <select class="santa-ai-lang-select" id="santa-lang-select" aria-label="Choose Santa AI language">
          <option value="en">English</option>
          <option value="ta">தமிழ் (Tamil)</option>
          <option value="hi">हिन्दी (Hindi)</option>
          <option value="te">తెలుగు (Telugu)</option>
          <option value="ml">മലയാളം (Malayalam)</option>
          <option value="kn">ಕನ್ನಡ (Kannada)</option>
          <option value="mr">मराठी (Marathi)</option>
          <option value="bn">বাংলা (Bengali)</option>
          <option value="gu">ગુજરાતી (Gujarati)</option>
        </select>
      </label>
      <button type="button" class="santa-ai-icon-btn" id="santa-theme-btn" title="Cycle Light / Auto / Dark mode"> Auto</button>
    </div>
    <div class="santa-ai-messages" id="santa-ai-messages" aria-live="polite"></div>
    <div class="santa-ai-chips" id="santa-ai-chips"></div>
    <form class="santa-ai-form" id="santa-ai-form" autocomplete="off">
      <input type="text" class="santa-ai-input" id="santa-ai-input" placeholder="Ask about candles, gifts, or say 'run'..." aria-label="Message Santa AI" maxlength="240" />
      <button type="submit" class="santa-ai-send" aria-label="Send message"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg></button>
    </form>`;
  document.body.appendChild(aiPanel);

  /* ---------------- 3. Build Christmas Greeting Card Modal ---------------- */
  const cardBackdrop = document.createElement("div");
  cardBackdrop.id = "santa-greeting-backdrop";
  cardBackdrop.setAttribute("role", "dialog");
  cardBackdrop.setAttribute("aria-modal", "true");
  cardBackdrop.setAttribute("aria-labelledby", "santa-card-title");
  cardBackdrop.innerHTML = `
    <div class="santa-greeting-card">
      <button class="santa-card-close" type="button" aria-label="Close greeting card">&times;</button>
      <span class="santa-card-badge">Christmas Greeting Card</span>
      <img class="santa-card-img" src="${POSES.winkGift}" alt="Santa with Christmas gift" />
      <h3 class="santa-card-title" id="santa-card-title">Merry Christmas!</h3>
      <p class="santa-card-msg"></p>
      <div class="santa-card-actions">
        <a class="santa-card-btn santa-card-btn--primary" href="shop.html">Explore Candles</a>
        <a class="santa-card-btn santa-card-btn--ghost" href="contact.html">Contact Us</a>
        <button class="santa-card-btn santa-card-btn--ghost" type="button" data-close-card>Close</button>
      </div>
    </div>`;
  document.body.appendChild(cardBackdrop);

  /* ---------------- 4. DOM References ---------------- */
  const santaBtn = root.querySelector("#christmas-santa-trigger");
  const santaImg = santaBtn.querySelector("img");
  const emotionEl = root.querySelector("#christmas-santa-emotion");
  const bubble = root.querySelector("#christmas-santa-message");
  const bubbleText = root.querySelector(".santa-msg-text");

  const aiAvatar = aiPanel.querySelector("#santa-ai-avatar");
  const aiMessages = aiPanel.querySelector("#santa-ai-messages");
  const aiChips = aiPanel.querySelector("#santa-ai-chips");
  const aiForm = aiPanel.querySelector("#santa-ai-form");
  const aiInput = aiPanel.querySelector("#santa-ai-input");
  const aiClose = aiPanel.querySelector("#santa-ai-close");
  const headerStopBtn = aiPanel.querySelector("#santa-header-stop");
  const speedToggle = aiPanel.querySelector("#santa-speed-toggle");
  const langSelect = aiPanel.querySelector("#santa-lang-select");
  const themeBtn = aiPanel.querySelector("#santa-theme-btn");

  /* ---------------- 4b. Main Indian Languages Pack & Theme Sync ---------------- */
  const LANG_PACK = {
    en: {
      placeholder: "Ask in English, Tamil, Hindi, Telugu...",
      welcome: "Ho Ho Ho!  I'm Santa AI Bot! I can talk in English, தமிழ், हिन्दी, తెలుగు, മലയാളം, ಕನ್ನಡ, मराठी, বাংলা & ગુજરાતી. Ask about handmade candles, Christmas gifts, prices, or custom orders!",
      greet: "Ho Ho Ho! Merry Christmas!  How can I help with handmade candles or festive gifts today?",
      candles: " Our popular hand-poured candles include Aqua Rose Bloom, Crimson Rosebud, Peony Heart, Tulip Bouquet, Mint Bubble Cube & Festive Diya Gift Box!",
      gifts: " For Christmas & wedding return gifts, we craft custom colours, gift boxes & bulk festive hampers in our Kattangudi studio!",
      price: " Prices vary by design & quantity — tap Contact or message us on WhatsApp (+91 78713 26620) for quick handmade quotes!",
      contact: " Reach our Kattangudi, Tamil Nadu handmade team on WhatsApp at +91 78713 26620 or via the Contact page!",
      fallback: " Ho Ho Ho! Ask me about popular candles, Christmas gift hampers, prices, bulk orders, or say 'walk', 'run', or 'stop'!"
    },
    ta: {
      placeholder: "தமிழில் கேளுங்கள் (மெழுகுவர்த்தி, பரிசு)...",
      welcome: "வணக்கம்! ஹோ ஹோ ஹோ!  நான் சாண்டா AI பாட்! கட்டங்குடி கைவினை மெழுகுவர்த்திகள், கிறிஸ்துமஸ் பரிசுகள், மொத்த ஆர்டர்கள் பற்றி தமிழில் கேளுங்கள்!",
      greet: "வணக்கம்! இனிய கிறிஸ்துமஸ் நல்வாழ்த்துக்கள்!  கைவினை மெழுகுவர்த்தி அல்லது பரிசு பெட்டிகள் வேண்டுமா?",
      candles: " எங்கள் பிரபலமான கைவினை மெழுகுவர்த்திகள்: அக்வா ரோஸ், கிரிம்சன் ரோஸ், பியோனி ஹார்ட், டூலிப் பூங்கொத்து, பபிள் க்யூப் மற்றும் தீப பரிசுப் பெட்டி!",
      gifts: " கிறிஸ்துமஸ், திருமண ரிட்டர்ன் கிஃப்ட் மற்றும் பண்டிகை பரிசுப் பெட்டிகள் உங்கள் விருப்ப நிறங்களில் செய்து தருகிறோம்!",
      price: " விலை வடிவம் மற்றும் எண்ணிக்கையைப் பொறுத்து மாறும் — உடனடி விவரங்களுக்கு WhatsApp (+91 78713 26620) அல்லது தொடர்பு பக்கத்தில் கேளுங்கள்!",
      contact: " எங்கள் கட்டங்குடி, தமிழ்நாடு குழுவை WhatsApp-இல் (+91 78713 26620) அல்லது தொடர்பு பக்கத்தில் அணுகலாம்!",
      fallback: " ஹோ ஹோ ஹோ! மெழுகுவர்த்திகள், கிறிஸ்துமஸ் பரிசுகள், விலை அல்லது மொத்த ஆர்டர் பற்றி தமிழில் கேளுங்கள்!"
    },
    hi: {
      placeholder: "हिन्दी में पूछें (मोमबत्ती, उपहार, कीमत)...",
      welcome: "नमस्ते! हो हो हो!  मैं सांता AI बॉट हूँ! हाथ से बनी मोमबत्तियों, क्रिसमस गिफ्ट, कीमत या बल्क ऑर्डर के बारे में हिन्दी में पूछें!",
      greet: "नमस्ते! मेरी क्रिसमस!  आज मैं आपको हैंडमेड कैंडल्स या गिफ्ट बॉक्स चुनने में कैसे मदद करूँ?",
      candles: " हमारी लोकप्रिय हैंडमेड कैंडल्स: एक्वा रोज़, क्रिमसन रोज़बड, पियोनी हार्ट, ट्यूलिप बुके, बबल क्यूब और फेस्टिव दीया गिफ्ट बॉक्स!",
      gifts: " क्रिसमस, शादी के रिटर्न गिफ्ट और त्योहारों के लिए हम कस्टम रंग और बल्क गिफ्ट हैम्पर बनाते हैं!",
      price: " कीमत डिज़ाइन और मात्रा पर निर्भर करती है — तुरंत जानकारी के लिए WhatsApp (+91 78713 26620) या Contact पेज पर संपर्क करें!",
      contact: " हमारी कट्टनगुडी, तमिलनाडु टीम से WhatsApp (+91 78713 26620) या Contact पेज पर जुड़ें!",
      fallback: " हो हो हो! आप कैंडल्स, क्रिसमस गिफ्ट, कीमत या कस्टम ऑर्डर के बारे में हिन्दी में पूछ सकते हैं!"
    },
    te: {
      placeholder: "తెలుగులో అడగండి (క్యాండిల్స్, బహుమతులు)...",
      welcome: "నమస్కారం! హో హో హో!  నేను శాంటా AI బాట్! హ్యాండ్‌మేడ్ క్యాండిల్స్, క్రిస్మస్ గిఫ్ట్స్, ధరలు లేదా బల్క్ ఆర్డర్ల గురించి తెలుగులో అడగండి!",
      greet: "నమస్కారం! మెర్రీ క్రిస్మస్!  అందమైన హ్యాండ్‌మేడ్ క్యాండిల్స్ లేదా గిఫ్ట్ బాక్సుల కోసం అడగండి!",
      candles: " మా ప్రసిద్ధ క్యాండిల్స్: ఆక్వా రోజ్, క్రిమ్సన్ రోజ్, పియోనీ హార్ట్, ట్యూలిప్ బొకే, బబుల్ క్యూబ్ మరియు ఫెస్టివ్ దియా గిఫ్ట్ బాక్స్!",
      gifts: " క్రిస్మస్, పెళ్లి రిటర్న్ గిఫ్ట్స్ మరియు పండుగల కోసం కస్టమ్ రంగులలో గిఫ్ట్ హ్యాంపర్లు తయారు చేస్తాము!",
      price: " ధరలు డిజైన్ మరియు సంఖ్యను బట్టి ఉంటాయి — WhatsApp (+91 78713 26620) లేదా Contact పేజీలో అడగండి!",
      contact: " మా కట్టంగుడి, తమిళనాడు టీమ్‌ను WhatsApp (+91 78713 26620) ద్వారా సంప్రదించండి!",
      fallback: " హో హో హో! క్యాండిల్స్, క్రిస్మస్ బహుమతులు, ధరలు లేదా కస్టమ్ ఆర్డర్ల గురించి అడగండి!"
    },
    ml: {
      placeholder: "മലയാളത്തിൽ ചോദിക്കൂ (മെഴുകുതിരി, സമ്മാനം)...",
      welcome: "നമസ്കാരം! ഹോ ഹോ ഹോ!  ഞാൻ സാന്താ AI ബോട്ട്! കൈകൊണ്ട് നിർമ്മിച്ച മെഴുകുതിരികൾ, ക്രിസ്മസ് സമ്മാനങ്ങൾ, വില എന്നിവ മലയാളത്തിൽ ചോദിക്കൂ!",
      greet: "നമസ്കാരം! മെറി ക്രിസ്മസ്!  ഹാൻഡ്‌മെയ്ഡ് മെഴുകുതിരികളോ ഗിഫ്റ്റ് ബോക്സുകളോ വേണോ?",
      candles: " ഞങ്ങളുടെ ജനപ്രിയ മെഴുകുതിരികൾ: അക്വാ റോസ്, ക്രിംസൺ റോസ്, പിയോണി ഹാർട്ട്, ട്യൂലിപ്പ് ബൊക്കെ, ബബിൾ ക്യൂബ്, ഫെസ്റ്റിവ് ദിയ ഗിഫ്റ്റ് ബോക്സ്!",
      gifts: " ക്രിസ്മസ്, വിവാഹ റിട്ടേൺ ഗിഫ്റ്റുകൾക്കായി ഇഷ്ട നിറങ്ങളിൽ ഗിഫ്റ്റ് ഹാംപറുകൾ തയ്യാറാക്കുന്നു!",
      price: " വില ഡിസൈനും എണ്ണവും അനുസരിച്ചാണ് — WhatsApp (+91 78713 26620) വഴി ചോദിക്കൂ!",
      contact: " കട്ടങ്കുടി, തമിഴ്നാട് സ്റ്റുഡിയോയുമായി WhatsApp (+91 78713 26620) വഴി ബന്ധപ്പെടാം!",
      fallback: " ഹോ ഹോ ഹോ! മെഴുകുതിരികൾ, ക്രിസ്മസ് സമ്മാനങ്ങൾ, വില അല്ലെങ്കിൽ കസ്റ്റം ഓർഡറുകൾ ചോദിക്കൂ!"
    },
    kn: {
      placeholder: "ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ (ಕ್ಯಾಂಡಲ್, ಉಡುಗೊರೆ)...",
      welcome: "ನಮಸ್ಕಾರ! ಹೋ ಹೋ ಹೋ!  ನಾನು ಸಾಂಟಾ AI ಬಾಟ್! ಕೈಯಿಂದ ಮಾಡಿದ ಕ್ಯಾಂಡಲ್‌ಗಳು, ಕ್ರಿಸ್ಮಸ್ ಉಡುಗೊರೆಗಳು, ಬೆಲೆ ಬಗ್ಗೆ ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ!",
      greet: "ನಮಸ್ಕಾರ! ಮೆರ್ರಿ ಕ್ರಿಸ್ಮಸ್!  ಹ್ಯಾಂಡ್‌ಮೇಡ್ ಕ್ಯಾಂಡಲ್ ಅಥವಾ ಗಿಫ್ಟ್ ಬಾಕ್ಸ್ ಬೇಕೇ?",
      candles: " ನಮ್ಮ ಜನಪ್ರಿಯ ಕ್ಯಾಂಡಲ್‌ಗಳು: ಅಕ್ವಾ ರೋಸ್, ಕ್ರಿಮ್ಸನ್ ರೋಸ್, ಪಿಯೋನಿ ಹಾರ್ಟ್, ಟುಲಿಪ್ ಬೊಕೆ, ಬಬಲ್ ಕ್ಯೂಬ್ ಮತ್ತು ದಿಯಾ ಗಿಫ್ಟ್ ಬಾಕ್ಸ್!",
      gifts: " ಕ್ರಿಸ್ಮಸ್ ಮತ್ತು ಮದುವೆ ರಿಟರ್ನ್ ಗಿಫ್ಟ್‌ಗಳಿಗೆ ಕಸ್ಟಮ್ ಬಣ್ಣಗಳಲ್ಲಿ ಗಿಫ್ಟ್ ಹ್ಯಾಂಪರ್ ತಯಾರಿಸುತ್ತೇವೆ!",
      price: " ಬೆಲೆ ವಿನ್ಯಾಸ ಮತ್ತು ಸಂಖ್ಯೆಯ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿದೆ — WhatsApp (+91 78713 26620) ನಲ್ಲಿ ಸಂಪರ್ಕಿಸಿ!",
      contact: " ನಮ್ಮ ಕಟ್ಟಂಗುಡಿ, ತಮಿಳುನಾಡು ತಂಡವನ್ನು WhatsApp (+91 78713 26620) ನಲ್ಲಿ ಸಂಪರ್ಕಿಸಿ!",
      fallback: " ಹೋ ಹೋ ಹೋ! ಕ್ಯಾಂಡಲ್‌ಗಳು, ಕ್ರಿಸ್ಮಸ್ ಉಡುಗೊರೆಗಳು, ಬೆಲೆ ಅಥವಾ ಕಸ್ಟಮ್ ಆರ್ಡರ್ ಬಗ್ಗೆ ಕೇಳಿ!"
    },
    mr: {
      placeholder: "मराठीत विचारा (मेणबत्ती, भेटवस्तू)...",
      welcome: "नमस्कार! हो हो हो!  मी सांता AI बॉट आहे! हाताने बनवलेल्या मेणबत्त्या, ख्रिसमस भेटवस्तू, किंमत किंवा बल्क ऑर्डरबद्दल मराठीत विचारा!",
      greet: "नमस्कार! मेरी ख्रिसमस!  आज मी तुम्हाला मेणबत्त्या किंवा गिफ्ट बॉक्स निवडायला कशी मदत करू?",
      candles: " आमच्या लोकप्रिय मेणबत्त्या: अॅक्वा रोझ, क्रिमसन रोझ, पियोनी हार्ट, ट्यूलिप बुके, बबल क्यूब आणि फेस्टिव्ह दिवा गिफ्ट बॉक्स!",
      gifts: " ख्रिसमस आणि लग्नाच्या रिटर्न गिफ्ट्ससाठी आम्ही कस्टम रंगांमध्ये गिफ्ट हॅम्पर्स बनवतो!",
      price: " किंमत डिझाइन आणि संख्येनुसार असते — WhatsApp (+91 78713 26620) वर संपर्क साधा!",
      contact: " आमच्या कट्टनगुडी, तमिळनाडू टीमशी WhatsApp (+91 78713 26620) वर संपर्क साधा!",
      fallback: " हो हो हो! मेणबत्त्या, ख्रिसमस गिफ्ट्स, किंमत किंवा कस्टम ऑर्डरबद्दल मराठीत विचारा!"
    },
    bn: {
      placeholder: "বাংলায় জিজ্ঞাসা করুন (মোমবাতি, উপহার)...",
      welcome: "নমস্কার! হো হো হো!  আমি সান্তা AI বট! হাতে তৈরি মোমবাতি, ক্রিসমাস গিফট, দাম বা বাল্ক অর্ডার সম্পর্কে বাংলায় জিজ্ঞাসা করুন!",
      greet: "নমস্কার! মেরি ক্রিসমাস!  হ্যান্ডমেড মোমবাতি বা গিফট বক্স খুঁজছেন?",
      candles: " আমাদের জনপ্রিয় মোমবাতি: অ্যাকোয়া রোজ, ক্রিমসন রোজ, পিওনি হার্ট, টিউলিপ বুকে, বাবল কিউব ও ফেস্টিভ দিয়া গিফট বক্স!",
      gifts: " ক্রিসমাস ও বিয়ের রিটার্ন গিফটের জন্য আমরা কাস্টম রঙের গিফট হ্যাম্পার তৈরি করি!",
      price: " দাম ডিজাইন ও সংখ্যার ওপর নির্ভর করে — WhatsApp (+91 78713 26620) এ যোগাযোগ করুন!",
      contact: " আমাদের কট্টনগুডি, তামিলনাড়ু টিমের সাথে WhatsApp (+91 78713 26620) এ কথা বলুন!",
      fallback: " হো হো হো! মোমবাতি, ক্রিসমাস গিফট, দাম বা কাস্টম অর্ডার সম্পর্কে বাংলায় জিজ্ঞাসা করুন!"
    },
    gu: {
      placeholder: "ગુજરાતીમાં પૂછો (મીણબત્તી, ભેટ)...",
      welcome: "નમસ્તે! હો હો હો!  હું સાન્ટા AI બોટ છું! હેન્ડમેડ મીણબત્તીઓ, ક્રિસમસ ગિફ્ટ, કિંમત કે બલ્ક ઓર્ડર વિશે ગુજરાતીમાં પૂછો!",
      greet: "નમસ્તે! મેરી ક્રિસમસ!  હેન્ડમેડ કેન્ડલ્સ કે ગિફ્ટ બોક્સ માટે કેવી રીતે મદદ કરું?",
      candles: " અમારી લોકપ્રિય કેન્ડલ્સ: એક્વા રોઝ, ક્રિમસન રોઝ, પિયોની હાર્ટ, ટ્યુલિપ બુકે, બબલ ક્યુબ અને ફેસ્ટિવ દીયા ગિફ્ટ બોક્સ!",
      gifts: " ક્રિસમસ અને લગ્નના રિટર્ન ગિફ્ટ માટે અમે કસ્ટમ રંગોમાં ગિફ્ટ હેમ્પર બનાવીએ છીએ!",
      price: " કિંમત ડિઝાઇન અને જથ્થા પર આધાર રાખે છે — WhatsApp (+91 78713 26620) પર સંપર્ક કરો!",
      contact: " અમારી કટ્ટનગુડી, તમિલનાડુ ટીમનો WhatsApp (+91 78713 26620) પર સંપર્ક કરો!",
      fallback: " હો હો હો! કેન્ડલ્સ, ક્રિસમસ ગિફ્ટ, કિંમત કે કસ્ટમ ઓર્ડર વિશે ગુજરાતીમાં પૂછો!"
    }
  };

  const LANG_CHIPS = {
    en: [
      { label: "Help Center", query: "Help center support" },
      { label: "Product Guidance", query: "Product guidance recommend candles" },
      { label: "Custom Colours", query: "Custom colours and fragrances" },
      { label: "Candle Care", query: "Candle care tips and reasons" },
      { label: "Popular Candles", query: "Show me popular candles" }
    ],
    ta: [
      { label: "பிரபல மெழுகுவர்த்திகள்", query: "மெழுகுவர்த்தி" },
      { label: "கிறிஸ்துமஸ் பரிசு", query: "பரிசு" },
      { label: "விலை", query: "விலை" },
      { label: "தொடர்பு", query: "தொடர்பு" }
    ],
    hi: [
      { label: "लोकप्रिय मोमबत्तियाँ", query: "मोमबत्ती" },
      { label: "क्रिसमस उपहार", query: "उपहार" },
      { label: "कीमत", query: "कीमत" },
      { label: "संपर्क करें", query: "संपर्क" }
    ],
    te: [
      { label: "ప్రసిద్ధ క్యాండిల్స్", query: "క్యాండిల్" },
      { label: "క్రిస్మస్ గిఫ్ట్స్", query: "గిఫ్ట్" },
      { label: "ధరలు", query: "ధర" },
      { label: "సంప్రదించండి", query: "సంప్రదించండి" }
    ],
    ml: [
      { label: "മെഴുകുതിരികൾ", query: "മെഴുകുതിരി" },
      { label: "ക്രിസ്മസ് സമ്മാനം", query: "സമ്മാനം" },
      { label: "വില", query: "വില" },
      { label: "ബന്ധപ്പെടുക", query: "ബന്ധപ്പെടാം" }
    ],
    kn: [
      { label: "ಜನಪ್ರಿಯ ಕ್ಯಾಂಡಲ್", query: "ಕ್ಯಾಂಡಲ್" },
      { label: "ಕ್ರಿಸ್ಮಸ್ ಉಡುಗೊರೆ", query: "ಉಡುಗೊರೆ" },
      { label: "ಬೆಲೆ", query: "ಬೆಲೆ" },
      { label: "ಸಂಪರ್ಕಿಸಿ", query: "ಸಂಪರ್ಕಿಸಿ" }
    ],
    mr: [
      { label: "लोकप्रिय मेणबत्त्या", query: "मेणबत्ती" },
      { label: "ख्रिसमस भेटवस्तू", query: "भेटवस्तू" },
      { label: "किंमत", query: "किंमत" },
      { label: "संपर्क", query: "संपर्क" }
    ],
    bn: [
      { label: "জনপ্রিয় মোমবাতি", query: "মোমবাতি" },
      { label: "ক্রিসমাস উপহার", query: "উপহার" },
      { label: "দাম", query: "দাম" },
      { label: "যোগাযোগ", query: "যোগাযোগ" }
    ],
    gu: [
      { label: "લોકપ્રિય મીણબત્તી", query: "મીણબત્તી" },
      { label: "ક્રિસમસ ભેટ", query: "ભેટ" },
      { label: "કિંમત", query: "કિંમત" },
      { label: "સંપર્ક", query: "સંપર્ક" }
    ]
  };

  let botLang = "en";

  function renderChipsForLang(code) {
    const list = LANG_CHIPS[code] || LANG_CHIPS.en;
    aiChips.innerHTML = "";
    list.forEach((chip) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "santa-chip";
      btn.textContent = chip.label;
      btn.addEventListener("click", () => handleUserQuery(chip.query));
      aiChips.appendChild(btn);
    });
  }

  function applyBotLanguage(code, announce) {
    const clean = LANG_PACK[code] ? code : "en";
    const changed = clean !== botLang;
    botLang = clean;
    langSelect.value = clean;
    aiInput.placeholder = LANG_PACK[clean].placeholder;
    renderChipsForLang(clean);
    if (bubbleText) bubbleText.textContent = LANG_PACK[clean].greet;

    if (announce && changed) {
      if (isChatOpen || chatInitialized) {
        appendMessage("bot", { text: LANG_PACK[clean].greet });
      } else if (root.classList.contains("is-visible")) {
        showBubble(LANG_PACK[clean].greet, 3600);
      }
    }
  }

  function syncBotLangFromSite(announce) {
    try {
      const siteLang = (window.BFW_I18N && window.BFW_I18N.getLang && window.BFW_I18N.getLang()) || document.documentElement.lang || "en";
      const code = String(siteLang).slice(0, 2).toLowerCase();
      if (LANG_PACK[code]) {
        applyBotLanguage(code, Boolean(announce));
      }
    } catch (_) {}
  }

  function detectIndianLang(text) {
    if (/[\u0B80-\u0BFF]/.test(text) || /\b(tamil|vanakkam|nandri|vilai)\b/i.test(text)) return "ta";
    if (/[\u0C00-\u0C7F]/.test(text) || /\b(telugu|namaskaram)\b/i.test(text)) return "te";
    if (/[\u0D00-\u0D7F]/.test(text) || /\b(malayalam)\b/i.test(text)) return "ml";
    if (/[\u0C80-\u0CFF]/.test(text) || /\b(kannada|namaskara)\b/i.test(text)) return "kn";
    if (/[\u0980-\u09FF]/.test(text) || /\b(bengali|bangla|nomoshkar)\b/i.test(text)) return "bn";
    if (/[\u0A80-\u0AFF]/.test(text) || /\b(gujarati|kem cho)\b/i.test(text)) return "gu";
    if (/\b(marathi)\b/i.test(text)) return "mr";
    if (/[\u0900-\u097F]/.test(text) || /\b(hindi|namaste|dhanyawad|kitna)\b/i.test(text)) return botLang === "mr" ? "mr" : "hi";
    return botLang;
  }

  function syncThemeBtn() {
    const mode = (window.BFW_CONFIG && window.BFW_CONFIG.getThemeMode && window.BFW_CONFIG.getThemeMode()) || "auto";
    themeBtn.textContent = mode === "light" ? "Light" : (mode === "dark" ? "Dark" : "Auto");
  }
  syncThemeBtn();

  themeBtn.addEventListener("click", () => {
    if (window.BFW_CONFIG && typeof window.BFW_CONFIG.cycleThemeMode === "function") {
      window.BFW_CONFIG.cycleThemeMode();
    } else {
      const cur = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", cur);
    }
    syncThemeBtn();
  });

  // Auto-update theme button whenever site theme changes (Light / Auto / Dark)
  new MutationObserver(syncThemeBtn).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  // Instant sync whenever customer changes the website language switcher
  window.addEventListener("bfw:langchange", () => syncBotLangFromSite(true));
  document.addEventListener("change", (ev) => {
    const sel = ev.target && ev.target.closest && ev.target.closest("select[data-lang-switcher]");
    if (sel && sel.value) {
      const code = String(sel.value).slice(0, 2).toLowerCase();
      if (LANG_PACK[code]) applyBotLanguage(code, true);
    }
  });

  // Changing language inside Santa AI also updates website language if supported
  langSelect.addEventListener("change", () => {
    const chosen = langSelect.value;
    if (LANG_PACK[chosen]) {
      applyBotLanguage(chosen, true);
      if (window.BFW_I18N && typeof window.BFW_I18N.setLang === "function") {
        const supported = (window.BFW_I18N.LANGUAGES || []).some((l) => l.code === chosen);
        if (supported && window.BFW_I18N.getLang() !== chosen) {
          window.BFW_I18N.setLang(chosen);
        }
      }
    }
  });

  // Initialize Santa AI language & chips to match the current website language
  syncBotLangFromSite(false);
  renderChipsForLang(botLang);

  /* ---------------- 5. Visual Effects & Poses ---------------- */
  const ACTION_CLASSES = ["is-waving", "is-jumping", "is-dancing", "is-bouncing", "is-ecstatic", "is-angry"];
  let emotionTimer, bubbleTimer, poseOverrideTimer, angryTimer;
  let isHovering = false;
  let isChatOpen = false;
  let isAngry = false;
  let chatInitialized = false;
  let lastTap = 0;
  let recentClicks = [];

  const ANGRY_LINES = [
    "Hey! Easy on the clicks! You are poking my belly!",
    "GRRR! Stop over-clicking me! Santa is getting angry!",
    "HO HO NO!! Too many clicks! Give Santa a second to cool down!"
  ];

  function calmDownSanta(announceInChat) {
    isAngry = false;
    clearTimeout(angryTimer);
    root.classList.remove("is-angry");
    aiPanel.classList.remove("is-angry");
    recentClicks = [];
    aiAvatar.src = POSES.hi;
    if (isChatOpen) {
      santaImg.src = POSES.hi;
      if (announceInChat) {
        sparkleBurst(8);
        appendMessage("bot", {
          pose: POSES.party,
          text: "Aww, forgiven! Deep breath... I am calm and happy again! How can I help you with our handmade candles?"
        });
      }
    } else if (!reduceMotion) {
      santaImg.src = state.isStopped ? POSES.base : POSES.walk;
    }
  }

  function triggerAngrySanta(clickCount) {
    isAngry = true;
    closeGreetingCard();
    clearActionClasses();
    root.classList.remove("is-walking", "is-running");
    root.classList.add("is-angry");
    aiPanel.classList.add("is-angry");
    root.style.setProperty("--santa-flip", "1");

    santaImg.src = POSES.angry;
    aiAvatar.src = POSES.angry;
    state.pauseUntil = performance.now() + 4500;

    const lvl = clickCount >= 8 ? 2 : (clickCount >= 6 ? 1 : 0);
    const msg = ANGRY_LINES[lvl];

    if (isChatOpen) {
      appendMessage("bot", {
        pose: POSES.angry,
        text: `${msg} Ask your candle question nicely or tap below to calm me down!`,
        actions: [
          { label: "Sorry Santa!", primary: true, onClick: () => calmDownSanta(true) }
        ]
      });
    } else {
      showBubble(msg, 4200);
    }

    clearTimeout(angryTimer);
    angryTimer = setTimeout(() => {
      if (isAngry) calmDownSanta(false);
    }, 4500);
  }

  function clearActionClasses() {
    ACTION_CLASSES.forEach((c) => root.classList.remove(c));
  }

  function showEmotion(icon, duration = 2000) {
    emotionEl.textContent = icon;
    emotionEl.classList.add("is-show");
    clearTimeout(emotionTimer);
    emotionTimer = setTimeout(() => emotionEl.classList.remove("is-show"), duration);
  }

  function showBubble(text, duration = 3800) {
    if (isChatOpen) return;
    bubbleText.textContent = text;
    bubble.classList.add("is-open");
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      if (!isHovering) bubble.classList.remove("is-open");
    }, duration);
  }

  function sparkleBurst(count = 6) {
    if (reduceMotion) return;
    const rect = santaBtn.getBoundingClientRect();
    for (let i = 0; i < count; i++) {
      const star = document.createElement("span");
      star.className = "santa-sparkle";
      star.textContent = ["", "", "⭐"][i % 3];
      star.style.left = `${rect.left + rect.width / 2}px`;
      star.style.top = `${rect.top + rect.height / 3}px`;
      star.style.setProperty("--dx", `${Math.round(Math.random() * 130 - 65)}px`);
      star.style.setProperty("--dy", `${Math.round(Math.random() * -110 - 20)}px`);
      document.body.appendChild(star);
      setTimeout(() => star.remove(), 900);
    }
  }

  function giftBurst() {
    const rect = santaBtn.getBoundingClientRect();
    const gift = document.createElement("span");
    gift.className = "santa-gift";
    gift.textContent = "";
    gift.style.left = `${rect.left + rect.width * 0.42}px`;
    gift.style.top = `${rect.top + 6}px`;
    document.body.appendChild(gift);
    setTimeout(() => gift.remove(), 1100);
    sparkleBurst(8);
  }

  function openGreetingCard(cardIdx) {
    const data = GREETING_CARDS[typeof cardIdx === "number" ? cardIdx : Math.floor(Math.random() * GREETING_CARDS.length)];
    cardBackdrop.querySelector(".santa-card-badge").textContent = data.badge;
    cardBackdrop.querySelector(".santa-card-img").src = data.img;
    cardBackdrop.querySelector(".santa-card-title").textContent = data.title;
    cardBackdrop.querySelector(".santa-card-msg").textContent = data.msg;
    cardBackdrop.classList.add("is-open");
  }
  function closeGreetingCard() { cardBackdrop.classList.remove("is-open"); }
  cardBackdrop.querySelector(".santa-card-close").addEventListener("click", closeGreetingCard);
  cardBackdrop.querySelector("[data-close-card]").addEventListener("click", closeGreetingCard);
  cardBackdrop.addEventListener("click", (e) => { if (e.target === cardBackdrop) closeGreetingCard(); });

  /* ---------------- 6. Always-Animated Continuous Walk & Run Engine ---------------- */
  const state = {
    x: 20,
    targetX: 280,
    mode: "walk",          // "walk" | "run"
    forcedMode: "auto",    // "auto" | "walk" | "run"
    isStopped: false,
    pauseUntil: 0,
    lastFrame: 0,
    lastPuff: 0,
    stopCount: 0,
    facingRight: true
  };

  function getBounds() {
    const pad = window.innerWidth <= 600 ? 10 : 18;
    const width = window.innerWidth <= 600 ? 96 : 118;
    const maxX = Math.max(pad + 60, window.innerWidth - width - pad);
    return { minX: pad, maxX };
  }

  function pickNextDestination(forceMode) {
    const { minX, maxX } = getBounds();
    const span = maxX - minX;
    const mid = minX + span * 0.5;
    // Always travel meaningfully across the screen (opposite half)
    const goRight = state.x < mid;
    const margin = Math.min(40, span * 0.12);
    const nextX = goRight
      ? mid + Math.random() * (maxX - mid - margin) + margin
      : minX + Math.random() * (mid - minX - margin);

    state.targetX = Math.max(minX, Math.min(maxX, Math.round(nextX)));

    if (forceMode === "run" || forceMode === "walk") {
      state.mode = forceMode;
    } else if (state.forcedMode === "run" || state.forcedMode === "walk") {
      state.mode = state.forcedMode;
    } else {
      // Alternate naturally between Walk and Run so both animations shine continuously
      state.mode = state.mode === "walk" ? "run" : "walk";
    }
    syncModeUI();
  }

  function syncModeUI() {
    const isRun = state.mode === "run";
    headerStopBtn.textContent = state.isStopped ? "▶ Play" : "⏸ Stop";
    speedToggle.textContent = state.forcedMode === "run"
      ? " Walk"
      : (state.forcedMode === "walk" ? " Run" : (isRun ? " Walk" : " Run"));
  }

  function setStopped(stopped) {
    state.isStopped = Boolean(stopped);
    if (state.isStopped) {
      root.classList.remove("is-walking", "is-running");
      root.style.setProperty("--santa-flip", "1");
      santaImg.src = POSES.base;
      showEmotion("", 1600);
    } else {
      state.pauseUntil = 0;
      if (!isChatOpen && !isHovering && !reduceMotion) {
        santaImg.src = POSES.walk;
      }
      showEmotion(state.mode === "run" ? "" : "", 1600);
    }
    syncModeUI();
  }

  function triggerExpressivePose(poseSrc, animClass, emote, durationMs = 1300) {
    clearActionClasses();
    root.classList.remove("is-walking", "is-running");
    if (animClass) root.classList.add(animClass);
    santaImg.src = poseSrc;
    aiAvatar.src = poseSrc;
    root.style.setProperty("--santa-flip", "1");
    if (emote) showEmotion(emote, durationMs);
    clearTimeout(poseOverrideTimer);
    poseOverrideTimer = setTimeout(() => {
      clearActionClasses();
      if (!isChatOpen && !isHovering && !reduceMotion) {
        santaImg.src = POSES.walk;
      }
    }, durationMs);
  }

  function dropBootPuff(movingRight, isRun) {
    if (reduceMotion || document.hidden) return;
    const rect = santaBtn.getBoundingClientRect();
    const puff = document.createElement("span");
    puff.className = "santa-sparkle";
    puff.textContent = isRun ? "" : "";
    puff.style.left = `${rect.left + rect.width * (movingRight ? 0.25 : 0.75)}px`;
    puff.style.top = `${rect.bottom - 16}px`;
    puff.style.setProperty("--dx", `${movingRight ? -26 : 26}px`);
    puff.style.setProperty("--dy", `${isRun ? -22 : -14}px`);
    document.body.appendChild(puff);
    setTimeout(() => puff.remove(), 750);
  }

  const isHomePage = (document.body && document.body.getAttribute("data-page")) === "home";
  const SANTA_BOT_KEY = "bfw_santa_bot_enabled";
  let botRevealed = !isHomePage;

  function isBotEnabledByAdmin() {
    try {
      return localStorage.getItem(SANTA_BOT_KEY) !== "false";
    } catch (_) {
      return true;
    }
  }

  function applyAdminBotVisibility() {
    const enabled = isBotEnabledByAdmin();
    root.style.display = enabled ? "" : "none";
    aiPanel.style.display = enabled ? "" : "none";
    cardBackdrop.style.display = enabled ? "" : "none";
    if (!enabled && isChatOpen) closeChat();
    if (!enabled) closeGreetingCard();
    document.querySelectorAll("[data-open-santa-ai], .bfw-open-santa-btn").forEach((el) => {
      el.style.display = enabled ? "" : "none";
    });
  }

  function syncBotScrollVisibility() {
    if (!isBotEnabledByAdmin()) {
      root.classList.remove("is-visible");
      root.style.pointerEvents = "none";
      return;
    }
    const shouldShow = !isHomePage || isChatOpen || window.scrollY > Math.max(220, window.innerHeight * 0.45);
    const firstReveal = shouldShow && !botRevealed;
    botRevealed = shouldShow;
    root.classList.toggle("is-visible", shouldShow);
    root.style.pointerEvents = shouldShow ? "" : "none";
    if (firstReveal && !isChatOpen) {
      setTimeout(() => {
        if (!isChatOpen && botRevealed && isBotEnabledByAdmin()) showBubble(LANG_PACK[botLang].greet, 4000);
      }, 450);
    }
  }

  function startMotionLoop() {
    const { minX, maxX } = getBounds();
    state.x = minX;
    state.targetX = Math.min(maxX, Math.max(minX + 160, Math.round(window.innerWidth * 0.72)));
    state.mode = "walk";
    root.style.setProperty("--santa-x", `${state.x}px`);
    syncModeUI();
    syncBotScrollVisibility();
    window.addEventListener("scroll", syncBotScrollVisibility, { passive: true });

    if (!isHomePage) {
      setTimeout(() => {
        if (!isChatOpen) showBubble(LANG_PACK[botLang].greet, 4000);
      }, 900);
    }

    if (reduceMotion) {
      santaImg.src = POSES.hi;
      return;
    }

    function tick(now) {
      if (!state.lastFrame) state.lastFrame = now;
      const dt = Math.min(0.05, (now - state.lastFrame) / 1000);
      state.lastFrame = now;

      const pausedByUser = !isBotEnabledByAdmin() || !botRevealed || state.isStopped || isHovering || isChatOpen || isAngry || document.hidden;
      const pausedAtWaypoint = now < state.pauseUntil;

      if (!pausedByUser && !pausedAtWaypoint) {
        const diff = state.targetX - state.x;
        const dist = Math.abs(diff);
        const isRun = state.mode === "run";
        const speed = isRun ? 158 : 70; // px/sec

        if (dist <= 4) {
          // Reached waypoint: quick lively 1.15s pose, then immediately pick next walk/run target!
          state.stopCount += 1;
          const wp = WAYPOINT_POSES[state.stopCount % WAYPOINT_POSES.length];
          triggerExpressivePose(wp.pose, wp.anim, wp.emote, 1100);
          if (state.stopCount % 3 === 1 && !isChatOpen) {
            showBubble(ROAM_GREETINGS[state.stopCount % ROAM_GREETINGS.length], 3400);
          }
          pickNextDestination();
          state.pauseUntil = now + 1150;
        } else {
          const dir = diff > 0 ? 1 : -1;
          state.facingRight = dir > 0;
          state.x += dir * Math.min(dist, speed * dt);

          root.style.setProperty("--santa-x", `${state.x.toFixed(1)}px`);
          root.style.setProperty("--santa-flip", state.facingRight ? "1" : "-1");

          if (santaImg.src !== POSES.walk) santaImg.src = POSES.walk;
          clearActionClasses();
          root.classList.toggle("is-running", isRun);
          root.classList.toggle("is-walking", !isRun);

          // Snow / sparkle trail behind boots
          const puffGap = isRun ? 320 : 560;
          if (now - state.lastPuff > puffGap) {
            state.lastPuff = now;
            dropBootPuff(state.facingRight, isRun);
          }
        }
      } else if (pausedByUser) {
        root.classList.remove("is-walking", "is-running");
      }

      window.requestAnimationFrame(tick);
    }

    window.requestAnimationFrame(tick);
  }

  window.addEventListener("resize", () => {
    const { minX, maxX } = getBounds();
    if (state.x > maxX) {
      state.x = maxX;
      root.style.setProperty("--santa-x", `${state.x}px`);
    }
    if (state.targetX > maxX || state.targetX < minX) {
      pickNextDestination();
    }
  });

  /* ---------------- 7. Santa AI Assistant Brain ---------------- */
  function appendMessage(role, contentObj) {
    const row = document.createElement("div");
    row.className = `santa-chat-row santa-chat-row--${role}`;

    const msgBubble = document.createElement("div");
    msgBubble.className = "santa-chat-bubble";

    if (typeof contentObj === "string") {
      msgBubble.textContent = contentObj;
    } else {
      const p = document.createElement("div");
      p.textContent = contentObj.text;
      msgBubble.appendChild(p);

      if (Array.isArray(contentObj.products) && contentObj.products.length) {
        const list = document.createElement("div");
        list.className = "santa-product-list";
        contentObj.products.forEach((item) => {
          const card = document.createElement("a");
          card.className = "santa-product-card";
          card.href = `shop.html#${encodeURIComponent(item.id)}`;

          const img = document.createElement("img");
          img.src = item.image;
          img.alt = item.name;
          img.loading = "lazy";

          const info = document.createElement("div");
          info.className = "santa-product-info";

          if (item.rankLabel || item.badge) {
            const badge = document.createElement("span");
            badge.className = "santa-product-badge";
            badge.textContent = item.rankLabel || item.badge;
            info.appendChild(badge);
          }

          const name = document.createElement("span");
          name.className = "santa-product-name";
          name.textContent = item.name;

          const desc = document.createElement("span");
          desc.className = "santa-product-desc";
          desc.textContent = item.description;

          info.appendChild(name);
          info.appendChild(desc);
          card.appendChild(img);
          card.appendChild(info);
          list.appendChild(card);
        });
        msgBubble.appendChild(list);
      }

      if (Array.isArray(contentObj.actions) && contentObj.actions.length) {
        const actWrap = document.createElement("div");
        actWrap.className = "santa-chat-actions";
        contentObj.actions.forEach((act) => {
          if (act.onClick) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `santa-chat-action-btn${act.primary ? " santa-chat-action-btn--primary" : ""}`;
            btn.textContent = act.label;
            btn.addEventListener("click", act.onClick);
            actWrap.appendChild(btn);
          } else {
            const link = document.createElement("a");
            link.className = `santa-chat-action-btn${act.primary ? " santa-chat-action-btn--primary" : ""}`;
            link.href = act.href;
            if (act.external) {
              link.target = "_blank";
              link.rel = "noopener noreferrer";
            }
            link.textContent = act.label;
            actWrap.appendChild(link);
          }
        });
        msgBubble.appendChild(actWrap);
      }
    }

    row.appendChild(msgBubble);
    aiMessages.appendChild(row);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return row;
  }

  function showTypingIndicator() {
    const row = document.createElement("div");
    row.className = "santa-chat-row santa-chat-row--bot";
    row.innerHTML = `<div class="santa-chat-bubble santa-typing" aria-label="Santa is typing"><span></span><span></span><span></span></div>`;
    aiMessages.appendChild(row);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return row;
  }

  function generateAIReply(rawQuery) {
    const q = rawQuery.trim().toLowerCase();
    const detected = detectIndianLang(rawQuery);
    if (detected !== botLang && LANG_PACK[detected]) {
      botLang = detected;
      langSelect.value = detected;
      aiInput.placeholder = LANG_PACK[detected].placeholder;
    }
    const L = LANG_PACK[botLang] || LANG_PACK.en;
    const products = getProducts();

    // If user selected or typed an Indian language (non-English), reply natively in that Indian language!
    if (botLang !== "en" && !/\b(stop|pause|walk|run|sprint)\b/.test(q)) {
      if (/\b(hi|hello|hey|vanakkam|namaste|namaskaram|namaskara|nomoshkar|kem cho|merry|christmas)\b|வணக்கம்|नमस्ते|నమస్కారం|നമസ്കാരം|ನಮಸ್ಕಾರ|নমস্কার|નમસ્તે/.test(q)) {
        return { pose: POSES.hi, text: L.greet, actions: [{ label: "Shop ", href: "shop.html", primary: true }, { label: "Contact ", href: "contact.html" }] };
      }
      if (/\b(price|cost|rate|vilai|kitna)\b|விலை|कीमत|ధర|വില|ಬೆಲೆ|दाम|કિંમત/.test(q)) {
        return { pose: POSES.scroll, text: L.price, actions: [{ label: "WhatsApp ", href: buildWhatsAppUrl(rawQuery), external: true, primary: true }, { label: "Contact ", href: "contact.html" }] };
      }
      if (/\b(gift|bulk|custom|wedding|hamper|xmas|christmas)\b|பரிசு|उपहार|గిఫ్ట్|സമ്മാനം|ಉಡುಗೊರೆ|भेटवस्तू|উপহার|ભેટ/.test(q)) {
        return { pose: POSES.winkGift, text: L.gifts, actions: [{ label: "Contact ", href: "contact.html", primary: true }, { label: "Shop ", href: "shop.html" }] };
      }
      if (/\b(contact|phone|whatsapp|where|location|address)\b|தொடர்பு|संपर्क|సంప్రదించండి|ബന്ധപ്പെടാം|ಸಂಪರ್ಕಿಸಿ|যোগাযোগ|સંપર્ક/.test(q)) {
        return { pose: POSES.hi, text: L.contact, actions: [{ label: "Contact ", href: "contact.html", primary: true }, { label: "WhatsApp ", href: buildWhatsAppUrl(rawQuery), external: true }] };
      }
      if (/\b(candle|rose|tulip|diya|bubble|shop|product|popular|top|best)\b|மெழுகுவர்த்தி|मोमबत्ती|క్యాండిల్|മെഴുകുതിരി|ಕ್ಯಾಂಡಲ್|मेणबत्ती|মোমবাতি|મીણબત્તી/.test(q)) {
        return { pose: POSES.walk, text: L.candles, products: getTopPopularCandles(5), actions: [{ label: "Shop ", href: "shop.html", primary: true }, { label: "Contact ", href: "contact.html" }] };
      }
      return { pose: POSES.cheer, text: L.fallback, actions: [{ label: "Shop ", href: "shop.html", primary: true }, { label: "WhatsApp ", href: buildWhatsAppUrl(rawQuery), external: true }] };
    }

    // 0. Trained Conversational Greetings, Compliments & Everyday Customer Q&A
    if (/\b(sorry|forgive|calm down|chill|relax|my bad|apologize|apologies)\b/.test(q)) {
      calmDownSanta(false);
      sparkleBurst(8);
      return {
        pose: POSES.party,
        text: "Aww, no worries at all — forgiven! Happy Santa is back! How can I help you explore our handmade candles today?",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") }
        ]
      };
    }

    if (/\b(angry|mad|upset|grumpy|why are you angry)\b/.test(q)) {
      return {
        pose: POSES.angry,
        text: "Hmph! I only get grumpy when someone over-clicks and pokes me too fast! Say 'sorry' or ask about our handmade candles and I will smile right away!",
        actions: [
          { label: "Sorry Santa!", primary: true, onClick: () => calmDownSanta(true) },
          { label: "Top Popular Candles", onClick: () => handleUserQuery("Show me popular candles") }
        ]
      };
    }

    if (/\b(how are you|how r u|how are u|how're you|how do you do|how is it going|how's it going|what's up|whats up|wassup|how you doing|hru)\b/.test(q)) {
      triggerExpressivePose(POSES.hi, "is-waving", "", 1500);
      return {
        pose: POSES.hi,
        text: "Hello! I am doing great, thank you for asking! Always bright and ready to help you find the perfect handmade candle. How are you doing today?",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Candle Types", onClick: () => handleUserQuery("What are candle types?") }
        ]
      };
    }

    if (/^(hi+|hello+|hey+|hlo+|helo+|hai+|good morning|good afternoon|good evening|namaste|vanakkam|greetings)(\s+(santa|bot|ai|there|friend|bro|dear|team))?[\s!.,?]*$/i.test(q)) {
      triggerExpressivePose(POSES.hi, "is-waving", "", 1500);
      return {
        pose: POSES.hi,
        text: "Hello! Welcome to Blooms & Flame Wax. I am Santa AI, your friendly candle assistant. How can I help you today? Ask me about candle types, prices, popular candles, or custom colours!",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Candle Types", onClick: () => handleUserQuery("What are candle types?") }
        ]
      };
    }

    if (/\b(i am fine|i'm fine|im fine|i am good|i'm good|im good|doing good|doing great|all good|i am great|pretty good)\b/.test(q)) {
      return {
        pose: POSES.cheer,
        text: "So glad to hear you are doing great! Let me know what you are looking for today — I can show off our top popular candles, explain candle types, or share pricing & custom colours.",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Custom Colours", onClick: () => handleUserQuery("Custom colours and fragrances") }
        ]
      };
    }

    if (/\b(candle types|types of candle|types of candles|what are candle|what kind of candle|what kinds of candle|varieties|categories|what candles do you)\b/.test(q)) {
      return {
        pose: POSES.scroll,
        text: "We hand-pour 4 signature candle types in our Kattangudi studio:\n1) Floral Blooms — sculpted roses, tulips, daisies, lotuses & daffodils.\n2) Love & Gifting — romantic keepsakes like God of Love Couple Rose, Peony Heart & Holding Hands Heart.\n3) Sculpted Bubbles — modern decor pieces like Mint Bubble Cube, Peach Bubble Sphere & Marigold Bubble Ball.\n4) Festive Diyas — colourful wax-filled terracotta diyas packed in gift boxes.",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Browse All 16 Candles", href: "shop.html" }
        ]
      };
    }

    if (/\b(beautiful|beatutifull|beautifull|beutiful|cute|lovely|handsome|pretty|adorable|looking good|looks good|look like|looks nice|so nice|so cute)\b/.test(q)) {
      sparkleBurst(10);
      triggerExpressivePose(POSES.party, "is-ecstatic", "", 1600);
      return {
        pose: POSES.party,
        text: "Aww, thank you so much! You just made my day! Our handmade candles are crafted with the same love and detail so they look just as beautiful in your home.",
        actions: [
          { label: "See Top Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") }
        ]
      };
    }

    if (/\b(wow+|woow+|woah+|whoa+|amazing|awesome|fantastic|superb|wonderful|omg|mind blowing|incredible)\b/.test(q)) {
      sparkleBurst(8);
      triggerExpressivePose(POSES.cheer, "is-jumping", "", 1400);
      return {
        pose: POSES.cheer,
        text: "Right?! Every single petal and bubble is hand-poured in small batches at our Kattangudi studio — no factory shortcuts! Would you like to see our Top 5 Popular Candles or ask about custom colours?",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Custom Colours", onClick: () => handleUserQuery("Custom colours and fragrances") }
        ]
      };
    }

    if (/^(why|why\?+|reason|reasons|tell me why|why blooms|why handmade|why soy|why choose)[\s!.,?]*$/i.test(q) || /\b(why handmade|why soy|why choose|why blooms|why this)\b/.test(q)) {
      return {
        pose: POSES.scroll,
        text: "Great question! Here is why customers love Blooms & Flame Wax:\n1) Small-Batch Hand-Poured (since 1999 in Kattangudi) — every sculpted petal stays crisp and unique.\n2) Clean Soy & Artisanal Wax — gives a steady, warm glow.\n3) Custom Event Colours — we match your exact wedding, birthday, or festive theme.\nAsk me 'candle care' if you also want the reasons behind wick trimming and burning tips!",
        actions: [
          { label: "Candle Care Reasons", primary: true, onClick: () => handleUserQuery("Candle care tips and reasons") },
          { label: "Top Popular Candles", onClick: () => handleUserQuery("Show me popular candles") }
        ]
      };
    }

    if (/\b(who are you|what is your name|whats your name|your name|are you a bot|are you ai|what can you do|introduce yourself)\b/.test(q)) {
      return {
        pose: POSES.hi,
        text: "Hello! I am Santa AI, the virtual assistant for Blooms & Flame Wax (hand-poured candles made in Kattangudi, Tamil Nadu since 1999). I can show our top candles, explain candle types & prices, guide you on gifts & custom colours, or connect you directly to our makers!",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Help Center", onClick: () => handleUserQuery("Help center support") }
        ]
      };
    }

    if (/\b(bye|goodbye|good bye|see you|good night|goodnight|take care|cya)\b/.test(q)) {
      return {
        pose: POSES.hi,
        text: "Goodbye! Thank you for chatting with Blooms & Flame Wax. Wishing you a warm and glowing day — feel free to come back anytime!"
      };
    }

    if (/^(ok|okay|k|kk|sure|alright|got it|cool|nice|super|great|fine)[\s!.,?]*$/i.test(q)) {
      return {
        pose: POSES.cheer,
        text: "Awesome! If you need anything else — like candle types, prices, top popular candles, or candle care tips — just type your question anytime.",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") }
        ]
      };
    }

    // 1a. Help Center, Product Guidance, Custom Colours & Candle Care (with clear reasons)
    if (/\b(help center|help|support|faq|status|track|how to order|ordering)\b/.test(q)) {
      return {
        pose: POSES.scroll,
        text: "Welcome to our Help Center! Here is how we support you:\n1) Ordering: Tap Contact on any candle to pre-fill your enquiry, or message us on WhatsApp (+91 78713 26620).\n2) Enquiry Status: Share your name & product on WhatsApp for an instant update.\n3) Hours: Studio Tue–Sat 10 AM–6 PM IST | WhatsApp Daily 9 AM–9 PM IST.\n4) Delivery: Pan-India cushioned packaging so sculpted petals arrive safely.",
        actions: [
          { label: "WhatsApp Help", href: buildWhatsAppUrl("Hello Blooms & Flame Wax Help Center! I need assistance with: " + rawQuery), external: true, primary: true },
          { label: "Contact Form", href: "contact.html#contact-form" }
        ]
      };
    }

    if (/\b(guidance|guide|recommend|suggest|which candle|best for|occasion|choose|choosing)\b/.test(q)) {
      return {
        pose: POSES.hi,
        text: "Product Guidance — here is how to pick the right candle and why:\n• Weddings & Anniversaries: God of Love Couple Rose or Peony Heart (romantic sculpted keepsakes that guests remember).\n• Home Decor & Tables: Aqua Rose Bloom, Tulip Bouquet, or Mint Bubble Cube (modern sculptural shapes that look elegant even unlit).\n• Festivals & Pooja: Festive Diya Gift Box or Scarlet Lotus (traditional warmth packed ready to gift).\n• Return Gifts: Blush Daisy, Ivory & Teal Daisy, or Marigold Bubble Ball (compact, budget-friendly, and individually sealed).",
        actions: [
          { label: "Browse All 16 Candles", href: "shop.html", primary: true },
          { label: "Ask for Custom Pick", href: buildWhatsAppUrl("Hello! Please guide me on choosing candles for my occasion."), external: true }
        ]
      };
    }

    if (/\b(custom|colour|color|colors|colours|shade|fragrance|scent|smell|personalize|theme)\b/.test(q)) {
      return {
        pose: POSES.winkGift,
        text: "Custom Colours & Fragrances:\nYes! Because we hand-pour every batch in small quantities at our Kattangudi studio, we can match your exact wedding, birthday, or festive colour theme (pastels, crimson, ivory, mint, marigold, and more) and pair it with your preferred fragrance.\nReason we recommend booking a few days early: handmade soy & artisanal wax needs slow curing time so colours stay smooth and crisp without cracks.",
        actions: [
          { label: "Request Custom Colours", href: buildWhatsAppUrl("Hello Blooms & Flame Wax! I want custom candle colours/fragrances: " + rawQuery), external: true, primary: true },
          { label: "Contact Form", href: "contact.html#contact-form" }
        ]
      };
    }

    if (/\b(care|wick|trim|burn|melt|soot|smoke|tunnel|dish|plate|sunlight|draft|how to use|maintain)\b/.test(q)) {
      return {
        pose: POSES.cheer,
        text: "Candle Care Tips & The Reasons Behind Them:\n1) Trim the wick to 5 mm before every lighting — Reason: a shorter wick gives a steady, clean flame and prevents black smoke or soot.\n2) Always place sculpted/floral candles on a heat-safe dish — Reason: pillar & floral wax melts outward rather than inside a jar, so a dish protects your table.\n3) Keep away from fans & AC drafts — Reason: moving air causes uneven melting (tunneling) and faster wax burn.\n4) Store away from direct sunlight — Reason: UV heat can soften soy wax and fade handmade colours.",
        actions: [
          { label: "Ask Care Question", href: buildWhatsAppUrl("Hello! I have a candle care question: " + rawQuery), external: true, primary: true },
          { label: "Explore Candles", href: "shop.html" }
        ]
      };
    }

    // 1. Live Motion & Fun Animation Commands
    if (/\b(stop|pause|stay|freeze|halt|rest)\b/.test(q)) {
      setStopped(true);
      return {
        pose: POSES.base,
        text: "Ho Ho Ho!  I've stopped right here and will stay put! Tap ▶ anytime or type 'walk' or 'run' to get me moving again.",
        actions: [
          { label: "Resume Walk ", primary: true, onClick: () => handleUserQuery("walk") },
          { label: "Start Running ", onClick: () => handleUserQuery("run") }
        ]
      };
    }

    if (/\b(start|resume|move|go)\b/.test(q) && state.isStopped) {
      setStopped(false);
      return {
        pose: POSES.hi,
        text: "Ho Ho Ho! I'm back on my feet and moving across the screen again! ",
        actions: [
          { label: "Watch Me Move ", primary: true, onClick: () => closeChat() }
        ]
      };
    }

    if (/\b(run|sprint|fast|jog|race)\b/.test(q)) {
      state.isStopped = false;
      state.forcedMode = "run";
      state.mode = "run";
      state.pauseUntil = 0;
      syncModeUI();
      triggerExpressivePose(POSES.cheer, "is-jumping", "", 900);
      return {
        pose: POSES.cheer,
        text: "Ho Ho Ho! Turbo sleigh-boots activated!  Close this chat or watch below — I'm sprinting across the website now!",
        actions: [
          { label: "Watch Me Run! ", primary: true, onClick: () => closeChat() },
          { label: "Switch to Walk ", onClick: () => handleUserQuery("walk") }
        ]
      };
    }

    if (/\b(walk|slow|stroll)\b/.test(q)) {
      state.isStopped = false;
      state.forcedMode = "walk";
      state.mode = "walk";
      state.pauseUntil = 0;
      syncModeUI();
      return {
        pose: POSES.walkPose,
        text: "Got it! Switching to a calm festive stroll across the page. ",
        actions: [
          { label: "Watch Me Walk ", primary: true, onClick: () => closeChat() },
          { label: "Auto Walk + Run ", onClick: () => { state.forcedMode = "auto"; state.isStopped = false; syncModeUI(); closeChat(); } }
        ]
      };
    }

    if (/\b(dance|party|jump|celebrate)\b/.test(q)) {
      triggerExpressivePose(POSES.dance, "is-dancing", "", 2200);
      sparkleBurst(10);
      return {
        pose: POSES.dance,
        text: "Woohoo! Jingle bells & candle glow — Santa is dancing for you! "
      };
    }

    if (/\b(card|surprise|greeting card)\b/.test(q)) {
      giftBurst();
      setTimeout(() => openGreetingCard(), 350);
      return {
        pose: POSES.winkGift,
        text: "Opening a special Christmas Greeting Card from Blooms & Flame Wax! "
      };
    }

    // 2. Popular / Top / Best Sellers Showcase (show top candles off first!)
    if (/\b(popular|best|bestseller|bestsellers|top|trending|featured|famous|show off|showcase|collection|catalog|catalogue|all candles|show me candles)\b/.test(q)) {
      const topCandles = getTopPopularCandles(5);
      return {
        pose: POSES.scroll,
        text: "Here are our Top 5 Popular Hand-Poured Candles from Blooms & Flame Wax — tap any candle to view it in our shop:",
        products: topCandles,
        actions: [
          { label: "View All 16 Candles", href: "shop.html", primary: true },
          { label: "Custom / Bulk Order", href: "contact.html" }
        ]
      };
    }

    // 3. Direct Product Search
    const STOP_WORDS = new Set([
      "the", "for", "and", "show", "candle", "candles", "want", "looking", "need", "have", "you", "your", "me", "some",
      "how", "are", "what", "who", "why", "where", "when", "can", "will", "good", "fine", "well", "nice", "hello", "hey",
      "from", "this", "that", "with", "about", "please", "tell", "give", "much", "does", "make", "made", "best", "top"
    ]);
    const matchedProducts = products.filter((p) => {
      const hay = `${p.name} ${p.category} ${p.description} ${p.badge || ""}`.toLowerCase();
      const words = q.split(/\s+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w));
      if (!words.length) return false;
      return words.some((w) => hay.includes(w));
    });

    if (matchedProducts.length > 0 && !/\b(where|location|address|phone|whatsapp|contact|care|burn|wick)\b/.test(q)) {
      const top = matchedProducts.slice(0, 4);
      return {
        pose: POSES.winkGift,
        text: `I found ${matchedProducts.length} handmade candle${matchedProducts.length > 1 ? "s" : ""} matching your search:`,
        products: top,
        actions: [
          { label: "Browse Full Shop", href: "shop.html", primary: true },
          { label: "Enquire on WhatsApp", href: buildWhatsAppUrl(`Hi Blooms & Flame Wax! I'm interested in ${top.map((t) => t.name).join(", ")}.`), external: true }
        ]
      };
    }

    // 3b. General Shop / Candles query
    if (/\b(shop|candle|candles|all|show)\b/.test(q)) {
      const topCandles = getTopPopularCandles(5);
      return {
        pose: POSES.scroll,
        text: "Here are our Top 5 Popular Hand-Poured Candles from our Kattangudi studio — tap any candle to explore:",
        products: topCandles,
        actions: [
          { label: "View All 16 Candles", href: "shop.html", primary: true },
          { label: "Custom Order", href: "contact.html" }
        ]
      };
    }

    // 4. Gifts / Christmas / Wedding / Return Gifts / Bulk / Custom
    if (/\b(gift|gifts|christmas|xmas|wedding|return|bulk|custom|colour|color|hamper|event|festival|diwali|deepavali)\b/.test(q)) {
      const picks = products.filter((p) => ["god-of-love", "festive-diya-gift-box", "peony-heart"].includes(p.id));
      return {
        pose: POSES.winkGift,
        text: "We specialize in custom Wedding, Return Gift & Christmas candle hampers!  You can choose custom colours, quantities, and gift boxing — shipped across India.",
        products: picks.length ? picks : products.slice(0, 2),
        actions: [
          { label: "WhatsApp for Bulk Quote ", href: buildWhatsAppUrl("Hi Blooms & Flame Wax! I'd like to enquire about custom / bulk gift candles."), primary: true, external: true },
          { label: "Contact Form ", href: "contact.html" }
        ]
      };
    }

    // 5. Price / Cost / Buy / Order
    if (/\b(price|cost|rate|how much|buy|order|shipping|deliver|delivery)\b/.test(q)) {
      return {
        pose: POSES.scroll,
        text: `Because every candle is hand-poured in small batches (with custom colour & bulk gift options), pricing depends on the design and quantity. Message our makers directly on WhatsApp (${STORE.phone}) for instant pricing & shipping across India!`,
        actions: [
          { label: "Get Price on WhatsApp ", href: buildWhatsAppUrl("Hi Blooms & Flame Wax! Could you share prices and availability for your candles?"), primary: true, external: true },
          { label: "Send Enquiry ", href: "contact.html" }
        ]
      };
    }

    // 6. Location / Contact / Phone / WhatsApp / About
    if (/\b(where|location|address|studio|tamil|kattangudi|contact|phone|call|whatsapp|number|about|story|who)\b/.test(q)) {
      return {
        pose: POSES.hi,
        text: `Blooms & Flame Wax has been hand-pouring artisanal candles since ${STORE.est} at ${STORE.address}. Reach our handmade team directly at ${STORE.phone}!`,
        actions: [
          { label: "Chat on WhatsApp ", href: buildWhatsAppUrl("Hi Blooms & Flame Wax!"), primary: true, external: true },
          { label: "Contact Page ", href: "contact.html" },
          { label: "Our Story ", href: "about.html" }
        ]
      };
    }

    // 7. Candle Care
    if (/\b(care|burn|wick|melt|tip|tips|wax|soy|scent|smell)\b/.test(q)) {
      return {
        pose: POSES.secret,
        text: " Santa's Candle Care Tips: Trim the wick to ¼ inch before lighting, place sculpted floral candles on a heat-safe dish, allow an even melt pool on the first burn, and keep away from strong drafts for a clean, long glow!"
      };
    }

    // 8. Greetings / Thanks
    if (/\b(hi|hello|hey|merry|christmas|santa|good morning|good afternoon|good evening|namaste|vanakkam)\b/.test(q)) {
      triggerExpressivePose(POSES.hi, "is-waving", "", 1500);
      return {
        pose: POSES.hi,
        text: "Hello! Welcome to Blooms & Flame Wax! Ask me about our top popular candles, custom colours, candle care, or gift boxes — I am happy to help!",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Explore Shop", href: "shop.html" }
        ]
      };
    }

    if (/\b(thank|thanks|awesome|nice|cool|love|great)\b/.test(q)) {
      sparkleBurst(8);
      return {
        pose: POSES.party,
        text: "You're most welcome! Wishing you warm candlelight and joyful moments! "
      };
    }

    // 9. Smart Helpful Fallback
    return {
      pose: POSES.hi,
      text: "Ho Ho Ho! I can help you explore our 16 hand-poured candles (Floral, Love, Sculpted Bubbles & Festive Diyas), plan custom return gifts, share studio contact details, or even run & dance across your screen! What would you like to see?",
      actions: [
        { label: "Popular Candles ", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
        { label: "WhatsApp Makers ", href: buildWhatsAppUrl(`Hi Blooms & Flame Wax! ${rawQuery}`), external: true }
      ]
    };
  }

  function handleUserQuery(text) {
    const clean = (text || "").trim();
    if (!clean) return;
    if (!isChatOpen) openChat();

    appendMessage("user", clean);
    const typingRow = showTypingIndicator();

    setTimeout(() => {
      typingRow.remove();
      const reply = generateAIReply(clean);
      if (reply.pose) aiAvatar.src = reply.pose;
      appendMessage("bot", reply);
    }, 360);
  }

  function openChat() {
    isChatOpen = true;
    bubble.classList.remove("is-open");
    aiPanel.inert = false;
    aiPanel.classList.add("is-open");
    aiPanel.setAttribute("aria-hidden", "false");
    root.style.setProperty("--santa-flip", "1");
    santaImg.src = POSES.hi;
    showEmotion("", 1800);

    if (!chatInitialized) {
      chatInitialized = true;
      appendMessage("bot", {
        text: (LANG_PACK[botLang] || LANG_PACK.en).welcome,
        actions: [
          { label: "Explore Shop ", href: "shop.html", primary: true },
          { label: "Christmas Card ", onClick: () => openGreetingCard(0) }
        ]
      });
    }
    setTimeout(() => aiInput.focus(), 220);
  }

  function closeChat() {
    isChatOpen = false;
    if (document.activeElement && aiPanel.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    aiPanel.inert = true;
    aiPanel.classList.remove("is-open");
    aiPanel.setAttribute("aria-hidden", "true");
    state.pauseUntil = 0;
    if (state.isStopped) santaImg.src = POSES.base;
    else if (!reduceMotion) santaImg.src = POSES.walk;
  }

  /* ---------------- 8. Event Listeners ---------------- */
  root.addEventListener("mouseenter", () => {
    isHovering = true;
    root.style.setProperty("--santa-flip", "1");
    if (!isChatOpen && !isAngry) {
      santaImg.src = POSES.hi;
      showEmotion("", 1600);
      showBubble("Hi! Tap me to chat with Santa AI! ", 2600);
    }
  });

  root.addEventListener("mouseleave", () => {
    isHovering = false;
    if (!isChatOpen && !isAngry && !reduceMotion) {
      santaImg.src = state.isStopped ? POSES.base : POSES.walk;
    }
  });

  // Single click opens Santa AI Chat; Double click opens Greeting Card; Over-clicking (4+ rapid clicks) triggers Angry Santa!
  santaBtn.addEventListener("click", () => {
    const now = Date.now();
    recentClicks = recentClicks.filter((t) => now - t < 3500);
    recentClicks.push(now);

    if (recentClicks.length >= 4) {
      lastTap = now;
      triggerAngrySanta(recentClicks.length);
      return;
    }

    const isDouble = now - lastTap < 340;
    lastTap = now;
    if (isDouble) {
      triggerExpressivePose(POSES.party, "is-ecstatic", "", 2200);
      giftBurst();
      openGreetingCard();
      return;
    }
    if (isChatOpen) closeChat();
    else openChat();
  });

  root.querySelectorAll("[data-open-santa-ai]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openChat();
    });
  });

  aiClose.addEventListener("click", closeChat);

  headerStopBtn.addEventListener("click", () => {
    setStopped(!state.isStopped);
    appendMessage("bot", state.isStopped
      ? "Stopped right here!  Tap ▶ Play anytime to resume walking & running."
      : "Resumed! Santa is back to walking & running across the page! ");
  });

  speedToggle.addEventListener("click", () => {
    state.isStopped = false;
    const next = state.mode === "run" ? "walk" : "run";
    state.forcedMode = next;
    state.mode = next;
    state.pauseUntil = 0;
    syncModeUI();
    showEmotion(next === "run" ? "" : "", 1600);
    appendMessage("bot", next === "run"
      ? "Switched to Run Mode!  Close chat anytime to watch me sprint!"
      : "Switched to Walk Mode!  Smooth festive stroll active.");
  });

  aiForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = aiInput.value;
    aiInput.value = "";
    handleUserQuery(val);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (cardBackdrop.classList.contains("is-open")) closeGreetingCard();
      else if (isChatOpen) closeChat();
    }
  });

  /* ---------------- 9. Live Moment Reactions (Scroll, Cursor Close, Card/Button/Contact Clicks) ---------------- */
  const MOMENT_REACTIONS = [
    { pose: POSES.hi, anim: "is-waving", emote: "", msg: "Hi there! Exploring our candles? " },
    { pose: POSES.jump, anim: "is-jumping", emote: "", msg: "Ooh, lovely choice! " },
    { pose: POSES.dance, anim: "is-dancing", emote: "", msg: "Dancing through Christmas with you! " },
    { pose: POSES.winkGift, anim: "is-bouncing", emote: "", msg: "Tap me for festive gift ideas! ", gift: true },
    { pose: POSES.cheer, anim: "is-dancing", emote: "", msg: "Ho Ho Ho! Happy Holidays! " },
    { pose: POSES.secret, anim: "is-waving", emote: "", msg: "Double-click me for a Christmas Card! " }
  ];

  let lastMomentAt = 0;
  let lastScrollY = window.scrollY;
  let lastNearAt = 0;
  let wasNear = false;

  function reactToMoment(customMsg, preferGift) {
    if (isChatOpen || cardBackdrop.classList.contains("is-open")) return;
    const now = Date.now();
    if (now - lastMomentAt < 2600) return;
    lastMomentAt = now;

    const pick = MOMENT_REACTIONS[Math.floor(Math.random() * MOMENT_REACTIONS.length)];
    state.pauseUntil = performance.now() + 1450;
    triggerExpressivePose(pick.pose, pick.anim, pick.emote, 1450);
    if (customMsg || Math.random() < 0.55) {
      showBubble(customMsg || pick.msg, 2800);
    }
    if (preferGift || pick.gift) giftBurst();
    else sparkleBurst(6);
  }

  // React to scrolling moments (fast scroll or crossing sections)
  window.addEventListener("scroll", () => {
    const dy = Math.abs(window.scrollY - lastScrollY);
    lastScrollY = window.scrollY;
    if (dy > 160 && !isHovering && !isChatOpen) {
      const now = Date.now();
      if (now - lastMomentAt > 5000) {
        lastMomentAt = now;
        // Briefly sprint with excitement when user scrolls quickly!
        state.mode = "run";
        state.pauseUntil = 0;
        syncModeUI();
        showEmotion("", 1600);
        sparkleBurst(4);
      }
    }
  }, { passive: true });

  // React when cursor comes close to Santa
  document.addEventListener("mousemove", (e) => {
    if (reduceMotion || isChatOpen || isHovering) return;
    const rect = santaBtn.getBoundingClientRect();
    const dist = Math.hypot(e.clientX - (rect.left + rect.width / 2), e.clientY - (rect.top + rect.height / 2));
    if (dist < 170) {
      if (!wasNear) {
        wasNear = true;
        const now = Date.now();
        if (now - lastNearAt > 4500) {
          lastNearAt = now;
          showEmotion("", 1500);
          sparkleBurst(4);
        }
      }
    } else {
      wasNear = false;
    }
  }, { passive: true });

  // React to ANY website card, product, button, chip, or Contact/WhatsApp click
  document.addEventListener("click", (e) => {
    if (e.target.closest("#christmas-santa-widget, #santa-ai-panel, #santa-greeting-backdrop")) return;

    const contactEl = e.target.closest('a[href*="contact.html"], .btn--whatsapp, .product-card__link');
    if (contactEl) {
      reactToMoment("Ho Ho Ho! Ready to help with your candle order! ", true);
      return;
    }

    const interactiveEl = e.target.closest(".product-card, .cat-card, .trust-card, .feature, .value, .btn, .chip, [data-cycle-theme]");
    if (interactiveEl) {
      reactToMoment();
    }
  });

  // Expose opener so Footer & Contact "Ask AI Support" buttons open Santa AI Bot directly
  window.BFW_OPEN_SANTA_AI = () => {
    if (isBotEnabledByAdmin()) openChat();
  };

  // Live sync whenever Admin toggles Santa AI Chatbot ON/OFF
  applyAdminBotVisibility();
  window.addEventListener("storage", (e) => {
    if (e.key === SANTA_BOT_KEY) {
      applyAdminBotVisibility();
      syncBotScrollVisibility();
    }
  });
  window.addEventListener("bfw:santa-toggle", () => {
    applyAdminBotVisibility();
    syncBotScrollVisibility();
  });

  // Start always-animated walk & run motion immediately!
  startMotionLoop();
})();
