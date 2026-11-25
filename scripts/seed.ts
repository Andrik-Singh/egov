import "dotenv/config";
import { eq, inArray } from "drizzle-orm";
import { auth } from "../src/lib/auth";
import { db } from "../src/lib/db";
import { user } from "../src/lib/db/schema/auth-schema";
import {
  agriOffices,
  appRole,
  channelEnum,
  cropDiseasePhotos,
  cropDiseases,
  cropPhotos,
  crops,
  diseasePhotos,
  diseaseReports,
  diseases,
  districts,
  farmers,
  labResults,
  languageEnum,
  municipalities,
  muniTypeEnum,
  officeLevelEnum,
  queries,
  queryMessages,
  reportPhotos,
  reportStatusEnum,
  sampleStatusEnum,
  sampleStatusHistory,
  samples,
  severityEnum,
  staffProfiles,
  testTypeEnum,
  userRoles,
} from "../src/lib/db/schema/business-schema";

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
type Role = (typeof appRole.enumValues)[number];
type Lang = (typeof languageEnum.enumValues)[number];
type MuniType = (typeof muniTypeEnum.enumValues)[number];
type OfficeLevel = (typeof officeLevelEnum.enumValues)[number];
type Severity = (typeof severityEnum.enumValues)[number];
type Channel = (typeof channelEnum.enumValues)[number];
type ReportStatus = (typeof reportStatusEnum.enumValues)[number];
type TestType = (typeof testTypeEnum.enumValues)[number];
type SampleStatus = (typeof sampleStatusEnum.enumValues)[number];

const DEFAULT_PASSWORD = process.env.SEED_USER_PASSWORD || "ChangeMe123!";

/** Placeholder photo URLs. They only load if you upload matching files to ImageKit. */
const IMAGE_BASE = (
  process.env.IMAGEKIT_URL_ENDPOINT || "https://ik.imagekit.io/your_id"
).replace(/\/$/, "");

const toE164 = (local: string) => `+977${local}`;

const at = (daysAgo: number, hour = 9) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 0, 0, 0);
  return d;
};
const plusHours = (d: Date, h: number) => new Date(d.getTime() + h * 3_600_000);
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** Fake but stable photo size in bytes (150 KB to 600 KB). */
const photoBytes = (seed: number) => (150 + (seed % 450)) * 1024;

function seedPhoto(folder: string, name: string, n: number, sizeSeed: number) {
  return {
    url: `${IMAGE_BASE}/seed/${folder}/${name}-${n}.jpg`,
    fileId: `seed-${folder}-${name}-${n}`,
    fileSize: photoBytes(sizeSeed),
  };
}

function must<T>(map: Map<string, T>, key: string, label: string): T {
  const v = map.get(key);
  if (v === undefined)
    throw new Error(`Seed reference missing: ${label} "${key}"`);
  return v;
}

async function ensureUser(u: {
  name: string;
  email: string;
  password: string;
}) {
  const email = u.email.toLowerCase();
  const existing = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);
  if (existing[0]) return existing[0].id;
  const res = await auth.api.signUpEmail({
    body: { name: u.name, email, password: u.password },
  });
  return res.user.id;
}

/* ------------------------------------------------------------------ */
/* static data                                                         */
/* ------------------------------------------------------------------ */
const DISTRICTS: [string, string, string][] = [
  ["Kathmandu", "काठमाडौं", "Bagmati"],
  ["Lalitpur", "ललितपुर", "Bagmati"],
  ["Bhaktapur", "भक्तपुर", "Bagmati"],
  ["Kavrepalanchok", "काभ्रेपलान्चोक", "Bagmati"],
  ["Sindhupalchok", "सिन्धुपाल्चोक", "Bagmati"],
  ["Dolakha", "दोलखा", "Bagmati"],
  ["Ramechhap", "रामेछाप", "Bagmati"],
  ["Sindhuli", "सिन्धुली", "Bagmati"],
  ["Makwanpur", "मकवानपुर", "Bagmati"],
  ["Chitwan", "चितवन", "Bagmati"],
  ["Kaski", "कास्की", "Gandaki"],
  ["Lamjung", "लमजुङ", "Gandaki"],
  ["Jhapa", "झापा", "Koshi"],
  ["Morang", "मोरङ", "Koshi"],
  ["Sunsari", "सुनसरी", "Koshi"],
  ["Parsa", "पर्सा", "Madhesh"],
  ["Bara", "बारा", "Madhesh"],
  ["Rupandehi", "रुपन्देही", "Lumbini"],
  ["Dang", "दाङ", "Lumbini"],
  ["Surkhet", "सुर्खेत", "Karnali"],
  ["Kailali", "कैलाली", "Sudurpashchim"],
];

const MUNICIPALITIES: [string, string, string, MuniType][] = [
  [
    "Kathmandu",
    "Kathmandu Metropolitan City",
    "काठमाडौं महानगरपालिका",
    "metropolitan",
  ],
  ["Kathmandu", "Kirtipur Municipality", "कीर्तिपुर नगरपालिका", "municipality"],
  [
    "Kathmandu",
    "Budhanilkantha Municipality",
    "बुढानीलकण्ठ नगरपालिका",
    "municipality",
  ],
  [
    "Lalitpur",
    "Lalitpur Metropolitan City",
    "ललितपुर महानगरपालिका",
    "metropolitan",
  ],
  ["Lalitpur", "Godawari Municipality", "गोदावरी नगरपालिका", "municipality"],
  [
    "Lalitpur",
    "Konjyosom Rural Municipality",
    "कोन्ज्योसोम गाउँपालिका",
    "rural_municipality",
  ],
  ["Bhaktapur", "Bhaktapur Municipality", "भक्तपुर नगरपालिका", "municipality"],
  [
    "Bhaktapur",
    "Madhyapur Thimi Municipality",
    "मध्यपुर थिमी नगरपालिका",
    "municipality",
  ],
  [
    "Kavrepalanchok",
    "Dhulikhel Municipality",
    "धुलिखेल नगरपालिका",
    "municipality",
  ],
  ["Kavrepalanchok", "Banepa Municipality", "बनेपा नगरपालिका", "municipality"],
  ["Kavrepalanchok", "Panauti Municipality", "पनौती नगरपालिका", "municipality"],
  [
    "Kavrepalanchok",
    "Bethanchowk Rural Municipality",
    "बेथानचोक गाउँपालिका",
    "rural_municipality",
  ],
  [
    "Sindhupalchok",
    "Barhabise Municipality",
    "बारहबिसे नगरपालिका",
    "municipality",
  ],
  ["Sindhupalchok", "Melamchi Municipality", "मेलम्ची नगरपालिका", "municipality"],
  ["Dolakha", "Bhimeshwar Municipality", "भीमेश्वर नगरपालिका", "municipality"],
  ["Dolakha", "Jiri Municipality", "जिरी नगरपालिका", "municipality"],
  [
    "Makwanpur",
    "Hetauda Sub-Metropolitan City",
    "हेटौँडा उपमहानगरपालिका",
    "sub_metropolitan",
  ],
  [
    "Chitwan",
    "Bharatpur Metropolitan City",
    "भरतपुर महानगरपालिका",
    "metropolitan",
  ],
  ["Chitwan", "Ratnanagar Municipality", "रत्ननगर नगरपालिका", "municipality"],
  ["Kaski", "Pokhara Metropolitan City", "पोखरा महानगरपालिका", "metropolitan"],
  [
    "Kaski",
    "Annapurna Rural Municipality",
    "अन्नपूर्ण गाउँपालिका",
    "rural_municipality",
  ],
  ["Jhapa", "Birtamod Municipality", "बिर्तामोड नगरपालिका", "municipality"],
  ["Jhapa", "Damak Municipality", "दमक नगरपालिका", "municipality"],
  [
    "Morang",
    "Biratnagar Metropolitan City",
    "विराटनगर महानगरपालिका",
    "metropolitan",
  ],
  ["Morang", "Urlabari Municipality", "उर्लाबारी नगरपालिका", "municipality"],
  [
    "Rupandehi",
    "Butwal Sub-Metropolitan City",
    "बुटवल उपमहानगरपालिका",
    "sub_metropolitan",
  ],
  [
    "Surkhet",
    "Birendranagar Municipality",
    "वीरेन्द्रनगर नगरपालिका",
    "municipality",
  ],
  [
    "Kailali",
    "Dhangadhi Sub-Metropolitan City",
    "धनगढी उपमहानगरपालिका",
    "sub_metropolitan",
  ],
];

