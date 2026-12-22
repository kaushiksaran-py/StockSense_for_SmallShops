export type LanguageCode = 'en' | 'hi' | 'ta' | 'te' | 'kn' | 'bn';

export interface LanguageOption {
  code: LanguageCode;
  nativeLabel: string;
  englishLabel: string;
  locale: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', locale: 'en-IN' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', locale: 'hi-IN' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil', locale: 'ta-IN' },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu', locale: 'te-IN' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada', locale: 'kn-IN' },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali', locale: 'bn-IN' },
];

export type TranslationKeys = {
  // Nav & titles
  navDashboard: string;
  navInventory: string;
  navSales: string;
  navAlerts: string;
  navInsights: string;
  navSettings: string;
  navSupport: string;
  pageDashboard: string;
  pageInventory: string;
  pageSales: string;
  pageAlerts: string;
  pageInsights: string;
  pageSettings: string;
  pageSupport: string;
  // Actions
  addProduct: string;
  recordSale: string;
  loadIndianSample: string;
  signOut: string;
  exportCsv: string;
  saveChanges: string;
  cancel: string;
  restock: string;
  sendEmailAlert: string;
  openEmailDraft: string;
  languageLabel: string;
  // Stock status
  statusInStock: string;
  statusLowStock: string;
  statusOutOfStock: string;
  statusAll: string;
  // Dashboard KPIs
  revenue: string;
  todaysSales: string;
  inventoryValue: string;
  lowStockAlerts: string;
  salesPerformance: string;
  byPaymentMethod: string;
  recentSales: string;
  lowStockWatchlist: string;
  viewAll: string;
  manage: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  // Auth
  authHeroTitle: string;
  authHeroSubtitle: string;
  authSignInTitle: string;
  authSignUpTitle: string;
  authResetTitle: string;
  authContinueGoogle: string;
  authOrEmail: string;
  // Alerts
  currentLowStock: string;
  alertHistory: string;
  notificationChannels: string;
  autoEmailNotice: string;
  smtpConfigured: string;
  smtpMissing: string;
  // Settings
  shopProfile: string;
  accountSecurity: string;
  ownerName: string;
  shopName: string;
  displayCurrency: string;
  defaultThreshold: string;
};

const EN: TranslationKeys = {
  navDashboard: 'Dashboard',
  navInventory: 'Inventory',
  navSales: 'Sales',
  navAlerts: 'Alerts',
  navInsights: 'Insights',
  navSettings: 'Settings',
  navSupport: 'Support',
  pageDashboard: 'Dashboard',
  pageInventory: 'Inventory',
  pageSales: 'Sales',
  pageAlerts: 'Low Stock Alerts',
  pageInsights: 'Sales Insights',
  pageSettings: 'Settings',
  pageSupport: 'Documentation & Support',
  addProduct: 'Add Product',
  recordSale: 'Record Sale',
  loadIndianSample: 'Load Indian Store Items',
  signOut: 'Sign Out',
  exportCsv: 'Export CSV',
  saveChanges: 'Save Changes',
  cancel: 'Cancel',
  restock: 'Restock',
  sendEmailAlert: 'Email Alert',
  openEmailDraft: 'Open Email Draft',
  languageLabel: 'Language',
  statusInStock: 'In Stock',
  statusLowStock: 'Low Stock',
  statusOutOfStock: 'Out of Stock',
  statusAll: 'All',
  revenue: 'Revenue',
  todaysSales: "Today's Sales",
  inventoryValue: 'Inventory Retail Value',
  lowStockAlerts: 'Low Stock Alerts',
  salesPerformance: 'Sales Performance',
  byPaymentMethod: 'By Payment Method',
  recentSales: 'Recent Sales',
  lowStockWatchlist: 'Low Stock Watchlist',
  viewAll: 'View all',
  manage: 'Manage',
  welcomeTitle: 'Welcome to',
  welcomeSubtitle:
    'Add your first product manually or load sample Indian retail & kirana items (6 products and 4 recent sales) to start tracking stock, UPI sales, and out-of-stock email alerts.',
  authHeroTitle: 'Keep every shelf stocked and every sale accounted for.',
  authHeroSubtitle:
    'Built for Indian kirana & retail shop owners who want fast daily billing, UPI sales logs, multi-language support, and instant out-of-stock email alerts.',
  authSignInTitle: 'Sign in to your shop',
  authSignUpTitle: 'Create your owner account',
  authResetTitle: 'Reset your password',
  authContinueGoogle: 'Continue with Google',
  authOrEmail: 'or use email',
  currentLowStock: 'Current Low & Out-of-Stock Items',
  alertHistory: 'Alert History',
  notificationChannels: 'Notification Channels',
  autoEmailNotice:
    'Automatic out-of-stock emails trigger whenever a product drops to 0 units.',
  smtpConfigured: 'Server email sending is ready (SMTP connected).',
  smtpMissing:
    'Configure SMTP_HOST, SMTP_USER, and SMTP_PASS in Settings → Secrets for automatic emails, or use Open Email Draft anytime.',
  shopProfile: 'Shop Profile & Defaults',
  accountSecurity: 'Account Security',
  ownerName: 'Owner Name',
  shopName: 'Shop Name',
  displayCurrency: 'Display Currency',
  defaultThreshold: 'Default Reorder Threshold',
};

