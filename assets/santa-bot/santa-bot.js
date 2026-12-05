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
    cheer: asset("poses/santa-cheer.png")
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
    "Ho Ho Ho! Tap me to chat with Santa AI! 🎅✨",
    "Looking for a floral candle or gift box? Ask me! 🕯️",
    "Hand-poured in Kattangudi since 1999! 🎄",
    "Need wedding or Christmas return gifts? I can help! 🎁"
  ];

  const WAYPOINT_POSES = [
    { pose: POSES.hi, anim: "is-waving", emote: "👋" },
    { pose: POSES.cheer, anim: "is-jumping", emote: "🥳" },
    { pose: POSES.winkGift, anim: "is-bouncing", emote: "🎁" },
    { pose: POSES.dance, anim: "is-dancing", emote: "🎶" }
  ];

  const QUICK_CHIPS = [
    { label: "🕯️ Popular Candles", query: "Show me popular candles" },
    { label: "🎁 Gift Ideas", query: "Suggest Christmas and return gift candles" },
    { label: "💍 Bulk / Wedding", query: "Tell me about custom wedding and bulk orders" },
    { label: "📍 Location & Contact", query: "Where are you located and how to contact?" },
    { label: "🏃 Make Santa Run!", query: "run" },
    { label: "⏸ Stop Santa", query: "stop" }
  ];

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function getProducts() {
    if (Array.isArray(window.BFW_PRODUCTS) && window.BFW_PRODUCTS.length) {
      return window.BFW_PRODUCTS;
    }
    return [
      { id: "aqua-rose", name: "Aqua Rose Bloom", category: "floral", image: "assets/images/products/aqua-rose.jpg", description: "Full-petal rose sculpted in calm turquoise wax." },
      { id: "god-of-love", name: "God of Love Couple Rose", category: "love", image: "assets/images/products/god-of-love.jpg", description: "Romantic couple beneath a blooming rose for weddings & anniversaries." },
      { id: "tulip-bouquet", name: "Tulip Bouquet", category: "floral", image: "assets/images/products/tulip-bouquet.jpg", description: "Hand-poured bunch of crimson tulips on soft green stems." },
      { id: "festive-diya-gift-box", name: "Festive Diya Gift Box", category: "festive", image: "assets/images/products/festive-diya-gift-box.jpg", description: "Six terracotta diyas filled with colourful wax in a window gift box." },
      { id: "mint-bubble-cube", name: "Mint Bubble Cube", category: "sculpted", image: "assets/images/products/mint-bubble-cube.jpg", description: "Playful bubble-cube silhouette poured in small batches." }
    ];
  }

  function buildWhatsAppUrl(text) {
    return `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(text)}`;
  }

  /* ---------------- 1. Build Roaming Santa Widget ---------------- */
  const root = document.createElement("div");
  root.id = "christmas-santa-widget";
  root.innerHTML = `
    <div id="christmas-santa-message" role="status" aria-live="polite">
      <span class="santa-msg-text">Ho Ho Ho! Tap me to chat with Santa AI! ✨</span>
      <button type="button" class="santa-bubble-cta" data-open-santa-ai>Ask Santa AI 💬</button>
    </div>
    <button id="christmas-santa-trigger" type="button" aria-label="Open Santa AI Assistant">
      <span id="christmas-santa-emotion" aria-hidden="true">👋</span>
      <img src="${POSES.walk}" alt="Animated Santa AI Bot walking and running" />
    </button>`;
  document.body.appendChild(root);

  /* ---------------- 2. Build Santa AI Chat Panel ---------------- */
  const aiPanel = document.createElement("aside");
  aiPanel.id = "santa-ai-panel";
  aiPanel.setAttribute("role", "dialog");
  aiPanel.setAttribute("aria-label", "Santa AI Assistant");
  aiPanel.setAttribute("aria-hidden", "true");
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
        <button type="button" class="santa-ai-icon-btn" id="santa-speed-toggle" title="Toggle Santa Walk / Run speed">🏃 Run</button>
        <button type="button" class="santa-ai-icon-btn santa-ai-close" id="santa-ai-close" aria-label="Close Santa AI chat">&times;</button>
      </div>
    </div>
    <div class="santa-ai-toolbar">
      <label class="santa-ai-lang-wrap" for="santa-lang-select">
        <span aria-hidden="true">🌐</span>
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
      <button type="button" class="santa-ai-icon-btn" id="santa-theme-btn" title="Cycle Light / Auto / Dark mode">🌗 Auto</button>
    </div>
    <div class="santa-ai-messages" id="santa-ai-messages" aria-live="polite"></div>
    <div class="santa-ai-chips" id="santa-ai-chips"></div>
    <form class="santa-ai-form" id="santa-ai-form" autocomplete="off">
      <input type="text" class="santa-ai-input" id="santa-ai-input" placeholder="Ask about candles, gifts, or say 'run'..." aria-label="Message Santa AI" maxlength="240" />
      <button type="submit" class="santa-ai-send" aria-label="Send message">➤</button>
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
      welcome: "Ho Ho Ho! 🎅 I'm Santa AI Bot! I can talk in English, தமிழ், हिन्दी, తెలుగు, മലയാളം, ಕನ್ನಡ, मराठी, বাংলা & ગુજરાતી. Ask about handmade candles, Christmas gifts, prices, or custom orders!",
      greet: "Ho Ho Ho! Merry Christmas! 🎅✨ How can I help with handmade candles or festive gifts today?",
      candles: "🕯️ Our popular hand-poured candles include Aqua Rose Bloom, Crimson Rosebud, Peony Heart, Tulip Bouquet, Mint Bubble Cube & Festive Diya Gift Box!",
      gifts: "🎁 For Christmas & wedding return gifts, we craft custom colours, gift boxes & bulk festive hampers in our Kattangudi studio!",
      price: "💰 Prices vary by design & quantity — tap Contact or message us on WhatsApp (+91 78713 26620) for quick handmade quotes!",
      contact: "📞 Reach our Kattangudi, Tamil Nadu handmade team on WhatsApp at +91 78713 26620 or via the Contact page!",
      fallback: "✨ Ho Ho Ho! Ask me about popular candles, Christmas gift hampers, prices, bulk orders, or say 'walk', 'run', or 'stop'!"
    },
    ta: {
      placeholder: "தமிழில் கேளுங்கள் (மெழுகுவர்த்தி, பரிசு)...",
      welcome: "வணக்கம்! ஹோ ஹோ ஹோ! 🎅 நான் சாண்டா AI பாட்! கட்டங்குடி கைவினை மெழுகுவர்த்திகள், கிறிஸ்துமஸ் பரிசுகள், மொத்த ஆர்டர்கள் பற்றி தமிழில் கேளுங்கள்!",
      greet: "வணக்கம்! இனிய கிறிஸ்துமஸ் நல்வாழ்த்துக்கள்! 🎄✨ கைவினை மெழுகுவர்த்தி அல்லது பரிசு பெட்டிகள் வேண்டுமா?",
      candles: "🕯️ எங்கள் பிரபலமான கைவினை மெழுகுவர்த்திகள்: அக்வா ரோஸ், கிரிம்சன் ரோஸ், பியோனி ஹார்ட், டூலிப் பூங்கொத்து, பபிள் க்யூப் மற்றும் தீப பரிசுப் பெட்டி!",
      gifts: "🎁 கிறிஸ்துமஸ், திருமண ரிட்டர்ன் கிஃப்ட் மற்றும் பண்டிகை பரிசுப் பெட்டிகள் உங்கள் விருப்ப நிறங்களில் செய்து தருகிறோம்!",
      price: "💰 விலை வடிவம் மற்றும் எண்ணிக்கையைப் பொறுத்து மாறும் — உடனடி விவரங்களுக்கு WhatsApp (+91 78713 26620) அல்லது தொடர்பு பக்கத்தில் கேளுங்கள்!",
      contact: "📞 எங்கள் கட்டங்குடி, தமிழ்நாடு குழுவை WhatsApp-இல் (+91 78713 26620) அல்லது தொடர்பு பக்கத்தில் அணுகலாம்!",
      fallback: "✨ ஹோ ஹோ ஹோ! மெழுகுவர்த்திகள், கிறிஸ்துமஸ் பரிசுகள், விலை அல்லது மொத்த ஆர்டர் பற்றி தமிழில் கேளுங்கள்!"
    },
    hi: {
      placeholder: "हिन्दी में पूछें (मोमबत्ती, उपहार, कीमत)...",
      welcome: "नमस्ते! हो हो हो! 🎅 मैं सांता AI बॉट हूँ! हाथ से बनी मोमबत्तियों, क्रिसमस गिफ्ट, कीमत या बल्क ऑर्डर के बारे में हिन्दी में पूछें!",
      greet: "नमस्ते! मेरी क्रिसमस! 🎄✨ आज मैं आपको हैंडमेड कैंडल्स या गिफ्ट बॉक्स चुनने में कैसे मदद करूँ?",
      candles: "🕯️ हमारी लोकप्रिय हैंडमेड कैंडल्स: एक्वा रोज़, क्रिमसन रोज़बड, पियोनी हार्ट, ट्यूलिप बुके, बबल क्यूब और फेस्टिव दीया गिफ्ट बॉक्स!",
      gifts: "🎁 क्रिसमस, शादी के रिटर्न गिफ्ट और त्योहारों के लिए हम कस्टम रंग और बल्क गिफ्ट हैम्पर बनाते हैं!",
      price: "💰 कीमत डिज़ाइन और मात्रा पर निर्भर करती है — तुरंत जानकारी के लिए WhatsApp (+91 78713 26620) या Contact पेज पर संपर्क करें!",
      contact: "📞 हमारी कट्टनगुडी, तमिलनाडु टीम से WhatsApp (+91 78713 26620) या Contact पेज पर जुड़ें!",
      fallback: "✨ हो हो हो! आप कैंडल्स, क्रिसमस गिफ्ट, कीमत या कस्टम ऑर्डर के बारे में हिन्दी में पूछ सकते हैं!"
    },
    te: {
      placeholder: "తెలుగులో అడగండి (క్యాండిల్స్, బహుమతులు)...",
      welcome: "నమస్కారం! హో హో హో! 🎅 నేను శాంటా AI బాట్! హ్యాండ్‌మేడ్ క్యాండిల్స్, క్రిస్మస్ గిఫ్ట్స్, ధరలు లేదా బల్క్ ఆర్డర్ల గురించి తెలుగులో అడగండి!",
      greet: "నమస్కారం! మెర్రీ క్రిస్మస్! 🎄✨ అందమైన హ్యాండ్‌మేడ్ క్యాండిల్స్ లేదా గిఫ్ట్ బాక్సుల కోసం అడగండి!",
      candles: "🕯️ మా ప్రసిద్ధ క్యాండిల్స్: ఆక్వా రోజ్, క్రిమ్సన్ రోజ్, పియోనీ హార్ట్, ట్యూలిప్ బొకే, బబుల్ క్యూబ్ మరియు ఫెస్టివ్ దియా గిఫ్ట్ బాక్స్!",
      gifts: "🎁 క్రిస్మస్, పెళ్లి రిటర్న్ గిఫ్ట్స్ మరియు పండుగల కోసం కస్టమ్ రంగులలో గిఫ్ట్ హ్యాంపర్లు తయారు చేస్తాము!",
      price: "💰 ధరలు డిజైన్ మరియు సంఖ్యను బట్టి ఉంటాయి — WhatsApp (+91 78713 26620) లేదా Contact పేజీలో అడగండి!",
      contact: "📞 మా కట్టంగుడి, తమిళనాడు టీమ్‌ను WhatsApp (+91 78713 26620) ద్వారా సంప్రదించండి!",
      fallback: "✨ హో హో హో! క్యాండిల్స్, క్రిస్మస్ బహుమతులు, ధరలు లేదా కస్టమ్ ఆర్డర్ల గురించి అడగండి!"
    },
    ml: {
      placeholder: "മലയാളത്തിൽ ചോദിക്കൂ (മെഴുകുതിരി, സമ്മാനം)...",
      welcome: "നമസ്കാരം! ഹോ ഹോ ഹോ! 🎅 ഞാൻ സാന്താ AI ബോട്ട്! കൈകൊണ്ട് നിർമ്മിച്ച മെഴുകുതിരികൾ, ക്രിസ്മസ് സമ്മാനങ്ങൾ, വില എന്നിവ മലയാളത്തിൽ ചോദിക്കൂ!",
      greet: "നമസ്കാരം! മെറി ക്രിസ്മസ്! 🎄✨ ഹാൻഡ്‌മെയ്ഡ് മെഴുകുതിരികളോ ഗിഫ്റ്റ് ബോക്സുകളോ വേണോ?",
      candles: "🕯️ ഞങ്ങളുടെ ജനപ്രിയ മെഴുകുതിരികൾ: അക്വാ റോസ്, ക്രിംസൺ റോസ്, പിയോണി ഹാർട്ട്, ട്യൂലിപ്പ് ബൊക്കെ, ബബിൾ ക്യൂബ്, ഫെസ്റ്റിവ് ദിയ ഗിഫ്റ്റ് ബോക്സ്!",
      gifts: "🎁 ക്രിസ്മസ്, വിവാഹ റിട്ടേൺ ഗിഫ്റ്റുകൾക്കായി ഇഷ്ട നിറങ്ങളിൽ ഗിഫ്റ്റ് ഹാംപറുകൾ തയ്യാറാക്കുന്നു!",
      price: "💰 വില ഡിസൈനും എണ്ണവും അനുസരിച്ചാണ് — WhatsApp (+91 78713 26620) വഴി ചോദിക്കൂ!",
      contact: "📞 കട്ടങ്കുടി, തമിഴ്നാട് സ്റ്റുഡിയോയുമായി WhatsApp (+91 78713 26620) വഴി ബന്ധപ്പെടാം!",
      fallback: "✨ ഹോ ഹോ ഹോ! മെഴുകുതിരികൾ, ക്രിസ്മസ് സമ്മാനങ്ങൾ, വില അല്ലെങ്കിൽ കസ്റ്റം ഓർഡറുകൾ ചോദിക്കൂ!"
    },
    kn: {
      placeholder: "ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ (ಕ್ಯಾಂಡಲ್, ಉಡುಗೊರೆ)...",
      welcome: "ನಮಸ್ಕಾರ! ಹೋ ಹೋ ಹೋ! 🎅 ನಾನು ಸಾಂಟಾ AI ಬಾಟ್! ಕೈಯಿಂದ ಮಾಡಿದ ಕ್ಯಾಂಡಲ್‌ಗಳು, ಕ್ರಿಸ್ಮಸ್ ಉಡುಗೊರೆಗಳು, ಬೆಲೆ ಬಗ್ಗೆ ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ!",
      greet: "ನಮಸ್ಕಾರ! ಮೆರ್ರಿ ಕ್ರಿಸ್ಮಸ್! 🎄✨ ಹ್ಯಾಂಡ್‌ಮೇಡ್ ಕ್ಯಾಂಡಲ್ ಅಥವಾ ಗಿಫ್ಟ್ ಬಾಕ್ಸ್ ಬೇಕೇ?",
      candles: "🕯️ ನಮ್ಮ ಜನಪ್ರಿಯ ಕ್ಯಾಂಡಲ್‌ಗಳು: ಅಕ್ವಾ ರೋಸ್, ಕ್ರಿಮ್ಸನ್ ರೋಸ್, ಪಿಯೋನಿ ಹಾರ್ಟ್, ಟುಲಿಪ್ ಬೊಕೆ, ಬಬಲ್ ಕ್ಯೂಬ್ ಮತ್ತು ದಿಯಾ ಗಿಫ್ಟ್ ಬಾಕ್ಸ್!",
      gifts: "🎁 ಕ್ರಿಸ್ಮಸ್ ಮತ್ತು ಮದುವೆ ರಿಟರ್ನ್ ಗಿಫ್ಟ್‌ಗಳಿಗೆ ಕಸ್ಟಮ್ ಬಣ್ಣಗಳಲ್ಲಿ ಗಿಫ್ಟ್ ಹ್ಯಾಂಪರ್ ತಯಾರಿಸುತ್ತೇವೆ!",
      price: "💰 ಬೆಲೆ ವಿನ್ಯಾಸ ಮತ್ತು ಸಂಖ್ಯೆಯ ಮೇಲೆ ಅವಲಂಬಿತವಾಗಿದೆ — WhatsApp (+91 78713 26620) ನಲ್ಲಿ ಸಂಪರ್ಕಿಸಿ!",
      contact: "📞 ನಮ್ಮ ಕಟ್ಟಂಗುಡಿ, ತಮಿಳುನಾಡು ತಂಡವನ್ನು WhatsApp (+91 78713 26620) ನಲ್ಲಿ ಸಂಪರ್ಕಿಸಿ!",
      fallback: "✨ ಹೋ ಹೋ ಹೋ! ಕ್ಯಾಂಡಲ್‌ಗಳು, ಕ್ರಿಸ್ಮಸ್ ಉಡುಗೊರೆಗಳು, ಬೆಲೆ ಅಥವಾ ಕಸ್ಟಮ್ ಆರ್ಡರ್ ಬಗ್ಗೆ ಕೇಳಿ!"
    },
    mr: {
      placeholder: "मराठीत विचारा (मेणबत्ती, भेटवस्तू)...",
      welcome: "नमस्कार! हो हो हो! 🎅 मी सांता AI बॉट आहे! हाताने बनवलेल्या मेणबत्त्या, ख्रिसमस भेटवस्तू, किंमत किंवा बल्क ऑर्डरबद्दल मराठीत विचारा!",
      greet: "नमस्कार! मेरी ख्रिसमस! 🎄✨ आज मी तुम्हाला मेणबत्त्या किंवा गिफ्ट बॉक्स निवडायला कशी मदत करू?",
      candles: "🕯️ आमच्या लोकप्रिय मेणबत्त्या: अ‍ॅक्वा रोझ, क्रिमसन रोझ, पियोनी हार्ट, ट्यूलिप बुके, बबल क्यूब आणि फेस्टिव्ह दिवा गिफ्ट बॉक्स!",
      gifts: "🎁 ख्रिसमस आणि लग्नाच्या रिटर्न गिफ्ट्ससाठी आम्ही कस्टम रंगांमध्ये गिफ्ट हॅम्पर्स बनवतो!",
      price: "💰 किंमत डिझाइन आणि संख्येनुसार असते — WhatsApp (+91 78713 26620) वर संपर्क साधा!",
      contact: "📞 आमच्या कट्टनगुडी, तमिळनाडू टीमशी WhatsApp (+91 78713 26620) वर संपर्क साधा!",
      fallback: "✨ हो हो हो! मेणबत्त्या, ख्रिसमस गिफ्ट्स, किंमत किंवा कस्टम ऑर्डरबद्दल मराठीत विचारा!"
    },
    bn: {
      placeholder: "বাংলায় জিজ্ঞাসা করুন (মোমবাতি, উপহার)...",
      welcome: "নমস্কার! হো হো হো! 🎅 আমি সান্তা AI বট! হাতে তৈরি মোমবাতি, ক্রিসমাস গিফট, দাম বা বাল্ক অর্ডার সম্পর্কে বাংলায় জিজ্ঞাসা করুন!",
      greet: "নমস্কার! মেরি ক্রিসমাস! 🎄✨ হ্যান্ডমেড মোমবাতি বা গিফট বক্স খুঁজছেন?",
      candles: "🕯️ আমাদের জনপ্রিয় মোমবাতি: অ্যাকোয়া রোজ, ক্রিমসন রোজ, পিওনি হার্ট, টিউলিপ বুকে, বাবল কিউব ও ফেস্টিভ দিয়া গিফট বক্স!",
      gifts: "🎁 ক্রিসমাস ও বিয়ের রিটার্ন গিফটের জন্য আমরা কাস্টম রঙের গিফট হ্যাম্পার তৈরি করি!",
      price: "💰 দাম ডিজাইন ও সংখ্যার ওপর নির্ভর করে — WhatsApp (+91 78713 26620) এ যোগাযোগ করুন!",
      contact: "📞 আমাদের কট্টনগুডি, তামিলনাড়ু টিমের সাথে WhatsApp (+91 78713 26620) এ কথা বলুন!",
      fallback: "✨ হো হো হো! মোমবাতি, ক্রিসমাস গিফট, দাম বা কাস্টম অর্ডার সম্পর্কে বাংলায় জিজ্ঞাসা করুন!"
    },
    gu: {
      placeholder: "ગુજરાતીમાં પૂછો (મીણબત્તી, ભેટ)...",
      welcome: "નમસ્તે! હો હો હો! 🎅 હું સાન્ટા AI બોટ છું! હેન્ડમેડ મીણબત્તીઓ, ક્રિસમસ ગિફ્ટ, કિંમત કે બલ્ક ઓર્ડર વિશે ગુજરાતીમાં પૂછો!",
      greet: "નમસ્તે! મેરી ક્રિસમસ! 🎄✨ હેન્ડમેડ કેન્ડલ્સ કે ગિફ્ટ બોક્સ માટે કેવી રીતે મદદ કરું?",
      candles: "🕯️ અમારી લોકપ્રિય કેન્ડલ્સ: એક્વા રોઝ, ક્રિમસન રોઝ, પિયોની હાર્ટ, ટ્યુલિપ બુકે, બબલ ક્યુબ અને ફેસ્ટિવ દીયા ગિફ્ટ બોક્સ!",
      gifts: "🎁 ક્રિસમસ અને લગ્નના રિટર્ન ગિફ્ટ માટે અમે કસ્ટમ રંગોમાં ગિફ્ટ હેમ્પર બનાવીએ છીએ!",
      price: "💰 કિંમત ડિઝાઇન અને જથ્થા પર આધાર રાખે છે — WhatsApp (+91 78713 26620) પર સંપર્ક કરો!",
      contact: "📞 અમારી કટ્ટનગુડી, તમિલનાડુ ટીમનો WhatsApp (+91 78713 26620) પર સંપર્ક કરો!",
      fallback: "✨ હો હો હો! કેન્ડલ્સ, ક્રિસમસ ગિફ્ટ, કિંમત કે કસ્ટમ ઓર્ડર વિશે ગુજરાતીમાં પૂછો!"
    }
  };

  let botLang = "en";
  function syncBotLangFromSite() {
    try {
      const siteLang = (window.BFW_I18N && window.BFW_I18N.getLang && window.BFW_I18N.getLang()) || document.documentElement.lang || "en";
      const code = String(siteLang).slice(0, 2).toLowerCase();
      if (LANG_PACK[code]) {
        botLang = code;
        langSelect.value = code;
        aiInput.placeholder = LANG_PACK[code].placeholder;
      }
    } catch (_) {}
  }
  syncBotLangFromSite();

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
    themeBtn.textContent = mode === "light" ? "☀️ Light" : (mode === "dark" ? "🌙 Dark" : "🌗 Auto");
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
  window.addEventListener("bfw:langchange", syncBotLangFromSite);

  langSelect.addEventListener("change", () => {
    const chosen = langSelect.value;
    if (LANG_PACK[chosen]) {
      botLang = chosen;
      aiInput.placeholder = LANG_PACK[chosen].placeholder;
      appendMessage("bot", { text: LANG_PACK[chosen].greet });
    }
  });

  // Populate quick suggestion chips
  QUICK_CHIPS.forEach((chip) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "santa-chip";
    btn.textContent = chip.label;
    btn.addEventListener("click", () => handleUserQuery(chip.query));
    aiChips.appendChild(btn);
  });

  /* ---------------- 5. Visual Effects & Poses ---------------- */
  const ACTION_CLASSES = ["is-waving", "is-jumping", "is-dancing", "is-bouncing", "is-ecstatic"];
  let emotionTimer, bubbleTimer, poseOverrideTimer;
  let isHovering = false;
  let isChatOpen = false;
  let chatInitialized = false;
  let lastTap = 0;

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
      star.textContent = ["✨", "❄️", "⭐"][i % 3];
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
    gift.textContent = "🎁";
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
      ? "🚶 Walk"
      : (state.forcedMode === "walk" ? "🏃 Run" : (isRun ? "🚶 Walk" : "🏃 Run"));
  }

  function setStopped(stopped) {
    state.isStopped = Boolean(stopped);
    if (state.isStopped) {
      root.classList.remove("is-walking", "is-running");
      root.style.setProperty("--santa-flip", "1");
      santaImg.src = POSES.base;
      showEmotion("🛑", 1600);
    } else {
      state.pauseUntil = 0;
      if (!isChatOpen && !isHovering && !reduceMotion) {
        santaImg.src = POSES.walk;
      }
      showEmotion(state.mode === "run" ? "🏃" : "🚶", 1600);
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
    puff.textContent = isRun ? "✨" : "❄️";
    puff.style.left = `${rect.left + rect.width * (movingRight ? 0.25 : 0.75)}px`;
    puff.style.top = `${rect.bottom - 16}px`;
    puff.style.setProperty("--dx", `${movingRight ? -26 : 26}px`);
    puff.style.setProperty("--dy", `${isRun ? -22 : -14}px`);
    document.body.appendChild(puff);
    setTimeout(() => puff.remove(), 750);
  }

  const isHomePage = (document.body && document.body.getAttribute("data-page")) === "home";
  let botRevealed = !isHomePage;

  function syncBotScrollVisibility() {
    const shouldShow = !isHomePage || isChatOpen || window.scrollY > Math.max(220, window.innerHeight * 0.45);
    const firstReveal = shouldShow && !botRevealed;
    botRevealed = shouldShow;
    root.classList.toggle("is-visible", shouldShow);
    root.style.pointerEvents = shouldShow ? "" : "none";
    if (firstReveal && !isChatOpen) {
      setTimeout(() => {
        if (!isChatOpen && botRevealed) showBubble(LANG_PACK[botLang].greet, 4000);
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

      const pausedByUser = !botRevealed || state.isStopped || isHovering || isChatOpen || document.hidden;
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
        return { pose: POSES.hi, text: L.greet, actions: [{ label: "Shop 🕯️", href: "shop.html", primary: true }, { label: "Contact 💌", href: "contact.html" }] };
      }
      if (/\b(price|cost|rate|vilai|kitna)\b|விலை|कीमत|ధర|വില|ಬೆಲೆ|दाम|કિંમત/.test(q)) {
        return { pose: POSES.scroll, text: L.price, actions: [{ label: "WhatsApp 💬", href: buildWhatsAppUrl(rawQuery), external: true, primary: true }, { label: "Contact 💌", href: "contact.html" }] };
      }
      if (/\b(gift|bulk|custom|wedding|hamper|xmas|christmas)\b|பரிசு|उपहार|గిఫ్ట్|സമ്മാനം|ಉಡುಗೊರೆ|भेटवस्तू|উপহার|ભેટ/.test(q)) {
        return { pose: POSES.winkGift, text: L.gifts, actions: [{ label: "Contact 💌", href: "contact.html", primary: true }, { label: "Shop 🕯️", href: "shop.html" }] };
      }
      if (/\b(contact|phone|whatsapp|where|location|address)\b|தொடர்பு|संपर्क|సంప్రదించండి|ബന്ധപ്പെടാം|ಸಂಪರ್ಕಿಸಿ|যোগাযোগ|સંપર્ક/.test(q)) {
        return { pose: POSES.hi, text: L.contact, actions: [{ label: "Contact 💌", href: "contact.html", primary: true }, { label: "WhatsApp 💬", href: buildWhatsAppUrl(rawQuery), external: true }] };
      }
      if (/\b(candle|rose|tulip|diya|bubble|shop|product)\b|மெழுகுவர்த்தி|मोमबत्ती|క్యాండిల్|മെഴുകുതിരി|ಕ್ಯಾಂಡಲ್|मेणबत्ती|মোমবাতি|મીણબત્તી/.test(q)) {
        return { pose: POSES.walk, text: L.candles, actions: [{ label: "Shop 🕯️", href: "shop.html", primary: true }, { label: "Contact 💌", href: "contact.html" }] };
      }
      return { pose: POSES.cheer, text: L.fallback, actions: [{ label: "Shop 🕯️", href: "shop.html", primary: true }, { label: "WhatsApp 💬", href: buildWhatsAppUrl(rawQuery), external: true }] };
    }

    // 1. Live Motion & Fun Animation Commands
    if (/\b(stop|pause|stay|freeze|halt|rest)\b/.test(q)) {
      setStopped(true);
      return {
        pose: POSES.base,
        text: "Ho Ho Ho! 🛑 I've stopped right here and will stay put! Tap ▶ anytime or type 'walk' or 'run' to get me moving again.",
        actions: [
          { label: "Resume Walk 🚶", primary: true, onClick: () => handleUserQuery("walk") },
          { label: "Start Running 🏃", onClick: () => handleUserQuery("run") }
        ]
      };
    }

    if (/\b(start|resume|move|go)\b/.test(q) && state.isStopped) {
      setStopped(false);
      return {
        pose: POSES.hi,
        text: "Ho Ho Ho! I'm back on my feet and moving across the screen again! 🎅✨",
        actions: [
          { label: "Watch Me Move ✨", primary: true, onClick: () => closeChat() }
        ]
      };
    }

    if (/\b(run|sprint|fast|jog|race)\b/.test(q)) {
      state.isStopped = false;
      state.forcedMode = "run";
      state.mode = "run";
      state.pauseUntil = 0;
      syncModeUI();
      triggerExpressivePose(POSES.cheer, "is-jumping", "🏃", 900);
      return {
        pose: POSES.cheer,
        text: "Ho Ho Ho! Turbo sleigh-boots activated! 🏃‍♂️💨 Close this chat or watch below — I'm sprinting across the website now!",
        actions: [
          { label: "Watch Me Run! 🏃", primary: true, onClick: () => closeChat() },
          { label: "Switch to Walk 🚶", onClick: () => handleUserQuery("walk") }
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
        text: "Got it! Switching to a calm festive stroll across the page. 🚶‍♂️❄️",
        actions: [
          { label: "Watch Me Walk 🚶", primary: true, onClick: () => closeChat() },
          { label: "Auto Walk + Run ✨", onClick: () => { state.forcedMode = "auto"; state.isStopped = false; syncModeUI(); closeChat(); } }
        ]
      };
    }

    if (/\b(dance|party|jump|celebrate)\b/.test(q)) {
      triggerExpressivePose(POSES.dance, "is-dancing", "🕺", 2200);
      sparkleBurst(10);
      return {
        pose: POSES.dance,
        text: "Woohoo! Jingle bells & candle glow — Santa is dancing for you! 🎶✨"
      };
    }

    if (/\b(card|surprise|greeting card)\b/.test(q)) {
      giftBurst();
      setTimeout(() => openGreetingCard(), 350);
      return {
        pose: POSES.winkGift,
        text: "Opening a special Christmas Greeting Card from Blooms & Flame Wax! 🎄🎁"
      };
    }

    // 2. Direct Product Search
    const matchedProducts = products.filter((p) => {
      const hay = `${p.name} ${p.category} ${p.description} ${p.badge || ""}`.toLowerCase();
      const words = q.split(/\s+/).filter((w) => w.length > 2 && !["the", "for", "and", "show", "candle", "candles", "want", "looking", "need", "have", "you", "your", "me", "some"].includes(w));
      if (!words.length) return false;
      return words.some((w) => hay.includes(w));
    });

    if (matchedProducts.length > 0 && !/\b(where|location|address|phone|whatsapp|contact|care|burn|wick)\b/.test(q)) {
      const top = matchedProducts.slice(0, 3);
      return {
        pose: POSES.winkGift,
        text: `Ho Ho Ho! I found ${matchedProducts.length} handmade candle${matchedProducts.length > 1 ? "s" : ""} that match your wish:`,
        products: top,
        actions: [
          { label: "Browse Full Shop 🕯️", href: "shop.html", primary: true },
          { label: "Enquire on WhatsApp 💬", href: buildWhatsAppUrl(`Hi Blooms & Flame Wax! I'm interested in ${top.map((t) => t.name).join(", ")}.`), external: true }
        ]
      };
    }

    // 3. Popular / Collection / Catalogue
    if (/\b(popular|best|top|collection|shop|catalog|catalogue|candle|candles|all|show)\b/.test(q)) {
      const featured = products.filter((p) => p.featured).slice(0, 3);
      return {
        pose: POSES.scroll,
        text: "Here are our most-loved hand-poured candles from our Kattangudi studio! Every piece is made in small batches with real studio photography:",
        products: featured.length ? featured : products.slice(0, 3),
        actions: [
          { label: "View All 16 Candles 🕯️", href: "shop.html", primary: true },
          { label: "Custom Order 💌", href: "contact.html" }
        ]
      };
    }

    // 4. Gifts / Christmas / Wedding / Return Gifts / Bulk / Custom
    if (/\b(gift|gifts|christmas|xmas|wedding|return|bulk|custom|colour|color|hamper|event|festival|diwali|deepavali)\b/.test(q)) {
      const picks = products.filter((p) => ["god-of-love", "festive-diya-gift-box", "peony-heart"].includes(p.id));
      return {
        pose: POSES.winkGift,
        text: "We specialize in custom Wedding, Return Gift & Christmas candle hampers! 🎁 You can choose custom colours, quantities, and gift boxing — shipped across India.",
        products: picks.length ? picks : products.slice(0, 2),
        actions: [
          { label: "WhatsApp for Bulk Quote 💬", href: buildWhatsAppUrl("Hi Blooms & Flame Wax! I'd like to enquire about custom / bulk gift candles."), primary: true, external: true },
          { label: "Contact Form 💌", href: "contact.html" }
        ]
      };
    }

    // 5. Price / Cost / Buy / Order
    if (/\b(price|cost|rate|how much|buy|order|shipping|deliver|delivery)\b/.test(q)) {
      return {
        pose: POSES.scroll,
        text: `Because every candle is hand-poured in small batches (with custom colour & bulk gift options), pricing depends on the design and quantity. Message our makers directly on WhatsApp (${STORE.phone}) for instant pricing & shipping across India!`,
        actions: [
          { label: "Get Price on WhatsApp 💬", href: buildWhatsAppUrl("Hi Blooms & Flame Wax! Could you share prices and availability for your candles?"), primary: true, external: true },
          { label: "Send Enquiry 💌", href: "contact.html" }
        ]
      };
    }

    // 6. Location / Contact / Phone / WhatsApp / About
    if (/\b(where|location|address|studio|tamil|kattangudi|contact|phone|call|whatsapp|number|about|story|who)\b/.test(q)) {
      return {
        pose: POSES.hi,
        text: `Blooms & Flame Wax has been hand-pouring artisanal candles since ${STORE.est} at ${STORE.address}. Reach our handmade team directly at ${STORE.phone}!`,
        actions: [
          { label: "Chat on WhatsApp 💬", href: buildWhatsAppUrl("Hi Blooms & Flame Wax!"), primary: true, external: true },
          { label: "Contact Page 📍", href: "contact.html" },
          { label: "Our Story ✨", href: "about.html" }
        ]
      };
    }

    // 7. Candle Care
    if (/\b(care|burn|wick|melt|tip|tips|wax|soy|scent|smell)\b/.test(q)) {
      return {
        pose: POSES.secret,
        text: "🕯️ Santa's Candle Care Tips: Trim the wick to ¼ inch before lighting, place sculpted floral candles on a heat-safe dish, allow an even melt pool on the first burn, and keep away from strong drafts for a clean, long glow!"
      };
    }

    // 8. Greetings / Thanks
    if (/\b(hi|hello|hey|merry|christmas|santa|good morning|good evening|namaste|vanakkam)\b/.test(q)) {
      triggerExpressivePose(POSES.hi, "is-waving", "👋", 1500);
      return {
        pose: POSES.hi,
        text: "Ho Ho Ho! Merry Christmas & welcome to Blooms & Flame Wax! 🎄✨ Ask me about floral candles, gift boxes, custom bulk orders, or tell me to 'run' or 'dance'!",
        actions: [
          { label: "Explore Candles 🕯️", href: "shop.html", primary: true },
          { label: "Open Christmas Card 🎁", onClick: () => openGreetingCard() }
        ]
      };
    }

    if (/\b(thank|thanks|awesome|nice|cool|love|great)\b/.test(q)) {
      sparkleBurst(8);
      return {
        pose: POSES.party,
        text: "You're most welcome! Wishing you warm candlelight and joyful moments! ✨🕯️"
      };
    }

    // 9. Smart Helpful Fallback
    return {
      pose: POSES.hi,
      text: "Ho Ho Ho! I can help you explore our 16 hand-poured candles (Floral, Love, Sculpted Bubbles & Festive Diyas), plan custom return gifts, share studio contact details, or even run & dance across your screen! What would you like to see?",
      actions: [
        { label: "Popular Candles 🕯️", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
        { label: "WhatsApp Makers 💬", href: buildWhatsAppUrl(`Hi Blooms & Flame Wax! ${rawQuery}`), external: true }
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
    aiPanel.classList.add("is-open");
    aiPanel.setAttribute("aria-hidden", "false");
    root.style.setProperty("--santa-flip", "1");
    santaImg.src = POSES.hi;
    showEmotion("💬", 1800);

    if (!chatInitialized) {
      chatInitialized = true;
      appendMessage("bot", {
        text: (LANG_PACK[botLang] || LANG_PACK.en).welcome,
        actions: [
          { label: "Explore Shop 🕯️", href: "shop.html", primary: true },
          { label: "Christmas Card 🎁", onClick: () => openGreetingCard(0) }
        ]
      });
    }
    setTimeout(() => aiInput.focus(), 220);
  }

  function closeChat() {
    isChatOpen = false;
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
    if (!isChatOpen) {
      santaImg.src = POSES.hi;
      showEmotion("👋", 1600);
      showBubble("Hi! Tap me to chat with Santa AI! 💬✨", 2600);
    }
  });

  root.addEventListener("mouseleave", () => {
    isHovering = false;
    if (!isChatOpen && !reduceMotion) {
      santaImg.src = state.isStopped ? POSES.base : POSES.walk;
    }
  });

  // Single click opens Santa AI Chat; Double click triggers ecstatic Greeting Card surprise!
  santaBtn.addEventListener("click", () => {
    const now = Date.now();
    const isDouble = now - lastTap < 340;
    lastTap = now;
    if (isDouble) {
      triggerExpressivePose(POSES.party, "is-ecstatic", "🥳", 2200);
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
      ? "Stopped right here! 🛑 Tap ▶ Play anytime to resume walking & running."
      : "Resumed! Santa is back to walking & running across the page! 🎅✨");
  });

  speedToggle.addEventListener("click", () => {
    state.isStopped = false;
    const next = state.mode === "run" ? "walk" : "run";
    state.forcedMode = next;
    state.mode = next;
    state.pauseUntil = 0;
    syncModeUI();
    showEmotion(next === "run" ? "🏃" : "🚶", 1600);
    appendMessage("bot", next === "run"
      ? "Switched to Run Mode! 🏃‍♂️💨 Close chat anytime to watch me sprint!"
      : "Switched to Walk Mode! 🚶‍♂️❄️ Smooth festive stroll active.");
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
    { pose: POSES.hi, anim: "is-waving", emote: "👋", msg: "Hi there! Exploring our candles? ✨" },
    { pose: POSES.jump, anim: "is-jumping", emote: "🤩", msg: "Ooh, lovely choice! 🕯️✨" },
    { pose: POSES.dance, anim: "is-dancing", emote: "🎶", msg: "Dancing through Christmas with you! 🎄" },
    { pose: POSES.winkGift, anim: "is-bouncing", emote: "🎁", msg: "Tap me for festive gift ideas! 🎁", gift: true },
    { pose: POSES.cheer, anim: "is-dancing", emote: "🥳", msg: "Ho Ho Ho! Happy Holidays! 🔔" },
    { pose: POSES.secret, anim: "is-waving", emote: "🤫", msg: "Double-click me for a Christmas Card! 💌" }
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
        showEmotion("🏃", 1600);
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
          showEmotion("👀", 1500);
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
      reactToMoment("Ho Ho Ho! Ready to help with your candle order! 💌🎁", true);
      return;
    }

    const interactiveEl = e.target.closest(".product-card, .cat-card, .trust-card, .feature, .value, .btn, .chip, [data-cycle-theme]");
    if (interactiveEl) {
      reactToMoment();
    }
  });

  // Start always-animated walk & run motion immediately!
  startMotionLoop();
})();