const OFFICES: {
  name: string;
  level: OfficeLevel;
  district: string;
  muni?: string;
  phone?: string;
  whatsappNo?: string;
  email?: string;
  address?: string;
  isActive?: boolean;
}[] = [
  {
    name: "National Plant Pathology Research Centre (NPPRC)",
    level: "npprc",
    district: "Lalitpur",
    muni: "Godawari Municipality",
    phone: "01-5201234",
    whatsappNo: "9801000001",
    email: "info@npprc.gov.np",
    address: "Khumaltar, Lalitpur",
  },
  {
    name: "Agriculture Knowledge Centre, Kathmandu",
    level: "district",
    district: "Kathmandu",
    muni: "Kathmandu Metropolitan City",
    phone: "01-4410001",
    whatsappNo: "9801000002",
    email: "akc.kathmandu@moald.gov.np",
    address: "Babarmahal, Kathmandu",
  },
  {
    name: "Agriculture Knowledge Centre, Chitwan",
    level: "district",
    district: "Chitwan",
    muni: "Bharatpur Metropolitan City",
    phone: "056-520011",
    whatsappNo: "9801000003",
    email: "akc.chitwan@moald.gov.np",
    address: "Bharatpur-10, Chitwan",
  },
  {
    name: "Agriculture Knowledge Centre, Kaski",
    level: "district",
    district: "Kaski",
    muni: "Pokhara Metropolitan City",
    phone: "061-465001",
    whatsappNo: "9801000004",
    email: "akc.kaski@moald.gov.np",
    address: "Lekhnath Road, Pokhara",
  },
  {
    name: "Agriculture Knowledge Centre, Morang",
    level: "district",
    district: "Morang",
    muni: "Biratnagar Metropolitan City",
    phone: "021-470022",
    email: "akc.morang@moald.gov.np",
    address: "Biratnagar-4, Morang",
  },
  {
    name: "Agriculture Knowledge Centre, Kavrepalanchok",
    level: "district",
    district: "Kavrepalanchok",
    muni: "Banepa Municipality",
    phone: "011-661100",
    email: "akc.kavre@moald.gov.np",
    address: "Banepa-5, Kavre",
  },
  {
    name: "Dhulikhel Municipality Agriculture Section",
    level: "municipal",
    district: "Kavrepalanchok",
    muni: "Dhulikhel Municipality",
    phone: "011-490123",
    whatsappNo: "9801000005",
    address: "Dhulikhel Municipal Office",
  },
  {
    name: "Bharatpur Agriculture Section",
    level: "municipal",
    district: "Chitwan",
    muni: "Bharatpur Metropolitan City",
    phone: "056-525500",
    address: "Bharatpur Metropolitan Office",
  },
  {
    name: "Panauti Agriculture Service Centre",
    level: "sub_office",
    district: "Kavrepalanchok",
    muni: "Panauti Municipality",
    phone: "011-440077",
    address: "Panauti-3, Kavre",
  },
  {
    name: "Damak Agriculture Service Centre",
    level: "sub_office",
    district: "Jhapa",
    muni: "Damak Municipality",
    phone: "023-575012",
    address: "Damak-1, Jhapa",
  },
  {
    name: "Central Plant Quarantine Office",
    level: "other",
    district: "Kathmandu",
    phone: "01-4260123",
    email: "quarantine@npprc.gov.np",
    address: "Tripureshwor, Kathmandu",
  },
  {
    name: "Old Regional Plant Clinic (Closed)",
    level: "other",
    district: "Dang",
    phone: "082-560000",
    address: "Ghorahi, Dang",
    isActive: false,
  },
];

const CROPS: [string, string, boolean?][] = [
  ["Tomato", "गोलभेडा"],
  ["Potato", "आलु"],
  ["Rice", "धान"],
  ["Maize", "मकै"],
  ["Wheat", "गहुँ"],
  ["Cauliflower", "काउली"],
  ["Cabbage", "बन्दा"],
  ["Bitter Gourd", "करेला"],
  ["Cucumber", "काँक्रो"],
  ["Chili", "खुर्सानी"],
  ["Brinjal", "भण्टा"],
  ["Onion", "प्याज"],
  ["Garlic", "लसुन"],
  ["Radish", "मूला"],
  ["Carrot", "गाजर"],
  ["Pea", "केराउ"],
  ["Ginger", "अदुवा"],
  ["Mandarin Orange", "सुन्तला"],
  ["Large Cardamom", "अलैँची"],
  ["Apple", "स्याउ"],
  ["Soybean", "भटमास"],
  ["Finger Millet", "कोदो"],
  ["Jute", "पटुवा", false],
];

const DISEASES: {
  nameEn: string;
  nameNe: string;
  pathogenName?: string;
  pathogenType:
    | "fungus"
    | "bacterium"
    | "virus"
    | "nematode"
    | "other"
    | "unknown";
  description?: string;
}[] = [
  {
    nameEn: "Late Blight",
    nameNe: "पछिल्लो झुल्सा",
    pathogenName: "Phytophthora infestans",
    pathogenType: "other",
    description:
      "Oomycete disease favoured by cool, humid weather. Causes water-soaked lesions on leaves and tubers or fruits, with white sporulation on the underside of leaves.",
  },
  {
    nameEn: "Early Blight",
    nameNe: "अगौटे झुल्सा",
    pathogenName: "Alternaria solani",
    pathogenType: "fungus",
    description:
      "Concentric ring ('target board') spots on older leaves, often progressing upward. Common under warm, alternately wet and dry conditions.",
  },
  {
    nameEn: "Bacterial Wilt",
    nameNe: "ब्याक्टेरियल विल्ट",
    pathogenName: "Ralstonia solanacearum",
    pathogenType: "bacterium",
    description:
      "Soil-borne bacterium causing sudden wilting of otherwise green plants; cut stems ooze bacterial streaming in water.",
  },
  {
    nameEn: "Tomato Mosaic Virus",
    nameNe: "टमेटो मोझेक भाइरस",
    pathogenName: "Tomato mosaic virus",
    pathogenType: "virus",
    description:
      "Mottled light and dark green leaves, leaf distortion and reduced fruit set. Spread mechanically through hands, tools and seed.",
  },
  {
    nameEn: "Potato Virus Y",
    nameNe: "आलु भाइरस वाई",
    pathogenName: "Potato virus Y",
    pathogenType: "virus",
    description:
      "Aphid-transmitted virus causing mosaic, leaf drop streak and yield loss; seed tuber health is critical.",
  },
  {
    nameEn: "Root Knot Nematode",
    nameNe: "जरा गाँठे जुका",
    pathogenName: "Meloidogyne spp.",
    pathogenType: "nematode",
    description:
      "Microscopic worms that cause galls on roots, stunting and yellowing, especially in light soils under vegetable cropping.",
  },
  {
    nameEn: "Rice Blast",
    nameNe: "धानको ब्लास्ट",
    pathogenName: "Magnaporthe oryzae",
    pathogenType: "fungus",
    description:
      "Diamond-shaped leaf spots with grey centres; neck blast causes panicle breakage and heavy grain loss.",
  },
  {
    nameEn: "Bacterial Leaf Blight",
    nameNe: "ब्याक्टेरियल पात डढुवा",
    pathogenName: "Xanthomonas oryzae pv. oryzae",
    pathogenType: "bacterium",
    description:
      "Yellow-to-white lesions beginning at leaf tips and margins; seedlings may wilt (kresek phase).",
  },
  {
    nameEn: "Gray Leaf Spot of Maize",
    nameNe: "मकैको खैरो पात थोप्ले रोग",
    pathogenName: "Cercospora zeae-maydis",
    pathogenType: "fungus",
    description:
      "Rectangular tan to grey lesions running parallel to leaf veins, most severe in humid, mid-hill environments.",
  },
  {
    nameEn: "Wheat Yellow Rust",
    nameNe: "गहुँको पहेंलो रतुवा",
    pathogenName: "Puccinia striiformis",
    pathogenType: "fungus",
    description:
      "Stripes of yellow powdery pustules on leaves; thrives in cool weather with dew.",
  },
  {
    nameEn: "Black Rot of Crucifers",
    nameNe: "कालो कुहिने रोग",
    pathogenName: "Xanthomonas campestris pv. campestris",
    pathogenType: "bacterium",
    description:
      "V-shaped yellow lesions from leaf margins with blackened veins; seed-borne and spread by rain splash.",
  },
  {
    nameEn: "Clubroot",
    nameNe: "क्लबरुट",
    pathogenName: "Plasmodiophora brassicae",
    pathogenType: "other",
    description:
      "Swollen, club-shaped roots on brassicas causing stunting and midday wilting; resting spores persist in soil for years.",
  },
  {
    nameEn: "Downy Mildew of Cucurbits",
    nameNe: "फर्सी वर्गको मृदुरोमिल आसिता",
    pathogenName: "Pseudoperonospora cubensis",
    pathogenType: "other",
    description:
      "Angular yellow patches bounded by veins with greyish-purple growth underneath in humid weather.",
  },
  {
    nameEn: "Powdery Mildew",
    nameNe: "धुलो आसिता",
    pathogenName: "Erysiphe cichoracearum",
    pathogenType: "fungus",
    description:
      "White powdery growth on leaf surfaces; reduces photosynthesis and can cause premature defoliation.",
  },
  {
    nameEn: "Anthracnose",
    nameNe: "एन्थ्राक्नोज",
    pathogenName: "Colletotrichum spp.",
    pathogenType: "fungus",
    description:
      "Sunken dark lesions on fruits and leaves; common on chili, beans and cucurbits in warm, wet periods.",
  },
  {
    nameEn: "Citrus Greening (Huanglongbing)",
    nameNe: "सुन्तला हरियो रोग",
    pathogenName: "Candidatus Liberibacter asiaticus",
    pathogenType: "bacterium",
    description:
      "Psyllid-vectored disease causing blotchy mottling, lopsided bitter fruits and tree decline.",
  },
  {
    nameEn: "Chili Leaf Curl Virus",
    nameNe: "खुर्सानीको पात कुम्सिने भाइरस",
    pathogenName: "Begomovirus complex",
    pathogenType: "virus",
    description:
      "Whitefly-transmitted; upward leaf curl, stunting and flower drop leading to severe yield loss.",
  },
  {
    nameEn: "Fusarium Wilt",
    nameNe: "फ्युजेरियम विल्ट",
    pathogenName: "Fusarium oxysporum",
    pathogenType: "fungus",
    description:
      "Yellowing of lower leaves progressing upward with browning of vascular tissue; soil-borne and long-lived.",
  },
  {
    nameEn: "Cardamom Mosaic (Chirke)",
    nameNe: "अलैँचीको चिर्के रोग",
    pathogenName: "Cardamom mosaic virus",
    pathogenType: "virus",
    description:
      "Pale green streaks along leaf veins and stunted clumps; spread by aphids and infected planting material.",
  },
  {
    nameEn: "Damping-off",
    nameNe: "बिरुवा ढल्ने रोग",
    pathogenName: "Pythium spp.",
    pathogenType: "other",
    description:
      "Seedling collapse at the soil line in nurseries; favoured by overwatering and poorly drained media.",
  },
  {
    nameEn: "Unidentified Leaf Spot",
    nameNe: "अज्ञात पात थोप्ले रोग",
    pathogenType: "unknown",
    description:
      "Placeholder for leaf spot symptoms awaiting laboratory diagnosis.",
  },
];