const HI: TranslationKeys = {
  navDashboard: 'डैशबोर्ड',
  navInventory: 'इन्वेंटरी',
  navSales: 'बिक्री',
  navAlerts: 'अलर्ट',
  navInsights: 'विश्लेषण',
  navSettings: 'सेटिंग्स',
  navSupport: 'सहायता',
  pageDashboard: 'डैशबोर्ड',
  pageInventory: 'इन्वेंटरी प्रबंधन',
  pageSales: 'दैनिक बिक्री',
  pageAlerts: 'कम स्टॉक अलर्ट',
  pageInsights: 'बिक्री विश्लेषण',
  pageSettings: 'सेटिंग्स',
  pageSupport: 'गाइड एवं सहायता',
  addProduct: 'उत्पाद जोड़ें',
  recordSale: 'बिक्री दर्ज करें',
  loadIndianSample: 'भारतीय किराना आइटम लोड करें',
  signOut: 'लॉग आउट',
  exportCsv: 'CSV निर्यात करें',
  saveChanges: 'परिवर्तन सहेजें',
  cancel: 'रद्द करें',
  restock: 'स्टॉक बढ़ाएँ',
  sendEmailAlert: 'ईमेल भेजें',
  openEmailDraft: 'ईमेल ड्राफ्ट खोलें',
  languageLabel: 'भाषा',
  statusInStock: 'उपलब्ध',
  statusLowStock: 'कम स्टॉक',
  statusOutOfStock: 'स्टॉक समाप्त',
  statusAll: 'सभी',
  revenue: 'कुल आय',
  todaysSales: 'आज की बिक्री',
  inventoryValue: 'स्टॉक का कुल मूल्य',
  lowStockAlerts: 'कम स्टॉक अलर्ट',
  salesPerformance: 'बिक्री प्रदर्शन',
  byPaymentMethod: 'भुगतान माध्यम अनुसार',
  recentSales: 'हाल की बिक्री',
  lowStockWatchlist: 'कम स्टॉक सूची',
  viewAll: 'सभी देखें',
  manage: 'प्रबंधित करें',
  welcomeTitle: 'आपका स्वागत है',
  welcomeSubtitle:
    'अपना पहला उत्पाद जोड़ें या स्टॉक, UPI बिक्री और आउट-ऑफ़-स्टॉक ईमेल अलर्ट शुरू करने के लिए भारतीय किराना आइटम लोड करें।',
  authHeroTitle: 'हर शेल्फ भरा रखें और हर बिक्री का सही हिसाब रखें।',
  authHeroSubtitle:
    'भारतीय दुकानदारों और किराना स्टोर के लिए तेज़ बिक्री लॉग, UPI ट्रैकिंग, भारतीय भाषा समर्थन और स्टॉक समाप्त होने पर तुरंत ईमेल अलर्ट।',
  authSignInTitle: 'अपनी दुकान में साइन इन करें',
  authSignUpTitle: 'नया खाता बनाएँ',
  authResetTitle: 'पासवर्ड रीसेट करें',
  authContinueGoogle: 'Google के साथ जारी रखें',
  authOrEmail: 'या ईमेल का उपयोग करें',
  currentLowStock: 'कम और समाप्त स्टॉक आइटम',
  alertHistory: 'अलर्ट इतिहास',
  notificationChannels: 'सूचना माध्यम',
  autoEmailNotice: 'जब भी किसी उत्पाद का स्टॉक 0 होगा, स्वतः ईमेल अलर्ट भेजा जाएगा।',
  smtpConfigured: 'सर्वर ईमेल सेवा सक्रिय है (SMTP जुड़ा हुआ है)।',
  smtpMissing:
    'स्वतः ईमेल भेजने के लिए Settings → Secrets में SMTP_HOST, SMTP_USER और SMTP_PASS जोड़ें, या ईमेल ड्राफ्ट खोलें।',
  shopProfile: 'दुकान प्रोफ़ाइल और डिफ़ॉल्ट',
  accountSecurity: 'खाता सुरक्षा',
  ownerName: 'मालिक का नाम',
  shopName: 'दुकान का नाम',
  displayCurrency: 'मुद्रा',
  defaultThreshold: 'डिफ़ॉल्ट न्यूनतम स्टॉक',
};

