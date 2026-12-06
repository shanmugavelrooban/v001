/* =========================================================
   Blooms & Flame Wax — Lexa 3D Canvas AI Bot (santa-bot.js)
   • Procedural 3D-style Chibi Robot with Santa Hat & Snowflake Scarf
   • Home Cottage + Glowing Dotted Path + "Go Home / Call Bot" Walk Lifecycle
   • 12 Animated Visor Emotions + Mouse-Tracking Eyes + Over-Click Angry Mode
   • Preserves fixed Black & White monochrome chat drawer, close/inert fix,
     9-language auto-sync, Admin ON/OFF toggle & Blooms & Flame Wax AI Brain
   ========================================================= */
(() => {
  "use strict";
  if (document.getElementById("bfw-lexa-canvas") || document.getElementById("santa-ai-panel")) return;

  const SANTA_BOT_KEY = "bfw_santa_bot_enabled";
  const scriptUrl = (document.currentScript && document.currentScript.src) || window.location.href;
  const assetUrl = (rel) => new URL(rel, scriptUrl).href;

  // Preload transparent Santa Claus companion poses for the open chat box border duo!
  const CLAUS_IMGS = {};
  [["hi", "poses/santa-hi.png"], ["angry", "poses/santa-angry.png"], ["gift", "poses/santa-wink-gift.png"], ["party", "poses/santa-party.png"]].forEach(([k, rel]) => {
    const im = new Image();
    im.src = assetUrl(rel);
    CLAUS_IMGS[k] = im;
  });
  const STORE = {
    name: "Blooms & Flame Wax",
    phone: "+91 78713 26620",
    whatsapp: (window.BFW_CONFIG && window.BFW_CONFIG.WHATSAPP_NUMBER) || "917871326620",
    address: "317 South Street, Kattangudi, Virudhunagar District, Tamil Nadu",
    est: "1999"
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isHomePage = (document.body && document.body.getAttribute("data-page")) === "home";

  function isBotEnabledByAdmin() {
    if (window.BFW_CLOUD_STATE && window.BFW_CLOUD_STATE.settings) {
      return window.BFW_CLOUD_STATE.settings.santaBotEnabled !== false;
    }
    return true;
  }

  function buildWhatsAppUrl(text) {
    return `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(text)}`;
  }

  function getProducts() {
    if (window.BFW_CLOUD_STATE && Array.isArray(window.BFW_CLOUD_STATE.products) && window.BFW_CLOUD_STATE.products.length) {
      const visible = window.BFW_CLOUD_STATE.products.filter((p) => p && p.visible !== false);
      if (visible.length) return visible;
    }
    if (Array.isArray(window.BFW_PRODUCTS) && window.BFW_PRODUCTS.length) return window.BFW_PRODUCTS;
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

  /* ---------------- 1. Multi-Language Packs (Auto-Synced with Website) ---------------- */
  const LANG_PACK = {
    en: {
      placeholder: "Ask about candles, care, colours, or say 'go home'...",
      welcome: "Hello! Welcome to Blooms & Flame Wax. I am your AI Candle Assistant — ask me about our top popular candles, custom colours, candle care, or gift boxes!",
      greet: "Hi! Tap me to chat!",
      candles: "Here are our Top 5 Popular Hand-Poured Candles from our Kattangudi studio:",
      gifts: "We craft custom wedding, return gift, and festive candle hampers in your chosen colours — shipped across India!",
      price: "Pricing depends on candle design and quantity. Message our makers on WhatsApp (+91 78713 26620) for an instant quote!",
      contact: "Blooms & Flame Wax, 317 South Street, Kattangudi, Tamil Nadu. WhatsApp / Call: +91 78713 26620.",
      fallback: "I can help with our 16 hand-poured candles, Help Center, Product Guidance, Custom Colours, Candle Care, or walk home on command!"
    },
    ta: {
      placeholder: "தமிழில் கேளுங்கள் (மெழுகுவர்த்தி, பரிசு, விலை)...",
      welcome: "வணக்கம்! Blooms & Flame Wax-க்கு வரவேற்கிறோம். கைவினை மெழுகுவர்த்திகள், பரிசு பெட்டிகள், விலை அல்லது கஸ்டம் ஆர்டர்கள் பற்றி தமிழில் கேளுங்கள்!",
      greet: "வணக்கம்! மெழுகுவர்த்திகள் பற்றி கேட்க என்னை தட்டவும்!",
      candles: "எங்கள் பிரபலமான கைவினை மெழுகுவர்த்திகள்:",
      gifts: "திருமண ரிட்டர்ன் கிஃப்ட் மற்றும் பண்டிகை பரிசு ஹாம்பர்கள் உங்கள் விருப்ப நிறங்களில் செய்து தருகிறோம்!",
      price: "விலை டிசைன் மற்றும் எண்ணிக்கையைப் பொறுத்து மாறுபடும் — WhatsApp (+91 78713 26620) மூலம் உடனடி விலை பெறுங்கள்!",
      contact: "எங்கள் கட்டங்குடி, தமிழ்நாடு குழுவை WhatsApp (+91 78713 26620) மூலம் தொடர்பு கொள்ளுங்கள்!",
      fallback: "மெழுகுவர்த்திகள், பரிசுகள், விலை அல்லது கஸ்டம் ஆர்டர் பற்றி தமிழில் கேளுங்கள்!"
    },
    hi: {
      placeholder: "हिन्दी में पूछें (मोमबत्ती, उपहार, कीमत)...",
      welcome: "नमस्ते! Blooms & Flame Wax में आपका स्वागत है। हस्तनिर्मित मोमबत्तियों, गिफ्ट बॉक्स, कीमत या बल्क ऑर्डर के बारे में पूछें!",
      greet: "नमस्ते! चैट करने के लिए मुझ पर क्लिक करें!",
      candles: "हमारी सबसे लोकप्रिय हस्तनिर्मित मोमबत्तियाँ:",
      gifts: "हम शादी के रिटर्न गिफ्ट और फेस्टिव गिफ्ट हैम्पर आपके पसंदीदा रंगों में बनाते हैं!",
      price: "कीमत डिज़ाइन और मात्रा पर निर्भर करती है — तुरंत जानकारी के लिए WhatsApp (+91 78713 26620) करें!",
      contact: "हमारी कट्टनगुडी, तमिलनाडु टीम से WhatsApp (+91 78713 26620) पर संपर्क करें!",
      fallback: "मोमबत्तियों, उपहार, कीमत या कस्टम ऑर्डर के बारे में हिन्दी में पूछें!"
    },
    te: {
      placeholder: "తెలుగులో అడగండి (క్యాండిల్స్, గిఫ్ట్స్, ధర)...",
      welcome: "నమస్కారం! Blooms & Flame Wax కు స్వాగతం. హ్యాండ్‌మేడ్ క్యాండిల్స్, గిఫ్ట్ బాక్స్ లేదా బల్క్ ఆర్డర్స్ గురించి తెలుగులో అడగండి!",
      greet: "నమస్కారం! చాట్ చేయడానికి నన్ను క్లిక్ చేయండి!",
      candles: "మా అత్యంత ప్రసిద్ధ హ్యాండ్‌మేడ్ క్యాండిల్స్:",
      gifts: "పెళ్లి రిటర్న్ గిఫ్ట్స్ మరియు పండుగ గిఫ్ట్ హ్యాంపర్స్ మీకు నచ్చిన రంగుల్లో తయారు చేస్తాము!",
      price: "ధర డిజైన్ మరియు సంఖ్యపై ఆధారపడి ఉంటుంది — WhatsApp (+91 78713 26620) లో అడగండి!",
      contact: "మా కట్టంగుడి, తమిళనాడు టీమ్‌ను WhatsApp (+91 78713 26620) లో సంప్రదించండి!",
      fallback: "క్యాండిల్స్, గిఫ్ట్స్, ధర లేదా కస్టమ్ ఆర్డర్ గురించి తెలుగులో అడగండి!"
    },
    ml: {
      placeholder: "മലയാളത്തിൽ ചോദിക്കൂ (മെഴുകുതിരി, സമ്മാനം, വില)...",
      welcome: "നമസ്കാരം! Blooms & Flame Wax-ലേക്ക് സ്വാഗതം. ഹാൻഡ്‌മെയ്ഡ് മെഴുകുതിരികൾ, ഗിഫ്റ്റ് ബോക്സ്, വില എന്നിവ ചോദിക്കൂ!",
      greet: "നമസ്കാരം! ചാറ്റ് ചെയ്യാൻ എന്നെ ടാപ്പ് ചെയ്യൂ!",
      candles: "ഞങ്ങളുടെ ജനപ്രിയ ഹാൻഡ്‌മെയ്ഡ് മെഴുകുതിരികൾ:",
      gifts: "വിവാഹ റിട്ടേൺ ഗിഫ്റ്റുകളും ഫെസ്റ്റിവ് ഗിഫ്റ്റ് ഹാംപറുകളും ഇഷ്ട നിറങ്ങളിൽ തയ്യാറാക്കി നൽകുന്നു!",
      price: "വില ഡിസൈനും എണ്ണവും അനുസരിച്ച് മാറും — WhatsApp (+91 78713 26620) വഴി ബന്ധപ്പെടൂ!",
      contact: "ഞങ്ങളുടെ കട്ടൻകുടി, തമിഴ്‌നാട് ടീമിനെ WhatsApp (+91 78713 26620) വഴി ബന്ധപ്പെടാം!",
      fallback: "മെഴുകുതിരികൾ, സമ്മാനങ്ങൾ, വില എന്നിവ മലയാളത്തിൽ ചോദിക്കൂ!"
    },
    kn: {
      placeholder: "ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ (ಕ್ಯಾಂಡಲ್, ಉಡುಗೊರೆ, ಬೆಲೆ)...",
      welcome: "ನಮಸ್ಕಾರ! Blooms & Flame Wax ಗೆ ಸ್ವಾಗತ. ಹ್ಯಾಂಡ್‌ಮೇಡ್ ಕ್ಯಾಂಡಲ್‌ಗಳು, ಗಿಫ್ಟ್ ಬಾಕ್ಸ್ ಅಥವಾ ಬೆಲೆ ಬಗ್ಗೆ ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ!",
      greet: "ನಮಸ್ಕಾರ! ಚಾಟ್ ಮಾಡಲು ನನ್ನನ್ನು ಕ್ಲಿಕ್ ಮಾಡಿ!",
      candles: "ನಮ್ಮ ಜನಪ್ರಿಯ ಹ್ಯಾಂಡ್‌ಮೇಡ್ ಕ್ಯಾಂಡಲ್‌ಗಳು:",
      gifts: "ಮದುವೆ ರಿಟರ್ನ್ ಗಿಫ್ಟ್ ಮತ್ತು ಹಬ್ಬದ ಗಿಫ್ಟ್ ಹ್ಯಾಂಪರ್‌ಗಳನ್ನು ನಿಮ್ಮ ಇಷ್ಟದ ಬಣ್ಣಗಳಲ್ಲಿ ತಯಾರಿಸುತ್ತೇವೆ!",
      price: "ಬೆಲೆ ವಿನ್ಯಾಸ ಮತ್ತು ಪ್ರಮಾಣವನ್ನು ಅವಲಂಬಿಸಿರುತ್ತದೆ — WhatsApp (+91 78713 26620) ನಲ್ಲಿ ಕೇಳಿ!",
      contact: "ನಮ್ಮ ಕಟ್ಟಂಗುಡಿ, ತಮಿಳುನಾಡು ತಂಡವನ್ನು WhatsApp (+91 78713 26620) ನಲ್ಲಿ ಸಂಪರ್ಕಿಸಿ!",
      fallback: "ಕ್ಯಾಂಡಲ್, ಉಡುಗೊರೆ, ಬೆಲೆ ಅಥವಾ ಕಸ್ಟಮ್ ಆರ್ಡರ್ ಬಗ್ಗೆ ಕನ್ನಡದಲ್ಲಿ ಕೇಳಿ!"
    },
    mr: {
      placeholder: "मराठीत विचारा (मेणबत्त्या, भेटवस्तू, किंमत)...",
      welcome: "नमस्कार! Blooms & Flame Wax मध्ये स्वागत आहे. हस्तनिर्मित मेणबत्त्या, गिफ्ट बॉक्स किंवा किंमतीबद्दल मराठीत विचारा!",
      greet: "नमस्कार! चॅट करण्यासाठी मला क्लिक करा!",
      candles: "आमच्या लोकप्रिय हस्तनिर्मित मेणबत्त्या:",
      gifts: "लग्नाच्या रिटर्न गिफ्ट्स आणि सणांच्या गिफ्ट हॅम्पर्स तुमच्या आवडत्या रंगांत बनवतो!",
      price: "किंमत डिझाइन आणि संख्येवर अवलंबून असते — WhatsApp (+91 78713 26620) वर संपर्क साधा!",
      contact: "आमच्या कट्टनगुडी, तामिळनाडू टीमशी WhatsApp (+91 78713 26620) वर संपर्क साधा!",
      fallback: "मेणबत्त्या, भेटवस्तू किंवा किंमतीबद्दल मराठीत विचारा!"
    },
    bn: {
      placeholder: "বাংলায় জিজ্ঞাসা করুন (মোমবাতি, উপহার, দাম)...",
      welcome: "নমস্কার! Blooms & Flame Wax-এ স্বাগতম। হাতে তৈরি মোমবাতি, গিফট বক্স বা দাম সম্পর্কে বাংলায় জিজ্ঞাসা করুন!",
      greet: "নমস্কার! চ্যাট করতে আমাকে ক্লিক করুন!",
      candles: "আমাদের জনপ্রিয় হাতে তৈরি মোমবাতিগুলো:",
      gifts: "বিয়ে ও উৎসবের গিফট হ্যাম্পার আপনার পছন্দের রঙে তৈরি করা হয়!",
      price: "দাম ডিজাইন ও সংখ্যার উপর নির্ভর করে — WhatsApp (+91 78713 26620)-এ যোগাযোগ করুন!",
      contact: "আমাদের কাট্টাঙ্গুডি, তামিলনাড়ু টিমের সাথে WhatsApp (+91 78713 26620)-এ যোগাযোগ করুন!",
      fallback: "মোমবাতি, উপহার বা দাম সম্পর্কে বাংলায় জিজ্ঞাসা করুন!"
    },
    gu: {
      placeholder: "ગુજરાતીમાં પૂછો (મીણબત્તી, ભેટ, કિંમત)...",
      welcome: "નમસ્તે! Blooms & Flame Wax માં સ્વાગત છે. હેન્ડમેડ મીણબત્તીઓ, ગિફ્ટ બોક્સ કે કિંમત વિશે ગુજરાતીમાં પૂછો!",
      greet: "નમસ્તે! ચેટ કરવા માટે મને ક્લિક કરો!",
      candles: "અમારી લોકપ્રિય હેન્ડમેડ કેન્ડલ્સ:",
      gifts: "લગ્નના રિટર્ન ગિફ્ટ અને તહેવારના ગિફ્ટ હેમ્પર કસ્ટમ રંગોમાં બનાવીએ છીએ!",
      price: "કિંમત ડિઝાઇન અને જથ્થા પર આધાર રાખે છે — WhatsApp (+91 78713 26620) પર સંપર્ક કરો!",
      contact: "અમારી કટ્ટનગુડી, તમિલનાડુ ટીમનો WhatsApp (+91 78713 26620) પર સંપર્ક કરો!",
      fallback: "કેન્ડલ્સ, ભેટ કે કિંમત વિશે ગુજરાતીમાં પૂછો!"
    },
    pa: {
      placeholder: "ਪੰਜਾਬੀ ਵਿੱਚ ਪੁੱਛੋ (ਮੋਮਬੱਤੀ, ਤੋਹਫ਼ਾ, ਕੀਮਤ)...",
      welcome: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! Blooms & Flame Wax ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ। ਹੈਂਡਮੇਡ ਮੋਮਬੱਤੀਆਂ, ਗਿਫਟ ਬਾਕਸ ਜਾਂ ਕੀਮਤ ਬਾਰੇ ਪੁੱਛੋ!",
      greet: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਗੱਲਬਾਤ ਕਰਨ ਲਈ ਮੈਨੂੰ ਟੈਪ ਕਰੋ!",
      candles: "ਸਾਡੀਆਂ ਸਭ ਤੋਂ ਪ੍ਰਸਿੱਧ ਹੈਂਡਮੇਡ ਮੋਮਬੱਤੀਆਂ:",
      gifts: "ਅਸੀਂ ਵਿਆਹ ਦੇ ਰਿਟਰਨ ਗਿਫਟ ਅਤੇ ਤਿਉਹਾਰਾਂ ਦੇ ਗਿਫਟ ਹੈਂਪਰ ਤੁਹਾਡੇ ਪਸੰਦੀਦਾ ਰੰਗਾਂ ਵਿੱਚ ਬਣਾਉਂਦੇ ਹਾਂ!",
      price: "ਕੀਮਤ ਡਿਜ਼ਾਈਨ ਅਤੇ ਗਿਣਤੀ ਉੱਤੇ ਨਿਰਭਰ ਕਰਦੀ ਹੈ — WhatsApp (+91 78713 26620) ਉੱਤੇ ਸੰਪਰਕ ਕਰੋ!",
      contact: "ਸਾਡੀ ਕੱਟਨਗੁਡੀ, ਤਾਮਿਲਨਾਡੂ ਟੀਮ ਨਾਲ WhatsApp (+91 78713 26620) ਉੱਤੇ ਸੰਪਰਕ ਕਰੋ!",
      fallback: "ਮੋਮਬੱਤੀਆਂ, ਤੋਹਫ਼ਿਆਂ, ਕੀਮਤ ਜਾਂ ਕਸਟਮ ਆਰਡਰ ਬਾਰੇ ਪੰਜਾਬੀ ਵਿੱਚ ਪੁੱਛੋ!"
    },
    or: {
      placeholder: "ଓଡ଼ିଆରେ ପଚାରନ୍ତୁ (ମହମବତୀ, ଉପହାର, ମୂଲ୍ୟ)...",
      welcome: "ନମସ୍କାର! Blooms & Flame Wax କୁ ସ୍ୱାଗତ। ହାତ ତିଆରି ମହମବତୀ, ଗିଫ୍ଟ ବକ୍ସ କିମ୍ବା ମୂଲ୍ୟ ବିଷୟରେ ପଚାରନ୍ତୁ!",
      greet: "ନମସ୍କାର! ଚାଟ୍ କରିବାକୁ ମୋତେ କ୍ଲିକ୍ କରନ୍ତୁ!",
      candles: "ଆମର ଲୋକପ୍ରିୟ ହାତ ତିଆରି ମହମବତୀ:",
      gifts: "ଆମେ ବିବାହ ରିଟର୍ନ ଗିଫ୍ଟ ଓ ପର୍ବ ଗିଫ୍ଟ ହ୍ୟାମ୍ପର ଆପଣଙ୍କ ପସନ୍ଦର ରଙ୍ଗରେ ତିଆରି କରୁ!",
      price: "ମୂଲ୍ୟ ଡିଜାଇନ୍ ଏବଂ ପରିମାଣ ଉପରେ ନିର୍ଭର କରେ — WhatsApp (+91 78713 26620) ରେ ଯୋଗାଯୋଗ କରନ୍ତୁ!",
      contact: "ଆମର କଟ୍ଟନଗୁଡି, ତାମିଲନାଡୁ ଟିମ୍ ସହିତ WhatsApp (+91 78713 26620) ରେ ଯୋଗାଯୋଗ କରନ୍ତୁ!",
      fallback: "ମହମବତୀ, ଉପହାର କିମ୍ବା ମୂଲ୍ୟ ବିଷୟରେ ଓଡ଼ିଆରେ ପଚାରନ୍ତୁ!"
    },
    ur: {
      placeholder: "اردو میں پوچھیں (موم بتی، تحفہ، قیمت)...",
      welcome: "السلام علیکم! Blooms & Flame Wax میں خوش آمدید۔ ہاتھ سے بنی موم بتیوں، گفٹ باکس یا قیمت کے بارے میں پوچھیں!",
      greet: "السلام علیکم! چیٹ کرنے کے لیے مجھ پر کلک کریں!",
      candles: "ہماری مقبول ہاتھ سے بنی موم بتیاں:",
      gifts: "ہم شادی کے ریٹرن گفٹ اور تہواروں کے گفٹ ہیمپر آپ کے پسندیدہ رنگوں میں تیار کرتے ہیں!",
      price: "قیمت ڈیزائن اور تعداد پر منحصر ہے — فوری معلومات کے لیے WhatsApp (+91 78713 26620) پر رابطہ کریں!",
      contact: "ہماری کٹنگوڈی، تمل ناڈو ٹیم سے WhatsApp (+91 78713 26620) پر رابطہ کریں!",
      fallback: "موم بتیوں، تحفوں، قیمت یا کسٹم آرڈر کے بارے میں اردو میں پوچھیں!"
    },
    as: {
      placeholder: "অসমীয়াত সোধক (মমবাতি, উপহাৰ, দাম)...",
      welcome: "নমস্কাৰ! Blooms & Flame Wax লৈ স্বাগতম। হাতেৰে বনোৱা মমবাতি, গিফ্ট বক্স বা দামৰ বিষয়ে সোধক!",
      greet: "নমস্কাৰ! চেট কৰিবলৈ মোক ক্লিক কৰক!",
      candles: "আমাৰ জনপ্ৰিয় হাতেৰে বনোৱা মমবাতিসমূহ:",
      gifts: "আমি বিয়াৰ ৰিটাৰ্ণ গিফ্ট আৰু উৎসৱৰ গিফ্ট হেম্পাৰ আপোনাৰ পচন্দৰ ৰঙত বনাওঁ!",
      price: "দাম ডিজাইন আৰু সংখ্যাৰ ওপৰত নিৰ্ভৰ কৰে — WhatsApp (+91 78713 26620) ত যোগাযোগ কৰক!",
      contact: "আমাৰ কাটানগুডি, তামিলনাডু টীমৰ সৈতে WhatsApp (+91 78713 26620) ত যোগাযোগ কৰক!",
      fallback: "মমবাতি, উপহাৰ বা দামৰ বিষয়ে অসমীয়াত সোধক!"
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
      { label: "பரிசு", query: "பரிசு" },
      { label: "விலை", query: "விலை" },
      { label: "தொடர்பு", query: "தொடர்பு" }
    ],
    hi: [
      { label: "लोकप्रिय मोमबत्तियाँ", query: "मोमबत्ती" },
      { label: "उपहार", query: "उपहार" },
      { label: "कीमत", query: "कीमत" },
      { label: "संपर्क करें", query: "संपर्क" }
    ],
    te: [
      { label: "ప్రసిద్ధ క్యాండిల్స్", query: "క్యాండిల్" },
      { label: "గిఫ్ట్స్", query: "గిఫ్ట్" },
      { label: "ధరలు", query: "ధర" },
      { label: "సంప్రదించండి", query: "సంప్రదించండి" }
    ],
    ml: [
      { label: "മെഴുകുതിരികൾ", query: "മെഴുകുതിരി" },
      { label: "സമ്മാനം", query: "സമ്മാനം" },
      { label: "വില", query: "വില" },
      { label: "ബന്ധപ്പെടുക", query: "ബന്ധപ്പെടാം" }
    ],
    kn: [
      { label: "ಜನಪ್ರಿಯ ಕ್ಯಾಂಡಲ್", query: "ಕ್ಯಾಂಡಲ್" },
      { label: "ಉಡುಗೊರೆ", query: "ಉಡುಗೊರೆ" },
      { label: "ಬೆಲೆ", query: "ಬೆಲೆ" },
      { label: "ಸಂಪರ್ಕಿಸಿ", query: "ಸಂಪರ್ಕಿಸಿ" }
    ],
    mr: [
      { label: "लोकप्रिय मेणबत्त्या", query: "मेणबत्ती" },
      { label: "भेटवस्तू", query: "भेटवस्तू" },
      { label: "किंमत", query: "किंमत" },
      { label: "संपर्क", query: "संपर्क" }
    ],
    bn: [
      { label: "জনপ্রিয় মোমবাতি", query: "মোমবাতি" },
      { label: "উপহার", query: "উপহার" },
      { label: "দাম", query: "দাম" },
      { label: "যোগাযোগ", query: "যোগাযোগ" }
    ],
    gu: [
      { label: "લોકપ્રિય મીણબત્તી", query: "મીણબત્તી" },
      { label: "ભેટ", query: "ભેટ" },
      { label: "કિંમત", query: "કિંમત" },
      { label: "સંપર્ક", query: "સંપર્ક" }
    ],
    pa: [
      { label: "ਪ੍ਰਸਿੱਧ ਮੋਮਬੱਤੀਆਂ", query: "ਮੋਮਬੱਤੀ" },
      { label: "ਤੋਹਫ਼ੇ", query: "ਤੋਹਫ਼ਾ" },
      { label: "ਕੀਮਤ", query: "ਕੀਮਤ" },
      { label: "ਸੰਪਰਕ", query: "ਸੰਪਰਕ" }
    ],
    or: [
      { label: "ଲୋକପ୍ରିୟ ମହମବତୀ", query: "ମହମବତୀ" },
      { label: "ଉପହାର", query: "ଉପହାର" },
      { label: "ମୂଲ୍ୟ", query: "ମୂଲ୍ୟ" },
      { label: "ଯୋଗାଯୋଗ", query: "ଯୋଗାଯୋଗ" }
    ],
    ur: [
      { label: "مقبول موم بتیاں", query: "موم بتی" },
      { label: "تحفے", query: "تحفہ" },
      { label: "قیمت", query: "قیمت" },
      { label: "رابطہ", query: "رابطہ" }
    ],
    as: [
      { label: "জনপ্ৰিয় মমবাতি", query: "মমবাতি" },
      { label: "উপহাৰ", query: "উপহাৰ" },
      { label: "দাম", query: "দাম" },
      { label: "যোগাযোগ", query: "যোগাযোগ" }
    ]
  };

  const EMOTION_COLORS = {
    idle: "#00d8ff",
    happy: "#00d8ff",
    excited: "#facc15",
    love: "#ff4da6",
    thinking: "#a78bfa",
    sad: "#60a5fa",
    angry: "#ff2438",
    goodbye: "#34d399",
    thanks: "#fb923c",
    surprise: "#f43f5e",
    cool: "#38bdf8",
    shy: "#f472b6",
    sleepy: "#818cf8",
    frozen: "#7ee8ff"
  };

  /* ---------------- 2. Build Transparent Lexa Canvas + Hit Targets + Bubble ---------------- */
  const canvas = document.createElement("canvas");
  canvas.id = "bfw-lexa-canvas";
  canvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const homeHit = document.createElement("button");
  homeHit.id = "bfw-lexa-home-hit";
  homeHit.type = "button";
  homeHit.setAttribute("aria-label", "Call AI Bot from Home");
  homeHit.title = "Call AI Bot";
  document.body.appendChild(homeHit);

  const botHit = document.createElement("button");
  botHit.id = "bfw-lexa-hit";
  botHit.type = "button";
  botHit.setAttribute("aria-label", "Open Blooms & Flame Wax AI Chat");
  document.body.appendChild(botHit);

  const bubble = document.createElement("div");
  bubble.id = "bfw-lexa-bubble";
  bubble.setAttribute("role", "status");
  bubble.setAttribute("aria-live", "polite");
  bubble.innerHTML = `
    <span class="santa-msg-text">Hi! Tap me to chat!</span>
    <div class="lexa-bubble-actions" id="lexa-bubble-actions" hidden>
      <button type="button" class="lexa-bubble-btn lexa-bubble-btn--yes" id="lexa-open-yes">Yes</button>
      <button type="button" class="lexa-bubble-btn lexa-bubble-btn--no" id="lexa-open-no">No</button>
    </div>`;
  document.body.appendChild(bubble);
  const bubbleText = bubble.querySelector(".santa-msg-text");
  const bubbleActions = bubble.querySelector("#lexa-bubble-actions");
  const openYesBtn = bubble.querySelector("#lexa-open-yes");
  const openNoBtn = bubble.querySelector("#lexa-open-no");

  /* ---------------- 3. Build Fixed Black & White Monochrome Chat Panel ---------------- */
  const aiPanel = document.createElement("aside");
  aiPanel.id = "santa-ai-panel";
  aiPanel.setAttribute("role", "dialog");
  aiPanel.setAttribute("aria-label", "Blooms & Flame Wax AI Assistant");
  aiPanel.setAttribute("aria-hidden", "true");
  aiPanel.inert = true;
  aiPanel.innerHTML = `
    <div class="santa-ai-header">
      <div class="santa-ai-brand">
        <canvas class="lexa-avatar-canvas" id="lexa-avatar-canvas" width="84" height="84" aria-hidden="true"></canvas>
        <div class="santa-ai-title-wrap">
          <h3 class="santa-ai-title">Santa AI Bot</h3>
          <div class="santa-ai-sub">
            <span class="santa-ai-dot" aria-hidden="true"></span>
            <span id="lexa-status-text">Online · Blooms &amp; Flame Wax</span>
          </div>
        </div>
      </div>
      <div class="santa-ai-controls">
        <button type="button" class="santa-ai-icon-btn" id="lexa-move-lock" title="Lock or unlock bot movement">Don't Move</button>
        <button type="button" class="santa-ai-icon-btn" id="lexa-walk-toggle" title="Send bot Home or Call bot back">Go Home</button>
        <button type="button" class="santa-ai-icon-btn santa-ai-close" id="santa-ai-close" aria-label="Close AI chat">&times;</button>
      </div>
    </div>
    <div class="santa-ai-messages" id="santa-ai-messages" aria-live="polite"></div>
    <div class="santa-ai-chips" id="santa-ai-chips"></div>
    <form class="santa-ai-form" id="santa-ai-form" autocomplete="off">
      <input type="text" class="santa-ai-input" id="santa-ai-input" placeholder="Ask about candles, care, colours, or say 'go home'..." aria-label="Message AI Bot" maxlength="240" />
      <button type="submit" class="santa-ai-send" aria-label="Send message"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg></button>
    </form>`;
  document.body.appendChild(aiPanel);

  const avatarCanvas = aiPanel.querySelector("#lexa-avatar-canvas");
  const avatarCtx = avatarCanvas.getContext("2d");
  const statusTextEl = aiPanel.querySelector("#lexa-status-text");
  const moveLockBtn = aiPanel.querySelector("#lexa-move-lock");
  const walkToggleBtn = aiPanel.querySelector("#lexa-walk-toggle");
  const aiClose = aiPanel.querySelector("#santa-ai-close");
  const aiMessages = aiPanel.querySelector("#santa-ai-messages");
  const aiChips = aiPanel.querySelector("#santa-ai-chips");
  const aiForm = aiPanel.querySelector("#santa-ai-form");
  const aiInput = aiPanel.querySelector("#santa-ai-input");

  /* ---------------- 4. State & Walk Lifecycle ("Go Home" <-> "Visitor") ---------------- */
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let botLang = "en";
  let isChatOpen = false;
  let chatInitialized = false;
  let botRevealed = !isHomePage;

  const SESSION_PHASE_KEY = "bfw_santa_session_phase";
  let savedSessionPhase = "";
  try { savedSessionPhase = sessionStorage.getItem(SESSION_PHASE_KEY) || ""; } catch (_) {}
  const alreadyOutInSession = savedSessionPhase === "out";

  const state = {
    phase: alreadyOutInSession ? "at_visitor" : "at_home", // "at_home" | "walking_to_visitor" | "at_visitor" | "walking_home"
    walkT: alreadyOutInSession ? 1 : 0,                    // 0 = Home Cottage, 1 = Visitor spot
    emotion: alreadyOutInSession ? "idle" : "sleepy",
    giftActive: false,
    hasWalkedOutOnce: alreadyOutInSession,
    pendingMessage: null,
    mouseX: width * 0.5,
    mouseY: height * 0.5,
    squish: 0,
    clickTimestamps: [],
    moveLocked: false,
    isDragging: false,
    dragPointerId: null,
    dragStartX: 0,
    dragStartY: 0,
    dragOffsetX: 0,
    dragOffsetY: 0,
    dragMoved: false,
    customX: null,
    customY: null,
    returnStartX: null,
    returnStartY: null,
    duoMode: "idle", // "idle" | "fight" | "gift"
    duoTimer: null,
    botScreenX: 84,
    botScreenY: height - 42,
    botScale: 0.55,
    emotionTimer: null,
    bubbleTimer: null,
    idleHomeTimer: null,
    walkHomeDelayTimer: null
  };

  const particles = [];

  function spawnParticles(emotion) {
    if (reduceMotion) return;
    const count = emotion === "surprise" ? 22 : 14;
    const ox = state.botScreenX;
    const oy = state.botScreenY - 72 * state.botScale;
    const palette =
      emotion === "angry" ? ["#ff1e38", "#ff6b00", "#fef08a"]
      : emotion === "frozen" ? ["#e0f7ff", "#7ee8ff", "#38bdf8", "#ffffff"]
      : emotion === "love" || emotion === "shy" ? ["#ff4da6", "#f472b6", "#fbcfe8"]
      : emotion === "excited" ? ["#facc15", "#38f6ff", "#fef08a"]
      : ["#22d3ee", "#facc15", "#f472b6"];

    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 130;
      particles.push({
        x: ox,
        y: oy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 75,
        size: 4 + Math.random() * 4.5,
        color: palette[i % palette.length],
        shape: emotion === "frozen" ? "crystal" : (emotion === "love" || emotion === "shy" ? "heart" : (emotion === "excited" ? "star" : "confetti")),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 9,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.5
      });
    }
  }

  function getStagePoints() {
    const isMobile = width <= 640;
    const home = {
      x: isMobile ? 36 : 48,
      y: height - (isMobile ? 18 : 22)
    };
    const visitor = {
      x: isMobile ? width - 54 : Math.max(220, width - 86),
      y: height - (isMobile ? 20 : 28)
    };
    const ctrl = {
      x: (home.x + visitor.x) * 0.5,
      y: Math.min(height - 8, Math.max(home.y, visitor.y) + 14)
    };
    return { home, ctrl, visitor };
  }

  function quadPoint(p0, p1, p2, t) {
    const inv = 1 - t;
    return {
      x: inv * inv * p0.x + 2 * inv * t * p1.x + t * t * p2.x,
      y: inv * inv * p0.y + 2 * inv * t * p1.y + t * t * p2.y
    };
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize, { passive: true });
  resize();

  /* ---------------- 5. Language Sync & Quick Chips ---------------- */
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
    aiInput.placeholder = LANG_PACK[clean].placeholder;
    renderChipsForLang(clean);
    if (announce && changed) {
      if (isChatOpen || chatInitialized) appendMessage("bot", { text: LANG_PACK[clean].greet });
      else if (botRevealed && isBotEnabledByAdmin()) showBubble(LANG_PACK[clean].greet, false, 3400);
    }
  }

  function syncBotLangFromSite(announce) {
    try {
      const siteLang = (window.BFW_I18N && window.BFW_I18N.getLang && window.BFW_I18N.getLang()) || document.documentElement.lang || "en";
      const code = String(siteLang).slice(0, 2).toLowerCase();
      if (LANG_PACK[code]) applyBotLanguage(code, Boolean(announce));
    } catch (_) {}
  }

  function detectIndianLang(text) {
    if (/[\u0B80-\u0BFF]/.test(text) || /\b(tamil|vanakkam|nandri|vilai)\b/i.test(text)) return "ta";
    if (/[\u0C00-\u0C7F]/.test(text) || /\b(telugu|namaskaram)\b/i.test(text)) return "te";
    if (/[\u0D00-\u0D7F]/.test(text) || /\b(malayalam)\b/i.test(text)) return "ml";
    if (/[\u0C80-\u0CFF]/.test(text) || /\b(kannada|namaskara)\b/i.test(text)) return "kn";
    if (/[\u0A00-\u0A7F]/.test(text) || /\b(punjabi|sat sri akal|paaji)\b/i.test(text)) return "pa";
    if (/[\u0B00-\u0B7F]/.test(text) || /\b(odia|oriya)\b/i.test(text)) return "or";
    if (/[\u0600-\u06FF]/.test(text) || /\b(urdu|salam|assalamu|shukriya)\b/i.test(text)) return "ur";
    if (/\b(assamese|axomiya)\b/i.test(text) || /[\u09F0\u09F1]/.test(text)) return "as";
    if (/[\u0980-\u09FF]/.test(text) || /\b(bengali|bangla|nomoshkar)\b/i.test(text)) return "bn";
    if (/[\u0A80-\u0AFF]/.test(text) || /\b(gujarati|kem cho)\b/i.test(text)) return "gu";
    if (/\b(marathi)\b/i.test(text)) return "mr";
    if (/[\u0900-\u097F]/.test(text) || /\b(hindi|namaste|dhanyawad|kitna)\b/i.test(text)) return botLang === "mr" ? "mr" : "hi";
    return botLang;
  }

  window.addEventListener("bfw:langchange", () => syncBotLangFromSite(true));
  document.addEventListener("change", (ev) => {
    const sel = ev.target && ev.target.closest && ev.target.closest("select[data-lang-switcher]");
    if (sel && sel.value) {
      const code = String(sel.value).slice(0, 2).toLowerCase();
      if (LANG_PACK[code]) applyBotLanguage(code, true);
    }
  });
  syncBotLangFromSite(false);
  renderChipsForLang(botLang);

  /* ---------------- 6. Bubble, Emotion & Walk Lifecycle Controls ---------------- */
  function showBubble(text, angry = false, duration = 4000, showPromptActions = false) {
    if (!text || isChatOpen || !botRevealed || !isBotEnabledByAdmin()) {
      bubble.classList.remove("is-open");
      if (bubbleActions) bubbleActions.hidden = true;
      return;
    }
    bubbleText.textContent = text;
    if (bubbleActions) bubbleActions.hidden = !showPromptActions;
    bubble.classList.toggle("is-angry", Boolean(angry));
    bubble.classList.add("is-open");
    clearTimeout(state.bubbleTimer);
    state.bubbleTimer = setTimeout(() => {
      bubble.classList.remove("is-open");
      if (bubbleActions) bubbleActions.hidden = true;
    }, duration);
  }

  function showOpenChatPrompt() {
    setEmotion("happy", undefined, 4500);
    showBubble("Do you want to open the AI Chat box?", false, 8500, true);
  }

  function syncWalkUI() {
    const isHome = state.phase === "at_home" || state.phase === "walking_home";
    walkToggleBtn.textContent = isHome ? "Call Bot" : "Go Home";
    if (moveLockBtn) {
      moveLockBtn.textContent = state.moveLocked ? "Allow Move" : "Don't Move";
    }
    const statusMap = {
      at_home: "Resting at Home",
      walking_to_visitor: "Walking to you...",
      at_visitor: state.moveLocked ? "Pinned · Not Moving" : "Online · Blooms & Flame Wax",
      walking_home: "Walking back Home..."
    };
    statusTextEl.textContent = statusMap[state.phase] || "Online · Blooms & Flame Wax";
    aiPanel.classList.toggle("is-angry", state.emotion === "angry");
  }

  function setMoveLocked(locked, announceInChat) {
    state.moveLocked = Boolean(locked);
    if (state.moveLocked) {
      clearWalkTimers();
      if (state.phase === "walking_to_visitor" || state.phase === "walking_home") {
        state.phase = "at_visitor";
        state.customX = state.botScreenX;
        state.customY = state.botScreenY;
      }
      if (announceInChat) {
        appendMessage("bot", "Pinned right here! I will not move or walk away until you tap 'Allow Move' or type 'move'.");
      }
      showBubble("Staying right here! Not moving.", false, 2800);
    } else {
      if (announceInChat) {
        appendMessage("bot", "Movement unlocked! You can drag me around or send me Home anytime.");
      }
      showBubble("Free to move again!", false, 2600);
      scheduleAutoWalkHome();
    }
    syncWalkUI();
  }

  function clearWalkTimers() {
    clearTimeout(state.emotionTimer);
    clearTimeout(state.idleHomeTimer);
    clearTimeout(state.walkHomeDelayTimer);
  }

  function setEmotion(emo, bubbleMsg, duration = 5200) {
    state.emotion = emo;
    state.giftActive = emo === "surprise";
    if (bubbleMsg) showBubble(bubbleMsg, emo === "angry", Math.min(duration, 4500));
    if (["happy", "excited", "love", "angry", "thanks", "surprise", "shy", "frozen"].includes(emo)) {
      spawnParticles(emo);
    }
    syncWalkUI();
    clearTimeout(state.emotionTimer);
    if (emo !== "idle" && emo !== "sleepy") {
      state.emotionTimer = setTimeout(() => {
        if (state.phase === "at_visitor") {
          state.emotion = "idle";
          state.giftActive = false;
          syncWalkUI();
        }
      }, duration);
    }
  }

  function scheduleAutoWalkHome() {
    clearTimeout(state.idleHomeTimer);
    if (isChatOpen || state.moveLocked || state.isDragging) return;
    state.idleHomeTimer = setTimeout(() => {
      if (state.phase !== "at_visitor" || isChatOpen || state.moveLocked || state.isDragging) return;
      state.emotion = "goodbye";
      state.giftActive = false;
      showBubble("Heading back Home now!", false, 2200);
      syncWalkUI();
      state.walkHomeDelayTimer = setTimeout(() => {
        if (!isChatOpen && !state.moveLocked && !state.isDragging) {
          state.returnStartX = state.botScreenX;
          state.returnStartY = state.botScreenY;
          state.walkT = 1;
          state.phase = "walking_home";
          syncWalkUI();
        }
      }, 1300);
    }, 20000);
  }

  function sendBotHome() {
    if (state.moveLocked) {
      showBubble("I am locked in 'Don't Move' mode! Tap 'Allow Move' first.", false, 2800);
      return;
    }
    clearWalkTimers();
    state.emotion = "goodbye";
    state.giftActive = false;
    showBubble("Bye-bye! Walking back Home now.", false, 2400);
    syncWalkUI();
    state.walkHomeDelayTimer = setTimeout(() => {
      state.returnStartX = state.botScreenX;
      state.returnStartY = state.botScreenY;
      state.walkT = 1;
      state.phase = "walking_home";
      syncWalkUI();
    }, 850);
  }

  function callBotFromHome(msg) {
    if (!isBotEnabledByAdmin()) return;
    clearWalkTimers();
    state.hiddenAtHome = false;
    state.customX = null;
    state.customY = null;
    state.returnStartX = null;
    state.returnStartY = null;
    canvas.style.display = "";
    botHit.style.display = "";
    homeHit.style.display = "";
    canvas.classList.add("is-visible");
    botHit.classList.add("is-visible");
    homeHit.classList.add("is-visible");
    state.phase = "walking_to_visitor";
    state.emotion = "happy";
    try { sessionStorage.setItem(SESSION_PHASE_KEY, "out"); } catch (_) {}
    showBubble(msg || "On my way over to you!", false, 2400);
    syncWalkUI();
  }

  /* ---------------- 7. Visibility & Admin ON/OFF Sync ---------------- */
  function applyAdminBotVisibility() {
    const enabled = isBotEnabledByAdmin();
    canvas.style.display = enabled ? "" : "none";
    botHit.style.display = enabled ? "" : "none";
    homeHit.style.display = enabled ? "" : "none";
    bubble.style.display = enabled ? "" : "none";
    aiPanel.style.display = enabled ? "" : "none";
    if (!enabled && isChatOpen) closeChat();
    document.querySelectorAll("[data-open-santa-ai], .bfw-open-santa-btn").forEach((el) => {
      el.style.display = enabled ? "" : "none";
    });
  }

  function syncBotScrollVisibility() {
    if (!isBotEnabledByAdmin()) {
      canvas.classList.remove("is-visible");
      botHit.classList.remove("is-visible");
      homeHit.classList.remove("is-visible");
      return;
    }
    // Task 1: On homepage, ONLY show Santa AI bot & chat box after scrolling down past the top hero!
    const scrolledDown = !isHomePage || window.scrollY > Math.max(220, window.innerHeight * 0.45);
    const firstReveal = scrolledDown && !botRevealed;
    botRevealed = scrolledDown;
    canvas.classList.toggle("is-visible", scrolledDown);
    botHit.classList.toggle("is-visible", scrolledDown);
    homeHit.classList.toggle("is-visible", scrolledDown);
    if (!scrolledDown) {
      bubble.classList.remove("is-open");
      if (isChatOpen) closeChat();
    }

    if (scrolledDown && !state.hasWalkedOutOnce) {
      state.hasWalkedOutOnce = true;
      setTimeout(() => {
        if (isBotEnabledByAdmin() && botRevealed && state.phase === "at_home") {
          callBotFromHome(LANG_PACK[botLang].greet);
        }
      }, 500);
    } else if (firstReveal && !isChatOpen) {
      showBubble(LANG_PACK[botLang].greet, false, 3500);
    }
  }

  window.addEventListener("scroll", syncBotScrollVisibility, { passive: true });
  window.addEventListener("storage", (e) => {
    if (e.key === SANTA_BOT_KEY) { applyAdminBotVisibility(); syncBotScrollVisibility(); }
  });
  window.addEventListener("bfw:santa-toggle", () => {
    applyAdminBotVisibility(); syncBotScrollVisibility();
  });

  /* ---------------- 8. Chat Rendering & Trained Blooms & Flame Wax AI Brain ---------------- */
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
            if (act.external) { link.target = "_blank"; link.rel = "noopener noreferrer"; }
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
  }

  function showTypingIndicator() {
    const row = document.createElement("div");
    row.className = "santa-chat-row santa-chat-row--bot";
    row.innerHTML = `<div class="santa-chat-bubble santa-typing" aria-label="AI is typing"><span></span><span></span><span></span></div>`;
    aiMessages.appendChild(row);
    aiMessages.scrollTop = aiMessages.scrollHeight;
    return row;
  }

  function setDuoMode(mode, duration = 6200) {
    state.duoMode = mode;
    clearTimeout(state.duoTimer);
    if (mode !== "idle") {
      state.duoTimer = setTimeout(() => {
        state.duoMode = "idle";
      }, duration);
    }
  }

  function getOfferProducts() {
    return getProducts()
      .filter((p) => p && p.offer && String(p.offer).trim().length > 0)
      .slice(0, 5)
      .map((item) => ({
        ...item,
        rankLabel: `OFFER · ${String(item.offer).trim()}`
      }));
  }

  function generateAIReply(rawQuery) {
    const q = rawQuery.trim().toLowerCase();
    const detected = detectIndianLang(rawQuery);
    if (detected !== botLang && LANG_PACK[detected]) {
      botLang = detected;
      aiInput.placeholder = LANG_PACK[detected].placeholder;
      renderChipsForLang(detected);
    }
    const L = LANG_PACK[botLang] || LANG_PACK.en;
    const products = getProducts();

    // Santa AI & Santa Claus Playful Fight Scene
    if (/\b(fight|fighting|battle|vs|punch|argue|quarrel|clash)\b/.test(q)) {
      setDuoMode("fight", 6500);
      spawnParticles("angry");
      return {
        emotion: "angry",
        text: "Look up at the chat border! Santa AI and Santa Claus are having a playful fight over who brings better handmade candle gifts! Type 'gift' or 'sorry' to make them team up again!",
        actions: [
          { label: "Show My Gift / Offers", primary: true, onClick: () => handleUserQuery("Santaclaus where are you my gift?") },
          { label: "Make Peace", onClick: () => handleUserQuery("sorry") }
        ]
      };
    }

    // "Santa Claus where are you my gift?" / Offer Showcase (live Admin-set offers!)
    if (/\b(where are you my gift|where is my gift|my gift|santaclaus|santa claus|offer|offers|discount|discounts|deal|deals|special offer)\b/.test(q)) {
      setDuoMode("gift", 7200);
      spawnParticles("surprise");
      const offerItems = getOfferProducts();
      if (offerItems.length) {
        return {
          emotion: "surprise",
          text: `Ho Ho Ho! Santa Claus is right here on your chat border with ${offerItems.length} special gift offer${offerItems.length > 1 ? "s" : ""} for you — tap any candle to claim:`,
          products: offerItems,
          actions: [
            { label: "Claim Offer on WhatsApp", href: buildWhatsAppUrl("Hi Blooms & Flame Wax! I saw the Santa Gift Offers and would like to order!"), external: true, primary: true },
            { label: "View Full Shop", href: "shop.html" }
          ]
        };
      }
      const giftPicks = products.filter((p) => ["god-of-love", "festive-diya-gift-box", "peony-heart"].includes(p.id)).map((p, i) => ({
        ...p,
        rankLabel: i === 0 ? "GIFT PICK" : (p.badge || "SPECIAL GIFT")
      }));
      return {
        emotion: "surprise",
        text: "Ho Ho Ho! Santa Claus is right here on your chat border with our special handmade gift candles! Message us on WhatsApp for exclusive festive bundle offers:",
        products: giftPicks.length ? giftPicks : getTopPopularCandles(3),
        actions: [
          { label: "Ask Gift Offer on WhatsApp", href: buildWhatsAppUrl("Hi Blooms & Flame Wax! Santa Claus sent me — could you share your latest gift offers?"), external: true, primary: true },
          { label: "Explore Shop", href: "shop.html" }
        ]
      };
    }

    // Cold Attack / Crystal Freeze Emotion & Melt with Warm Candlelight
    if (/\b(cold|freeze|frozen|ice|icy|frost|crystal|snowball|blizzard|brrr|cold attack|ice attack|chill attack)\b/.test(q)) {
      spawnParticles("frozen");
      return {
        emotion: "frozen",
        text: "Brrr!! Cold crystal attack! I am frozen solid inside an ice crystal! Tap below or type 'warm' / 'melt' to thaw me with warm candlelight!",
        actions: [
          { label: "Melt with Candle!", primary: true, onClick: () => handleUserQuery("warm melt") }
        ]
      };
    }

    if (/\b(warm|melt|thaw|fire|heat|unfreeze)\b/.test(q)) {
      return {
        emotion: "happy",
        text: "Phew! Warm handmade candlelight melted the ice crystal right away! Thank you for warming me up!"
      };
    }

    // Move / Don't Move lock commands
    if (/\b(don't move|dont move|do not move|stop moving|stay here|lock move|pin)\b/.test(q)) {
      setMoveLocked(true, false);
      return {
        emotion: "cool",
        text: "Got it! Locked in 'Don't Move' mode — I will stay right here until you tap 'Allow Move' or type 'move'."
      };
    }

    if (/\b(allow move|start moving|unfreeze|unlock move|you can move)\b/.test(q) || /^move[\s!.]*$/.test(q)) {
      setMoveLocked(false, false);
      return {
        emotion: "happy",
        text: "Movement unlocked! You can drag me anywhere on screen or send me Home anytime."
      };
    }

    // Go Home / Come Back commands (works in any language)
    if (/\b(go home|walk home|sleep|nap|bye|goodbye|good bye|see you|good night)\b/.test(q)) {
      return {
        emotion: "goodbye",
        walkHome: true,
        text: "Goodbye! I will walk back to my Home Cottage now. Tap me or send a message anytime to call me back!"
      };
    }

    if (/\b(come back|call bot|wake up|walk here)\b/.test(q)) {
      return {
        emotion: "happy",
        callBack: true,
        text: "I am right here and happy to help! What candles would you like to explore?"
      };
    }

    // Non-English Indian language native replies (12 major Indian languages supported silently)
    if (botLang !== "en") {
      if (/\b(hi|hello|hey|vanakkam|namaste|namaskaram|namaskara|nomoshkar|kem cho|sat sri akal|salam)\b|வணக்கம்|नमस्ते|నమస్కారం|നമസ്കാരം|ನಮಸ್ಕಾರ|নমস্কার|નમસ્તે|ਸਤ ਸ੍ਰੀ ਅਕਾਲ|ନମସ୍କାର|السلام|নমস্কাৰ/.test(q)) {
        return { emotion: "happy", text: L.greet, actions: [{ label: "Shop", href: "shop.html", primary: true }, { label: "Contact", href: "contact.html" }] };
      }
      if (/\b(price|cost|rate|vilai|kitna)\b|விலை|कीमत|ధర|വില|ಬೆಲೆ|दाम|કિંમત|ਕੀਮਤ|ମୂଲ୍ୟ|قیمت|দাম/.test(q)) {
        return { emotion: "thinking", text: L.price, actions: [{ label: "WhatsApp", href: buildWhatsAppUrl(rawQuery), external: true, primary: true }, { label: "Contact", href: "contact.html" }] };
      }
      if (/\b(gift|bulk|custom|wedding|hamper)\b|பரிசு|उपहार|గిఫ్ట్|സമ്മാനം|ಉಡುಗೊರೆ|भेटवस्तू|উপহার|ભેટ|ਤੋਹਫ਼|ଉପହାର|تحف|উপহাৰ/.test(q)) {
        return { emotion: "surprise", text: L.gifts, actions: [{ label: "Contact", href: "contact.html", primary: true }, { label: "Shop", href: "shop.html" }] };
      }
      if (/\b(contact|phone|whatsapp|where|location|address)\b|தொடர்பு|संपर्क|సంప్రదించండి|ബന്ധപ്പെടാം|ಸಂಪರ್ಕಿಸಿ|যোগাযোগ|સંપર્ક|ਸੰਪਰਕ|ଯୋଗାଯୋଗ|رابطہ/.test(q)) {
        return { emotion: "happy", text: L.contact, actions: [{ label: "Contact", href: "contact.html", primary: true }, { label: "WhatsApp", href: buildWhatsAppUrl(rawQuery), external: true }] };
      }
      if (/\b(candle|rose|tulip|diya|bubble|shop|product|popular|top|best)\b|மெழுகுவர்த்தி|मोमबत्ती|క్యాండిల్|മെഴുകുതിരി|ಕ್ಯಾಂಡಲ್|मेणबत्ती|মোমবাতি|મીણબત્તી|ਮੋਮਬੱਤੀ|ମହମବତୀ|موم بتی|মমবাতি/.test(q)) {
        return { emotion: "excited", text: L.candles, products: getTopPopularCandles(5), actions: [{ label: "Shop", href: "shop.html", primary: true }, { label: "Contact", href: "contact.html" }] };
      }
      return { emotion: "happy", text: L.fallback, actions: [{ label: "Shop", href: "shop.html", primary: true }, { label: "WhatsApp", href: buildWhatsAppUrl(rawQuery), external: true }] };
    }

    // Conversational & Emotion-Aware Replies
    if (/\b(sorry|forgive|calm down|chill|relax|my bad)\b/.test(q)) {
      state.clickTimestamps = [];
      setDuoMode("idle", 0);
      return { emotion: "happy", text: "Aww, forgiven! Santa AI & Santa Claus are best friends again. How can I help you with our handmade candles?" };
    }
    if (/\b(angry|mad|grumpy)\b/.test(q)) {
      return { emotion: "angry", text: "Grrr! My visor eyes glow red when poked too fast! Say 'sorry' or ask about candles and I will smile right away." };
    }
    if (/\b(sad|cry|lonely|bad day|upset)\b/.test(q)) {
      return { emotion: "sad", text: "Oh no, I am sorry you are feeling down. Warm candlelight helps — would you like to see our comforting floral candles?" };
    }
    if (/\b(how are you|how r u|how are u|how's it going|what's up|whats up|hru)\b/.test(q)) {
      return {
        emotion: "happy",
        text: "Hello! I am doing wonderful, thank you for asking! Always charged up and ready to help you find handmade candles. How are you doing today?",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Candle Types", onClick: () => handleUserQuery("What are candle types?") }
        ]
      };
    }
    if (/^(hi+|hello+|hey+|hlo+|helo+|hai+|good morning|good afternoon|good evening|namaste|vanakkam)(\s+(santa|lexa|bot|ai|there|friend))?[\s!.,?]*$/i.test(q)) {
      return {
        emotion: "happy",
        text: "Hello! Welcome to Blooms & Flame Wax. How can I help you today? Ask about candle types, top popular candles, custom colours, prices, or candle care!",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Help Center", onClick: () => handleUserQuery("Help center support") }
        ]
      };
    }
    if (/\b(i am fine|i'm fine|im fine|i am good|i'm good|im good|doing good|doing great|all good)\b/.test(q)) {
      return {
        emotion: "excited",
        text: "So glad to hear you are doing great! Let me know if you want to browse our Top 5 Popular Candles or ask about custom gift hampers.",
        actions: [{ label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") }]
      };
    }
    if (/\b(beautiful|beatutifull|beautifull|beutiful|cute|lovely|handsome|pretty|adorable|love you|like you)\b/.test(q)) {
      return {
        emotion: "love",
        text: "Aww, thank you so much! You are making my visor glow with hearts! Our hand-poured candles are crafted with the same love.",
        actions: [{ label: "See Top Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") }]
      };
    }
    if (/\b(wow+|woow+|woah+|amazing|awesome|fantastic|superb|wonderful|omg|excited)\b/.test(q)) {
      return {
        emotion: "excited",
        text: "Right?! Every single petal and bubble is hand-poured in small batches at our Kattangudi studio! Want to see our Top 5 Popular Candles?",
        actions: [{ label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") }]
      };
    }
    if (/\b(cool|swag|sunglasses|boss)\b/.test(q)) {
      return { emotion: "cool", text: "You know it! Putting on my cool shades right now. Ready to pick a signature candle?" };
    }
    if (/\b(shy|blush)\b/.test(q)) {
      return { emotion: "shy", text: "Hehe, you are making me blush! Let me help you pick a sweet floral candle." };
    }
    if (/\b(dance|party|jump|celebrate)\b/.test(q)) {
      return { emotion: "happy", text: "Woohoo! Watch my happy dance right now!" };
    }
    if (/\b(thank|thanks|thx|ty)\b/.test(q)) {
      return { emotion: "thanks", text: "You are most welcome! Wishing you warm candlelight and joyful moments!" };
    }
    if (/\b(candle types|types of candle|types of candles|what are candle|what kind of candle|varieties|categories)\b/.test(q)) {
      return {
        emotion: "thinking",
        text: "We hand-pour 4 signature candle types in our Kattangudi studio:\n1) Floral Blooms — sculpted roses, tulips, daisies, lotuses & daffodils.\n2) Love & Gifting — romantic keepsakes like God of Love Couple Rose, Peony Heart & Holding Hands Heart.\n3) Sculpted Bubbles — Mint Bubble Cube, Peach Bubble Sphere & Marigold Bubble Ball.\n4) Festive Diyas — colourful wax-filled terracotta diyas in gift boxes.",
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Browse All 16 Candles", href: "shop.html" }
        ]
      };
    }
    if (/^(why|why\?+|reason|reasons|tell me why|why blooms|why handmade|why soy|why choose)[\s!.,?]*$/i.test(q) || /\b(why handmade|why soy|why choose|why blooms)\b/.test(q)) {
      return {
        emotion: "thinking",
        text: "Here is why customers choose Blooms & Flame Wax:\n1) Small-Batch Hand-Poured (since 1999 in Kattangudi) — every petal stays crisp and unique.\n2) Clean Soy & Artisanal Wax — steady, warm glow.\n3) Custom Event Colours — matched to your wedding, birthday, or festival theme.",
        actions: [{ label: "Candle Care Reasons", primary: true, onClick: () => handleUserQuery("Candle care tips and reasons") }]
      };
    }

    // Help Center, Product Guidance, Custom Colours, Candle Care
    if (/\b(help center|help|support|faq|status|track|how to order|ordering)\b/.test(q)) {
      return {
        emotion: "thinking",
        text: "Welcome to our Help Center:\n1) Ordering: Tap Contact on any candle to pre-fill your enquiry, or message us on WhatsApp (+91 78713 26620).\n2) Status: Share your name & product on WhatsApp for an instant update.\n3) Hours: Studio Tue–Sat 10 AM–6 PM IST | WhatsApp Daily 9 AM–9 PM IST.\n4) Delivery: Pan-India cushioned packaging so sculpted petals arrive safely.",
        actions: [
          { label: "WhatsApp Help", href: buildWhatsAppUrl("Hello Blooms & Flame Wax Help Center! " + rawQuery), external: true, primary: true },
          { label: "Contact Form", href: "contact.html#contact-form" }
        ]
      };
    }
    if (/\b(guidance|guide|recommend|suggest|which candle|best for|occasion|choose|choosing)\b/.test(q)) {
      return {
        emotion: "happy",
        text: "Product Guidance — how to pick the right candle and why:\n• Weddings & Anniversaries: God of Love Couple Rose or Peony Heart (romantic sculpted keepsakes).\n• Home Decor: Aqua Rose Bloom, Tulip Bouquet, or Mint Bubble Cube (sculptural elegance even unlit).\n• Festivals & Pooja: Festive Diya Gift Box or Scarlet Lotus.\n• Return Gifts: Blush Daisy, Ivory & Teal Daisy, or Marigold Bubble Ball (compact & individually sealed).",
        actions: [{ label: "Browse All 16 Candles", href: "shop.html", primary: true }]
      };
    }
    if (/\b(custom|colour|color|colors|colours|shade|fragrance|scent|smell|personalize|theme)\b/.test(q)) {
      return {
        emotion: "surprise",
        text: "Custom Colours & Fragrances:\nYes! Because we hand-pour in small batches at our Kattangudi studio, we can match your exact wedding, birthday, or festive colour theme and fragrance.\nReason to book early: handmade soy & artisanal wax needs slow curing time so colours stay smooth without cracks.",
        actions: [
          { label: "Request Custom Colours", href: buildWhatsAppUrl("Hello! I want custom candle colours/fragrances: " + rawQuery), external: true, primary: true },
          { label: "Contact Form", href: "contact.html#contact-form" }
        ]
      };
    }
    if (/\b(care|wick|trim|burn|melt|soot|smoke|tunnel|dish|plate|sunlight|draft|how to use|maintain)\b/.test(q)) {
      return {
        emotion: "thinking",
        text: "Candle Care Tips & Reasons:\n1) Trim wick to 5 mm before lighting — Reason: steady clean flame, prevents smoke/soot.\n2) Use a heat-safe dish — Reason: sculpted floral wax melts outward, protecting your table.\n3) Avoid fans & AC drafts — Reason: moving air causes uneven tunneling.\n4) Keep out of direct sunlight — Reason: UV heat softens soy wax and fades handmade colours.",
        actions: [{ label: "Explore Candles", href: "shop.html", primary: true }]
      };
    }

    // Popular / Top Candles Showcase
    if (/\b(popular|best|bestseller|top|trending|featured|showcase|collection|catalog|catalogue|all candles)\b/.test(q)) {
      return {
        emotion: "excited",
        text: "Here are our Top 5 Popular Hand-Poured Candles from Blooms & Flame Wax — tap any candle to view it in our shop:",
        products: getTopPopularCandles(5),
        actions: [
          { label: "View All 16 Candles", href: "shop.html", primary: true },
          { label: "Custom / Bulk Order", href: "contact.html" }
        ]
      };
    }

    // Gifts / Bulk / Wedding / Surprise (also activates Santa Claus & Santa AI Gift Duo!)
    if (/\b(gift|gifts|present|surprise|box|wedding|return|bulk|hamper|event|festival|diwali|christmas)\b/.test(q)) {
      setDuoMode("gift", 7000);
      const offerItems = getOfferProducts();
      const picks = offerItems.length
        ? offerItems
        : products.filter((p) => ["god-of-love", "festive-diya-gift-box", "peony-heart"].includes(p.id));
      return {
        emotion: "surprise",
        text: offerItems.length
          ? "Ta-da! Santa Claus & Santa AI brought out our active special gift offers — tap any candle to view:"
          : "Ta-da! Santa Claus & Santa AI brought out our custom Wedding, Return Gift & Festive candle hampers — shipped across India!",
        products: picks.length ? picks : products.slice(0, 3),
        actions: [
          { label: "WhatsApp Bulk Quote", href: buildWhatsAppUrl("Hi Blooms & Flame Wax! I would like a bulk/gift quote."), external: true, primary: true },
          { label: "Contact Form", href: "contact.html" }
        ]
      };
    }

    // Price / Order / Delivery
    if (/\b(price|cost|rate|how much|buy|order|shipping|deliver|delivery)\b/.test(q)) {
      return {
        emotion: "thinking",
        text: `Because every candle is hand-poured in small batches (with custom colour & bulk options), pricing depends on design and quantity. Message our makers on WhatsApp (${STORE.phone}) for an instant quote!`,
        actions: [
          { label: "Get Price on WhatsApp", href: buildWhatsAppUrl("Hi Blooms & Flame Wax! Could you share prices and availability?"), external: true, primary: true },
          { label: "Contact Form", href: "contact.html" }
        ]
      };
    }

    // Location / Contact / Story
    if (/\b(where|location|address|studio|tamil|kattangudi|contact|phone|call|whatsapp|number|about|story|who)\b/.test(q)) {
      return {
        emotion: "happy",
        text: `Blooms & Flame Wax has been hand-pouring artisanal candles since ${STORE.est} at ${STORE.address}. Reach our makers at ${STORE.phone}!`,
        actions: [
          { label: "Chat on WhatsApp", href: buildWhatsAppUrl("Hi Blooms & Flame Wax!"), external: true, primary: true },
          { label: "Contact Page", href: "contact.html" }
        ]
      };
    }

    // Direct product match
    const STOP = new Set(["the", "for", "and", "show", "candle", "candles", "want", "need", "have", "you", "your", "how", "are", "what", "who", "why", "can", "good", "fine", "nice", "from", "this", "that", "with", "about", "please", "tell", "give"]);
    const words = q.split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
    const matched = words.length ? products.filter((p) => words.some((w) => `${p.name} ${p.category} ${p.description}`.toLowerCase().includes(w))) : [];
    if (matched.length) {
      const top = matched.slice(0, 4);
      return {
        emotion: "happy",
        text: `I found ${matched.length} handmade candle${matched.length > 1 ? "s" : ""} matching your search:`,
        products: top,
        actions: [
          { label: "Browse Full Shop", href: "shop.html", primary: true },
          { label: "Enquire on WhatsApp", href: buildWhatsAppUrl(`Hi! I am interested in ${top.map((t) => t.name).join(", ")}.`), external: true }
        ]
      };
    }

    return {
      emotion: "happy",
      text: "I can show you our Top 5 Popular Candles, explain candle types, custom colours, candle care reasons, or walk back Home whenever you say 'go home'!",
      actions: [
        { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
        { label: "WhatsApp Makers", href: buildWhatsAppUrl(`Hi Blooms & Flame Wax! ${rawQuery}`), external: true }
      ]
    };
  }

  function processReply(clean) {
    const typingRow = showTypingIndicator();
    setEmotion("thinking", undefined, 1500);

    setTimeout(() => {
      typingRow.remove();
      const reply = generateAIReply(clean);
      setEmotion(reply.emotion || "happy", undefined, reply.emotion === "surprise" ? 6500 : 5000);
      appendMessage("bot", reply);
      if (reply.walkHome) {
        sendBotHome();
      } else if (reply.callBack && (state.phase === "at_home" || state.phase === "walking_home")) {
        callBotFromHome();
      }
    }, 360);
  }

  function handleUserQuery(text) {
    const clean = (text || "").trim();
    if (!clean) return;
    if (!isChatOpen) openChat();
    appendMessage("user", clean);

    if (state.phase === "at_home" || state.phase === "walking_home") {
      state.pendingMessage = clean;
      callBotFromHome("Coming right over!");
      return;
    }
    if (state.phase === "walking_to_visitor") {
      state.pendingMessage = clean;
      return;
    }
    processReply(clean);
  }

  /* ---------------- 9. Fixed Open / Close Chat (Preserves inert + blur fix) ---------------- */
  function openChat() {
    if (!isBotEnabledByAdmin()) return;
    isChatOpen = true;
    bubble.classList.remove("is-open");
    clearTimeout(state.idleHomeTimer);
    aiPanel.inert = false;
    aiPanel.classList.add("is-open");
    aiPanel.setAttribute("aria-hidden", "false");
    canvas.classList.add("is-chat-perched");

    if (state.phase === "at_home" || state.phase === "walking_home") {
      callBotFromHome();
    }
    if (!chatInitialized) {
      chatInitialized = true;
      appendMessage("bot", {
        text: (LANG_PACK[botLang] || LANG_PACK.en).welcome,
        actions: [
          { label: "Top Popular Candles", primary: true, onClick: () => handleUserQuery("Show me popular candles") },
          { label: "Explore Shop", href: "shop.html" }
        ]
      });
    }
    syncWalkUI();
    setTimeout(() => aiInput.focus(), 200);
  }

  function closeChat() {
    isChatOpen = false;
    if (document.activeElement && aiPanel.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    aiPanel.inert = true;
    aiPanel.classList.remove("is-open");
    aiPanel.setAttribute("aria-hidden", "true");
    canvas.classList.remove("is-chat-perched");
    scheduleAutoWalkHome();
  }

  /* ---------------- 10. Event Listeners (Hover Love, Drag-to-Move, Over-Click Anger, Reactions) ---------------- */
  window.addEventListener("pointermove", (e) => {
    state.mouseX = e.clientX;
    state.mouseY = e.clientY;
    if (state.isDragging && e.pointerId === state.dragPointerId) {
      const dx = e.clientX - state.dragStartX;
      const dy = e.clientY - state.dragStartY;
      if (!state.dragMoved && Math.hypot(dx, dy) > 8) {
        state.dragMoved = true;
        botHit.classList.add("is-dragging");
        clearWalkTimers();
        state.phase = "at_visitor";
        state.walkT = 1;
        setEmotion("love", "Wheee! Dragging me around!", 3200);
      }
      if (state.dragMoved) {
        const marginX = 48;
        const minY = 120;
        const maxY = height - 18;
        state.customX = Math.max(marginX, Math.min(width - marginX, e.clientX + state.dragOffsetX));
        state.customY = Math.max(minY, Math.min(maxY, e.clientY + state.dragOffsetY));
      }
    }
  }, { passive: true });

  botHit.addEventListener("pointerenter", () => {
    if (!state.isDragging && state.emotion !== "angry" && state.phase === "at_visitor") {
      setEmotion("love", "Aww! Tap to chat or drag me anywhere!", 3000);
    }
  });

  botHit.addEventListener("pointerdown", (e) => {
    if (state.moveLocked) return;
    state.isDragging = true;
    state.dragPointerId = e.pointerId;
    state.dragStartX = e.clientX;
    state.dragStartY = e.clientY;
    state.dragOffsetX = state.botScreenX - e.clientX;
    state.dragOffsetY = state.botScreenY - e.clientY;
    state.dragMoved = false;
    try { botHit.setPointerCapture(e.pointerId); } catch (_) {}
  });

  function finishDrag(e) {
    if (!state.isDragging || (e && e.pointerId !== state.dragPointerId)) return;
    const wasDragged = state.dragMoved;
    state.isDragging = false;
    state.dragPointerId = null;
    botHit.classList.remove("is-dragging");
    if (wasDragged) {
      state.squish = 1.0;
      setEmotion("happy", "Landed safely! Tap me to chat!", 2800);
      scheduleAutoWalkHome();
    }
  }
  botHit.addEventListener("pointerup", finishDrag);
  botHit.addEventListener("pointercancel", finishDrag);

  botHit.addEventListener("click", () => {
    if (state.dragMoved) {
      state.dragMoved = false;
      return;
    }
    state.squish = 1.0;

    if (state.phase === "at_home" || state.phase === "walking_home") {
      callBotFromHome("You called me! Coming over!");
      return;
    }

    const now = Date.now();
    const gap = state.clickTimestamps.length ? now - state.clickTimestamps[state.clickTimestamps.length - 1] : 9999;
    state.clickTimestamps = state.clickTimestamps.filter((ts) => now - ts < 3800);
    state.clickTimestamps.push(now);
    const count = state.clickTimestamps.length;

    // Escalating Over-Click Anger Mode (rapid clicks won't flap the chat drawer!)
    if (count >= 4) {
      if (count >= 8) {
        setEmotion("angry", "ENOUGH CLICKS!! Walking back Home to cool down!", 5000);
        if (isChatOpen) closeChat();
        state.walkHomeDelayTimer = setTimeout(() => {
          state.phase = "walking_home";
          syncWalkUI();
        }, 1200);
        state.clickTimestamps = [];
        return;
      }
      const angryMsg = count >= 6
        ? "GRRR! Stop over-clicking me! My eyes are burning red!"
        : "Hey! Stop clicking me so much! Angry red eyes mode!";
      setEmotion("angry", angryMsg, 5500);
      if (isChatOpen && count === 4) {
        appendMessage("bot", {
          text: "Hey! Stop over-clicking me! My visor eyes are glowing red now! Say 'sorry' or tap below to calm me down.",
          actions: [{ label: "Sorry!", primary: true, onClick: () => handleUserQuery("sorry") }]
        });
      }
      return;
    }

    if (count === 3 && gap < 1400) {
      setEmotion("thinking", "Whoa, easy there! One more click and I get angry!", 3000);
      return;
    }

    if (count === 2 && gap < 650) {
      setEmotion("shy", "Hehe, that tickles! Easy on the pokes!", 2600);
      return;
    }

    if (isChatOpen) closeChat();
    else showOpenChatPrompt();
  });

  if (openYesBtn) {
    openYesBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (bubbleActions) bubbleActions.hidden = true;
      bubble.classList.remove("is-open");
      openChat();
    });
  }

  if (openNoBtn) {
    openNoBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (bubbleActions) bubbleActions.hidden = true;
      setEmotion("happy", "Okay! Tap me anytime if you need help.", 2600);
      scheduleAutoWalkHome();
    });
  }

  // Live Website Reactions (also reactivates bot from hidden Home when customer interacts!)
  let lastReactAt = 0;
  function triggerSiteReaction(emo, msg) {
    if (!isBotEnabledByAdmin() || !botRevealed || isChatOpen || state.emotion === "angry") return;
    const now = Date.now();
    if (now - lastReactAt < 2600) return;
    lastReactAt = now;
    if (state.phase === "at_home" || state.hiddenAtHome) {
      callBotFromHome(msg || LANG_PACK[botLang].greet);
      return;
    }
    if (state.phase !== "at_visitor") return;
    setEmotion(emo, msg, 3200);
    scheduleAutoWalkHome();
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("#bfw-lexa-hit, #bfw-lexa-home-hit, #santa-ai-panel, #bfw-lexa-bubble")) return;
    if (e.target.closest('a[href*="contact.html"], .btn--whatsapp, .product-card__link, #contact-form button[type="submit"]')) {
      try { sessionStorage.setItem("bfw_contact_thanks", "1"); } catch (_) {}
      setEmotion("thanks", "Thank you! We appreciate you contacting Blooms & Flame Wax!", 3800);
      return;
    }
    if (e.target.closest("[data-cycle-theme]")) {
      triggerSiteReaction("cool", "Looking sleek in this theme!");
      return;
    }
    if (e.target.closest(".product-card, .cat-card")) {
      const picks = [
        ["love", "Ooh, lovely candle choice!"],
        ["excited", "One of our favourites!"],
        ["happy", "Hand-poured in Kattangudi!"]
      ];
      const pick = picks[Math.floor(Math.random() * picks.length)];
      triggerSiteReaction(pick[0], pick[1]);
    }
  });

  let lastScrollY = window.scrollY;
  window.addEventListener("scroll", () => {
    const dy = Math.abs(window.scrollY - lastScrollY);
    lastScrollY = window.scrollY;
    if (dy > 180) {
      triggerSiteReaction("excited", "Whoa, speedy scrolling!");
    }
  }, { passive: true });

  homeHit.addEventListener("click", () => {
    if (state.phase === "at_home" || state.phase === "walking_home") {
      callBotFromHome("Coming out from Home!");
    } else {
      sendBotHome();
    }
  });

  if (moveLockBtn) {
    moveLockBtn.addEventListener("click", () => {
      setMoveLocked(!state.moveLocked, true);
    });
  }

  walkToggleBtn.addEventListener("click", () => {
    const isHome = state.phase === "at_home" || state.phase === "walking_home";
    if (isHome) callBotFromHome("Walking over to you!");
    else sendBotHome();
  });

  aiClose.addEventListener("click", closeChat);
  aiForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = aiInput.value;
    aiInput.value = "";
    handleUserQuery(val);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && isChatOpen) closeChat();
  });

  /* ---------------- 11. Lexa 3D Canvas Drawing Engine ---------------- */
  function roundRectPath(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawStar(c, cx, cy, outerR, innerR, rot) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / 5 - Math.PI / 2 + rot;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
  }

  function drawHeart(c, cx, cy, size) {
    c.beginPath();
    c.moveTo(cx, cy + size * 0.36);
    c.bezierCurveTo(cx - size * 0.56, cy - size * 0.04, cx - size * 0.56, cy - size * 0.56, cx, cy - size * 0.18);
    c.bezierCurveTo(cx + size * 0.56, cy - size * 0.56, cx + size * 0.56, cy - size * 0.04, cx, cy + size * 0.36);
    c.closePath();
    c.fill();
  }

  function drawSnowflake(c, cx, cy, r) {
    c.save();
    c.strokeStyle = "rgba(255,255,255,0.88)";
    c.lineWidth = 1.6;
    c.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      c.stroke();
    }
    c.restore();
  }

  function drawHomeAndPath(time) {
    const { home, ctrl, visitor } = getStagePoints();
    const isLight = document.documentElement.getAttribute("data-theme") === "light";

    // Subtle glowing dotted path (starts directly from dragged/dropped spot when returning Home!)
    if (state.phase === "walking_to_visitor" || state.phase === "walking_home") {
      const targetPt = (state.phase === "walking_home" && state.returnStartX !== null && state.returnStartY !== null)
        ? { x: state.returnStartX, y: state.returnStartY }
        : visitor;
      const pathCtrl = {
        x: (home.x + targetPt.x) * 0.5,
        y: Math.min(height - 8, Math.max(home.y, targetPt.y) + 18)
      };
      ctx.save();
      for (let i = 1; i <= 12; i++) {
        const pt = quadPoint(home, pathCtrl, targetPt, i / 13);
        const pulse = 0.45 + Math.sin(time * 4 - i * 0.5) * 0.35;
        ctx.fillStyle = isLight ? `rgba(225, 29, 72, ${pulse * 0.65})` : `rgba(56, 246, 255, ${pulse * 0.7})`;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y + 4, 5.5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Compact Miniature Home Cottage + Slim Pad at bottom-left (Task 2: small size)
    const hx = home.x;
    const hy = home.y;
    ctx.save();
    ctx.fillStyle = isLight ? "rgba(255,255,255,0.85)" : "rgba(20, 26, 40, 0.78)";
    ctx.strokeStyle = isLight ? "rgba(15,23,42,0.28)" : "rgba(56, 246, 255, 0.52)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(hx, hy + 2, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Small cottage walls
    ctx.fillStyle = "#fef3c7";
    roundRectPath(ctx, hx - 12, hy - 16, 24, 17, 3.5);
    ctx.fill();
    // Small roof
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(hx - 16, hy - 15);
    ctx.lineTo(hx, hy - 29);
    ctx.lineTo(hx + 16, hy - 15);
    ctx.closePath();
    ctx.fill();
    // Snow roof trim
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(hx - 15, hy - 15);
    ctx.lineTo(hx, hy - 28);
    ctx.lineTo(hx + 15, hy - 15);
    ctx.stroke();
    // Tiny door & windows
    ctx.fillStyle = "#facc15";
    roundRectPath(ctx, hx - 3, hy - 8, 6, 9, 1.5);
    ctx.fill();
    roundRectPath(ctx, hx - 9.5, hy - 12, 4, 4, 1);
    ctx.fill();
    roundRectPath(ctx, hx + 5.5, hy - 12, 4, 4, 1);
    ctx.fill();

    // Compact HOME pill
    ctx.fillStyle = "#111116";
    roundRectPath(ctx, hx - 16, hy + 4, 32, 11, 5);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 7.5px "Jost", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HOME", hx, hy + 10);
    ctx.restore();

    homeHit.style.left = `${hx}px`;
    homeHit.style.top = `${hy}px`;
  }

  function drawVisor(c, emo, time, gx, gy) {
    const lx = -22 + gx;
    const rx = 22 + gx;
    const ey = -4 + gy;
    const my = 15 + gy * 0.5;
    const blinking = time % 4.2 > 4.02;

    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";

    if (emo === "happy" || emo === "goodbye" || emo === "thanks") {
      const col = emo === "thanks" ? "#fbbf24" : emo === "goodbye" ? "#34f5c5" : "#38f6ff";
      c.strokeStyle = col;
      c.shadowColor = col;
      c.shadowBlur = 14;
      c.lineWidth = 6;
      [lx, rx].forEach((ex) => {
        c.beginPath();
        c.arc(ex, ey + 5, 13, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      });
      c.fillStyle = col;
      c.beginPath();
      c.arc(gx * 0.5, my - 4, 11, 0.08 * Math.PI, 0.92 * Math.PI);
      c.closePath();
      c.fill();
    } else if (emo === "excited") {
      const pulse = 1 + Math.sin(time * 9) * 0.12;
      const rot = Math.sin(time * 4) * 0.3;
      c.fillStyle = "#ffe14d";
      c.shadowColor = "#f59e0b";
      c.shadowBlur = 16;
      drawStar(c, lx, ey, 16 * pulse, 7 * pulse, rot);
      drawStar(c, rx, ey, 16 * pulse, 7 * pulse, -rot);
      c.fillStyle = "#38f6ff";
      c.beginPath();
      c.arc(gx * 0.5, my - 3, 10, 0, Math.PI);
      c.fill();
    } else if (emo === "love") {
      const beat = 1 + Math.sin(time * 7.5) * 0.12;
      c.fillStyle = "#ff5ca8";
      c.shadowColor = "#ff2a85";
      c.shadowBlur = 16;
      drawHeart(c, lx, ey + 3, 28 * beat);
      drawHeart(c, rx, ey + 3, 28 * beat);
      c.strokeStyle = "#ff99cc";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(gx * 0.5, my - 4, 8, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    } else if (emo === "thinking") {
      c.fillStyle = "#7dd3fc";
      c.shadowColor = "#38bdf8";
      c.shadowBlur = 12;
      c.beginPath();
      c.ellipse(lx + 3, ey - 2, 10, 8, -0.1, 0, Math.PI * 2);
      c.ellipse(rx + 3, ey - 4, 11, 12, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#a78bfa";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-9, my + 2);
      c.quadraticCurveTo(0, my - 3, 10, my + 1);
      c.stroke();
    } else if (emo === "sad") {
      c.fillStyle = "#60a5fa";
      c.shadowColor = "#3b82f6";
      c.shadowBlur = 12;
      [lx, rx].forEach((ex) => {
        c.beginPath();
        c.arc(ex, ey + 2, 11, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(ex - 3, ey - 1, 3.5, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#60a5fa";
      });
      const tp = (time * 0.9) % 1;
      c.fillStyle = `rgba(125, 211, 252, ${(1 - tp).toFixed(2)})`;
      c.beginPath();
      c.arc(lx - 4, ey + 11 + tp * 18, 3.5, 0, Math.PI * 2);
      c.arc(rx + 4, ey + 11 + tp * 18, 3.5, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = "#60a5fa";
      c.lineWidth = 4;
      c.beginPath();
      c.arc(0, my + 9, 9, Math.PI * 1.2, Math.PI * 1.8);
      c.stroke();
    } else if (emo === "angry") {
      c.fillStyle = "#ff2438";
      c.shadowColor = "#ff0022";
      c.shadowBlur = 20;
      c.beginPath();
      c.moveTo(lx - 15, ey - 10); c.lineTo(lx + 14, ey + 2); c.lineTo(lx + 6, ey + 12); c.lineTo(lx - 13, ey + 5);
      c.closePath(); c.fill();
      c.beginPath();
      c.moveTo(rx + 15, ey - 10); c.lineTo(rx - 14, ey + 2); c.lineTo(rx - 6, ey + 12); c.lineTo(rx + 13, ey + 5);
      c.closePath(); c.fill();
      c.strokeStyle = "#ff3b4e";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(-12, my + 4); c.lineTo(-4, my - 1); c.lineTo(4, my + 4); c.lineTo(12, my - 1);
      c.stroke();
    } else if (emo === "surprise") {
      c.strokeStyle = "#38f6ff";
      c.shadowColor = "#00e5ff";
      c.shadowBlur = 14;
      c.lineWidth = 4.5;
      c.beginPath(); c.arc(lx, ey, 12, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.arc(rx, ey, 12, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.ellipse(0, my + 2, 6, 8, 0, 0, Math.PI * 2); c.stroke();
    } else if (emo === "cool") {
      c.fillStyle = "#090d16";
      c.strokeStyle = "#38bdf8";
      c.lineWidth = 2.5;
      roundRectPath(c, lx - 17, ey - 11, 34, 22, 6); c.fill(); c.stroke();
      roundRectPath(c, rx - 17, ey - 11, 34, 22, 6); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(lx + 17, ey - 4); c.lineTo(rx - 17, ey - 4); c.stroke();
      c.strokeStyle = "#38f6ff"; c.lineWidth = 4;
      c.beginPath(); c.arc(2, my - 3, 9, 0.1 * Math.PI, 0.75 * Math.PI); c.stroke();
    } else if (emo === "shy") {
      c.strokeStyle = "#38f6ff";
      c.shadowColor = "#00e5ff";
      c.shadowBlur = 12;
      c.lineWidth = 5;
      [lx, rx].forEach((ex) => {
        c.beginPath(); c.arc(ex, ey + 5, 11, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
      });
      c.fillStyle = "rgba(255, 92, 168, 0.75)";
      c.beginPath();
      c.ellipse(lx - 12, ey + 13, 8, 4.5, 0, 0, Math.PI * 2);
      c.ellipse(rx + 12, ey + 13, 8, 4.5, 0, 0, Math.PI * 2);
      c.fill();
    } else if (emo === "frozen") {
      // Shivering icy diamond eyes + chattering frozen zigzag teeth
      const shiv = Math.sin(time * 50) * 1.6;
      c.fillStyle = "#b8f4ff";
      c.shadowColor = "#38bdf8";
      c.shadowBlur = 18;
      [lx + shiv, rx + shiv].forEach((ex) => {
        c.beginPath();
        c.moveTo(ex, ey - 13);
        c.lineTo(ex + 11, ey);
        c.lineTo(ex, ey + 13);
        c.lineTo(ex - 11, ey);
        c.closePath();
        c.fill();
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(ex - 2, ey - 3, 3, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#b8f4ff";
      });
      c.strokeStyle = "#e0f7ff";
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(-14 + shiv, my + 2);
      c.lineTo(-9 + shiv, my - 3);
      c.lineTo(-4 + shiv, my + 3);
      c.lineTo(1 + shiv, my - 3);
      c.lineTo(6 + shiv, my + 3);
      c.lineTo(11 + shiv, my - 3);
      c.lineTo(15 + shiv, my + 2);
      c.stroke();
    } else if (emo === "sleepy") {
      c.strokeStyle = "#93c5fd";
      c.shadowColor = "#60a5fa";
      c.shadowBlur = 10;
      c.lineWidth = 5;
      [lx, rx].forEach((ex) => {
        c.beginPath(); c.arc(ex, ey, 11, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
      });
      c.beginPath(); c.arc(0, my + 2, 5, 0, Math.PI * 2); c.stroke();
    } else {
      c.fillStyle = "#38f6ff";
      c.shadowColor = "#00e5ff";
      c.shadowBlur = 14;
      const eh = blinking ? 2.5 : 13;
      [lx, rx].forEach((ex) => {
        c.beginPath(); c.ellipse(ex, ey, 10.5, eh, 0, 0, Math.PI * 2); c.fill();
        if (!blinking) {
          c.shadowBlur = 0; c.fillStyle = "#ffffff";
          c.beginPath(); c.arc(ex - 3, ey - 4, 3.5, 0, Math.PI * 2); c.fill();
          c.fillStyle = "#38f6ff"; c.shadowBlur = 14;
        }
      });
      c.strokeStyle = "#38f6ff"; c.lineWidth = 4.5;
      c.beginPath(); c.arc(gx * 0.4, my - 5, 9, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }
    c.restore();
  }

  function drawLexa(x, y, scale, time, isWalking, isSitting = false) {
    const emo = state.emotion;
    const accent = EMOTION_COLORS[emo] || "#00d8ff";
    const gazeX = Math.max(-1, Math.min(1, (state.mouseX - x) / 260));
    const gazeY = Math.max(-1, Math.min(1, (state.mouseY - (y - 95 * scale)) / 220));

    let bounceY = isSitting ? Math.sin(time * 2.4) * 1.5 : Math.sin(time * 2.6) * 3;
    let bodyTilt = 0;
    let headTilt = gazeX * 0.06;
    let headDrop = 0;
    let shakeX = 0;
    let leftLegA = isSitting ? 0.55 + Math.sin(time * 3.2) * 0.14 : 0;
    let rightLegA = isSitting ? -0.55 - Math.sin(time * 3.2) * 0.14 : 0;
    let leftLegLift = isSitting ? 16 : 0;
    let rightLegLift = isSitting ? 16 : 0;
    let leftArmA = 0.25, rightArmA = -0.25;

    if (isWalking && !isSitting) {
      const stride = Math.sin(time * 10.5);
      bounceY = -Math.abs(Math.cos(time * 10.5)) * 11;
      bodyTilt = stride * 0.06;
      leftLegA = stride * 0.48;
      rightLegA = -stride * 0.48;
      leftLegLift = Math.max(0, stride) * 13;
      rightLegLift = Math.max(0, -stride) * 13;
      leftArmA = 0.25 - stride * 0.55;
      rightArmA = -0.25 - stride * 0.55;
    } else if (emo === "happy") {
      const beat = Math.sin(time * 7.5);
      bounceY = -Math.abs(beat) * 16;
      bodyTilt = beat * 0.1;
      headTilt = -beat * 0.09;
      leftArmA = 2.05 + beat * 0.32;
      rightArmA = -2.05 + beat * 0.32;
    } else if (emo === "excited") {
      bounceY = -Math.abs(Math.sin(time * 9.5)) * 22;
      leftArmA = 2.55; rightArmA = -2.55;
    } else if (emo === "love") {
      bounceY = -7 + Math.sin(time * 3.5) * 5;
      bodyTilt = Math.sin(time * 2.5) * 0.06;
      leftArmA = -0.55; rightArmA = 0.55;
    } else if (emo === "thinking") {
      headTilt = -0.14; rightArmA = -2.15; leftArmA = 0.35;
    } else if (emo === "sad") {
      bounceY = 4; headDrop = 8; leftArmA = -0.28; rightArmA = 0.28;
    } else if (emo === "angry") {
      shakeX = Math.sin(time * 42) * 4.5;
      const stomp = Math.sin(time * 14);
      bounceY = -Math.abs(stomp) * 7;
      leftLegLift = Math.max(0, stomp) * 9;
      rightLegLift = Math.max(0, -stomp) * 9;
      leftArmA = -0.55; rightArmA = 0.55;
    } else if (emo === "goodbye") {
      rightArmA = -2.55 + Math.sin(time * 10) * 0.42; headTilt = -0.08;
    } else if (emo === "thanks") {
      const clap = Math.abs(Math.sin(time * 11));
      bounceY = -clap * 8; leftArmA = -0.75 + clap * 0.45; rightArmA = 0.75 - clap * 0.45;
    } else if (emo === "surprise") {
      bounceY = -5 + Math.sin(time * 5) * 5; leftArmA = -0.65; rightArmA = 0.65;
    } else if (emo === "cool") {
      bodyTilt = -0.05; rightArmA = -1.75;
    } else if (emo === "shy") {
      headTilt = 0.1; leftArmA = -1.25; rightArmA = 1.25;
    } else if (emo === "frozen") {
      shakeX = Math.sin(time * 55) * 2.4;
      bounceY = 2;
      leftArmA = -0.68;
      rightArmA = 0.68;
    } else if (emo === "sleepy") {
      bounceY = 5 + Math.sin(time * 1.5) * 2.5; headDrop = 10; headTilt = 0.16;
    }

    const sq = Math.sin(state.squish * Math.PI) * 0.13;
    const sx = scale * (1 + sq);
    const sy = scale * (1 - sq);

    // Ground shadow
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(x + shakeX, y + 6, 48 * scale, 13 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(x + shakeX, y + bounceY);
    ctx.scale(sx, sy);
    ctx.rotate(bodyTilt);

    const shellGrad = (gx, gy, r) => {
      const g = ctx.createRadialGradient(gx - r * 0.35, gy - r * 0.35, r * 0.08, gx, gy, r);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.65, "#eef4ff");
      g.addColorStop(1, "#b8c7e0");
      return g;
    };

    // Legs & Boots
    const drawLeg = (side, angle, lift) => {
      ctx.save();
      ctx.translate(side * 24, -46 - lift);
      ctx.rotate(angle);
      ctx.fillStyle = "#141e33"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shellGrad(0, 16, 22); roundRectPath(ctx, -12, 2, 24, 30, 10); ctx.fill();
      ctx.fillStyle = shellGrad(side * 2, 34, 24); ctx.beginPath(); ctx.ellipse(side * 3, 36, 20, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.ellipse(side * 3, 44, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 9; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(side * 3, 40, 14, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    };
    drawLeg(-1, leftLegA, leftLegLift);
    drawLeg(1, rightLegA, rightLegLift);

    // Torso
    ctx.fillStyle = shellGrad(0, -76, 52);
    ctx.beginPath(); ctx.ellipse(0, -76, 40, 38, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -64, 36, 0.18 * Math.PI, 0.82 * Math.PI); ctx.stroke();

    // Arms
    const drawArm = (side, angle) => {
      ctx.save();
      ctx.translate(side * 42, -92);
      ctx.rotate(angle);
      ctx.fillStyle = "#111b2e"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = shellGrad(0, 14, 18); roundRectPath(ctx, -10, 4, 20, 26, 10); ctx.fill();
      ctx.fillStyle = "#142038"; ctx.beginPath(); ctx.arc(0, 34, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(96, 165, 250, 0.45)"; ctx.beginPath(); ctx.arc(-3, 31, 4, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    drawArm(-1, leftArmA);
    drawArm(1, rightArmA);

    // Red Snowflake Scarf
    ctx.save();
    const sway = isWalking ? Math.sin(time * 10.5) * 6 : Math.sin(time * 2.8) * 2.5;
    ctx.fillStyle = "#dc2626"; roundRectPath(ctx, -8 + sway * 0.5, -92, 16, 44, 5); ctx.fill();
    ctx.fillStyle = "#b91c1c"; roundRectPath(ctx, 6 + sway, -92, 15, 38, 5); ctx.fill();
    drawSnowflake(ctx, sway * 0.5, -70, 5.5);
    drawSnowflake(ctx, 13 + sway, -74, 4.5);
    const scarfG = ctx.createLinearGradient(-44, -108, 44, -84);
    scarfG.addColorStop(0, "#ef4444"); scarfG.addColorStop(0.5, "#dc2626"); scarfG.addColorStop(1, "#991b1b");
    ctx.fillStyle = scarfG; roundRectPath(ctx, -43, -108, 86, 22, 11); ctx.fill();
    drawSnowflake(ctx, -24, -97, 5); drawSnowflake(ctx, 4, -97, 5.5); drawSnowflake(ctx, 28, -97, 4.8);
    ctx.restore();

    // Head + Headphones + Visor + Santa Hat
    ctx.save();
    ctx.translate(0, -148 + headDrop);
    ctx.rotate(headTilt);

    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.translate(side * 66, 4);
      ctx.fillStyle = "#172554"; roundRectPath(ctx, -11, -24, 22, 48, 10); ctx.fill();
      ctx.strokeStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 14; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(side * 4, -16); ctx.lineTo(side * 4, 16); ctx.stroke();
      ctx.restore();
    });

    ctx.fillStyle = shellGrad(0, 0, 74); roundRectPath(ctx, -64, -48, 128, 98, 44); ctx.fill();

    const vGrad = ctx.createRadialGradient(0, -6, 6, 0, 2, 62);
    vGrad.addColorStop(0, emo === "angry" ? "#2c0910" : "#0f1f3d");
    vGrad.addColorStop(1, "#040812");
    ctx.fillStyle = vGrad; ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 4;
    roundRectPath(ctx, -52, -34, 104, 68, 28); ctx.fill(); ctx.stroke();

    const sheen = ctx.createLinearGradient(0, -32, 0, -4);
    sheen.addColorStop(0, "rgba(255,255,255,0.22)"); sheen.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sheen; roundRectPath(ctx, -44, -30, 88, 22, 14); ctx.fill();

    drawVisor(ctx, emo, time, gazeX * 6, gazeY * 4);

    // Santa Hat
    ctx.save();
    const pom = isWalking ? Math.sin(time * 10.5) * 6 : Math.sin(time * 3.5) * 2.5;
    const hatG = ctx.createLinearGradient(-45, -95, 60, -30);
    hatG.addColorStop(0, "#ff3b4e"); hatG.addColorStop(0.55, "#dc2626"); hatG.addColorStop(1, "#991b1b");
    ctx.fillStyle = hatG;
    ctx.beginPath();
    ctx.moveTo(-54, -38);
    ctx.bezierCurveTo(-45, -104, 24, -112, 62, -62 + pom * 0.5);
    ctx.bezierCurveTo(72, -48 + pom, 66, -34 + pom, 54, -36);
    ctx.quadraticCurveTo(0, -52, -54, -38);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#ffffff";
    for (let b = -50; b <= 50; b += 14) {
      const archY = -37 - Math.cos((b / 56) * (Math.PI / 2)) * 11;
      ctx.beginPath(); ctx.arc(b, archY, 12.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(68, -42 + pom, 16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (emo === "thinking") {
      ctx.save(); ctx.fillStyle = "#facc15"; ctx.font = 'bold 34px "Jost", sans-serif';
      ctx.fillText("?", 66, -68 + Math.sin(time * 4) * 5); ctx.restore();
    } else if (emo === "angry") {
      // Rising steam puffs + cartoon red anger vein mark above Santa hat
      ctx.save();
      const puff = (time * 2.2) % 1;
      ctx.fillStyle = `rgba(255, 235, 235, ${(1 - puff) * 0.85})`;
      ctx.beginPath();
      ctx.arc(-58, -68 - puff * 26, 7 + puff * 6, 0, Math.PI * 2);
      ctx.arc(58, -74 - puff * 24, 6 + puff * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ff2438";
      ctx.shadowColor = "#ff0022";
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      const ax = 48, ay = -66 + Math.sin(time * 18) * 2.5;
      ctx.beginPath();
      ctx.moveTo(ax - 7, ay - 3); ctx.lineTo(ax - 2, ay - 2); ctx.lineTo(ax - 3, ay - 7);
      ctx.moveTo(ax + 7, ay - 3); ctx.lineTo(ax + 2, ay - 2); ctx.lineTo(ax + 3, ay - 7);
      ctx.moveTo(ax - 7, ay + 4); ctx.lineTo(ax - 2, ay + 3); ctx.lineTo(ax - 3, ay + 8);
      ctx.moveTo(ax + 7, ay + 4); ctx.lineTo(ax + 2, ay + 3); ctx.lineTo(ax + 3, ay + 8);
      ctx.stroke();
      ctx.restore();
    } else if (emo === "sleepy") {
      ctx.save(); ctx.fillStyle = "#93c5fd"; ctx.font = 'bold 20px "Jost", sans-serif';
      const zOff = (time * 18) % 24; ctx.globalAlpha = 1 - zOff / 24;
      ctx.fillText("Zzz", 54, -64 - zOff); ctx.restore();
    }
    ctx.restore(); // end head

    // 3D Heart (Love) & 3D Gift Box (Surprise)
    if (!isWalking && emo === "love") {
      ctx.save();
      const beat = 1 + Math.sin(time * 7) * 0.08;
      ctx.translate(0, -68); ctx.scale(beat, beat);
      ctx.fillStyle = "#e11d48"; ctx.shadowColor = "#f43f5e"; ctx.shadowBlur = 18;
      drawHeart(ctx, 0, 4, 58);
      ctx.restore();
    }
    if (!isWalking && (state.giftActive || emo === "surprise")) {
      ctx.save();
      const gBob = Math.sin(time * 5.5) * 4;
      const lidPop = Math.abs(Math.sin(time * 5.5)) * 9;
      ctx.translate(0, -66 + gBob);
      ctx.fillStyle = "#e11d48"; roundRectPath(ctx, -26, -15, 52, 40, 7); ctx.fill();
      ctx.fillStyle = "#facc15"; ctx.fillRect(-5, -15, 10, 40); ctx.fillRect(-26, 2, 52, 9);
      ctx.save(); ctx.translate(0, -20 - lidPop);
      ctx.fillStyle = "#be123c"; roundRectPath(ctx, -30, -7, 60, 14, 5); ctx.fill();
      ctx.fillStyle = "#facc15"; ctx.fillRect(-5, -7, 10, 14);
      ctx.restore();
      ctx.restore();
    }

    // Translucent Crystal Ice Block & Icicles encasing Santa AI during Cold Attack (frozen)!
    if (emo === "frozen") {
      ctx.save();
      const iceGrad = ctx.createLinearGradient(-82, -230, 82, 24);
      iceGrad.addColorStop(0, "rgba(224, 249, 255, 0.56)");
      iceGrad.addColorStop(0.45, "rgba(125, 224, 255, 0.34)");
      iceGrad.addColorStop(1, "rgba(56, 189, 248, 0.46)");
      ctx.fillStyle = iceGrad;
      ctx.strokeStyle = "rgba(235, 252, 255, 0.92)";
      ctx.lineWidth = 3.2;
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(-58, -225);
      ctx.lineTo(12, -242);
      ctx.lineTo(74, -208);
      ctx.lineTo(84, -70);
      ctx.lineTo(64, 16);
      ctx.lineTo(-64, 16);
      ctx.lineTo(-82, -74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.52)";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-58, -225); ctx.lineTo(-10, -145); ctx.lineTo(74, -208);
      ctx.moveTo(-10, -145); ctx.lineTo(18, 16);
      ctx.moveTo(-82, -74); ctx.lineTo(84, -70);
      ctx.stroke();

      ctx.fillStyle = "rgba(230, 252, 255, 0.85)";
      [[-46, -214, 18], [-12, -228, 24], [32, -220, 20], [58, -196, 16]].forEach(([ix, iy, ih]) => {
        ctx.beginPath();
        ctx.moveTo(ix - 5, iy);
        ctx.lineTo(ix + 5, iy);
        ctx.lineTo(ix, iy + ih);
        ctx.closePath();
        ctx.fill();
      });

      drawSnowflake(ctx, -62, -165 + Math.sin(time * 3) * 6, 8);
      drawSnowflake(ctx, 64, -140 + Math.cos(time * 3.5) * 6, 7);
      drawSnowflake(ctx, -50, -32 + Math.sin(time * 4) * 5, 6);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawSeatedSantaClaus(cx, cy, time, mode) {
    const poseKey = mode === "fight" ? "angry" : (mode === "gift" ? "gift" : (state.emotion === "happy" || state.emotion === "thanks" ? "party" : "hi"));
    const img = CLAUS_IMGS[poseKey] || CLAUS_IMGS.hi;
    if (!img || !img.complete || !img.naturalWidth) return;

    const isSmall = width <= 640;
    const h = isSmall ? 76 : 92;
    const w = Math.round((img.naturalWidth / img.naturalHeight) * h);
    let dx = 0;
    let dy = Math.sin(time * 2.8) * 2;
    let rot = 0;

    if (mode === "fight") {
      dx = Math.sin(time * 28) * 5 + Math.abs(Math.sin(time * 7)) * 12;
      dy = -Math.abs(Math.sin(time * 12)) * 8;
      rot = 0.08 + Math.sin(time * 22) * 0.06;
    } else if (mode === "gift") {
      dy = -Math.abs(Math.sin(time * 6)) * 10;
      rot = Math.sin(time * 4.5) * 0.06;
    }

    ctx.save();
    ctx.translate(cx + dx, cy + dy);
    ctx.rotate(rot);
    // Soft seat shadow on chat top border
    ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
    ctx.beginPath();
    ctx.ellipse(0, 4, w * 0.36, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(img, -w / 2, -h + 8, w, h);
    ctx.restore();

    // Cartoon clash sparks between Santa Claus (left) & Santa AI (right) during Fight mode!
    if (mode === "fight") {
      const midX = cx + (isSmall ? 52 : 66);
      const midY = cy - h * 0.52;
      ctx.save();
      ctx.translate(midX, midY);
      ctx.rotate(time * 6);
      ctx.fillStyle = "#facc15";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 14;
      drawStar(ctx, 0, 0, 14 + Math.sin(time * 20) * 4, 6, 0);
      ctx.restore();
    }
  }

  function drawHeaderAvatar(time) {
    avatarCtx.clearRect(0, 0, 84, 84);
    avatarCtx.save();
    avatarCtx.translate(42, 46);
    avatarCtx.scale(0.56, 0.56);
    const vGrad = avatarCtx.createRadialGradient(0, -6, 6, 0, 2, 62);
    vGrad.addColorStop(0, state.emotion === "angry" ? "#2c0910" : "#0f1f3d");
    vGrad.addColorStop(1, "#040812");
    avatarCtx.fillStyle = vGrad;
    roundRectPath(avatarCtx, -52, -34, 104, 68, 28);
    avatarCtx.fill();
    drawVisor(avatarCtx, state.emotion, time, 0, 0);
    avatarCtx.restore();
  }

  /* ---------------- 12. Main Animation Loop ---------------- */
  let lastTs = performance.now();
  function tick(now) {
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;
    const time = now / 1000;

    if (isBotEnabledByAdmin() && botRevealed && !document.hidden) {
      ctx.clearRect(0, 0, width, height);

      // Hide Home Cottage when bot is active at visitor or perched on chat box border
      const showHomeCottage = !isChatOpen && state.phase !== "at_visitor";
      if (showHomeCottage) {
        homeHit.style.display = "";
        drawHomeAndPath(time);
      } else {
        homeHit.style.display = "none";
      }

      let isWalking = false;
      if (state.phase === "walking_to_visitor") {
        isWalking = true;
        state.walkT = Math.min(1, state.walkT + dt * (reduceMotion ? 5 : 0.45));
        if (state.walkT >= 1) {
          state.phase = "at_visitor";
          try { sessionStorage.setItem(SESSION_PHASE_KEY, "out"); } catch (_) {}
          syncWalkUI();
          if (state.pendingMessage) {
            const q = state.pendingMessage;
            state.pendingMessage = null;
            processReply(q);
          } else {
            setEmotion("happy", LANG_PACK[botLang].greet, 4000);
            scheduleAutoWalkHome();
          }
        }
      } else if (state.phase === "walking_home") {
        isWalking = true;
        state.walkT = Math.max(0, state.walkT - dt * (reduceMotion ? 5 : 0.45));
        if (state.walkT <= 0) {
          state.phase = "at_home";
          state.emotion = "sleepy";
          state.giftActive = false;
          state.customX = null;
          state.customY = null;
          state.returnStartX = null;
          state.returnStartY = null;
          try { sessionStorage.setItem(SESSION_PHASE_KEY, "home"); } catch (_) {}
          showBubble("Zzz... Sleeping at Home! Tap me anytime to wake me up.", false, 3400);
          syncWalkUI();
        }
      }

      if (state.squish > 0.01) state.squish = Math.max(0, state.squish - dt * 4.2);

      const { home, ctrl, visitor } = getStagePoints();
      let pos;
      let scale;
      let sittingOnChat = false;

      if (isChatOpen) {
        // Task 2: BOTH Santa Claus (left) AND Santa AI Robot (right) sit right on the top border of the open chat box!
        const rect = aiPanel.getBoundingClientRect();
        const fightShift = state.duoMode === "fight" ? -Math.abs(Math.sin(time * 7)) * 12 : 0;
        const clausX = Math.max(46, Math.min(width - 110, rect.left + rect.width * 0.30));
        const clausY = Math.max(82, rect.top + 4);
        drawSeatedSantaClaus(clausX, clausY, time, state.duoMode);

        pos = {
          x: Math.max(104, Math.min(width - 46, rect.left + rect.width * 0.70 + fightShift)),
          y: Math.max(82, rect.top + 8)
        };
        scale = width <= 640 ? 0.35 : 0.40;
        sittingOnChat = true;
      } else if (state.phase === "walking_home" && state.returnStartX !== null && state.returnStartY !== null) {
        const dropPt = { x: state.returnStartX, y: state.returnStartY };
        const retCtrl = { x: (home.x + dropPt.x) * 0.5, y: Math.min(height - 8, Math.max(home.y, dropPt.y) + 18) };
        pos = quadPoint(home, retCtrl, dropPt, state.walkT);
        const baseScale = width <= 640 ? 0.48 : 0.62;
        scale = baseScale * (0.78 + state.walkT * 0.28);
      } else {
        pos = quadPoint(home, ctrl, visitor, state.walkT);
        if (state.phase === "at_visitor" && state.customX !== null && state.customY !== null) {
          pos = {
            x: Math.max(48, Math.min(width - 48, state.customX)),
            y: Math.max(120, Math.min(height - 18, state.customY))
          };
        }
        const baseScale = width <= 640 ? 0.48 : 0.62;
        scale = baseScale * (0.78 + state.walkT * 0.28);
      }

      state.botScreenX = pos.x;
      state.botScreenY = pos.y;
      state.botScale = scale;

      drawLexa(pos.x, pos.y, scale, time, !sittingOnChat && (isWalking || (state.dragMoved && state.isDragging)), sittingOnChat);
      if (isChatOpen) drawHeaderAvatar(time);

      // Update invisible interactive hit target over the robot (disabled while perched on chat so chat clicks work smoothly)
      botHit.style.pointerEvents = sittingOnChat ? "none" : "auto";
      const hitSize = Math.round(168 * scale);
      botHit.style.width = `${hitSize}px`;
      botHit.style.height = `${Math.round(215 * scale)}px`;
      botHit.style.left = `${pos.x}px`;
      botHit.style.top = `${pos.y}px`;

      // Update speech bubble above the robot's Santa hat
      const bx = Math.max(135, Math.min(width - 135, pos.x));
      const by = Math.max(76, pos.y - 230 * scale);
      bubble.style.left = `${bx}px`;
      bubble.style.top = `${by}px`;

      // Burst particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) { particles.splice(i, 1); continue; }
        p.vy += 240 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        ctx.save();
        ctx.globalAlpha = 1 - p.life / p.maxLife;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === "crystal") drawSnowflake(ctx, 0, 0, p.size * 1.4);
        else if (p.shape === "heart") drawHeart(ctx, 0, 0, p.size * 2.1);
        else if (p.shape === "star") drawStar(ctx, 0, 0, p.size * 1.2, p.size * 0.55, 0);
        else ctx.fillRect(-p.size * 0.6, -p.size * 0.4, p.size * 1.2, p.size * 0.8);
        ctx.restore();
      }
    }

    window.requestAnimationFrame(tick);
  }

  // Expose opener for Footer & Contact "Ask AI Support" buttons
  window.BFW_OPEN_SANTA_AI = () => {
    if (isBotEnabledByAdmin()) openChat();
  };

  applyAdminBotVisibility();
  syncWalkUI();
  syncBotScrollVisibility();
  if (alreadyOutInSession && botRevealed) {
    scheduleAutoWalkHome();
  }
  drawHeaderAvatar(0);

  // Task 1: If customer arrived on Contact page after clicking any Contact button, say Thank You!
  try {
    if (sessionStorage.getItem("bfw_contact_thanks") === "1") {
      sessionStorage.removeItem("bfw_contact_thanks");
      setTimeout(() => {
        if (isBotEnabledByAdmin() && !isChatOpen) {
          setEmotion("thanks", "Thank you for contacting Blooms & Flame Wax!", 4200);
        }
      }, 1100);
    }
  } catch (_) {}

  window.requestAnimationFrame(tick);
})();