const CROP_DISEASES: [string, string, string][] = [
  [
    "Tomato",
    "Late Blight",
    "Major constraint in mid-hill tomato during monsoon.",
  ],
  [
    "Tomato",
    "Early Blight",
    "Common on lower leaves; worse with nutrient stress.",
  ],
  [
    "Tomato",
    "Bacterial Wilt",
    "Severe in plots with prior solanaceous cropping.",
  ],
  [
    "Tomato",
    "Tomato Mosaic Virus",
    "Spread through handling and contaminated tools.",
  ],
  ["Tomato", "Root Knot Nematode", "Frequent in polyhouse tomato."],
  ["Tomato", "Damping-off", "Nursery stage problem."],
  [
    "Potato",
    "Late Blight",
    "Can destroy a field within days under cool, wet weather.",
  ],
  ["Potato", "Early Blight", "Moderate yield loss in warm seasons."],
  ["Potato", "Potato Virus Y", "Linked to degenerated seed tubers."],
  ["Potato", "Bacterial Wilt", "Brown rot of tubers in warm lowlands."],
  [
    "Rice",
    "Rice Blast",
    "Leaf and neck blast in rainfed and irrigated fields.",
  ],
  [
    "Rice",
    "Bacterial Leaf Blight",
    "Increases with heavy nitrogen and flooding.",
  ],
  [
    "Maize",
    "Gray Leaf Spot of Maize",
    "Humid river-valley and mid-hill areas.",
  ],
  ["Wheat", "Wheat Yellow Rust", "Cool, foggy winters favour epidemics."],
  ["Cauliflower", "Black Rot of Crucifers", "Seed-borne; use treated seed."],
  ["Cauliflower", "Clubroot", "Acidic soils with repeated brassicas."],
  ["Cabbage", "Black Rot of Crucifers", "Common in the monsoon crop."],
  ["Cabbage", "Clubroot", "Rotate with non-brassica crops for 4+ years."],
  [
    "Cucumber",
    "Downy Mildew of Cucurbits",
    "Spreads rapidly in humid weather.",
  ],
  ["Cucumber", "Powdery Mildew", "Appears late in the season."],
  ["Bitter Gourd", "Powdery Mildew", "Dry-humid transitions favour spread."],
  ["Bitter Gourd", "Downy Mildew of Cucurbits", "Seen on older foliage."],
  ["Chili", "Chili Leaf Curl Virus", "Whitefly control is key."],
  ["Chili", "Anthracnose", "Ripe fruit rot, reduces market quality."],
  ["Brinjal", "Root Knot Nematode", "Galls visible on uprooted plants."],
  ["Brinjal", "Bacterial Wilt", "Soil-borne; resistant rootstocks help."],
  ["Ginger", "Fusarium Wilt", "Rhizome rot complex under waterlogging."],
  [
    "Mandarin Orange",
    "Citrus Greening (Huanglongbing)",
    "Psyllid vector monitoring recommended.",
  ],
  [
    "Large Cardamom",
    "Cardamom Mosaic (Chirke)",
    "Use virus-free suckers for planting.",
  ],
  ["Soybean", "Anthracnose", "Pod and stem lesions in humid seasons."],
];

/* users: key -> definition ------------------------------------------------ */
const USERS: {
  key: string;
  name: string;
  email: string;
  role: Role;
  office?: string;
  district?: string;
  password?: string;
}[] = [
  {
    key: "admin",
    name: "NPPRC Admin",
    email: process.env.SEED_ADMIN_EMAIL || "admin@npprc.gov.np",
    role: "admin",
    office: "National Plant Pathology Research Centre (NPPRC)",
    district: "Lalitpur",
    password: process.env.SEED_ADMIN_PASSWORD,
  },
  {
    key: "office1",
    name: "Suman Koirala",
    email: "office.kathmandu@npprc.gov.np",
    role: "office",
    office: "Agriculture Knowledge Centre, Kathmandu",
    district: "Kathmandu",
  },
  {
    key: "office2",
    name: "Bimala Sapkota",
    email: "office.chitwan@npprc.gov.np",
    role: "office",
    office: "Agriculture Knowledge Centre, Chitwan",
    district: "Chitwan",
  },
  {
    key: "office3",
    name: "Narayan Pandey",
    email: "office.kaski@npprc.gov.np",
    role: "office",
    office: "Agriculture Knowledge Centre, Kaski",
    district: "Kaski",
  },
  {
    key: "office4",
    name: "Kamala Dahal",
    email: "office.dhulikhel@npprc.gov.np",
    role: "office",
    office: "Dhulikhel Municipality Agriculture Section",
    district: "Kavrepalanchok",
  },
  {
    key: "lab1",
    name: "Dr. Rajesh Joshi",
    email: "lab1@npprc.gov.np",
    role: "lab",
    office: "National Plant Pathology Research Centre (NPPRC)",
    district: "Lalitpur",
  },
  {
    key: "lab2",
    name: "Sabina Bajracharya",
    email: "lab2@npprc.gov.np",
    role: "lab",
    office: "National Plant Pathology Research Centre (NPPRC)",
    district: "Lalitpur",
  },
  {
    key: "scientist1",
    name: "Dr. Mohan Prasad Bhattarai",
    email: "scientist1@npprc.gov.np",
    role: "scientist",
    office: "National Plant Pathology Research Centre (NPPRC)",
    district: "Lalitpur",
  },
  {
    key: "scientist2",
    name: "Dr. Shanti Devkota",
    email: "scientist2@npprc.gov.np",
    role: "scientist",
    office: "National Plant Pathology Research Centre (NPPRC)",
    district: "Lalitpur",
  },
  {
    key: "info1",
    name: "Pramila Acharya",
    email: "info@npprc.gov.np",
    role: "info",
    office: "National Plant Pathology Research Centre (NPPRC)",
    district: "Lalitpur",
  },
  {
    key: "farmerU1",
    name: "Ram Bahadur Thapa",
    email: "ram.thapa@example.com",
    role: "farmer",
  },
  {
    key: "farmerU2",
    name: "Hari Prasad Sharma",
    email: "hari.sharma@example.com",
    role: "farmer",
  },
  {
    key: "farmerU3",
    name: "Anita Shrestha",
    email: "anita.shrestha@example.com",
    role: "farmer",
  },
  {
    key: "farmerU4",
    name: "Sunita Maharjan",
    email: "sunita.maharjan@example.com",
    role: "farmer",
  },
];