const TA: TranslationKeys = {
  navDashboard: 'முகப்பு',
  navInventory: 'சரக்கு',
  navSales: 'விற்பனை',
  navAlerts: 'எச்சரிக்கை',
  navInsights: 'பகுப்பாய்வு',
  navSettings: 'அமைப்புகள்',
  navSupport: 'உதவி',
  pageDashboard: 'முகப்பு பலகை',
  pageInventory: 'சரக்கு மேலாண்மை',
  pageSales: 'விற்பனைப் பதிவு',
  pageAlerts: 'குறைந்த சரக்கு எச்சரிக்கை',
  pageInsights: 'விற்பனை பகுப்பாய்வு',
  pageSettings: 'அமைப்புகள்',
  pageSupport: 'வழிகாட்டி & உதவி',
  addProduct: 'பொருள் சேர்',
  recordSale: 'விற்பனை பதிவு',
  loadIndianSample: 'இந்திய கடைப் பொருட்களை ஏற்று',
  signOut: 'வெளியேறு',
  exportCsv: 'CSV ஏற்றுமதி',
  saveChanges: 'சேமி',
  cancel: 'ரத்து',
  restock: 'நிரப்பு',
  sendEmailAlert: 'மின்னஞ்சல் அனுப்பு',
  openEmailDraft: 'மின்னஞ்சல் வரைவு',
  languageLabel: 'மொழி',
  statusInStock: 'இருப்பில் உள்ளது',
  statusLowStock: 'குறைந்த இருப்பு',
  statusOutOfStock: 'இருப்பு இல்லை',
  statusAll: 'அனைத்தும்',
  revenue: 'வருவாய்',
  todaysSales: 'இன்றைய விற்பனை',
  inventoryValue: 'சரக்கு மதிப்பு',
  lowStockAlerts: 'குறைந்த இருப்பு',
  salesPerformance: 'விற்பனை செயல்திறன்',
  byPaymentMethod: 'கட்டண முறை வாரியாக',
  recentSales: 'சமீபத்திய விற்பனை',
  lowStockWatchlist: 'குறைந்த இருப்புப் பட்டியல்',
  viewAll: 'அனைத்தும் பார்',
  manage: 'நிர்வகி',
  welcomeTitle: 'வரவேற்கிறோம்',
  welcomeSubtitle:
    'உங்கள் முதல் பொருளைச் சேர்க்கவும் அல்லது UPI விற்பனை மற்றும் மின்னஞ்சல் எச்சரிக்கையைப் பார்க்க இந்திய கடைப் பொருட்களை ஏற்றவும்.',
  authHeroTitle: 'ஒவ்வொரு அலமாரியும் நிறைந்திருக்க, ஒவ்வொரு விற்பனையும் பதிவாக.',
  authHeroSubtitle:
    'இந்திய கடை உரிமையாளர்களுக்கான எளிய சரக்கு மேலாண்மை, UPI விற்பனை பதிவு, தமிழ் மற்றும் இந்திய மொழி ஆதரவு, உடனடி மின்னஞ்சல் எச்சரிக்கை.',
  authSignInTitle: 'உங்கள் கடையில் உள்நுழையவும்',
  authSignUpTitle: 'புதிய கணக்கை உருவாக்கவும்',
  authResetTitle: 'கடவுச்சொல் மீட்டமைப்பு',
  authContinueGoogle: 'Google மூலம் தொடரவும்',
  authOrEmail: 'அல்லது மின்னஞ்சல்',
  currentLowStock: 'குறைந்த மற்றும் தீர்ந்த பொருட்கள்',
  alertHistory: 'எச்சரிக்கை வரலாறு',
  notificationChannels: 'அறிவிப்பு வழிகள்',
  autoEmailNotice: 'பொருள் இருப்பு 0 ஆகும்போது தானியங்கி மின்னஞ்சல் அனுப்பப்படும்.',
  smtpConfigured: 'மின்னஞ்சல் சேவை தயாராக உள்ளது (SMTP இணைக்கப்பட்டது).',
  smtpMissing:
    'தானியங்கி மின்னஞ்சலுக்கு Settings → Secrets-ல் SMTP விவரங்களைச் சேர்க்கவும் அல்லது மின்னஞ்சல் வரைவைப் பயன்படுத்தவும்.',
  shopProfile: 'கடை விவரம்',
  accountSecurity: 'கணக்கு பாதுகாப்பு',
  ownerName: 'உரிமையாளர் பெயர்',
  shopName: 'கடை பெயர்',
  displayCurrency: 'நாணயம்',
  defaultThreshold: 'குறைந்தபட்ச இருப்பு',
};

