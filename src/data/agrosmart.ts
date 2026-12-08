import type { LanguageOption, PlantCategory, PlantProfile, WaterSourceKey } from '../types/agrosmart';

export const INITIAL_PLANTS: PlantProfile[] = [
  {
    id: 'tomato',
    name: 'Tomato',
    scientific: 'Solanum lycopersicum',
    category: 'Vegetable',
    moisture: [55, 75],
    temp: [20, 28],
    humidity: [50, 75],
    lux: [25000, 50000],
    ph: [6.0, 6.8],
    ec: [1.5, 2.5],
    fact: 'Tomatoes originated in the Andes and are botanically classified as berries.',
  },
  {
    id: 'rose',
    name: 'Rose',
    scientific: 'Rosa indica',
    category: 'Flowering',
    moisture: [45, 65],
    temp: [16, 26],
    humidity: [45, 70],
    lux: [25000, 55000],
    ph: [6.0, 6.8],
    ec: [1.2, 2.0],
    fact: 'Rose petals contain natural vitamin C and aromatic oils that peak in morning sunlight.',
  },
  {
    id: 'money-plant',
    name: 'Money Plant',
    scientific: 'Epipremnum aureum',
    category: 'Indoor Foliage',
    moisture: [40, 60],
    temp: [18, 30],
    humidity: [50, 80],
    lux: [5000, 18000],
    ph: [6.0, 7.0],
    ec: [0.8, 1.5],
    fact: 'Money Plant absorbs indoor volatile organic compounds through leaf stomata.',
  },
  {
    id: 'tulsi',
    name: 'Tulsi',
    scientific: 'Ocimum tenuiflorum',
    category: 'Medicinal',
    moisture: [50, 70],
    temp: [20, 32],
    humidity: [45, 75],
    lux: [20000, 45000],
    ph: [6.0, 7.5],
    ec: [1.0, 1.8],
    fact: 'Holy Basil releases eugenol-rich essential oils that naturally deter common garden pests.',
  },
  {
    id: 'aloe-vera',
    name: 'Aloe Vera',
    scientific: 'Aloe barbadensis miller',
    category: 'Succulent',
    moisture: [20, 40],
    temp: [18, 32],
    humidity: [30, 55],
    lux: [20000, 45000],
    ph: [6.0, 7.5],
    ec: [0.6, 1.2],
    fact: 'Aloe uses CAM photosynthesis, opening its stomata at night to minimize water loss.',
  },
  {
    id: 'sunflower',
    name: 'Sunflower',
    scientific: 'Helianthus annuus',
    category: 'Flowering',
    moisture: [45, 65],
    temp: [20, 30],
    humidity: [40, 65],
    lux: [35000, 65000],
    ph: [6.0, 7.2],
    ec: [1.2, 2.2],
    fact: 'Young sunflowers exhibit heliotropism, tracking the sun east to west via auxin hormones.',
  },
  {
    id: 'mint',
    name: 'Mint (Pudina)',
    scientific: 'Mentha spicata',
    category: 'Herb',
    moisture: [60, 80],
    temp: [16, 26],
    humidity: [55, 80],
    lux: [12000, 30000],
    ph: [6.0, 7.0],
    ec: [1.2, 2.0],
    fact: 'Mint spreads rapidly through underground horizontal stems called stolons.',
  },
  {
    id: 'spinach',
    name: 'Spinach (Palak)',
    scientific: 'Spinacia oleracea',
    category: 'Vegetable',
    moisture: [55, 75],
    temp: [12, 24],
    humidity: [50, 75],
    lux: [15000, 35000],
    ph: [6.2, 7.2],
    ec: [1.5, 2.4],
    fact: 'Spinach leaves pack chlorophyll-rich chloroplasts that thrive in cool bright mornings.',
  },
  {
    id: 'coriander',
    name: 'Coriander (Dhania)',
    scientific: 'Coriandrum sativum',
    category: 'Herb',
    moisture: [45, 65],
    temp: [15, 25],
    humidity: [45, 70],
    lux: [18000, 36000],
    ph: [6.2, 7.0],
    ec: [1.0, 1.8],
    fact: 'Every part of coriander—roots, stems, leaves, and seeds—is edible and aromatic.',
  },
  {
    id: 'snake-plant',
    name: 'Snake Plant',
    scientific: 'Dracaena trifasciata',
    category: 'Indoor Foliage',
    moisture: [20, 40],
    temp: [18, 30],
    humidity: [30, 60],
    lux: [4000, 20000],
    ph: [5.5, 7.5],
    ec: [0.6, 1.3],
    fact: 'Snake plants release oxygen at night via CAM respiration, making them suited for bedrooms.',
  },
  {
    id: 'ashwagandha',
    name: 'Ashwagandha',
    scientific: 'Withania somnifera',
    category: 'Medicinal',
    moisture: [30, 50],
    temp: [20, 35],
    humidity: [35, 60],
    lux: [25000, 50000],
    ph: [7.0, 8.0],
    ec: [0.8, 1.5],
    fact: 'An arid-adapted Ayurvedic shrub whose roots thrive in well-drained alkaline sandy soil.',
  },
  {
    id: 'jade-plant',
    name: 'Jade Plant',
    scientific: 'Crassula ovata',
    category: 'Succulent',
    moisture: [20, 38],
    temp: [16, 28],
    humidity: [30, 55],
    lux: [15000, 40000],
    ph: [6.0, 7.0],
    ec: [0.5, 1.1],
    fact: 'Thick fleshy jade leaves store water in specialized parenchyma cells for weeks.',
  },
];

export const PLANT_CATEGORIES: PlantCategory[] = [
  'All',
  'Vegetable',
  'Herb',
  'Flowering',
  'Indoor Foliage',
  'Medicinal',
  'Succulent',
];