/* farmers ----------------------------------------------------------------- */
const FARMERS: {
  fullName: string;
  phone: string; // 10 local digits; stored as +977...
  district: string;
  muni?: string;
  ward?: number;
  lang?: Lang;
  smsOptIn?: boolean;
  status?: "active" | "inactive";
  userKey?: string;
  registeredBy: string;
}[] = [
  /* 0  */ {
    fullName: "Ram Bahadur Thapa",
    phone: "9841000001",
    district: "Kavrepalanchok",
    muni: "Dhulikhel Municipality",
    ward: 4,
    userKey: "farmerU1",
    registeredBy: "office4",
  },
  /* 1  */ {
    fullName: "Sita Devi Adhikari",
    phone: "9841000002",
    district: "Kavrepalanchok",
    muni: "Banepa Municipality",
    ward: 7,
    registeredBy: "office4",
  },
  /* 2  */ {
    fullName: "Hari Prasad Sharma",
    phone: "9851000003",
    district: "Chitwan",
    muni: "Bharatpur Metropolitan City",
    ward: 11,
    userKey: "farmerU2",
    registeredBy: "office2",
  },
  /* 3  */ {
    fullName: "Gita Kumari Gurung",
    phone: "9846000004",
    district: "Kaski",
    muni: "Pokhara Metropolitan City",
    ward: 16,
    registeredBy: "office3",
  },
  /* 4  */ {
    fullName: "Bishnu Maya Tamang",
    phone: "9803000005",
    district: "Sindhupalchok",
    muni: "Melamchi Municipality",
    ward: 3,
    smsOptIn: false,
    registeredBy: "office1",
  },
  /* 5  */ {
    fullName: "Krishna Bahadur Rai",
    phone: "9842000006",
    district: "Jhapa",
    muni: "Birtamod Municipality",
    ward: 5,
    registeredBy: "office1",
  },
  /* 6  */ {
    fullName: "Anita Shrestha",
    phone: "9818000007",
    district: "Kathmandu",
    muni: "Budhanilkantha Municipality",
    ward: 9,
    lang: "en",
    userKey: "farmerU3",
    registeredBy: "office1",
  },
  /* 7  */ {
    fullName: "Prakash Karki",
    phone: "9843000008",
    district: "Morang",
    muni: "Biratnagar Metropolitan City",
    ward: 14,
    registeredBy: "office1",
  },
  /* 8  */ {
    fullName: "Laxmi Poudel",
    phone: "9856000009",
    district: "Rupandehi",
    muni: "Butwal Sub-Metropolitan City",
    ward: 10,
    registeredBy: "office2",
  },
  /* 9  */ {
    fullName: "Dil Bahadur Magar",
    phone: "9855000010",
    district: "Makwanpur",
    muni: "Hetauda Sub-Metropolitan City",
    ward: 6,
    status: "inactive",
    registeredBy: "office2",
  },
  /* 10 */ {
    fullName: "Sunita Maharjan",
    phone: "9841000011",
    district: "Lalitpur",
    muni: "Godawari Municipality",
    ward: 8,
    lang: "en",
    userKey: "farmerU4",
    registeredBy: "office1",
  },
  /* 11 */ {
    fullName: "Binod Chaudhary",
    phone: "9858000012",
    district: "Kailali",
    muni: "Dhangadhi Sub-Metropolitan City",
    ward: 12,
    registeredBy: "office1",
  },
  /* 12 */ {
    fullName: "Mina Bhandari",
    phone: "9848000013",
    district: "Surkhet",
    ward: 2,
    registeredBy: "office1",
  },
  /* 13 */ {
    fullName: "Ganesh Basnet",
    phone: "9842000014",
    district: "Jhapa",
    muni: "Damak Municipality",
    ward: 1,
    registeredBy: "office1",
  },
  /* 14 */ {
    fullName: "Devi Prasad Neupane",
    phone: "9849000015",
    district: "Dolakha",
    muni: "Jiri Municipality",
    ward: 5,
    smsOptIn: false,
    registeredBy: "office1",
  },
  /* 15 */ {
    fullName: "Rita Lama",
    phone: "9851000016",
    district: "Bhaktapur",
    muni: "Madhyapur Thimi Municipality",
    ward: 13,
    registeredBy: "office1",
  },
];