const TE: TranslationKeys = {
  navDashboard: 'డ్యాష్‌బోర్డ్',
  navInventory: 'స్టాక్',
  navSales: 'అమ్మకాలు',
  navAlerts: 'హెచ్చరికలు',
  navInsights: 'విశ్లేషణ',
  navSettings: 'సెట్టింగ్‌లు',
  navSupport: 'సహాయం',
  pageDashboard: 'డ్యాష్‌బోర్డ్',
  pageInventory: 'ఇన్వెంటరీ నిర్వహణ',
  pageSales: 'అమ్మకాల రికార్డు',
  pageAlerts: 'తక్కువ స్టాక్ హెచ్చరికలు',
  pageInsights: 'అమ్మకాల విశ్లేషణ',
  pageSettings: 'సెట్టింగ్‌లు',
  pageSupport: 'మార్గదర్శి & సహాయం',
  addProduct: 'ఉత్పత్తి జోడించు',
  recordSale: 'అమ్మకం నమోదు',
  loadIndianSample: 'భారతీయ దుకాణ వస్తువులను లోడ్ చేయి',
  signOut: 'సైన్ అవుట్',
  exportCsv: 'CSV ఎగుమతి',
  saveChanges: 'సేవ్ చేయి',
  cancel: 'రద్దు',
  restock: 'రీస్టాక్',
  sendEmailAlert: 'ఈమెయిల్ పంపు',
  openEmailDraft: 'ఈమెయిల్ డ్రాఫ్ట్ తెరువు',
  languageLabel: 'భాష',
  statusInStock: 'అందుబాటులో ఉంది',
  statusLowStock: 'తక్కువ స్టాక్',
  statusOutOfStock: 'స్టాక్ అయిపోయింది',
  statusAll: 'అన్నీ',
  revenue: 'ఆదాయం',
  todaysSales: 'నేటి అమ్మకాలు',
  inventoryValue: 'స్టాక్ విలువ',
  lowStockAlerts: 'తక్కువ స్టాక్ హెచ్చరికలు',
  salesPerformance: 'అమ్మకాల పనితీరు',
  byPaymentMethod: 'చెల్లింపు విధానం ప్రకారం',
  recentSales: 'ఇటీవలి అమ్మకాలు',
  lowStockWatchlist: 'తక్కువ స్టాక్ జాబితా',
  viewAll: 'అన్నీ చూడండి',
  manage: 'నిర్వహించు',
  welcomeTitle: 'స్వాగతం',
  welcomeSubtitle:
    'మీ మొదటి ఉత్పత్తిని జోడించండి లేదా UPI అమ్మకాలు & ఈమెయిల్ అలర్ట్‌లను చూడటానికి భారతీయ కిరాణా వస్తువులను లోడ్ చేయండి.',
  authHeroTitle: 'ప్రతి షెల్ఫ్ నిండుగా, ప్రతి అమ్మకం స్పష్టంగా.',
  authHeroSubtitle:
    'భారతీయ దుకాణదారుల కోసం సులభమైన స్టాక్ నిర్వహణ, UPI అమ్మకాల ట్రాకింగ్ మరియు స్టాక్ అయిపోయినప్పుడు తక్షణ ఈమెయిల్ అలర్ట్‌లు.',
  authSignInTitle: 'మీ దుకాణంలో సైన్ ఇన్ చేయండి',
  authSignUpTitle: 'కొత్త ఖాతా తెరవండి',
  authResetTitle: 'పాస్‌వర్డ్ రీసెట్',
  authContinueGoogle: 'Google తో కొనసాగండి',
  authOrEmail: 'లేదా ఈమెయిల్',
  currentLowStock: 'తక్కువ మరియు అయిపోయిన వస్తువులు',
  alertHistory: 'అలర్ట్ చరిత్ర',
  notificationChannels: 'నోటిఫికేషన్ మార్గాలు',
  autoEmailNotice: 'వస్తువు స్టాక్ 0కి చేరుకున్న వెంటనే ఈమెయిల్ అలర్ట్ పంపబడుతుంది.',
  smtpConfigured: 'సర్వర్ ఈమెయిల్ సేవ సిద్ధంగా ఉంది (SMTP కనెక్ట్ చేయబడింది).',
  smtpMissing:
    'ఆటోమేటిక్ ఈమెయిల్ కోసం Settings → Secrets లో SMTP వివరాలను జోడించండి.',
  shopProfile: 'దుకాణ వివరాలు',
  accountSecurity: 'ఖాతా భద్రత',
  ownerName: 'యజమాని పేరు',
  shopName: 'దుకాణం పేరు',
  displayCurrency: 'కరెన్సీ',
  defaultThreshold: 'కనీస స్టాక్ స్థాయి',
};