// English + All 22 Scheduled Languages of India (8th Schedule)
export const LANGUAGES: LanguageOption[] = [
  { code: 'en-IN', name: 'English', native: 'English', welcome: 'Welcome to AGROSMART', monitoring: 'MONITORING', normal: 'NORMAL', attention: 'NEEDS ATTENTION' },
  { code: 'hi-IN', name: 'Hindi', native: 'हिन्दी', welcome: 'AGROSMART में आपका स्वागत है', monitoring: 'निगरानी', normal: 'सामान्य', attention: 'ध्यान आवश्यक' },
  { code: 'bn-IN', name: 'Bengali', native: 'বাংলা', welcome: 'AGROSMART-এ স্বাগতম', monitoring: 'পর্যবেক্ষণ', normal: 'স্বাভাবিক', attention: 'মনোযোগ প্রয়োজন' },
  { code: 'te-IN', name: 'Telugu', native: 'తెలుగు', welcome: 'AGROSMART కు స్వాగతం', monitoring: 'పర్యవేక్షణ', normal: 'సాధారణం', attention: 'శ్రద్ధ అవసరం' },
  { code: 'mr-IN', name: 'Marathi', native: 'मराठी', welcome: 'AGROSMART मध्ये आपले स्वागत आहे', monitoring: 'निरीक्षण', normal: 'सामान्य', attention: 'लक्ष आवश्यक' },
  { code: 'ta-IN', name: 'Tamil', native: 'தமிழ்', welcome: 'AGROSMART-க்கு வரவேற்கிறோம்', monitoring: 'கண்காணிப்பு', normal: 'சாதாரணம்', attention: 'கவனம் தேவை' },
  { code: 'ur-IN', name: 'Urdu', native: 'اردو', welcome: 'AGROSMART میں خوش آمدید', monitoring: 'نگرانی', normal: 'معمول', attention: 'توجہ درکار' },
  { code: 'gu-IN', name: 'Gujarati', native: 'ગુજરાતી', welcome: 'AGROSMART માં આપનું સ્વાગત છે', monitoring: 'નિરીક્ષણ', normal: 'સામાન્ય', attention: 'ધ્યાન જરૂરી' },
  { code: 'kn-IN', name: 'Kannada', native: 'ಕನ್ನಡ', welcome: 'AGROSMART ಗೆ ಸ್ವಾಗತ', monitoring: 'ಮೇಲ್ವಿಚಾರಣೆ', normal: 'ಸಾಮಾನ್ಯ', attention: 'ಗಮನ ಅಗತ್ಯ' },
  { code: 'ml-IN', name: 'Malayalam', native: 'മലയാളം', welcome: 'AGROSMART-ലേക്ക് സ്വാഗതം', monitoring: 'നിരീക്ഷണം', normal: 'സാധാരണ', attention: 'ശ്രദ്ധ ആവശ്യമാണ്' },
  { code: 'or-IN', name: 'Odia', native: 'ଓଡ଼ିଆ', welcome: 'AGROSMART କୁ ସ୍ୱାଗତ', monitoring: 'ତଦାରଖ', normal: 'ସାଧାରଣ', attention: 'ଧ୍ୟାନ ଆବଶ୍ୟକ' },
  { code: 'pa-IN', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', welcome: 'AGROSMART ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ', monitoring: 'ਨਿਗਰਾਨੀ', normal: 'ਆਮ', attention: 'ਧਿਆਨ ਲੋੜੀਂਦਾ' },
  { code: 'as-IN', name: 'Assamese', native: 'অসমীয়া', welcome: 'AGROSMART লৈ স্বাগতম', monitoring: 'নিৰীক্ষণ', normal: 'স্বাভাৱিক', attention: 'মনোযোগৰ প্ৰয়োজন' },
  { code: 'mai-IN', name: 'Maithili', native: 'मैथिली', welcome: 'AGROSMART मे अहाँक स्वागत अछि', monitoring: 'निगरानी', normal: 'सामान्य', attention: 'ध्यान चाही' },
  { code: 'sat-IN', name: 'Santali', native: 'ᱥᱟᱱᱛᱟᱲᱤ', welcome: 'AGROSMART ᱨᱮ ᱥᱟᱹᱜᱩᱱ ᱫᱟᱨᱟᱢ', monitoring: 'ᱧᱮᱞ ᱛᱚᱫᱟᱨᱚᱛ', normal: 'ᱥᱟᱫᱷᱟᱨᱚᱱ', attention: 'ᱱᱚᱡᱚᱨ ᱞᱟᱹᱠᱛᱤ' },
  { code: 'ks-IN', name: 'Kashmiri', native: 'कॉशुर / کٲشُر', welcome: 'AGROSMART منٛز خوش آمدید', monitoring: 'نگرانی', normal: 'عام', attention: 'توجہ ضروری' },
  { code: 'ne-IN', name: 'Nepali', native: 'नेपाली', welcome: 'AGROSMART मा स्वागत छ', monitoring: 'निगरानी', normal: 'सामान्य', attention: 'ध्यान आवश्यक' },
  { code: 'kok-IN', name: 'Konkani', native: 'कोंकणी', welcome: 'AGROSMART मदें येवकार', monitoring: 'निरीक्षण', normal: 'सामान्य', attention: 'लक्ष जाय' },
  { code: 'sd-IN', name: 'Sindhi', native: 'سنڌي', welcome: 'AGROSMART ۾ ڀليڪار', monitoring: 'نگراني', normal: 'عام', attention: 'توجهه گهربل' },
  { code: 'doi-IN', name: 'Dogri', native: 'डोगरी', welcome: 'AGROSMART च सुआगत ऐ', monitoring: 'निगरानी', normal: 'सामान्य', attention: 'ध्यान दी लोड़' },
  { code: 'mni-IN', name: 'Manipuri', native: 'মৈতৈলোন্', welcome: 'AGROSMART দা তরাম্না ওকচরি', monitoring: 'য়েংশিনবা', normal: 'মরী লেংবা', attention: 'মিৎয়েং চঙবা' },
  { code: 'brx-IN', name: 'Bodo', native: 'बड़ो', welcome: 'AGROSMART आव बरायनाय जाबाय', monitoring: 'नायबिजिरनाय', normal: 'सरासनस्रा', attention: 'नोजोर नांगौ' },
  { code: 'sa-IN', name: 'Sanskrit', native: 'संस्कृतम्', welcome: 'AGROSMART मध्ये स्वागतम्', monitoring: 'निरीक्षणम्', normal: 'सामान्यम्', attention: 'अवधानम् आवश्यकम्' },
];

export const WATER_SOURCES: Record<WaterSourceKey, { ppm: number; label: string; note: string }> = {
  Rainwater: {
    ppm: 45,
    label: 'Rainwater (Harvested)',
    note: 'Ultra-low dissolved salts; ideal for sensitive roots and flushing.',
  },
  Municipal: {
    ppm: 210,
    label: 'Municipal Supply',
    note: 'Balanced mineral profile; let stand if heavily chlorinated.',
  },
  Borewell: {
    ppm: 480,
    label: 'Borewell Groundwater',
    note: 'Higher mineral hardness; monitor Soil EC closely over time.',
  },
};

export const SCIENCE_LESSONS = [
  {
    title: '01. Photosynthesis & Light Intensity (Lux)',
    subtitle: 'How chloroplasts convert photons into chemical energy',
    summary:
      'Inside leaf palisade cells, chlorophyll absorbs blue and red wavelengths to split water and fix CO2 into glucose (6CO2 + 6H2O -> C6H12O6 + 6O2). Low Lux slows carbon fixation; excessive Lux causes photo-inhibition and leaf scorch.',
  },
  {
    title: '02. Turgor Pressure & Transpiration',
    subtitle: 'How Soil Moisture and Air Humidity balance water flow',
    summary:
      'Root hairs draw soil water by osmosis, generating positive turgor pressure inside plant cell vacuoles so stems stay upright. Guard cells open stomata to pull water upward; low air humidity accelerates transpiration loss.',
  },
  {
    title: '03. Liebig’s Law of the Minimum',
    subtitle: 'Plant growth is capped by the scarcest limiting factor',
    summary:
      'Formulated by Carl Sprengel and Justus von Liebig: total growth is controlled not by the sum of all available resources, but by whichever essential factor (moisture, light, temperature, pH, or nutrients) is most scarce.',
  },
  {
    title: '04. Soil pH & Electrical Conductivity (EC)',
    subtitle: 'Nutrient ion availability in the root zone',
    summary:
      'Soil pH (typically 6.0–6.8) governs whether nitrogen, phosphorus, and iron remain soluble for root uptake. Soil EC (mS/cm) measures dissolved mineral salts—too low means deficiency, too high causes osmotic root burn.',
  },
];

export const QUIZ_QUESTIONS = [
  {
    q: 'Which plant cell organelle traps sunlight for photosynthesis?',
    options: ['Mitochondria', 'Chloroplast', 'Ribosome', 'Golgi apparatus'],
    answer: 1,
    explain: 'Chloroplasts house chlorophyll molecules that capture light photons.',
  },
  {
    q: 'What happens to herbaceous stems when cell turgor pressure drops sharply?',
    options: ['Leaves wilt', 'Flowers double', 'Soil pH rises', 'EC drops to zero'],
    answer: 0,
    explain: 'Water loss lowers vacuole pressure against the cell wall, causing wilting.',
  },
  {
    q: 'According to Liebig’s Law of the Minimum, yield is limited by:',
    options: ['The most abundant nutrient', 'The scarcest essential factor', 'Only air humidity', 'Leaf surface area alone'],
    answer: 1,
    explain: 'Even when every other factor is ideal, the single scarcest factor limits growth.',
  },
  {
    q: 'A Soil EC reading of 4.5 mS/cm for Aloe Vera most likely indicates:',
    options: ['Pure distilled water', 'Excess fertilizer or salt buildup', 'Optimal low-salt soil', 'High Lux levels'],
    answer: 1,
    explain: 'Elevated EC signals high dissolved salts that draw water away from roots.',
  },
];

export const WIRING_CONNECTIONS = [
  { module: 'Soil Moisture Sensor (Capacitive v1.2)', esp32: 'GPIO 34 (ADC1)', arduino: 'A0', power: '3.3V / 5V + GND' },
  { module: 'DHT22 (Air Temp & Humidity)', esp32: 'GPIO 4', arduino: 'D2', power: '3.3V + GND (10kΩ pull-up)' },
  { module: 'BH1750 Lux Light Sensor (I2C)', esp32: 'SDA 21 / SCL 22', arduino: 'SDA A4 / SCL A5', power: '3.3V + GND' },
  { module: 'Analog Soil pH + EC Module', esp32: 'GPIO 35 / GPIO 32', arduino: 'A1 / A2', power: '5V + GND' },
  { module: '5V Single-Channel Relay + Water Pump', esp32: 'GPIO 26 (IN)', arduino: 'D7 (IN)', power: '5V External + GND' },
  { module: 'Bluetooth (ESP32 BLE / HC-05 / HM-10)', esp32: 'Internal BLE GATT', arduino: 'TX->D10 / RX->D11 (Divider)', power: '3.3V–5V + GND' },
  { module: '830-Point Solderless Breadboard (MB-102)', esp32: 'Shared Power Bus (+ / -)', arduino: 'Shared Power Bus (+ / -)', power: 'Distributes 3.3V / 5V & Common GND' },
  { module: 'Dupont Jumper Wires (M-M / M-F / F-F)', esp32: 'Pin-to-Rail & Sensor Leads', arduino: 'Header-to-Breadboard Leads', power: 'M-F for modules, M-M for rails' },
];

export function scoreParameter(val: number, [min, max]: [number, number]): number {
  if (val >= min && val <= max) return 100;
  const span = Math.max(max - min, 1);
  const diff = val < min ? min - val : val - max;
  return Math.max(0, Math.round(100 - (diff / span) * 120));
}

export function getGrade(score: number): { label: string; color: string } {
  if (score >= 90) return { label: 'EXCELLENT', color: 'text-emerald-600 dark:text-emerald-400' };
  if (score >= 75) return { label: 'GOOD', color: 'text-teal-600 dark:text-teal-400' };
  if (score >= 55) return { label: 'FAIR', color: 'text-amber-600 dark:text-amber-400' };
  return { label: 'CRITICAL', color: 'text-rose-600 dark:text-rose-400' };
}

export const STUDENT_TEAM = ['Rishabh', 'Sushanth', 'Ayush.G', 'Ranvijay'];

export const INSPIRATIONAL_MENTORS = {
  school: 'PM SHRI Kendriya Vidyalaya Ambernath — Shift 1',
  principal: 'Shri Mukesh Kumar Singh Sir',
  principalNote: 'For inspiring and encouraging our students to turn their ideas into this project.',
  teachers: ['Kshama Mam', 'Anita Mam', 'Kanaklata Mam'],
  teacherNote: 'With thanks for your inspiration and guidance.',
};

export const REVIEW_EMAIL = 'kvambagrosmart.netlify.app@gmail.com';

export const SENSOR_CATALOG_CATEGORIES: Array<'All' | 'Soil' | 'Climate' | 'Light' | 'Water Chemistry' | 'Actuator' | 'Prototyping'> = [
  'All',
  'Soil',
  'Climate',
  'Light',
  'Water Chemistry',
  'Actuator',
  'Prototyping',
];

export const SENSOR_HARDWARE_CATALOG: Array<{
  id: string;
  name: string;
  model: string;
  category: 'Soil' | 'Climate' | 'Light' | 'Water Chemistry' | 'Actuator' | 'Prototyping';
  parameter: string;
  pin: string;
  priceInr: number;
  imageUrl: string;
  amazonUrl: string;
  description: string;
}> = [
  {
    id: 'soil-moisture',
    name: 'Capacitive Soil Moisture Sensor',
    model: 'v1.2 Corrosion-Resistant Probe',
    category: 'Soil',
    parameter: 'Soil Moisture (%)',
    pin: 'ESP32 GPIO 34 · Arduino A0',
    priceInr: 149,
    imageUrl: '/src/assets/images/sensor_soil_moisture_1796482920291.jpg',
    amazonUrl: 'https://www.amazon.in/s?k=Capacitive+Soil+Moisture+Sensor+v1.2+Arduino+ESP32',
    description: 'Measures dielectric permittivity of soil without rusting exposed copper electrodes.',
  },
  {
    id: 'dht22-climate',
    name: 'DHT22 Temperature & Humidity Sensor',
    model: 'AM2302 Digital Calibrated',
    category: 'Climate',
    parameter: 'Temp (°C) & Air Humidity (%)',
    pin: 'ESP32 GPIO 4 · Arduino D2',
    priceInr: 249,
    imageUrl: '/src/assets/images/sensor_dht22_1796482920519.jpg',
    amazonUrl: 'https://www.amazon.in/s?k=DHT22+AM2302+Temperature+Humidity+Sensor+Module',
    description: 'High-accuracy digital thermistor and capacitive hygrometer for plant microclimate monitoring.',
  },
  {
    id: 'bh1750-lux',
    name: 'BH1750 Ambient Light Lux Sensor',
    model: 'GY-302 I2C Optical Module',
    category: 'Light',
    parameter: 'Sunlight Intensity (Lux)',
    pin: 'ESP32 SDA 21 / SCL 22 · UNO A4 / A5',
    priceInr: 179,
    imageUrl: '/src/assets/images/sensor_bh1750_1796482920564.jpg',
    amazonUrl: 'https://www.amazon.in/s?k=BH1750+GY-302+Light+Intensity+Sensor+Module',
    description: '16-bit I2C digital lux meter calibrated for direct sunlight and indoor grow lights (1–65,535 Lux).',
  },
  {
    id: 'soil-ph-kit',
    name: 'Analog Soil pH Probe & BNC Kit',
    model: 'PH-4502C Signal Board + Electrode',
    category: 'Water Chemistry',
    parameter: 'Soil pH (0–14)',
    pin: 'ESP32 GPIO 35 · Arduino A1',
    priceInr: 1499,
    imageUrl: '/src/assets/images/sensor_soil_ph_1796482922306.jpg',
    amazonUrl: 'https://www.amazon.in/s?k=Analog+pH+Sensor+Probe+Kit+BNC+Arduino',
    description: 'Laboratory BNC pH electrode paired with op-amp signal conditioner to track root-zone acidity.',
  },
  {
    id: 'soil-ec-tds',
    name: 'Soil EC / TDS Conductivity Sensor',
    model: 'Waterproof Dual-Probe Meter',
    category: 'Water Chemistry',
    parameter: 'Soil EC (mS/cm)',
    pin: 'ESP32 GPIO 32 · Arduino A2',
    priceInr: 899,
    imageUrl: '/src/assets/images/sensor_soil_ec_1796482922452.jpg',
    amazonUrl: 'https://www.amazon.in/s?k=TDS+EC+Conductivity+Sensor+Module+Arduino',
    description: 'AC excitation probe measuring dissolved fertilizer salts and nutrient conductivity in soil slurry.',
  },
  {
    id: 'relay-water-pump',
    name: '5V Relay Module & Mini Water Pump',
    model: 'Single-Channel Optocoupler + DC Pump',
    category: 'Actuator',
    parameter: 'Smart Water Pulse (15s)',
    pin: 'ESP32 GPIO 26 · Arduino D7',
    priceInr: 299,
    imageUrl: '/src/assets/images/sensor_relay_pump_1796482922560.jpg',
    amazonUrl: 'https://www.amazon.in/s?k=5V+Relay+Module+Mini+Submersible+Water+Pump+Arduino',
    description: 'Isolated 5V relay switch and submersible drip pump triggered automatically via PUMP_ON / PUMP_OFF.',
  },
  {
    id: 'breadboard-830',
    name: '830-Point Solderless Breadboard',
    model: 'MB-102 Power & Signal Tie-Point Board',
    category: 'Prototyping',
    parameter: 'Common Power & Signal Distribution',
    pin: 'Shared 3.3V / 5V (+) & GND (-) Rails',
    priceInr: 99,
    imageUrl: '/src/assets/images/hardware_breadboard_1796484042138.jpg',
    amazonUrl: 'https://www.amazon.in/s?k=830+Point+Solderless+Breadboard+MB102+Arduino',
    description: 'Solderless prototyping board with dual power bus strips to share 3.3V/5V and common GND across all sensors without soldering.',
  },
  {
    id: 'jumper-wires-set',
    name: 'Dupont Jumper Wires Set (120 pcs)',
    model: 'M-M, M-F & F-F Ribbon Leads (20 cm)',
    category: 'Prototyping',
    parameter: 'Interconnects & Sensor Leads',
    pin: 'M-F Sensor Pins · M-M Breadboard Bus',
    priceInr: 129,
    imageUrl: '/src/assets/images/hardware_jumper_wires_1796484041940.jpg',
    amazonUrl: 'https://www.amazon.in/s?k=Jumper+Wires+Male+Female+Dupont+120pcs+Arduino',
    description: 'Color-coded flexible Dupont jumper cables to wire DHT22, BH1750, soil probes, relay, and ESP32/Arduino pins safely.',
  },
];

export interface BotanicalRanges {
  moisture: [number, number];
  temp: [number, number];
  humidity: [number, number];
  lux: [number, number];
  ph: [number, number];
  ec: [number, number];
}

export const CATEGORY_DEFAULT_RANGES: Record<Exclude<PlantCategory, 'All'>, BotanicalRanges> = {
  Vegetable: { moisture: [55, 75], temp: [18, 28], humidity: [50, 75], lux: [22000, 48000], ph: [6.0, 6.8], ec: [1.4, 2.3] },
  Herb: { moisture: [50, 72], temp: [18, 29], humidity: [45, 75], lux: [18000, 42000], ph: [6.0, 7.2], ec: [1.0, 1.8] },
  Flowering: { moisture: [45, 68], temp: [18, 30], humidity: [45, 72], lux: [25000, 55000], ph: [5.8, 7.0], ec: [1.1, 2.0] },
  'Indoor Foliage': { moisture: [40, 62], temp: [18, 29], humidity: [50, 80], lux: [4000, 16000], ph: [5.8, 7.0], ec: [0.8, 1.5] },
  Medicinal: { moisture: [40, 65], temp: [20, 34], humidity: [40, 72], lux: [20000, 48000], ph: [6.0, 7.5], ec: [0.9, 1.7] },
  Succulent: { moisture: [15, 35], temp: [18, 34], humidity: [25, 50], lux: [25000, 55000], ph: [6.0, 7.5], ec: [0.5, 1.1] },
};

interface BotanicalEntry extends Partial<BotanicalRanges> {
  names: string[];
  scientific: string;
  category: Exclude<PlantCategory, 'All'>;
  fact: string;
}

export interface ResolvedBotanicalEntry extends BotanicalRanges {
  names: string[];
  scientific: string;
  category: Exclude<PlantCategory, 'All'>;
  fact: string;
}

const BOTANICAL_DICTIONARY: BotanicalEntry[] = [
  { names: ['tomato', 'tamatar'], scientific: 'Solanum lycopersicum', category: 'Vegetable', fact: 'Tomatoes originated in the Andes and are botanically classified as berries.', moisture: [55, 75], temp: [20, 28], humidity: [50, 75], lux: [25000, 50000], ph: [6.0, 6.8], ec: [1.5, 2.5] },
  { names: ['rose', 'gulab'], scientific: 'Rosa indica', category: 'Flowering', fact: 'Rose petals contain natural vitamin C and aromatic oils that peak in morning sunlight.', moisture: [45, 65], temp: [16, 26], humidity: [45, 70], lux: [25000, 55000], ph: [6.0, 6.8], ec: [1.2, 2.0] },
  { names: ['money plant', 'pothos', 'devils ivy'], scientific: 'Epipremnum aureum', category: 'Indoor Foliage', fact: 'Money Plant absorbs indoor volatile organic compounds through leaf stomata.', moisture: [40, 60], temp: [18, 30], humidity: [50, 80], lux: [5000, 18000], ph: [6.0, 7.0], ec: [0.8, 1.5] },
  { names: ['tulsi', 'holy basil'], scientific: 'Ocimum tenuiflorum', category: 'Medicinal', fact: 'Holy Basil releases eugenol-rich essential oils that naturally deter common garden pests.', moisture: [50, 70], temp: [20, 32], humidity: [45, 75], lux: [20000, 45000], ph: [6.0, 7.5], ec: [1.0, 1.8] },
  { names: ['aloe vera', 'aloe', 'ghritkumari'], scientific: 'Aloe barbadensis miller', category: 'Succulent', fact: 'Aloe uses CAM photosynthesis, opening its stomata at night to minimize water loss.', moisture: [20, 40], temp: [18, 32], humidity: [30, 55], lux: [20000, 45000], ph: [6.0, 7.5], ec: [0.6, 1.2] },
  { names: ['sunflower', 'surajmukhi'], scientific: 'Helianthus annuus', category: 'Flowering', fact: 'Young sunflowers exhibit heliotropism, tracking the sun east to west via auxin hormones.', moisture: [45, 65], temp: [20, 30], humidity: [40, 65], lux: [35000, 65000], ph: [6.0, 7.2], ec: [1.2, 2.2] },
  { names: ['mint', 'pudina', 'spearmint'], scientific: 'Mentha spicata', category: 'Herb', fact: 'Mint spreads rapidly through underground horizontal stems called stolons.', moisture: [60, 82], temp: [16, 26], humidity: [55, 80], lux: [12000, 30000], ph: [6.0, 7.0], ec: [1.2, 2.0] },
  { names: ['spinach', 'palak'], scientific: 'Spinacia oleracea', category: 'Vegetable', fact: 'Spinach leaves pack chlorophyll-rich chloroplasts that thrive in cool bright mornings.', moisture: [55, 75], temp: [12, 22], humidity: [50, 75], lux: [15000, 35000], ph: [6.2, 7.2], ec: [1.4, 2.2] },
  { names: ['coriander', 'dhania', 'cilantro'], scientific: 'Coriandrum sativum', category: 'Herb', fact: 'Every part of coriander—roots, stems, leaves, and seeds—is edible and aromatic.', moisture: [50, 70], temp: [15, 25], humidity: [45, 70], lux: [18000, 38000], ph: [6.2, 7.0], ec: [1.1, 1.8] },
  { names: ['snake plant', 'sansevieria'], scientific: 'Dracaena trifasciata', category: 'Indoor Foliage', fact: 'Snake plants release oxygen at night via CAM respiration, making them suited for bedrooms.', moisture: [20, 40], temp: [18, 32], humidity: [30, 55], lux: [3000, 15000], ph: [5.5, 7.5], ec: [0.5, 1.1] },
  { names: ['ashwagandha'], scientific: 'Withania somnifera', category: 'Medicinal', fact: 'An arid-adapted Ayurvedic shrub whose roots thrive in well-drained alkaline sandy soil.', moisture: [25, 45], temp: [20, 36], humidity: [30, 55], lux: [30000, 60000], ph: [7.0, 8.2], ec: [0.8, 1.5] },
  { names: ['jade plant', 'jade'], scientific: 'Crassula ovata', category: 'Succulent', fact: 'Thick fleshy jade leaves store water in specialized parenchyma cells for weeks.', moisture: [18, 35], temp: [16, 28], humidity: [30, 50], lux: [18000, 40000], ph: [6.0, 7.0], ec: [0.5, 1.0] },
  { names: ['hibiscus', 'gudhal', 'shoe flower'], scientific: 'Hibiscus rosa-sinensis', category: 'Flowering', fact: 'Hibiscus blooms attract pollinators with vivid anthocyanin pigments and thrive in full sun.', moisture: [50, 70], temp: [20, 32], humidity: [50, 75], lux: [25000, 55000], ph: [6.0, 6.8], ec: [1.2, 2.0] },
  { names: ['mango', 'aam'], scientific: 'Mangifera indica', category: 'Flowering', fact: 'Mango trees develop deep taproots and require warm dry spells before flowering.', moisture: [40, 65], temp: [24, 35], humidity: [45, 70], lux: [35000, 65000], ph: [5.5, 7.2], ec: [1.0, 1.8] },
  { names: ['neem'], scientific: 'Azadirachta indica', category: 'Medicinal', fact: 'Neem leaves and seeds synthesize azadirachtin, a natural biodegradable insect repellent.', moisture: [30, 55], temp: [22, 38], humidity: [35, 65], lux: [35000, 65000], ph: [6.2, 7.8], ec: [0.8, 1.6] },
  { names: ['jasmine', 'mogra', 'chameli'], scientific: 'Jasminum sambac', category: 'Flowering', fact: 'Mogra flowers open after dusk, releasing fragrant volatile esters to attract night moths.', moisture: [45, 65], temp: [20, 32], humidity: [50, 75], lux: [25000, 50000], ph: [6.0, 7.0], ec: [1.1, 1.9] },
  { names: ['marigold', 'genda'], scientific: 'Tagetes erecta', category: 'Flowering', fact: 'Marigold roots secrete alpha-terthienyl compounds that suppress soil nematodes naturally.', moisture: [45, 65], temp: [18, 30], humidity: [40, 70], lux: [30000, 60000], ph: [6.0, 7.2], ec: [1.0, 1.8] },
  { names: ['lotus', 'kamal'], scientific: 'Nelumbo nucifera', category: 'Flowering', fact: 'Lotus leaves have microscopic wax papillae creating a self-cleaning superhydrophobic surface.', moisture: [80, 98], temp: [22, 34], humidity: [60, 85], lux: [30000, 60000], ph: [6.0, 7.5], ec: [0.8, 1.4] },
  { names: ['curry leaves', 'curry leaf', 'kadi patta'], scientific: 'Murraya koenigii', category: 'Herb', fact: 'Curry leaf foliage contains carbazole alkaloids and thrives in warm, well-drained soil.', moisture: [45, 65], temp: [20, 34], humidity: [45, 70], lux: [25000, 50000], ph: [6.0, 7.0], ec: [1.0, 1.8] },
  { names: ['chilli', 'chili', 'mirchi', 'pepper'], scientific: 'Capsicum annuum', category: 'Vegetable', fact: 'Capsaicin concentrated in chilli placental tissue deters mammals while birds disperse seeds.', moisture: [50, 70], temp: [20, 32], humidity: [45, 70], lux: [25000, 55000], ph: [6.0, 6.8], ec: [1.4, 2.2] },
  { names: ['brinjal', 'eggplant', 'baingan', 'aubergine'], scientific: 'Solanum melongena', category: 'Vegetable', fact: 'Brinjal belongs to the nightshade family and sets fruit best during warm sunny days.', moisture: [55, 75], temp: [22, 32], humidity: [50, 75], lux: [25000, 55000], ph: [5.8, 6.8], ec: [1.5, 2.4] },
  { names: ['okra', 'bhindi', 'lady finger'], scientific: 'Abelmoschus esculentus', category: 'Vegetable', fact: 'Okra pods grow rapidly after pollination and reach harvest size within 5–7 days.', moisture: [50, 70], temp: [24, 35], humidity: [45, 75], lux: [30000, 60000], ph: [6.0, 7.0], ec: [1.2, 2.2] },
  { names: ['potato', 'aloo'], scientific: 'Solanum tuberosum', category: 'Vegetable', fact: 'Potatoes are modified underground stems called tubers that store starch.', moisture: [55, 75], temp: [15, 24], humidity: [50, 75], lux: [20000, 45000], ph: [5.5, 6.5], ec: [1.5, 2.5] },
  { names: ['onion', 'pyaz'], scientific: 'Allium cepa', category: 'Vegetable', fact: 'Onion bulbs form in response to day length and store water and fructans in layered leaves.', moisture: [45, 65], temp: [15, 26], humidity: [40, 65], lux: [25000, 55000], ph: [6.0, 7.0], ec: [1.2, 2.0] },
  { names: ['garlic', 'lahsun'], scientific: 'Allium sativum', category: 'Herb', fact: 'Crushing garlic activates alliinase enzymes to produce antimicrobial allicin compounds.', moisture: [45, 65], temp: [14, 25], humidity: [40, 65], lux: [22000, 50000], ph: [6.0, 7.0], ec: [1.1, 1.9] },
  { names: ['ginger', 'adrak'], scientific: 'Zingiber officinale', category: 'Medicinal', fact: 'Ginger grows from horizontal underground rhizomes and prefers dappled shade with rich humus.', moisture: [60, 80], temp: [22, 32], humidity: [65, 85], lux: [10000, 26000], ph: [5.5, 6.5], ec: [1.2, 2.0] },
  { names: ['turmeric', 'haldi'], scientific: 'Curcuma longa', category: 'Medicinal', fact: 'Turmeric rhizomes accumulate bright yellow curcuminoids in warm, humid monsoon climates.', moisture: [60, 80], temp: [22, 34], humidity: [65, 85], lux: [12000, 30000], ph: [5.5, 7.0], ec: [1.2, 2.0] },
  { names: ['lemon', 'nimbu'], scientific: 'Citrus limon', category: 'Flowering', fact: 'Citrus trees absorb micronutrients efficiently when soil pH remains slightly acidic (6.0–6.8).', moisture: [45, 65], temp: [18, 32], humidity: [45, 70], lux: [30000, 60000], ph: [5.8, 6.8], ec: [1.2, 2.0] },
  { names: ['guava', 'amrood'], scientific: 'Psidium guajava', category: 'Flowering', fact: 'Guava fruit contains up to four times more vitamin C than citrus oranges.', moisture: [45, 68], temp: [20, 34], humidity: [45, 75], lux: [30000, 60000], ph: [5.5, 7.2], ec: [1.0, 1.8] },
  { names: ['papaya', 'papita'], scientific: 'Carica papaya', category: 'Flowering', fact: 'Papaya produces papain protease enzymes inside its milky latex to defend leaves.', moisture: [55, 72], temp: [22, 34], humidity: [55, 80], lux: [32000, 62000], ph: [6.0, 7.0], ec: [1.4, 2.2] },
  { names: ['banana', 'kela'], scientific: 'Musa acuminata', category: 'Flowering', fact: 'Banana trunks are actually tightly packed leaf sheaths called pseudostems, not true wood.', moisture: [65, 85], temp: [24, 34], humidity: [60, 85], lux: [30000, 60000], ph: [5.8, 7.0], ec: [1.6, 2.6] },
  { names: ['coconut', 'nariyal'], scientific: 'Cocos nucifera', category: 'Flowering', fact: 'Coconut palms tolerate mild coastal salinity and transport water through fibrous vascular bundles.', moisture: [55, 78], temp: [24, 36], humidity: [65, 90], lux: [35000, 65000], ph: [5.5, 7.5], ec: [1.4, 2.8] },
  { names: ['wheat', 'gehu'], scientific: 'Triticum aestivum', category: 'Vegetable', fact: 'Wheat is a C3 cereal grass cultivated as a Rabi winter crop across northern India.', moisture: [45, 65], temp: [12, 24], humidity: [40, 65], lux: [28000, 58000], ph: [6.0, 7.5], ec: [1.2, 2.0] },
  { names: ['rice', 'paddy', 'dhan'], scientific: 'Oryza sativa', category: 'Vegetable', fact: 'Paddy stems form hollow aerenchyma air channels to supply oxygen to submerged roots.', moisture: [75, 95], temp: [22, 34], humidity: [65, 88], lux: [30000, 60000], ph: [5.5, 6.8], ec: [1.2, 2.2] },
  { names: ['maize', 'corn', 'makka'], scientific: 'Zea mays', category: 'Vegetable', fact: 'Maize uses efficient C4 photosynthesis to conserve water under intense sunlight.', moisture: [50, 72], temp: [20, 32], humidity: [45, 70], lux: [35000, 65000], ph: [5.8, 7.0], ec: [1.5, 2.4] },
  { names: ['mustard', 'sarson'], scientific: 'Brassica juncea', category: 'Vegetable', fact: 'Indian mustard contains glucosinolates and acts as a quick-growing winter oilseed crop.', moisture: [45, 65], temp: [12, 25], humidity: [40, 65], lux: [25000, 50000], ph: [6.0, 7.5], ec: [1.1, 1.9] },
  { names: ['fenugreek', 'methi'], scientific: 'Trigonella foenum-graecum', category: 'Herb', fact: 'Fenugreek forms root nodules with Rhizobium bacteria that fix atmospheric nitrogen into soil.', moisture: [48, 68], temp: [15, 28], humidity: [45, 70], lux: [18000, 40000], ph: [6.0, 7.2], ec: [1.0, 1.7] },
  { names: ['basil', 'sweet basil'], scientific: 'Ocimum basilicum', category: 'Herb', fact: 'Pinching basil flower buds redirects energy into lush, aromatic leaf growth.', moisture: [55, 75], temp: [20, 30], humidity: [50, 75], lux: [22000, 45000], ph: [6.0, 7.0], ec: [1.2, 2.0] },
  { names: ['lavender'], scientific: 'Lavandula angustifolia', category: 'Herb', fact: 'Lavender thrives in gritty, well-drained soil and stores aromatic linalool oil in trichomes.', moisture: [25, 45], temp: [15, 28], humidity: [30, 50], lux: [30000, 60000], ph: [6.5, 7.8], ec: [0.7, 1.3] },
  { names: ['rosemary'], scientific: 'Salvia rosmarinus', category: 'Herb', fact: 'Needle-like rosemary leaves curl slightly to reduce evaporation in hot Mediterranean sun.', moisture: [28, 48], temp: [16, 28], humidity: [35, 55], lux: [28000, 55000], ph: [6.0, 7.5], ec: [0.8, 1.4] },
  { names: ['cactus'], scientific: 'Cactaceae', category: 'Succulent', fact: 'Cactus spines are modified leaves that reduce transpiration and shade the photosynthetic stem.', moisture: [10, 25], temp: [18, 36], humidity: [20, 45], lux: [30000, 65000], ph: [6.0, 7.5], ec: [0.4, 1.0] },
  { names: ['bamboo', 'lucky bamboo'], scientific: 'Bambusa vulgaris', category: 'Indoor Foliage', fact: 'Bamboo species are fast-growing woody grasses reinforced by silica in their cell walls.', moisture: [60, 82], temp: [18, 30], humidity: [55, 80], lux: [6000, 20000], ph: [5.5, 6.8], ec: [0.8, 1.4] },
  { names: ['fern', 'boston fern'], scientific: 'Nephrolepis exaltata', category: 'Indoor Foliage', fact: 'Ferns reproduce via microscopic spores under fronds and thrive in high ambient humidity.', moisture: [60, 80], temp: [16, 26], humidity: [60, 85], lux: [4000, 14000], ph: [5.5, 6.5], ec: [0.7, 1.3] },
  { names: ['peace lily'], scientific: 'Spathiphyllum wallisii', category: 'Indoor Foliage', fact: 'Peace Lily leaves visibly droop when turgor pressure falls, signaling watering time clearly.', moisture: [55, 75], temp: [18, 28], humidity: [55, 80], lux: [3000, 12000], ph: [5.8, 6.8], ec: [0.8, 1.4] },
  { names: ['spider plant'], scientific: 'Chlorophytum comosum', category: 'Indoor Foliage', fact: 'Spider plants produce miniature clonal plantlets along arching stolons.', moisture: [45, 65], temp: [16, 28], humidity: [45, 70], lux: [6000, 18000], ph: [6.0, 7.0], ec: [0.8, 1.5] },
  { names: ['areca palm'], scientific: 'Dypsis lutescens', category: 'Indoor Foliage', fact: 'Areca palms steadily transpire moisture, functioning as natural indoor bio-humidifiers.', moisture: [50, 70], temp: [18, 30], humidity: [55, 80], lux: [8000, 22000], ph: [6.0, 6.8], ec: [0.9, 1.6] },
  { names: ['rubber plant'], scientific: 'Ficus elastica', category: 'Indoor Foliage', fact: 'Thick waxy Ficus leaves reflect excess heat while storing moisture.', moisture: [40, 60], temp: [18, 30], humidity: [45, 70], lux: [8000, 22000], ph: [6.0, 7.0], ec: [0.9, 1.6] },
  { names: ['bougainvillea'], scientific: 'Bougainvillea glabra', category: 'Flowering', fact: 'Bright pink or purple petals on bougainvillea are modified leaves called bracts.', moisture: [30, 50], temp: [20, 36], humidity: [35, 65], lux: [35000, 65000], ph: [5.8, 7.0], ec: [0.9, 1.6] },
  { names: ['chrysanthemum'], scientific: 'Chrysanthemum morifolium', category: 'Flowering', fact: 'Chrysanthemums are short-day plants whose flowering is triggered by longer autumn nights.', moisture: [50, 70], temp: [15, 25], humidity: [50, 75], lux: [22000, 48000], ph: [6.0, 6.8], ec: [1.3, 2.1] },
  { names: ['dahlia'], scientific: 'Dahlia pinnata', category: 'Flowering', fact: 'Dahlias store carbohydrates over winter inside fleshy tuberous roots.', moisture: [50, 70], temp: [16, 26], humidity: [45, 70], lux: [28000, 55000], ph: [6.2, 7.0], ec: [1.2, 2.0] },
  { names: ['pea', 'matar', 'green pea'], scientific: 'Pisum sativum', category: 'Vegetable', fact: 'Peas are legumes that enrich garden soil by hosting nitrogen-fixing root bacteria.', moisture: [50, 70], temp: [12, 22], humidity: [45, 70], lux: [20000, 45000], ph: [6.0, 7.2], ec: [1.1, 1.8] },
  { names: ['cucumber', 'kheera'], scientific: 'Cucumis sativus', category: 'Vegetable', fact: 'Cucumbers are over 95% water and require steady soil moisture during fruiting.', moisture: [60, 80], temp: [20, 30], humidity: [55, 80], lux: [25000, 50000], ph: [6.0, 6.8], ec: [1.5, 2.4] },
  { names: ['pumpkin', 'kaddu'], scientific: 'Cucurbita moschata', category: 'Vegetable', fact: 'Pumpkin vines use spiraling tendrils to anchor broad photosynthetic leaves.', moisture: [55, 75], temp: [20, 32], humidity: [50, 75], lux: [30000, 58000], ph: [6.0, 6.8], ec: [1.4, 2.2] },
  { names: ['watermelon', 'tarbooj'], scientific: 'Citrullus lanatus', category: 'Vegetable', fact: 'Watermelon roots reach deep into sandy soil to fuel rapid summer fruit expansion.', moisture: [45, 65], temp: [24, 35], humidity: [40, 65], lux: [35000, 65000], ph: [6.0, 6.8], ec: [1.4, 2.2] },
  { names: ['strawberry'], scientific: 'Fragaria × ananassa', category: 'Flowering', fact: 'Strawberries carry their true achenes (seeds) on the outer surface of the red receptacle.', moisture: [55, 75], temp: [14, 24], humidity: [55, 75], lux: [22000, 48000], ph: [5.5, 6.5], ec: [1.2, 2.0] },
  { names: ['apple', 'seb'], scientific: 'Malus domestica', category: 'Flowering', fact: 'Apple buds require a winter chilling period below 7°C to break dormancy evenly.', moisture: [50, 70], temp: [12, 24], humidity: [45, 70], lux: [28000, 55000], ph: [6.0, 6.8], ec: [1.1, 1.8] },
  { names: ['pomegranate', 'anar'], scientific: 'Punica granatum', category: 'Flowering', fact: 'Pomegranates are drought-resilient shrubs that develop sweeter arils in sunny dry weather.', moisture: [35, 55], temp: [20, 35], humidity: [35, 60], lux: [32000, 62000], ph: [6.0, 7.5], ec: [1.0, 1.8] },
  { names: ['monstera'], scientific: 'Monstera deliciosa', category: 'Indoor Foliage', fact: 'Monstera leaf fenestrations allow tropical sunlight and rain to pass to lower foliage.', moisture: [45, 65], temp: [18, 29], humidity: [60, 82], lux: [6000, 18000], ph: [5.5, 6.8], ec: [0.9, 1.6] },
  { names: ['banyan', 'bargad'], scientific: 'Ficus benghalensis', category: 'Medicinal', fact: 'India’s national tree drops aerial prop roots that thicken into supportive secondary trunks.', moisture: [45, 68], temp: [22, 36], humidity: [50, 80], lux: [30000, 60000], ph: [6.0, 7.5], ec: [0.9, 1.6] },
  { names: ['peepal'], scientific: 'Ficus religiosa', category: 'Medicinal', fact: 'Peepal trees sustain high nocturnal stomatal conductance in warm tropical climates.', moisture: [45, 68], temp: [22, 36], humidity: [45, 75], lux: [30000, 60000], ph: [6.0, 7.5], ec: [0.9, 1.6] },
  { names: ['brahmi'], scientific: 'Bacopa monnieri', category: 'Medicinal', fact: 'Brahmi creeps across moist soil beds and produces triterpenoid saponins.', moisture: [70, 90], temp: [20, 32], humidity: [65, 85], lux: [15000, 35000], ph: [6.0, 7.2], ec: [0.8, 1.5] },
  { names: ['giloy'], scientific: 'Tinospora cordifolia', category: 'Medicinal', fact: 'Giloy climbs support trees via heart-shaped leaves and drought-tolerant aerial stems.', moisture: [40, 65], temp: [20, 35], humidity: [45, 75], lux: [20000, 48000], ph: [6.0, 7.5], ec: [0.9, 1.6] },
  { names: ['orchid'], scientific: 'Phalaenopsis', category: 'Flowering', fact: 'Epiphytic orchids absorb rainwater and air humidity through spongy velamen-coated roots.', moisture: [45, 65], temp: [18, 28], humidity: [60, 82], lux: [8000, 18000], ph: [5.5, 6.5], ec: [0.6, 1.2] },
  { names: ['tea', 'chai'], scientific: 'Camellia sinensis', category: 'Herb', fact: 'Tea bushes flourish in acidic hill soils (pH 4.5–5.5) with misty morning sunlight.', moisture: [60, 80], temp: [16, 26], humidity: [65, 88], lux: [18000, 38000], ph: [4.5, 5.5], ec: [0.8, 1.5] },
  { names: ['coffee'], scientific: 'Coffea arabica', category: 'Flowering', fact: 'Arabica coffee shrubs prefer shaded highland canopies and moderate moisture.', moisture: [55, 75], temp: [16, 24], humidity: [60, 85], lux: [12000, 28000], ph: [5.5, 6.5], ec: [1.0, 1.7] },
  { names: ['dragon fruit'], scientific: 'Selenicereus undatus', category: 'Succulent', fact: 'Dragon fruit is a climbing nocturnal cactus whose flowers bloom only for a single night.', moisture: [30, 50], temp: [20, 34], humidity: [45, 70], lux: [30000, 60000], ph: [5.8, 6.8], ec: [0.9, 1.6] },
  { names: ['saffron', 'kesar'], scientific: 'Crocus sativus', category: 'Medicinal', fact: 'Saffron threads are dried red stigmas harvested by hand from autumn crocus flowers.', moisture: [30, 50], temp: [10, 22], humidity: [35, 60], lux: [25000, 50000], ph: [6.5, 7.8], ec: [0.8, 1.4] },
];

export function lookupBotanicalByName(rawName: string): ResolvedBotanicalEntry | null {
  const normalized = rawName.trim().toLowerCase().replace(/\s+/g, ' ');
  if (normalized.length < 2) return null;

  const resolve = (entry: BotanicalEntry): ResolvedBotanicalEntry => {
    const defaults = CATEGORY_DEFAULT_RANGES[entry.category];
    return {
      names: entry.names,
      scientific: entry.scientific,
      category: entry.category,
      fact: entry.fact,
      moisture: entry.moisture ?? defaults.moisture,
      temp: entry.temp ?? defaults.temp,
      humidity: entry.humidity ?? defaults.humidity,
      lux: entry.lux ?? defaults.lux,
      ph: entry.ph ?? defaults.ph,
      ec: entry.ec ?? defaults.ec,
    };
  };

  // 1. Exact alias match
  const exact = BOTANICAL_DICTIONARY.find((entry) =>
    entry.names.some((alias) => alias === normalized)
  );
  if (exact) return resolve(exact);

  // 2. Prefix or substring match for >= 3 chars
  if (normalized.length >= 3) {
    const partial = BOTANICAL_DICTIONARY.find((entry) =>
      entry.names.some((alias) => alias.startsWith(normalized) || normalized.includes(alias))
    );
    if (partial) return resolve(partial);
  }

  return null;
}

export function shuffleTeamMembers(
  members: string[] = STUDENT_TEAM,
  previousOrder?: string[]
): string[] {
  const randomInt = (maxExclusive: number): number => {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] % maxExclusive;
    }
    return Math.floor(Math.random() * maxExclusive);
  };

  const prevKey = previousOrder?.join('|');
  const defaultKey = members.join('|');

  for (let attempt = 0; attempt < 12; attempt++) {
    const copy = [...members];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    const nextKey = copy.join('|');
    if (nextKey !== prevKey && nextKey !== defaultKey) {
      return copy;
    }
  }

  // Fallback rotation if random attempts collided
  const base = previousOrder && previousOrder.length === members.length ? [...previousOrder] : [...members];
  return [...base.slice(1), base[0]];
}

export function formatTime(date = new Date()): string {
  return date.toLocaleTimeString('en-GB', { hour12: false });
}