/* reports ----------------------------------------------------------------- */
const REPORTS: {
  farmer: number;
  crop: string;
  disease?: string;
  symptoms: string;
  severity: Severity;
  daysAgo: number;
  channel: Channel;
  status: ReportStatus;
  assignedTo?: string;
  note?: string;
  lat?: string;
  lng?: string;
  photos: number;
}[] = [
  /* 1  */ {
    farmer: 0,
    crop: "Tomato",
    disease: "Late Blight",
    symptoms:
      "Dark water-soaked lesions on leaves and stems after a week of continuous rain. White fuzzy growth visible on the underside of leaves in the morning.",
    severity: "high",
    daysAgo: 40,
    channel: "web",
    status: "resolved",
    assignedTo: "scientist1",
    note: "Late blight confirmed. Farmer advised on protectant fungicide rotation, sanitation and resistant varieties.",
    lat: "27.618800",
    lng: "85.539500",
    photos: 3,
  },
  /* 2  */ {
    farmer: 0,
    crop: "Potato",
    disease: "Late Blight",
    symptoms:
      "Brown patches on leaves, tubers showing reddish-brown dry rot when cut.",
    severity: "moderate",
    daysAgo: 35,
    channel: "office_assisted",
    status: "resolved",
    assignedTo: "scientist1",
    note: "Matched with earlier tomato case on same farm. Destroy infected haulm and use certified seed next season.",
    photos: 2,
  },
  /* 3  */ {
    farmer: 1,
    crop: "Cauliflower",
    disease: "Black Rot of Crucifers",
    symptoms:
      "V-shaped yellow lesions starting at leaf margins, veins turning black.",
    severity: "moderate",
    daysAgo: 30,
    channel: "sms",
    status: "closed",
    assignedTo: "scientist2",
    note: "Sample was rejected on arrival (decomposed). Field advice given by phone; farmer did not resubmit.",
    photos: 0,
  },
  /* 4  */ {
    farmer: 2,
    crop: "Rice",
    disease: "Rice Blast",
    symptoms:
      "Diamond-shaped spots with grey centres on leaves; neck of several panicles has turned brown and broken.",
    severity: "high",
    daysAgo: 28,
    channel: "web",
    status: "sample_requested",
    assignedTo: "scientist2",
    lat: "27.683300",
    lng: "84.433300",
    photos: 3,
  },
  /* 5  */ {
    farmer: 2,
    crop: "Maize",
    disease: "Gray Leaf Spot of Maize",
    symptoms:
      "Long rectangular tan lesions between leaf veins on lower and middle leaves.",
    severity: "low",
    daysAgo: 25,
    channel: "web",
    status: "under_review",
    assignedTo: "scientist1",
    photos: 1,
  },
  /* 6  */ {
    farmer: 3,
    crop: "Tomato",
    disease: "Bacterial Wilt",
    symptoms:
      "Healthy plants wilt suddenly in the afternoon; brown discolouration inside the stem and milky ooze in water.",
    severity: "high",
    daysAgo: 22,
    channel: "office_assisted",
    status: "sample_requested",
    assignedTo: "scientist2",
    lat: "28.209600",
    lng: "83.985600",
    photos: 2,
  },
  /* 7  */ {
    farmer: 4,
    crop: "Cabbage",
    disease: "Clubroot",
    symptoms:
      "Plants stunted and wilting at midday. Roots swollen and club-shaped.",
    severity: "moderate",
    daysAgo: 20,
    channel: "sms",
    status: "under_review",
    assignedTo: "scientist1",
    lat: "27.833300",
    lng: "85.566700",
    photos: 0,
  },
  /* 8  */ {
    farmer: 5,
    crop: "Chili",
    disease: "Chili Leaf Curl Virus",
    symptoms:
      "Leaves curl upward and are smaller than normal, plants stunted, many whiteflies on leaf undersides.",
    severity: "high",
    daysAgo: 18,
    channel: "office_assisted",
    status: "resolved",
    assignedTo: "scientist2",
    note: "Begomovirus confirmed by PCR. Advised rogueing, yellow sticky traps and reflective mulch.",
    lat: "26.643000",
    lng: "87.993000",
    photos: 2,
  },
  /* 9  */ {
    farmer: 6,
    crop: "Cucumber",
    disease: "Downy Mildew of Cucurbits",
    symptoms:
      "Angular yellow patches bounded by leaf veins, purple-grey growth underneath after humid nights.",
    severity: "moderate",
    daysAgo: 16,
    channel: "web",
    status: "submitted",
    photos: 2,
  },
  /* 10 */ {
    farmer: 7,
    crop: "Rice",
    disease: "Bacterial Leaf Blight",
    symptoms:
      "Leaf tips turn yellow and dry; seedlings in nursery wilting. Milky ooze seen on leaf cut in water.",
    severity: "high",
    daysAgo: 15,
    channel: "office_assisted",
    status: "sample_requested",
    assignedTo: "scientist2",
    lat: "26.452500",
    lng: "87.271800",
    photos: 1,
  },
  /* 11 */ {
    farmer: 8,
    crop: "Wheat",
    disease: "Wheat Yellow Rust",
    symptoms:
      "Yellow stripes of powdery spores on flag leaves; spores rub off on fingers.",
    severity: "moderate",
    daysAgo: 14,
    channel: "office_assisted",
    status: "resolved",
    assignedTo: "scientist1",
    note: "Yellow rust confirmed. Propiconazole spray recommended and resistant varieties suggested for next season.",
    lat: "27.700600",
    lng: "83.448300",
    photos: 2,
  },
  /* 12 */ {
    farmer: 10,
    crop: "Tomato",
    symptoms:
      "Leaves mottled light and dark green, some leaflets narrow and distorted, fruit set is poor.",
    severity: "unknown",
    daysAgo: 12,
    channel: "web",
    status: "under_review",
    assignedTo: "scientist1",
    photos: 2,
  },
  /* 13 */ {
    farmer: 11,
    crop: "Mandarin Orange",
    disease: "Citrus Greening (Huanglongbing)",
    symptoms:
      "Blotchy yellow mottling on leaves, lopsided small fruits that stay green at the base and taste bitter.",
    severity: "high",
    daysAgo: 11,
    channel: "office_assisted",
    status: "sample_requested",
    assignedTo: "scientist2",
    lat: "28.683300",
    lng: "80.600000",
    photos: 3,
  },
  /* 14 */ {
    farmer: 12,
    crop: "Potato",
    disease: "Early Blight",
    symptoms:
      "Brown spots with concentric rings on older leaves, leaf yellowing around spots.",
    severity: "low",
    daysAgo: 10,
    channel: "sms",
    status: "submitted",
    photos: 0,
  },
  /* 15 */ {
    farmer: 13,
    crop: "Brinjal",
    disease: "Root Knot Nematode",
    symptoms:
      "Plants yellow and stunted, uprooted plants show many small galls on roots.",
    severity: "moderate",
    daysAgo: 9,
    channel: "office_assisted",
    status: "under_review",
    assignedTo: "scientist1",
    lat: "26.661800",
    lng: "87.700800",
    photos: 2,
  },
  /* 16 */ {
    farmer: 14,
    crop: "Ginger",
    disease: "Fusarium Wilt",
    symptoms:
      "Lower leaves yellowing and drying upward; rhizomes soft and water-soaked with foul smell.",
    severity: "high",
    daysAgo: 8,
    channel: "sms",
    status: "submitted",
    photos: 0,
  },
  /* 17 */ {
    farmer: 15,
    crop: "Bitter Gourd",
    disease: "Powdery Mildew",
    symptoms: "White powdery growth on upper leaf surfaces and stems.",
    severity: "low",
    daysAgo: 7,
    channel: "web",
    status: "submitted",
    photos: 1,
  },
  /* 18 */ {
    farmer: 6,
    crop: "Tomato",
    disease: "Early Blight",
    symptoms: "Target-board spots on lower leaves, older leaves dropping.",
    severity: "moderate",
    daysAgo: 6,
    channel: "web",
    status: "closed",
    assignedTo: "scientist1",
    note: "Confirmed early blight. Treatment completed; farmer reports recovery.",
    photos: 2,
  },
  /* 19 */ {
    farmer: 9,
    crop: "Maize",
    symptoms: "A few unusual leaf spots on lower leaves.",
    severity: "low",
    daysAgo: 5,
    channel: "sms",
    status: "closed",
    assignedTo: "scientist1",
    note: "Farmer account inactive; duplicate of an earlier phone consultation.",
    photos: 0,
  },
  /* 20 */ {
    farmer: 5,
    crop: "Large Cardamom",
    disease: "Cardamom Mosaic (Chirke)",
    symptoms:
      "Pale green streaks along veins, clumps stunted, fewer tillers and capsules.",
    severity: "high",
    daysAgo: 4,
    channel: "office_assisted",
    status: "under_review",
    assignedTo: "scientist2",
    lat: "26.640000",
    lng: "87.980000",
    photos: 2,
  },
  /* 21 */ {
    farmer: 1,
    crop: "Potato",
    disease: "Potato Virus Y",
    symptoms:
      "Mosaic mottling and leaf crinkling, plants smaller than neighbours; seed was saved from last year.",
    severity: "moderate",
    daysAgo: 3,
    channel: "sms",
    status: "submitted",
    photos: 0,
  },
];

/* samples ----------------------------------------------------------------- */
type SampleSeed = {
  report?: number; // 1-based index into REPORTS
  farmer?: number;
  crop: string;
  submittedBy: string;
  district: string;
  muni?: string;
  lat?: string;
  lng?: string;
  daysAgo: number;
  testType: TestType;
  status: SampleStatus;
  rejectionReason?: string;
  result?: {
    disease?: string;
    finding: string;
    method: TestType;
    recommendation?: string;
    verified: boolean;
    released: boolean;
  };
};