const KN: TranslationKeys = {
  navDashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  navInventory: 'ದಾಸ್ತಾನು',
  navSales: 'ಮಾರಾಟ',
  navAlerts: 'ಎಚ್ಚರಿಕೆಗಳು',
  navInsights: 'ವಿಶ್ಲೇಷಣೆ',
  navSettings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  navSupport: 'ಸಹಾಯ',
  pageDashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
  pageInventory: 'ದಾಸ್ತಾನು ನಿರ್ವಹಣೆ',
  pageSales: 'ಮಾರಾಟ ದಾಖಲೆ',
  pageAlerts: 'ಕಡಿಮೆ ದಾಸ್ತಾನು ಎಚ್ಚರಿಕೆ',
  pageInsights: 'ಮಾರಾಟ ವಿಶ್ಲೇಷಣೆ',
  pageSettings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  pageSupport: 'ಮಾರ್ಗದರ್ಶಿ & ಸಹಾಯ',
  addProduct: 'ಉತ್ಪನ್ನ ಸೇರಿಸಿ',
  recordSale: 'ಮಾರಾಟ ದಾಖಲಿಸಿ',
  loadIndianSample: 'ಭಾರತೀಯ ಅಂಗಡಿ ವಸ್ತುಗಳನ್ನು ಲೋಡ್ ಮಾಡಿ',
  signOut: 'ಸೈನ್ ಔಟ್',
  exportCsv: 'CSV ರಫ್ತು',
  saveChanges: 'ಉಳಿಸಿ',
  cancel: 'ರದ್ದು',
  restock: 'ಮರುಭರ್ತಿ',
  sendEmailAlert: 'ಇಮೇಲ್ ಕಳುಹಿಸಿ',
  openEmailDraft: 'ಇಮೇಲ್ ಡ್ರಾಫ್ಟ್ ತೆರೆಯಿರಿ',
  languageLabel: 'ಭಾಷೆ',
  statusInStock: 'ಲಭ್ಯವಿದೆ',
  statusLowStock: 'ಕಡಿಮೆ ದಾಸ್ತಾನು',
  statusOutOfStock: 'ದಾಸ್ತಾನು ಮುಗಿದಿದೆ',
  statusAll: 'ಎಲ್ಲಾ',
  revenue: 'ಆದಾಯ',
  todaysSales: 'ಇಂದಿನ ಮಾರಾಟ',
  inventoryValue: 'ದಾಸ್ತಾನು ಮೌಲ್ಯ',
  lowStockAlerts: 'ಕಡಿಮೆ ದಾಸ್ತಾನು',
  salesPerformance: 'ಮಾರಾಟ ಕಾರ್ಯಕ್ಷಮತೆ',
  byPaymentMethod: 'ಪಾವತಿ ವಿಧಾನದ ಪ್ರಕಾರ',
  recentSales: 'ಇತ್ತೀಚಿನ ಮಾರಾಟ',
  lowStockWatchlist: 'ಕಡಿಮೆ ದಾಸ್ತಾನು ಪಟ್ಟಿ',
  viewAll: 'ಎಲ್ಲಾ ನೋಡಿ',
  manage: 'ನಿರ್ವಹಿಸಿ',
  welcomeTitle: 'ಸ್ವಾಗತ',
  welcomeSubtitle:
    'ನಿಮ್ಮ ಮೊದಲ ಉತ್ಪನ್ನವನ್ನು ಸೇರಿಸಿ ಅಥವಾ ಭಾರತೀಯ ಕಿರಾಣಿ ವಸ್ತುಗಳನ್ನು ಲೋಡ್ ಮಾಡಿ.',
  authHeroTitle: 'ಪ್ರತಿ ಶೆಲ್ಫ್ ತುಂಬಿರಲಿ, ಪ್ರತಿ ಮಾರಾಟ ದಾಖಲಾಗಲಿ.',
  authHeroSubtitle:
    'ಭಾರತೀಯ ಅಂಗಡಿ ಮಾಲೀಕರಿಗಾಗಿ ಸರಳ ದಾಸ್ತಾನು ನಿರ್ವಹಣೆ, UPI ಮಾರಾಟ ಮತ್ತು ತಕ್ಷಣದ ಇಮೇಲ್ ಎಚ್ಚರಿಕೆಗಳು.',
  authSignInTitle: 'ನಿಮ್ಮ ಅಂಗಡಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ',
  authSignUpTitle: 'ಹೊಸ ಖಾತೆ ರಚಿಸಿ',
  authResetTitle: 'ಪಾಸ್‌ವರ್ಡ್ ಮರುಹೊಂದಿಸಿ',
  authContinueGoogle: 'Google ಮೂಲಕ ಮುಂದುವರಿಯಿರಿ',
  authOrEmail: 'ಅಥವಾ ಇಮೇಲ್',
  currentLowStock: 'ಕಡಿಮೆ ಮತ್ತು ಮುಗಿದ ವಸ್ತುಗಳು',
  alertHistory: 'ಎಚ್ಚರಿಕೆ ಇತಿಹಾಸ',
  notificationChannels: 'ಸೂಚನೆ ಮಾರ್ಗಗಳು',
  autoEmailNotice: 'ಉತ್ಪನ್ನದ ದಾಸ್ತಾನು 0 ಆದಾಗ ಸ್ವಯಂಚಾಲಿತ ಇಮೇಲ್ ಕಳುಹಿಸಲಾಗುತ್ತದೆ.',
  smtpConfigured: 'ಸರ್ವರ್ ಇಮೇಲ್ ಸೇವೆ ಸಿದ್ಧವಾಗಿದೆ.',
  smtpMissing: 'ಸ್ವಯಂಚಾಲಿತ ಇಮೇಲ್‌ಗಾಗಿ Settings → Secrets ನಲ್ಲಿ SMTP ವಿವರಗಳನ್ನು ಸೇರಿಸಿ.',
  shopProfile: 'ಅಂಗಡಿ ವಿವರಗಳು',
  accountSecurity: 'ಖಾತೆ ಭದ್ರತೆ',
  ownerName: 'ಮಾಲೀಕರ ಹೆಸರು',
  shopName: 'ಅಂಗಡಿ ಹೆಸರು',
  displayCurrency: 'ಕರೆನ್ಸಿ',
  defaultThreshold: 'ಕನಿಷ್ಠ ದಾಸ್ತಾನು ಮಿತಿ',
};