const SAMPLES: SampleSeed[] = [
  {
    report: 1,
    farmer: 0,
    crop: "Tomato",
    submittedBy: "office4",
    district: "Kavrepalanchok",
    muni: "Dhulikhel Municipality",
    lat: "27.618800",
    lng: "85.539500",
    daysAgo: 38,
    testType: "conventional",
    status: "released",
    result: {
      disease: "Late Blight",
      finding:
        "Sporangia of Phytophthora infestans observed under microscope; lemon-shaped sporangia and characteristic lesions on leaf tissue.",
      method: "conventional",
      recommendation:
        "Remove infected plants, avoid overhead irrigation, apply mancozeb or metalaxyl+mancozeb rotation as per label. Use resistant varieties next season.",
      verified: true,
      released: true,
    },
  },
  {
    report: 2,
    farmer: 0,
    crop: "Potato",
    submittedBy: "office4",
    district: "Kavrepalanchok",
    muni: "Dhulikhel Municipality",
    daysAgo: 33,
    testType: "conventional",
    status: "released",
    result: {
      disease: "Late Blight",
      finding:
        "Late blight lesions and sporulation confirmed on leaf and tuber tissue.",
      method: "conventional",
      recommendation:
        "Destroy haulms, do not store infected tubers, use certified seed.",
      verified: true,
      released: true,
    },
  },
  {
    report: 3,
    farmer: 1,
    crop: "Cauliflower",
    submittedBy: "office4",
    district: "Kavrepalanchok",
    muni: "Banepa Municipality",
    daysAgo: 28,
    testType: "conventional",
    status: "rejected",
    rejectionReason:
      "Sample arrived decomposed; insufficient viable tissue for isolation.",
  },
  {
    report: 4,
    farmer: 2,
    crop: "Rice",
    submittedBy: "office2",
    district: "Chitwan",
    muni: "Bharatpur Metropolitan City",
    lat: "27.683300",
    lng: "84.433300",
    daysAgo: 20,
    testType: "both",
    status: "testing",
  },
  {
    report: 6,
    farmer: 3,
    crop: "Tomato",
    submittedBy: "office3",
    district: "Kaski",
    muni: "Pokhara Metropolitan City",
    lat: "28.209600",
    lng: "83.985600",
    daysAgo: 6,
    testType: "molecular",
    status: "in_transit",
  },
  {
    report: 8,
    farmer: 5,
    crop: "Chili",
    submittedBy: "office1",
    district: "Jhapa",
    muni: "Birtamod Municipality",
    lat: "26.643000",
    lng: "87.993000",
    daysAgo: 16,
    testType: "molecular",
    status: "released",
    result: {
      disease: "Chili Leaf Curl Virus",
      finding:
        "PCR with degenerate begomovirus primers produced the expected ~1.2 kb amplicon; positive control valid.",
      method: "molecular",
      recommendation:
        "Rogue infected plants, control whiteflies with sticky traps and neem-based products, use virus-free nursery seedlings under net.",
      verified: true,
      released: true,
    },
  },
  {
    report: 10,
    farmer: 7,
    crop: "Rice",
    submittedBy: "office1",
    district: "Morang",
    muni: "Biratnagar Metropolitan City",
    daysAgo: 12,
    testType: "conventional",
    status: "received",
  },
  {
    report: 11,
    farmer: 8,
    crop: "Wheat",
    submittedBy: "office2",
    district: "Rupandehi",
    muni: "Butwal Sub-Metropolitan City",
    lat: "27.700600",
    lng: "83.448300",
    daysAgo: 13,
    testType: "conventional",
    status: "released",
    result: {
      disease: "Wheat Yellow Rust",
      finding:
        "Uredinia with yellow-orange urediniospores arranged in stripes on flag leaves; spore morphology consistent with Puccinia striiformis.",
      method: "conventional",
      recommendation:
        "Spray propiconazole 25% EC at recommended dose; plant resistant varieties and avoid late sowing next season.",
      verified: true,
      released: true,
    },
  },
  {
    report: 13,
    farmer: 11,
    crop: "Mandarin Orange",
    submittedBy: "office1",
    district: "Kailali",
    muni: "Dhangadhi Sub-Metropolitan City",
    lat: "28.683300",
    lng: "80.600000",
    daysAgo: 4,
    testType: "molecular",
    status: "registered",
  },
  {
    report: 15,
    farmer: 13,
    crop: "Brinjal",
    submittedBy: "office1",
    district: "Jhapa",
    muni: "Damak Municipality",
    lat: "26.661800",
    lng: "87.700800",
    daysAgo: 8,
    testType: "conventional",
    status: "result_ready",
    result: {
      disease: "Root Knot Nematode",
      finding:
        "Meloidogyne females and egg masses recovered from root galls; perineal patterns consistent with Meloidogyne incognita.",
      method: "conventional",
      recommendation:
        "Crop rotation with non-host cereals, soil solarisation, marigold intercrop.",
      verified: false,
      released: false,
    },
  },
  {
    report: 18,
    farmer: 6,
    crop: "Tomato",
    submittedBy: "office1",
    district: "Kathmandu",
    muni: "Budhanilkantha Municipality",
    daysAgo: 5,
    testType: "conventional",
    status: "result_ready",
    result: {
      disease: "Early Blight",
      finding:
        "Alternaria solani conidia observed; typical concentric lesions on leaf tissue.",
      method: "conventional",
      recommendation:
        "Remove lower infected leaves, mulch to reduce soil splash, apply chlorothalonil if spread continues.",
      verified: true,
      released: false,
    },
  },
  {
    crop: "Potato",
    submittedBy: "office1",
    district: "Kathmandu",
    muni: "Kirtipur Municipality",
    daysAgo: 21,
    testType: "conventional",
    status: "released",
    result: {
      disease: "Early Blight",
      finding:
        "Routine surveillance sample; Alternaria solani confirmed at low incidence.",
      method: "conventional",
      recommendation:
        "No intervention required beyond monitoring and field sanitation.",
      verified: true,
      released: true,
    },
  },
  {
    report: 20,
    farmer: 5,
    crop: "Large Cardamom",
    submittedBy: "office1",
    district: "Jhapa",
    muni: "Birtamod Municipality",
    lat: "26.640000",
    lng: "87.980000",
    daysAgo: 3,
    testType: "molecular",
    status: "testing",
  },
];

/* queries ----------------------------------------------------------------- */
const QUERIES: {
  farmer: number;
  createdBy: string;
  report?: number;
  crop?: string;
  subject: string;
  status: "open" | "answered" | "closed";
  messages: [sender: string, body: string][];
}[] = [
  {
    farmer: 0,
    createdBy: "farmerU1",
    report: 1,
    crop: "Tomato",
    subject: "How can I prevent late blight in the next season?",
    status: "answered",
    messages: [
      [
        "farmerU1",
        "The lab confirmed late blight. What should I do differently next season so it does not come back?",
      ],
      [
        "scientist1",
        "Use resistant or tolerant varieties, stake plants for airflow, avoid overhead irrigation and start protectant sprays before the monsoon peaks.",
      ],
      ["farmerU1", "Thank you, I will start with staking and drip irrigation."],
    ],
  },
  {
    farmer: 2,
    createdBy: "farmerU2",
    crop: "Rice",
    subject: "Which blast-tolerant rice varieties suit Chitwan?",
    status: "open",
    messages: [
      [
        "farmerU2",
        "Can you suggest blast-tolerant varieties for irrigated land in Chitwan?",
      ],
    ],
  },
  {
    farmer: 1,
    createdBy: "office4",
    report: 3,
    crop: "Cauliflower",
    subject: "Follow-up on black rot in cauliflower",
    status: "closed",
    messages: [
      [
        "office4",
        "Farmer asks about management after the failed sample. Can you advise?",
      ],
      [
        "scientist2",
        "Use hot-water treated seed, rotate away from brassicas for 2 years and avoid working in wet fields.",
      ],
      ["office4", "Advice relayed by phone. Closing this query."],
    ],
  },
  {
    farmer: 6,
    createdBy: "farmerU3",
    report: 18,
    crop: "Tomato",
    subject: "Safe waiting period after fungicide spray",
    status: "answered",
    messages: [
      [
        "farmerU3",
        "How many days should I wait after spraying before harvesting tomatoes?",
      ],
      [
        "scientist1",
        "Follow the pre-harvest interval on the product label; for most protectant fungicides this is 3 to 7 days. Always read the label first.",
      ],
    ],
  },
  {
    farmer: 10,
    createdBy: "farmerU4",
    crop: "Tomato",
    subject: "Can I use cow-urine based spray?",
    status: "open",
    messages: [
      [
        "farmerU4",
        "Is a cow-urine based spray effective for leaf diseases in tomato?",
      ],
    ],
  },
  {
    farmer: 3,
    createdBy: "office3",
    report: 6,
    crop: "Tomato",
    subject: "Expected timeline for bacterial wilt sample result",
    status: "open",
    messages: [
      ["office3", "Farmer is asking when the molecular result will be ready."],
      [
        "lab1",
        "Sample is in transit. Expect results within 7 to 10 working days of receipt.",
      ],
    ],
  },
  {
    farmer: 7,
    createdBy: "office1",
    report: 10,
    crop: "Rice",
    subject: "Advice while waiting for lab result (BLB suspected)",
    status: "answered",
    messages: [
      ["office1", "Nursery seedlings are wilting. What can the farmer do now?"],
      [
        "scientist2",
        "Drain the nursery, reduce nitrogen, and avoid moving water between plots. Streptocycline use should follow local guidance.",
      ],
    ],
  },
  {
    farmer: 11,
    createdBy: "office1",
    report: 13,
    crop: "Mandarin Orange",
    subject: "Is citrus greening curable?",
    status: "answered",
    messages: [
      ["office1", "Farmer wants to know whether affected trees can be saved."],
      [
        "scientist2",
        "There is no cure. Remove severely affected trees, control psyllids and plant certified disease-free saplings.",
      ],
      ["office1", "Understood, will share with the farmer. Thanks."],
    ],
  },
];