const BN: TranslationKeys = {
  navDashboard: 'ড্যাশবোর্ড',
  navInventory: 'ইনভেন্টরি',
  navSales: 'বিক্রয়',
  navAlerts: 'সতর্কতা',
  navInsights: 'বিশ্লেষণ',
  navSettings: 'সেটিংস',
  navSupport: 'সহায়তা',
  pageDashboard: 'ড্যাশবোর্ড',
  pageInventory: 'ইনভেন্টরি ব্যবস্থাপনা',
  pageSales: 'বিক্রয় লগ',
  pageAlerts: 'কম স্টক সতর্কতা',
  pageInsights: 'বিক্রয় বিশ্লেষণ',
  pageSettings: 'সেটিংস',
  pageSupport: 'নির্দেশিকা ও সহায়তা',
  addProduct: 'পণ্য যোগ করুন',
  recordSale: 'বিক্রয় লিখুন',
  loadIndianSample: 'ভারতীয় দোকানের পণ্য লোড করুন',
  signOut: 'সাইন আউট',
  exportCsv: 'CSV রপ্তানি',
  saveChanges: 'সংরক্ষণ করুন',
  cancel: 'বাতিল',
  restock: 'রিস্টক',
  sendEmailAlert: 'ইমেইল পাঠান',
  openEmailDraft: 'ইমেইল ড্রাফ্ট খুলুন',
  languageLabel: 'ভাষা',
  statusInStock: 'স্টকে আছে',
  statusLowStock: 'কম স্টক',
  statusOutOfStock: 'স্টক শেষ',
  statusAll: 'সব',
  revenue: 'মোট আয়',
  todaysSales: 'আজকের বিক্রয়',
  inventoryValue: 'স্টকের মূল্য',
  lowStockAlerts: 'কম স্টক সতর্কতা',
  salesPerformance: 'বিক্রয় পারফরম্যান্স',
  byPaymentMethod: 'পেমেন্ট পদ্ধতি অনুযায়ী',
  recentSales: 'সাম্প্রতিক বিক্রয়',
  lowStockWatchlist: 'কম স্টক তালিকা',
  viewAll: 'সব দেখুন',
  manage: 'পরিচালনা করুন',
  welcomeTitle: 'স্বাগতম',
  welcomeSubtitle:
    'আপনার প্রথম পণ্য যোগ করুন অথবা UPI বিক্রয় ও ইমেইল সতর্কতা দেখতে ভারতীয় মুদি পণ্য লোড করুন।',
  authHeroTitle: 'প্রতিটি তাক পূর্ণ থাকুক, প্রতিটি বিক্রির হিসাব থাকুক।',
  authHeroSubtitle:
    'ভারতীয় দোকানদারদের জন্য সহজ স্টক ট্র্যাকিং, UPI বিক্রয় এবং স্টক শেষ হলে তাৎক্ষণিক ইমেইল সতর্কতা।',
  authSignInTitle: 'আপনার দোকানে সাইন ইন করুন',
  authSignUpTitle: 'নতুন অ্যাকাউন্ট তৈরি করুন',
  authResetTitle: 'পাসওয়ার্ড রিসেট করুন',
  authContinueGoogle: 'Google দিয়ে চালিয়ে যান',
  authOrEmail: 'অথবা ইমেইল ব্যবহার করুন',
  currentLowStock: 'কম ও শেষ হওয়া পণ্য',
  alertHistory: 'সতর্কতার ইতিহাস',
  notificationChannels: 'বিজ্ঞপ্তি চ্যানেল',
  autoEmailNotice: 'কোনো পণ্যের স্টক 0 হলে স্বয়ংক্রিয় ইমেইল সতর্কতা পাঠানো হবে।',
  smtpConfigured: 'সার্ভার ইমেইল সেবা সক্রিয় আছে (SMTP যুক্ত)।',
  smtpMissing:
    'স্বয়ংক্রিয় ইমেইলের জন্য Settings → Secrets-এ SMTP তথ্য দিন অথবা ইমেইল ড্রাফ্ট খুলুন।',
  shopProfile: 'দোকানের প্রোফাইল',
  accountSecurity: 'অ্যাকাউন্ট নিরাপত্তা',
  ownerName: 'মালিকের নাম',
  shopName: 'দোকানের নাম',
  displayCurrency: 'মুদ্রা',
  defaultThreshold: 'সর্বনিম্ন স্টক সীমা',
};

export const TRANSLATIONS: Record<LanguageCode, TranslationKeys> = {
  en: EN,
  hi: HI,
  ta: TA,
  te: TE,
  kn: KN,
  bn: BN,
};

const STORAGE_KEY = 'stocksense_lang';

export function getSavedLanguage(): LanguageCode {
  try {
    const val = localStorage.getItem(STORAGE_KEY) as LanguageCode | null;
    if (val && val in TRANSLATIONS) return val;
  } catch {
    // ignore
  }
  return 'en';
}

export function saveLanguage(code: LanguageCode): void {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch {
    // ignore
  }
}

export function getLocaleForLang(code: LanguageCode): string {
  return LANGUAGES.find((l) => l.code === code)?.locale || 'en-IN';
}