/* ------------------------------------------------------------------ */
/* main                                                                */
/* ------------------------------------------------------------------ */
async function main() {
  console.log("Seeding data...");

  /* districts & municipalities ------------------------------------- */
  await db
    .insert(districts)
    .values(
      DISTRICTS.map(([nameEn, nameNe, province]) => ({
        nameEn,
        nameNe,
        province,
      })),
    )
    .onConflictDoNothing();
  const districtMap = new Map(
    (
      await db.select({ id: districts.id, n: districts.nameEn }).from(districts)
    ).map((d) => [d.n, d.id]),
  );
  console.log(`Districts: ${districtMap.size}`);

  const existingMunis = new Set(
    (await db.select({ n: municipalities.nameEn }).from(municipalities)).map(
      (m) => m.n,
    ),
  );
  const newMunis = MUNICIPALITIES.filter(([, n]) => !existingMunis.has(n));
  if (newMunis.length) {
    await db.insert(municipalities).values(
      newMunis.map(([district, nameEn, nameNe, type]) => ({
        districtId: must(districtMap, district, "district"),
        nameEn,
        nameNe,
        type,
      })),
    );
  }
  const muniMap = new Map(
    (
      await db
        .select({ id: municipalities.id, n: municipalities.nameEn })
        .from(municipalities)
    ).map((m) => [m.n, m.id]),
  );
  console.log(`Municipalities: ${muniMap.size}`);

  /* offices ---------------------------------------------------------- */
  const existingOffices = new Set(
    (await db.select({ n: agriOffices.name }).from(agriOffices)).map(
      (o) => o.n,
    ),
  );
  const newOffices = OFFICES.filter((o) => !existingOffices.has(o.name));
  if (newOffices.length) {
    await db.insert(agriOffices).values(
      newOffices.map((o) => ({
        name: o.name,
        level: o.level,
        districtId: must(districtMap, o.district, "district"),
        municipalityId: o.muni ? must(muniMap, o.muni, "municipality") : null,
        phone: o.phone,
        whatsappNo: o.whatsappNo ? toE164(o.whatsappNo) : null,
        email: o.email,
        address: o.address,
        isActive: o.isActive ?? true,
      })),
    );
  }
  const officeMap = new Map(
    (
      await db
        .select({ id: agriOffices.id, n: agriOffices.name })
        .from(agriOffices)
    ).map((o) => [o.n, o.id]),
  );
  console.log(`Offices: ${officeMap.size}`);

  /* users, roles, staff profiles ------------------------------------ */
  const userIds = new Map<string, string>();
  for (const u of USERS) {
    const id = await ensureUser({
      name: u.name,
      email: u.email,
      password: u.password || DEFAULT_PASSWORD,
    });
    userIds.set(u.key, id);
    await db
      .insert(userRoles)
      .values({ userId: id, roles: u.role })
      .onConflictDoNothing();

    if (u.role !== "farmer") {
      await db
        .insert(staffProfiles)
        .values({
          userId: id,
          officeId: u.office ? must(officeMap, u.office, "office") : null,
          districtId: u.district
            ? must(districtMap, u.district, "district")
            : null,
        })
        .onConflictDoNothing();

      // The staff list shows "active" when phoneNumberVerified is true.
      // The admin plugin reads user.role, so set it for the admin account.
      await db
        .update(user)
        .set({
          phoneNumberVerified: true,
          ...(u.role === "admin" ? { role: "admin" } : {}),
        })
        .where(eq(user.id, id));
    }
  }
  const uid = (key: string) => must(userIds, key, "user");
  console.log(`Users: ${userIds.size}`);

  /* crops, diseases, photos, links ---------------------------------- */
  await db
    .insert(crops)
    .values(
      CROPS.map(([nameEn, nameNe, isActive]) => ({
        nameEn,
        nameNe,
        isActive: isActive ?? true,
      })),
    )
    .onConflictDoNothing();
  const cropMap = new Map(
    (await db.select({ id: crops.id, n: crops.nameEn }).from(crops)).map(
      (c) => [c.n, c.id],
    ),
  );

  await db
    .insert(diseases)
    .values(
      DISEASES.map((d) => ({
        nameEn: d.nameEn,
        nameNe: d.nameNe,
        pathogenName: d.pathogenName,
        pathogenType: d.pathogenType,
        symptoms: d.description,
      })),
    )
    .onConflictDoNothing();
  const diseaseMap = new Map(
    (
      await db.select({ id: diseases.id, n: diseases.nameEn }).from(diseases)
    ).map((d) => [d.n, d.id]),
  );

  await db
    .insert(cropPhotos)
    .values(
      CROPS.flatMap(([name], i) =>
        [1, 2].map((n) => ({
          cropId: must(cropMap, name, "crop"),
          ...seedPhoto("crops", slug(name), n, i * 37 + n * 53),
        })),
      ),
    )
    .onConflictDoNothing();

  await db
    .insert(diseasePhotos)
    .values(
      DISEASES.flatMap((d, i) =>
        [1, 2, 3].map((n) => ({
          diseaseId: must(diseaseMap, d.nameEn, "disease"),
          ...seedPhoto("diseases", slug(d.nameEn), n, i * 41 + n * 29),
        })),
      ),
    )
    .onConflictDoNothing();

  await db
    .insert(cropDiseases)
    .values(
      CROP_DISEASES.map(([crop, disease, description]) => ({
        cropId: must(cropMap, crop, "crop"),
        diseaseId: must(diseaseMap, disease, "disease"),
        description,
      })),
    )
    .onConflictDoNothing();

  await db
    .insert(cropDiseasePhotos)
    .values(
      CROP_DISEASES.flatMap(([crop, disease], i) =>
        [1, 2].map((n) => ({
          cropId: must(cropMap, crop, "crop"),
          diseaseId: must(diseaseMap, disease, "disease"),
          ...seedPhoto(
            "crop-diseases",
            `${slug(crop)}-${slug(disease)}`,
            n,
            i * 31 + n * 47,
          ),
        })),
      ),
    )
    .onConflictDoNothing();
  console.log(`Crops: ${cropMap.size}, Diseases: ${diseaseMap.size}`);

  /* farmers ---------------------------------------------------------- */
  const existingPhones = new Set(
    (await db.select({ p: farmers.phone }).from(farmers)).map((f) => f.p),
  );
  const newFarmers = FARMERS.filter(
    (f) => !existingPhones.has(toE164(f.phone)),
  );
  if (newFarmers.length) {
    await db.insert(farmers).values(
      newFarmers.map((f) => ({
        userId: f.userKey ? uid(f.userKey) : null,
        fullName: f.fullName,
        phone: toE164(f.phone),
        districtId: must(districtMap, f.district, "district"),
        municipalityId: f.muni ? must(muniMap, f.muni, "municipality") : null,
        wardNo: f.ward,
        language: f.lang ?? "ne",
        smsOptIn: f.smsOptIn ?? true,
        registeredBy: uid(f.registeredBy),
        status: f.status ?? "active",
      })),
    );
  }
  const farmerByPhone = new Map(
    (await db.select({ id: farmers.id, p: farmers.phone }).from(farmers)).map(
      (f) => [f.p, f.id],
    ),
  );
  const farmerId = (idx: number) =>
    must(farmerByPhone, toE164(FARMERS[idx].phone), "farmer");
  console.log(`Farmers: ${FARMERS.length}`);

  /* disease reports -------------------------------------------------- */
  const reportCode = (i: number) =>
    `RPT-2026-${String(i + 1).padStart(4, "0")}`;
  const reportValues = REPORTS.map((r, i) => {
    const f = FARMERS[r.farmer];
    const observed = at(r.daysAgo + 1, 8);
    const created = at(r.daysAgo, 10);
    const enteredByKey =
      r.channel === "web" && f.userKey ? f.userKey : f.registeredBy;
    return {
      reportCode: reportCode(i),
      farmerId: farmerId(r.farmer),
      enteredBy: uid(enteredByKey),
      cropId: must(cropMap, r.crop, "crop"),
      suspectedDiseaseId: r.disease
        ? must(diseaseMap, r.disease, "disease")
        : null,
      symptomsText: r.symptoms,
      severity: r.severity,
      observedOn: observed,
      districtId: must(districtMap, f.district, "district"),
      municipalityId: f.muni ? must(muniMap, f.muni, "municipality") : null,
      wardNo: f.ward,
      latitude: r.lat,
      longitude: r.lng,
      channel: r.channel,
      status: r.status,
      assignedTo: r.assignedTo ? uid(r.assignedTo) : null,
      resolutionNote: r.note,
      createdAt: created,
      updatedAt:
        r.note || r.status !== "submitted" ? plusHours(created, 30) : created,
    };
  });
  const insertedReports = await db
    .insert(diseaseReports)
    .values(reportValues)
    .onConflictDoNothing()
    .returning({ id: diseaseReports.id, code: diseaseReports.reportCode });

  const reportIdByCode = new Map(
    (
      await db
        .select({ id: diseaseReports.id, code: diseaseReports.reportCode })
        .from(diseaseReports)
        .where(
          inArray(
            diseaseReports.reportCode,
            REPORTS.map((_, i) => reportCode(i)),
          ),
        )
    ).map((r) => [r.code as string, r.id]),
  );

  const captions = ["Affected leaves", "Whole plant", "Close-up of symptoms"];
  const photoRows = insertedReports.flatMap((row) => {
    const idx = REPORTS.findIndex((_, i) => reportCode(i) === row.code);
    return Array.from({ length: REPORTS[idx].photos }, (_, n) => ({
      reportId: row.id,
      storageKey: `reports/${row.code}/photo-${n + 1}.jpg`,
      mimeType: "image/jpeg",
      fileSizeKb: 420 + ((idx * 67 + n * 113) % 1400),
      caption: captions[n % captions.length],
      uploadedAt: at(REPORTS[idx].daysAgo, 11),
    }));
  });
  if (photoRows.length) await db.insert(reportPhotos).values(photoRows);
  console.log(`Reports: ${REPORTS.length} (new: ${insertedReports.length})`);

  /* samples, history, lab results ------------------------------------ */
  const FLOW: SampleStatus[] = [
    "registered",
    "in_transit",
    "received",
    "testing",
    "result_ready",
    "released",
  ];
  const pathFor = (s: SampleStatus): SampleStatus[] =>
    s === "rejected"
      ? ["registered", "in_transit", "received", "rejected"]
      : FLOW.slice(0, FLOW.indexOf(s) + 1);

  const sampleCode = (i: number) =>
    `SMP-2026-${String(i + 1).padStart(4, "0")}`;
  const sampleValues = SAMPLES.map((s, i) => {
    const path = pathFor(s.status);
    const collected = at(s.daysAgo, 9);
    const dispatched = path.includes("in_transit")
      ? plusHours(collected, 24)
      : null;
    const received = path.includes("received")
      ? plusHours(collected, 72)
      : null;
    const lab = i % 2 === 0 ? "lab1" : "lab2";
    return {
      sampleCode: sampleCode(i),
      reportId: s.report
        ? must(reportIdByCode, reportCode(s.report - 1), "report")
        : null,
      farmerId: s.farmer !== undefined ? farmerId(s.farmer) : null,
      cropId: must(cropMap, s.crop, "crop"),
      submittedBy: uid(s.submittedBy),
      originDistrictId: must(districtMap, s.district, "district"),
      originMuniId: s.muni ? must(muniMap, s.muni, "municipality") : null,
      latitude: s.lat,
      longitude: s.lng,
      collectedOn: collected,
      dispatchedOn: dispatched,
      receivedAt: received,
      receivedBy: received ? uid(lab) : null,
      testType: s.testType,
      status: s.status,
      rejectionReason: s.rejectionReason,
      createdAt: collected,
      updatedAt: plusHours(collected, 24 * Math.max(path.length - 1, 0)),
    };
  });
  const insertedSamples = await db
    .insert(samples)
    .values(sampleValues)
    .onConflictDoNothing()
    .returning({ id: samples.id, code: samples.sampleCode });

  const historyRows: (typeof sampleStatusHistory.$inferInsert)[] = [];
  const resultRows: (typeof labResults.$inferInsert)[] = [];

  for (const row of insertedSamples) {
    const i = SAMPLES.findIndex((_, k) => sampleCode(k) === row.code);
    const s = SAMPLES[i];
    const lab = i % 2 === 0 ? "lab1" : "lab2";
    const collected = at(s.daysAgo, 9);
    const path = pathFor(s.status);

    path.forEach((status, step) => {
      const changedByKey =
        status === "registered" || status === "in_transit"
          ? s.submittedBy
          : status === "released"
            ? "scientist1"
            : lab;
      historyRows.push({
        sampleId: row.id,
        oldStatus: step === 0 ? null : path[step - 1],
        newStatus: status,
        changedBy: uid(changedByKey),
        note:
          status === "rejected"
            ? s.rejectionReason
            : status === "in_transit"
              ? "Dispatched via courier to NPPRC, Khumaltar"
              : status === "received"
                ? "Package intact, label verified"
                : status === "registered"
                  ? "Sample registered at office"
                  : undefined,
        changedAt: plusHours(collected, step * 24),
      });
    });

    if (s.result) {
      const resultAt = plusHours(collected, 24 * 5);
      const verifiedAt = s.result.verified ? plusHours(resultAt, 6) : null;
      const releasedAt =
        s.result.released && verifiedAt ? plusHours(verifiedAt, 4) : null;
      resultRows.push({
        sampleId: row.id,
        diseaseId: s.result.disease
          ? must(diseaseMap, s.result.disease, "disease")
          : null,
        findingText: s.result.finding,
        method: s.result.method,
        recommendation: s.result.recommendation,
        reportFile: `results/${row.code}.pdf`,
        enteredBy: uid(lab),
        verifiedBy: verifiedAt ? uid("scientist1") : null,
        verifiedAt,
        releasedBy: releasedAt ? uid("scientist1") : null,
        releasedAt,
        createdAt: resultAt,
        updatedAt: releasedAt ?? verifiedAt ?? resultAt,
      });
    }
  }
  if (historyRows.length)
    await db.insert(sampleStatusHistory).values(historyRows);
  if (resultRows.length)
    await db.insert(labResults).values(resultRows).onConflictDoNothing();
  console.log(
    `Samples: ${SAMPLES.length} (new: ${insertedSamples.length}), lab results: ${resultRows.length}`,
  );

  /* queries & messages ----------------------------------------------- */
  const existingSubjects = new Set(
    (await db.select({ s: queries.subject }).from(queries)).map((q) => q.s),
  );
  let queryCount = 0;
  for (const [i, q] of QUERIES.entries()) {
    if (existingSubjects.has(q.subject)) continue;
    const created = at(30 - i * 3, 14);
    const [inserted] = await db
      .insert(queries)
      .values({
        farmerId: farmerId(q.farmer),
        createdBy: uid(q.createdBy),
        reportId: q.report
          ? must(reportIdByCode, reportCode(q.report - 1), "report")
          : null,
        cropId: q.crop ? must(cropMap, q.crop, "crop") : null,
        subject: q.subject,
        status: q.status,
        createdAt: created,
        updatedAt: plusHours(created, q.messages.length * 6),
      })
      .returning({ id: queries.id });

    await db.insert(queryMessages).values(
      q.messages.map(([sender, body], n) => ({
        queryId: inserted.id,
        senderId: uid(sender),
        body,
        createdAt: plusHours(created, n * 6),
      })),
    );
    queryCount++;
  }
  console.log(`Queries: ${queryCount} new`);

  /* summary ----------------------------------------------------------- */
  console.log("\nSeeding complete!");
  console.log(
    "Seeded accounts (default password applies unless overridden by env):",
  );
  for (const u of USERS)
    console.log(`  [${u.role.padEnd(9)}] ${u.email.toLowerCase()}`);
  console.log(`Default password: ${DEFAULT_PASSWORD}`);
  console.log("IMPORTANT: change these passwords before any non-dev use!");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exit(1);
  });
