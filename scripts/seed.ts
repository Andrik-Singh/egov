/**
 * seed.ts – Seed data for the Nepal Plant Protection / Disease Reporting schema
 * Run with: npx tsx seed.ts   (or your preferred runner)
 */

import "dotenv/config"

import { db } from "../src/lib/db/index";
import { user, userRoles, districts, municipalities, agriOffices, staffProfiles, farmers, crops, diseases, cropDiseases, diseaseReports, samples, sampleStatusHistory, labResults, queries, queryMessages } from "../src/lib/db/schema";


async function seed() {
  console.log("🌱 Starting seed...");

  // ------------------------------------------------------------------
  // 1. USERS (auth)
  // ------------------------------------------------------------------
  const usersData = [
    { id: "user_admin_01", name: "Ram Bahadur Thapa", email: "admin@npprc.gov.np", emailVerified: true, role: "admin" },
    { id: "user_scientist_01", name: "Dr. Sita Devi Sharma", email: "sita.sharma@npprc.gov.np", emailVerified: true, role: "scientist" },
    { id: "user_lab_01", name: "Binod Karki", email: "binod.karki@lab.npprc.gov.np", emailVerified: true, role: "lab" },
    { id: "user_lab_02", name: "Anita Gurung", email: "anita.gurung@lab.npprc.gov.np", emailVerified: true, role: "lab" },
    { id: "user_office_01", name: "Hari Prasad Adhikari", email: "hari.adhikari@agri.kathmandu.gov.np", emailVerified: true, role: "office" },
    { id: "user_office_02", name: "Mina Kumari Rai", email: "mina.rai@agri.lalitpur.gov.np", emailVerified: true, role: "office" },
    { id: "user_office_03", name: "Krishna Bahadur Magar", email: "krishna.magar@agri.chitwan.gov.np", emailVerified: true, role: "office" },
    { id: "user_office_04", name: "Sunita Tamang", email: "sunita.tamang@agri.kaski.gov.np", emailVerified: true, role: "office" },
    { id: "user_farmer_01", name: "Gopal Shrestha", email: "gopal.shrestha@gmail.com", emailVerified: true, phoneNumber: "9841000001", role: "farmer" },
    { id: "user_farmer_02", name: "Kamala Devi Poudel", email: "kamala.poudel@gmail.com", emailVerified: true, phoneNumber: "9841000002", role: "farmer" },
    { id: "user_farmer_03", name: "Ramesh Khadka", email: "ramesh.khadka@gmail.com", emailVerified: true, phoneNumber: "9841000003", role: "farmer" },
    { id: "user_farmer_04", name: "Bimala Thapa Magar", email: "bimala.thapa@gmail.com", emailVerified: true, phoneNumber: "9841000004", role: "farmer" },
    { id: "user_farmer_05", name: "Surya Bahadur Gurung", email: "surya.gurung@gmail.com", emailVerified: true, phoneNumber: "9841000005", role: "farmer" },
    { id: "user_farmer_06", name: "Laxmi Devi Shrestha", email: "laxmi.shrestha@gmail.com", emailVerified: true, phoneNumber: "9841000006", role: "farmer" },
    { id: "user_farmer_07", name: "Prakash Adhikari", email: "prakash.adhikari@gmail.com", emailVerified: true, phoneNumber: "9841000007", role: "farmer" },
  ];

  await db.insert(user).values(usersData).onConflictDoNothing();
  console.log("✅ Users seeded");

  // ------------------------------------------------------------------
  // 2. USER ROLES
  // ------------------------------------------------------------------
  await db.insert(userRoles).values([
    { userId: "user_admin_01", roles: "admin" },
    { userId: "user_scientist_01", roles: "scientist" },
    { userId: "user_lab_01", roles: "lab" },
    { userId: "user_lab_02", roles: "lab" },
    { userId: "user_office_01", roles: "office" },
    { userId: "user_office_02", roles: "office" },
    { userId: "user_office_03", roles: "office" },
    { userId: "user_office_04", roles: "office" },
    { userId: "user_farmer_01", roles: "farmer" },
    { userId: "user_farmer_02", roles: "farmer" },
    { userId: "user_farmer_03", roles: "farmer" },
    { userId: "user_farmer_04", roles: "farmer" },
    { userId: "user_farmer_05", roles: "farmer" },
    { userId: "user_farmer_06", roles: "farmer" },
    { userId: "user_farmer_07", roles: "farmer" },
  ]).onConflictDoNothing();
  console.log("✅ User roles seeded");

  // ------------------------------------------------------------------
  // 3. DISTRICTS (15)
  // ------------------------------------------------------------------
  const districtsData = [
    { nameEn: "Kathmandu", nameNe: "काठमाडौं", province: "Bagmati" },
    { nameEn: "Lalitpur", nameNe: "ललितपुर", province: "Bagmati" },
    { nameEn: "Bhaktapur", nameNe: "भक्तपुर", province: "Bagmati" },
    { nameEn: "Chitwan", nameNe: "चितवन", province: "Bagmati" },
    { nameEn: "Kaski", nameNe: "कास्की", province: "Gandaki" },
    { nameEn: "Tanahun", nameNe: "तनहुँ", province: "Gandaki" },
    { nameEn: "Syangja", nameNe: "स्याङ्जा", province: "Gandaki" },
    { nameEn: "Morang", nameNe: "मोरङ", province: "Koshi" },
    { nameEn: "Sunsari", nameNe: "सुनसरी", province: "Koshi" },
    { nameEn: "Jhapa", nameNe: "झापा", province: "Koshi" },
    { nameEn: "Kavrepalanchok", nameNe: "काभ्रेपलाञ्चोक", province: "Bagmati" },
    { nameEn: "Nuwakot", nameNe: "नुवाकोट", province: "Bagmati" },
    { nameEn: "Dhading", nameNe: "धादिङ", province: "Bagmati" },
    { nameEn: "Makwanpur", nameNe: "मकवानपुर", province: "Bagmati" },
    { nameEn: "Parsa", nameNe: "पर्सा", province: "Madhesh" },
  ];

  const insertedDistricts = await db.insert(districts).values(districtsData).returning();
  console.log("✅ Districts seeded:", insertedDistricts.length);

  // Helper map
  const distMap = Object.fromEntries(insertedDistricts.map((d) => [d.nameEn, d.id]));

  // ------------------------------------------------------------------
  // 4. MUNICIPALITIES (15+)
  // ------------------------------------------------------------------
  const municipalitiesData = [
    { districtId: distMap["Kathmandu"], nameEn: "Kathmandu Metropolitan City", nameNe: "काठमाडौं महानगरपालिका", type: "metropolitan" as const },
    { districtId: distMap["Kathmandu"], nameEn: "Kirtipur Municipality", nameNe: "कीर्तिपुर नगरपालिका", type: "municipality" as const },
    { districtId: distMap["Lalitpur"], nameEn: "Lalitpur Metropolitan City", nameNe: "ललितपुर महानगरपालिका", type: "metropolitan" as const },
    { districtId: distMap["Lalitpur"], nameEn: "Godawari Municipality", nameNe: "गोदावरी नगरपालिका", type: "municipality" as const },
    { districtId: distMap["Bhaktapur"], nameEn: "Bhaktapur Municipality", nameNe: "भक्तपुर नगरपालिका", type: "municipality" as const },
    { districtId: distMap["Chitwan"], nameEn: "Bharatpur Metropolitan City", nameNe: "भरतपुर महानगरपालिका", type: "metropolitan" as const },
    { districtId: distMap["Chitwan"], nameEn: "Ratnanagar Municipality", nameNe: "रत्ननगर नगरपालिका", type: "municipality" as const },
    { districtId: distMap["Kaski"], nameEn: "Pokhara Metropolitan City", nameNe: "पोखरा महानगरपालिका", type: "metropolitan" as const },
    { districtId: distMap["Kaski"], nameEn: "Annapurna Rural Municipality", nameNe: "अन्नपूर्ण गाउँपालिका", type: "rural_municipality" as const },
    { districtId: distMap["Morang"], nameEn: "Biratnagar Metropolitan City", nameNe: "विराटनगर महानगरपालिका", type: "metropolitan" as const },
    { districtId: distMap["Sunsari"], nameEn: "Itahari Sub-Metropolitan City", nameNe: "इटहरी उपमहानगरपालिका", type: "sub_metropolitan" as const },
    { districtId: distMap["Jhapa"], nameEn: "Birtamod Municipality", nameNe: "बिर्तामोड नगरपालिका", type: "municipality" as const },
    { districtId: distMap["Kavrepalanchok"], nameEn: "Dhulikhel Municipality", nameNe: "धुलिखेल नगरपालिका", type: "municipality" as const },
    { districtId: distMap["Nuwakot"], nameEn: "Bidur Municipality", nameNe: "बिदुर नगरपालिका", type: "municipality" as const },
    { districtId: distMap["Makwanpur"], nameEn: "Hetauda Sub-Metropolitan City", nameNe: "हेटौंडा उपमहानगरपालिका", type: "sub_metropolitan" as const },
    { districtId: distMap["Parsa"], nameEn: "Birgunj Metropolitan City", nameNe: "बीरगंज महानगरपालिका", type: "metropolitan" as const },
  ];

  const insertedMunicipalities = await db.insert(municipalities).values(municipalitiesData).returning();
  console.log("✅ Municipalities seeded:", insertedMunicipalities.length);

  const muniMap = Object.fromEntries(
    insertedMunicipalities.map((m) => [`${m.nameEn}`, m.id])
  );

  // ------------------------------------------------------------------
  // 5. AGRI OFFICES
  // ------------------------------------------------------------------
  await db.insert(agriOffices).values([
    {
      name: "NPPRC Central Laboratory",
      level: "npprc",
      districtId: distMap["Kathmandu"],
      municipalityId: muniMap["Kathmandu Metropolitan City"],
      phone: "01-5522001",
      whatsappNo: "9841001111",
      email: "lab@npprc.gov.np",
      address: "Khumaltar, Lalitpur",
      isActive: true,
    },
    {
      name: "Kathmandu District Agriculture Office",
      level: "district",
      districtId: distMap["Kathmandu"],
      municipalityId: muniMap["Kathmandu Metropolitan City"],
      phone: "01-4412345",
      email: "dao.kathmandu@agri.gov.np",
      address: "Singha Durbar Area",
      isActive: true,
    },
    {
      name: "Lalitpur District Agriculture Office",
      level: "district",
      districtId: distMap["Lalitpur"],
      municipalityId: muniMap["Lalitpur Metropolitan City"],
      phone: "01-5523456",
      email: "dao.lalitpur@agri.gov.np",
      isActive: true,
    },
    {
      name: "Chitwan District Agriculture Office",
      level: "district",
      districtId: distMap["Chitwan"],
      municipalityId: muniMap["Bharatpur Metropolitan City"],
      phone: "056-520123",
      email: "dao.chitwan@agri.gov.np",
      isActive: true,
    },
    {
      name: "Kaski District Agriculture Office",
      level: "district",
      districtId: distMap["Kaski"],
      municipalityId: muniMap["Pokhara Metropolitan City"],
      phone: "061-520456",
      email: "dao.kaski@agri.gov.np",
      isActive: true,
    },
    {
      name: "Bharatpur Agriculture Service Center",
      level: "municipal",
      districtId: distMap["Chitwan"],
      municipalityId: muniMap["Bharatpur Metropolitan City"],
      phone: "056-521111",
      isActive: true,
    },
    {
      name: "Pokhara Agriculture Service Center",
      level: "municipal",
      districtId: distMap["Kaski"],
      municipalityId: muniMap["Pokhara Metropolitan City"],
      phone: "061-521222",
      isActive: true,
    },
    {
      name: "Biratnagar Regional Lab",
      level: "npprc",
      districtId: distMap["Morang"],
      municipalityId: muniMap["Biratnagar Metropolitan City"],
      phone: "021-525555",
      email: "lab.biratnagar@npprc.gov.np",
      isActive: true,
    },
    {
      name: "Hetauda Agriculture Office",
      level: "district",
      districtId: distMap["Makwanpur"],
      municipalityId: muniMap["Hetauda Sub-Metropolitan City"],
      phone: "057-520789",
      isActive: true,
    },
    {
      name: "Dhulikhel Sub-Office",
      level: "sub_office",
      districtId: distMap["Kavrepalanchok"],
      municipalityId: muniMap["Dhulikhel Municipality"],
      phone: "011-490123",
      isActive: true,
    },
  ]);
  console.log("✅ Agri offices seeded");

  // ------------------------------------------------------------------
  // 6. STAFF PROFILES
  // ------------------------------------------------------------------
  const offices = await db.select().from(agriOffices);
  const officeMap = Object.fromEntries(offices.map((o) => [o.name, o.id]));

  await db.insert(staffProfiles).values([
    { userId: "user_admin_01", officeId: officeMap["NPPRC Central Laboratory"], districtId: distMap["Kathmandu"] },
    { userId: "user_scientist_01", officeId: officeMap["NPPRC Central Laboratory"], districtId: distMap["Kathmandu"] },
    { userId: "user_lab_01", officeId: officeMap["NPPRC Central Laboratory"], districtId: distMap["Kathmandu"] },
    { userId: "user_lab_02", officeId: officeMap["Biratnagar Regional Lab"], districtId: distMap["Morang"] },
    { userId: "user_office_01", officeId: officeMap["Kathmandu District Agriculture Office"], districtId: distMap["Kathmandu"] },
    { userId: "user_office_02", officeId: officeMap["Lalitpur District Agriculture Office"], districtId: distMap["Lalitpur"] },
    { userId: "user_office_03", officeId: officeMap["Chitwan District Agriculture Office"], districtId: distMap["Chitwan"] },
    { userId: "user_office_04", officeId: officeMap["Kaski District Agriculture Office"], districtId: distMap["Kaski"] },
  ]);
  console.log("✅ Staff profiles seeded");

  // ------------------------------------------------------------------
  // 7. FARMERS (12)
  // ------------------------------------------------------------------
  const farmersData = [
    {
      userId: "user_farmer_01",
      fullName: "Gopal Shrestha",
      phone: "9841000001",
      districtId: distMap["Kathmandu"],
      municipalityId: muniMap["Kathmandu Metropolitan City"],
      wardNo: 5,
      language: "ne" as const,
      smsOptIn: true,
      registeredBy: "user_office_01",
      status: "active" as const,
    },
    {
      userId: "user_farmer_02",
      fullName: "Kamala Devi Poudel",
      phone: "9841000002",
      districtId: distMap["Lalitpur"],
      municipalityId: muniMap["Lalitpur Metropolitan City"],
      wardNo: 8,
      language: "ne" as const,
      registeredBy: "user_office_02",
      status: "active" as const,
    },
    {
      userId: "user_farmer_03",
      fullName: "Ramesh Khadka",
      phone: "9841000003",
      districtId: distMap["Chitwan"],
      municipalityId: muniMap["Bharatpur Metropolitan City"],
      wardNo: 12,
      language: "ne" as const,
      registeredBy: "user_office_03",
      status: "active" as const,
    },
    {
      userId: "user_farmer_04",
      fullName: "Bimala Thapa Magar",
      phone: "9841000004",
      districtId: distMap["Kaski"],
      municipalityId: muniMap["Pokhara Metropolitan City"],
      wardNo: 15,
      language: "ne" as const,
      registeredBy: "user_office_04",
      status: "active" as const,
    },
    {
      userId: "user_farmer_05",
      fullName: "Surya Bahadur Gurung",
      phone: "9841000005",
      districtId: distMap["Kaski"],
      municipalityId: muniMap["Annapurna Rural Municipality"],
      wardNo: 3,
      language: "ne" as const,
      registeredBy: "user_office_04",
      status: "active" as const,
    },
    {
      userId: "user_farmer_06",
      fullName: "Laxmi Devi Shrestha",
      phone: "9841000006",
      districtId: distMap["Bhaktapur"],
      municipalityId: muniMap["Bhaktapur Municipality"],
      wardNo: 4,
      language: "ne" as const,
      registeredBy: "user_office_01",
      status: "active" as const,
    },
    {
      userId: "user_farmer_07",
      fullName: "Prakash Adhikari",
      phone: "9841000007",
      districtId: distMap["Makwanpur"],
      municipalityId: muniMap["Hetauda Sub-Metropolitan City"],
      wardNo: 7,
      language: "ne" as const,
      registeredBy: "user_office_01",
      status: "active" as const,
    },
    // Additional farmers without linked user (office registered)
    {
      fullName: "Durga Bahadur Tamang",
      phone: "9841000011",
      districtId: distMap["Nuwakot"],
      municipalityId: muniMap["Bidur Municipality"],
      wardNo: 2,
      language: "ne" as const,
      registeredBy: "user_office_01",
      status: "active" as const,
    },
    {
      fullName: "Sarita Kumari Yadav",
      phone: "9841000012",
      districtId: distMap["Parsa"],
      municipalityId: muniMap["Birgunj Metropolitan City"],
      wardNo: 9,
      language: "ne" as const,
      registeredBy: "user_office_03",
      status: "active" as const,
    },
    {
      fullName: "Bishnu Prasad Oli",
      phone: "9841000013",
      districtId: distMap["Morang"],
      municipalityId: muniMap["Biratnagar Metropolitan City"],
      wardNo: 6,
      language: "ne" as const,
      registeredBy: "user_lab_02",
      status: "active" as const,
    },
    {
      fullName: "Maya Devi Limbu",
      phone: "9841000014",
      districtId: distMap["Jhapa"],
      municipalityId: muniMap["Birtamod Municipality"],
      wardNo: 11,
      language: "ne" as const,
      registeredBy: "user_lab_02",
      status: "active" as const,
    },
    {
      fullName: "Tek Bahadur Rai",
      phone: "9841000015",
      districtId: distMap["Sunsari"],
      municipalityId: muniMap["Itahari Sub-Metropolitan City"],
      wardNo: 5,
      language: "ne" as const,
      registeredBy: "user_lab_02",
      status: "inactive" as const,
    },
  ];

  const insertedFarmers = await db.insert(farmers).values(farmersData).returning();
  console.log("✅ Farmers seeded:", insertedFarmers.length);

  // ------------------------------------------------------------------
  // 8. CROPS (12)
  // ------------------------------------------------------------------
  const cropsData = [
    { nameEn: "Rice", nameNe: "धान", scientificName: "Oryza sativa", category: "Cereal", season: "Monsoon", isActive: true },
    { nameEn: "Maize", nameNe: "मकै", scientificName: "Zea mays", category: "Cereal", season: "Summer/Monsoon", isActive: true },
    { nameEn: "Wheat", nameNe: "गहुँ", scientificName: "Triticum aestivum", category: "Cereal", season: "Winter", isActive: true },
    { nameEn: "Potato", nameNe: "आलु", scientificName: "Solanum tuberosum", category: "Tuber", season: "Winter", isActive: true },
    { nameEn: "Tomato", nameNe: "गोलभेंडा", scientificName: "Solanum lycopersicum", category: "Vegetable", season: "Year-round", isActive: true },
    { nameEn: "Cauliflower", nameNe: "काउली", scientificName: "Brassica oleracea var. botrytis", category: "Vegetable", season: "Winter", isActive: true },
    { nameEn: "Cabbage", nameNe: "बन्दा", scientificName: "Brassica oleracea var. capitata", category: "Vegetable", season: "Winter", isActive: true },
    { nameEn: "Chili", nameNe: "खुर्सानी", scientificName: "Capsicum annuum", category: "Spice", season: "Year-round", isActive: true },
    { nameEn: "Onion", nameNe: "प्याज", scientificName: "Allium cepa", category: "Vegetable", season: "Winter", isActive: true },
    { nameEn: "Mustard", nameNe: "तोरी", scientificName: "Brassica juncea", category: "Oilseed", season: "Winter", isActive: true },
    { nameEn: "Finger Millet", nameNe: "कोदो", scientificName: "Eleusine coracana", category: "Cereal", season: "Monsoon", isActive: true },
    { nameEn: "Soybean", nameNe: "भटमास", scientificName: "Glycine max", category: "Legume", season: "Monsoon", isActive: true },
  ];

  const insertedCrops = await db.insert(crops).values(cropsData).returning();
  console.log("✅ Crops seeded:", insertedCrops.length);

  const cropMap = Object.fromEntries(insertedCrops.map((c) => [c.nameEn, c.id]));

  // ------------------------------------------------------------------
  // 9. DISEASES (14)
  // ------------------------------------------------------------------
  const diseasesData = [
    {
      nameEn: "Rice Blast",
      nameNe: "धानको ब्लास्ट",
      pathogenName: "Magnaporthe oryzae",
      pathogenType: "fungus" as const,
      symptoms: "Diamond-shaped lesions with gray centers and brown borders on leaves; neck rot in severe cases.",
      treatment: "Use resistant varieties, balanced fertilizer, and fungicides like Tricyclazole or Carbendazim.",
      isActive: true,
    },
    {
      nameEn: "Bacterial Leaf Blight",
      nameNe: "ब्याक्टेरियल लिफ ब्लाइट",
      pathogenName: "Xanthomonas oryzae pv. oryzae",
      pathogenType: "bacterium" as const,
      symptoms: "Water-soaked lesions starting from leaf tips, turning yellow to white.",
      treatment: "Resistant varieties, copper-based bactericides, avoid excess nitrogen.",
      isActive: true,
    },
    {
      nameEn: "Late Blight of Potato",
      nameNe: "आलुको लेट ब्लाइट",
      pathogenName: "Phytophthora infestans",
      pathogenType: "fungus" as const,
      symptoms: "Dark water-soaked lesions on leaves, white sporulation under humid conditions, tuber rot.",
      treatment: "Resistant varieties, fungicides (Metalaxyl, Mancozeb), proper spacing.",
      isActive: true,
    },
    {
      nameEn: "Early Blight of Tomato",
      nameNe: "गोलभेंडाको अर्ली ब्लाइट",
      pathogenName: "Alternaria solani",
      pathogenType: "fungus" as const,
      symptoms: "Concentric ring lesions (target spots) on leaves, stem cankers, fruit rot.",
      treatment: "Crop rotation, fungicides (Chlorothalonil, Azoxystrobin).",
      isActive: true,
    },
    {
      nameEn: "Powdery Mildew",
      nameNe: "पाउडरी मिल्ड्यु",
      pathogenName: "Erysiphe spp. / Podosphaera spp.",
      pathogenType: "fungus" as const,
      symptoms: "White powdery growth on leaves, stems and fruits; leaves may yellow and drop.",
      treatment: "Sulfur or potassium bicarbonate sprays, improve air circulation.",
      isActive: true,
    },
    {
      nameEn: "Downy Mildew",
      nameNe: "डाउनी मिल्ड्यु",
      pathogenName: "Peronospora / Plasmopara spp.",
      pathogenType: "fungus" as const,
      symptoms: "Yellow patches on upper leaf surface, grayish-purple growth underneath.",
      treatment: "Resistant varieties, copper fungicides, reduce humidity.",
      isActive: true,
    },
    {
      nameEn: "Fusarium Wilt",
      nameNe: "फ्युजेरियम विल्ट",
      pathogenName: "Fusarium oxysporum",
      pathogenType: "fungus" as const,
      symptoms: "Yellowing and wilting of leaves, vascular browning, plant death.",
      treatment: "Resistant varieties, soil solarization, avoid continuous cropping.",
      isActive: true,
    },
    {
      nameEn: "Bacterial Wilt",
      nameNe: "ब्याक्टेरियल विल्ट",
      pathogenName: "Ralstonia solanacearum",
      pathogenType: "bacterium" as const,
      symptoms: "Sudden wilting of plants, bacterial ooze from cut stems.",
      treatment: "Resistant varieties, crop rotation, soil amendments.",
      isActive: true,
    },
    {
      nameEn: "Anthracnose",
      nameNe: "एन्थ्राक्नोज",
      pathogenName: "Colletotrichum spp.",
      pathogenType: "fungus" as const,
      symptoms: "Sunken dark lesions on fruits, leaves and stems.",
      treatment: "Fungicides, remove infected plant debris, resistant varieties.",
      isActive: true,
    },
    {
      nameEn: "Root Knot Nematode",
      nameNe: "रुट नट नेमाटोड",
      pathogenName: "Meloidogyne spp.",
      pathogenType: "nematode" as const,
      symptoms: "Galls on roots, stunted growth, yellowing of plants.",
      treatment: "Crop rotation with non-hosts, organic amendments, nematicides if severe.",
      isActive: true,
    },
    {
      nameEn: "Yellow Mosaic Virus",
      nameNe: "येलो मोजेक भाइरस",
      pathogenName: "Begomovirus",
      pathogenType: "virus" as const,
      symptoms: "Yellow mosaic pattern on leaves, stunted growth, reduced yield.",
      treatment: "Control whitefly vectors, resistant varieties, remove infected plants.",
      isActive: true,
    },
    {
      nameEn: "Cercospora Leaf Spot",
      nameNe: "सर्कोस्पोरा लिफ स्पट",
      pathogenName: "Cercospora spp.",
      pathogenType: "fungus" as const,
      symptoms: "Circular to irregular spots with gray centers and dark borders.",
      treatment: "Fungicides, proper spacing, remove infected leaves.",
      isActive: true,
    },
    {
      nameEn: "Clubroot",
      nameNe: "क्लबरुट",
      pathogenName: "Plasmodiophora brassicae",
      pathogenType: "other" as const,
      symptoms: "Swollen, club-shaped roots, stunted growth, wilting in hot weather.",
      treatment: "Lime application to raise pH, resistant varieties, long rotation.",
      isActive: true,
    },
    {
      nameEn: "Sheath Blight of Rice",
      nameNe: "धानको सिथ ब्लाइट",
      pathogenName: "Rhizoctonia solani",
      pathogenType: "fungus" as const,
      symptoms: "Oval lesions on leaf sheaths, later spreading to leaves; can cause lodging.",
      treatment: "Fungicides (Validamycin, Hexaconazole), avoid excess nitrogen, wider spacing.",
      isActive: true,
    },
  ];

  const insertedDiseases = await db.insert(diseases).values(diseasesData).returning();
  console.log("✅ Diseases seeded:", insertedDiseases.length);

  const diseaseMap = Object.fromEntries(insertedDiseases.map((d) => [d.nameEn, d.id]));

  // ------------------------------------------------------------------
  // 10. CROP–DISEASE relations
  // ------------------------------------------------------------------
  await db.insert(cropDiseases).values([
    { cropId: cropMap["Rice"], diseaseId: diseaseMap["Rice Blast"], description: "Most destructive disease of rice in Nepal." },
    { cropId: cropMap["Rice"], diseaseId: diseaseMap["Bacterial Leaf Blight"] },
    { cropId: cropMap["Rice"], diseaseId: diseaseMap["Sheath Blight of Rice"] },
    { cropId: cropMap["Potato"], diseaseId: diseaseMap["Late Blight of Potato"] },
    { cropId: cropMap["Potato"], diseaseId: diseaseMap["Early Blight of Tomato"] }, // Alternaria also on potato
    { cropId: cropMap["Tomato"], diseaseId: diseaseMap["Early Blight of Tomato"] },
    { cropId: cropMap["Tomato"], diseaseId: diseaseMap["Bacterial Wilt"] },
    { cropId: cropMap["Tomato"], diseaseId: diseaseMap["Fusarium Wilt"] },
    { cropId: cropMap["Tomato"], diseaseId: diseaseMap["Powdery Mildew"] },
    { cropId: cropMap["Chili"], diseaseId: diseaseMap["Anthracnose"] },
    { cropId: cropMap["Chili"], diseaseId: diseaseMap["Bacterial Wilt"] },
    { cropId: cropMap["Cauliflower"], diseaseId: diseaseMap["Clubroot"] },
    { cropId: cropMap["Cabbage"], diseaseId: diseaseMap["Clubroot"] },
    { cropId: cropMap["Mustard"], diseaseId: diseaseMap["Downy Mildew"] },
    { cropId: cropMap["Soybean"], diseaseId: diseaseMap["Yellow Mosaic Virus"] },
    { cropId: cropMap["Maize"], diseaseId: diseaseMap["Cercospora Leaf Spot"] },
  ]);
  console.log("✅ Crop-Disease relations seeded");

  // ------------------------------------------------------------------
  // 11. DISEASE REPORTS (12)
  // ------------------------------------------------------------------
  const reportsData = [
    {
      reportCode: "RPT-2026-0001",
      createdBy: "user_farmer_01",
      cropId: cropMap["Rice"],
      suspectedDiseaseId: diseaseMap["Rice Blast"],
      symptomsText: "Leaf spots with gray centers appearing after heavy rain. Several plants showing neck infection.",
      severity: "high" as const,
      observedOn: new Date("2026-07-15"),
      districtId: distMap["Kathmandu"],
      municipalityId: muniMap["Kathmandu Metropolitan City"],
      wardNo: 5,
      latitude: "27.717200",
      longitude: "85.324000",
      channel: "web" as const,
      status: "resolved" as const,
      assignedTo: "user_scientist_01",
      resolutionNote: "Confirmed Rice Blast. Recommended Tricyclazole spray and resistant variety for next season.",
    },
    {
      reportCode: "RPT-2026-0002",
      createdBy: "user_farmer_03",
      cropId: cropMap["Potato"],
      suspectedDiseaseId: diseaseMap["Late Blight of Potato"],
      symptomsText: "Dark lesions on leaves spreading rapidly in the last 3 days. White growth visible on underside.",
      severity: "high" as const,
      observedOn: new Date("2026-02-10"),
      districtId: distMap["Chitwan"],
      municipalityId: muniMap["Bharatpur Metropolitan City"],
      wardNo: 12,
      latitude: "27.680000",
      longitude: "84.430000",
      channel: "office_assisted" as const,
      status: "sample_requested" as const,
      assignedTo: "user_office_03",
    },
    {
      reportCode: "RPT-2026-0003",
      createdBy: "user_farmer_04",
      cropId: cropMap["Tomato"],
      suspectedDiseaseId: diseaseMap["Early Blight of Tomato"],
      symptomsText: "Target-like spots on lower leaves. Some fruits also showing dark lesions.",
      severity: "moderate" as const,
      observedOn: new Date("2026-05-20"),
      districtId: distMap["Kaski"],
      municipalityId: muniMap["Pokhara Metropolitan City"],
      wardNo: 15,
      channel: "web" as const,
      status: "under_review" as const,
      assignedTo: "user_office_04",
    },
    {
      reportCode: "RPT-2026-0004",
      createdBy: "user_farmer_02",
      cropId: cropMap["Chili"],
      suspectedDiseaseId: diseaseMap["Anthracnose"],
      symptomsText: "Sunken circular spots on ripening fruits. Fruits rotting and dropping.",
      severity: "high" as const,
      observedOn: new Date("2026-08-05"),
      districtId: distMap["Lalitpur"],
      municipalityId: muniMap["Lalitpur Metropolitan City"],
      wardNo: 8,
      channel: "sms" as const,
      status: "submitted" as const,
    },
    {
      reportCode: "RPT-2026-0005",
      createdBy: "user_farmer_05",
      cropId: cropMap["Rice"],
      suspectedDiseaseId: diseaseMap["Sheath Blight of Rice"],
      symptomsText: "Oval lesions on leaf sheaths near water line. Plants starting to lodge in some patches.",
      severity: "moderate" as const,
      observedOn: new Date("2026-08-12"),
      districtId: distMap["Kaski"],
      municipalityId: muniMap["Annapurna Rural Municipality"],
      wardNo: 3,
      channel: "web" as const,
      status: "under_review" as const,
      assignedTo: "user_office_04",
    },
    {
      reportCode: "RPT-2026-0006",
      createdBy: "user_farmer_06",
      cropId: cropMap["Cauliflower"],
      suspectedDiseaseId: diseaseMap["Clubroot"],
      symptomsText: "Plants wilting during day, recovering at night. Roots are swollen and club-shaped when uprooted.",
      severity: "high" as const,
      observedOn: new Date("2026-01-18"),
      districtId: distMap["Bhaktapur"],
      municipalityId: muniMap["Bhaktapur Municipality"],
      wardNo: 4,
      channel: "office_assisted" as const,
      status: "resolved" as const,
      assignedTo: "user_scientist_01",
      resolutionNote: "Confirmed Clubroot. Advised liming and 4-year rotation away from brassicas.",
    },
    {
      reportCode: "RPT-2026-0007",
      createdBy: "user_farmer_07",
      cropId: cropMap["Tomato"],
      suspectedDiseaseId: diseaseMap["Bacterial Wilt"],
      symptomsText: "Sudden wilting of entire plants. Cut stem shows bacterial ooze in water test.",
      severity: "high" as const,
      observedOn: new Date("2026-06-22"),
      districtId: distMap["Makwanpur"],
      municipalityId: muniMap["Hetauda Sub-Metropolitan City"],
      wardNo: 7,
      channel: "web" as const,
      status: "sample_requested" as const,
      assignedTo: "user_office_01",
    },
    {
      reportCode: "RPT-2026-0008",
      createdBy: "user_farmer_01",
      cropId: cropMap["Maize"],
      suspectedDiseaseId: diseaseMap["Cercospora Leaf Spot"],
      symptomsText: "Grayish rectangular lesions on leaves. Lower leaves more affected.",
      severity: "low" as const,
      observedOn: new Date("2026-07-28"),
      districtId: distMap["Kathmandu"],
      municipalityId: muniMap["Kirtipur Municipality"],
      wardNo: 2,
      channel: "web" as const,
      status: "closed" as const,
      resolutionNote: "Mild infection. Recommended removal of lower infected leaves and balanced NPK.",
    },
    {
      reportCode: "RPT-2026-0009",
      createdBy: "user_farmer_03",
      cropId: cropMap["Potato"],
      suspectedDiseaseId: diseaseMap["Early Blight of Tomato"],
      symptomsText: "Concentric spots on leaves. Some tubers showing dry rot symptoms in storage.",
      severity: "moderate" as const,
      observedOn: new Date("2026-03-05"),
      districtId: distMap["Chitwan"],
      municipalityId: muniMap["Ratnanagar Municipality"],
      wardNo: 4,
      channel: "office_assisted" as const,
      status: "under_review" as const,
      assignedTo: "user_office_03",
    },
    {
      reportCode: "RPT-2026-0010",
      createdBy: "user_farmer_04",
      cropId: cropMap["Chili"],
      suspectedDiseaseId: diseaseMap["Bacterial Wilt"],
      symptomsText: "Plants wilting without yellowing. Roots appear healthy but stem base has soft rot.",
      severity: "high" as const,
      observedOn: new Date("2026-09-01"),
      districtId: distMap["Kaski"],
      municipalityId: muniMap["Pokhara Metropolitan City"],
      wardNo: 17,
      channel: "web" as const,
      status: "submitted" as const,
    },
    {
      reportCode: "RPT-2026-0011",
      createdBy: "user_farmer_02",
      cropId: cropMap["Rice"],
      suspectedDiseaseId: diseaseMap["Bacterial Leaf Blight"],
      symptomsText: "Yellow to white lesions starting from leaf tips and margins. Spreading after continuous rain.",
      severity: "moderate" as const,
      observedOn: new Date("2026-08-18"),
      districtId: distMap["Lalitpur"],
      municipalityId: muniMap["Godawari Municipality"],
      wardNo: 6,
      channel: "sms" as const,
      status: "under_review" as const,
      assignedTo: "user_office_02",
    },
    {
      reportCode: "RPT-2026-0012",
      createdBy: "user_farmer_05",
      cropId: cropMap["Soybean"],
      suspectedDiseaseId: diseaseMap["Yellow Mosaic Virus"],
      symptomsText: "Yellow mosaic pattern on young leaves. Plants are stunted and flowering poorly.",
      severity: "moderate" as const,
      observedOn: new Date("2026-07-30"),
      districtId: distMap["Kaski"],
      municipalityId: muniMap["Annapurna Rural Municipality"],
      wardNo: 1,
      channel: "web" as const,
      status: "submitted" as const,
    },
  ];

  const insertedReports = await db.insert(diseaseReports).values(reportsData).returning();
  console.log("✅ Disease reports seeded:", insertedReports.length);

  // ------------------------------------------------------------------
  // 12. SAMPLES (10)
  // ------------------------------------------------------------------
  const samplesData = [
    {
      sampleCode: "SMP-2026-0001",
      reportId: insertedReports[0].id,
      farmerId: insertedFarmers[0].id,
      cropId: cropMap["Rice"],
      submittedBy: "user_office_01",
      originDistrictId: distMap["Kathmandu"],
      originMuniId: muniMap["Kathmandu Metropolitan City"],
      latitude: "27.717200",
      longitude: "85.324000",
      collectedOn: new Date("2026-07-16"),
      dispatchedOn: new Date("2026-07-17"),
      receivedAt: new Date("2026-07-18"),
      receivedBy: "user_lab_01",
      testType: "both" as const,
      status: "released" as const,
    },
    {
      sampleCode: "SMP-2026-0002",
      reportId: insertedReports[1].id,
      farmerId: insertedFarmers[2].id,
      cropId: cropMap["Potato"],
      submittedBy: "user_office_03",
      originDistrictId: distMap["Chitwan"],
      originMuniId: muniMap["Bharatpur Metropolitan City"],
      collectedOn: new Date("2026-02-12"),
      dispatchedOn: new Date("2026-02-13"),
      receivedAt: new Date("2026-02-14"),
      receivedBy: "user_lab_01",
      testType: "conventional" as const,
      status: "testing" as const,
    },
    {
      sampleCode: "SMP-2026-0003",
      reportId: insertedReports[6].id,
      farmerId: insertedFarmers[6].id,
      cropId: cropMap["Tomato"],
      submittedBy: "user_office_01",
      originDistrictId: distMap["Makwanpur"],
      originMuniId: muniMap["Hetauda Sub-Metropolitan City"],
      collectedOn: new Date("2026-06-24"),
      dispatchedOn: new Date("2026-06-25"),
      receivedAt: new Date("2026-06-26"),
      receivedBy: "user_lab_01",
      testType: "molecular" as const,
      status: "result_ready" as const,
    },
    {
      sampleCode: "SMP-2026-0004",
      reportId: insertedReports[5].id,
      farmerId: insertedFarmers[5].id,
      cropId: cropMap["Cauliflower"],
      submittedBy: "user_office_01",
      originDistrictId: distMap["Bhaktapur"],
      originMuniId: muniMap["Bhaktapur Municipality"],
      collectedOn: new Date("2026-01-20"),
      dispatchedOn: new Date("2026-01-21"),
      receivedAt: new Date("2026-01-22"),
      receivedBy: "user_lab_01",
      testType: "conventional" as const,
      status: "released" as const,
    },
    {
      sampleCode: "SMP-2026-0005",
      farmerId: insertedFarmers[9].id, // no linked report
      cropId: cropMap["Chili"],
      submittedBy: "user_lab_02",
      originDistrictId: distMap["Morang"],
      originMuniId: muniMap["Biratnagar Metropolitan City"],
      collectedOn: new Date("2026-08-10"),
      dispatchedOn: new Date("2026-08-11"),
      receivedAt: new Date("2026-08-12"),
      receivedBy: "user_lab_02",
      testType: "both" as const,
      status: "received" as const,
    },
    {
      sampleCode: "SMP-2026-0006",
      reportId: insertedReports[2].id,
      farmerId: insertedFarmers[3].id,
      cropId: cropMap["Tomato"],
      submittedBy: "user_office_04",
      originDistrictId: distMap["Kaski"],
      originMuniId: muniMap["Pokhara Metropolitan City"],
      collectedOn: new Date("2026-05-22"),
      status: "registered" as const,
      testType: "conventional" as const,
    },
    {
      sampleCode: "SMP-2026-0007",
      reportId: insertedReports[8].id,
      farmerId: insertedFarmers[2].id,
      cropId: cropMap["Potato"],
      submittedBy: "user_office_03",
      originDistrictId: distMap["Chitwan"],
      originMuniId: muniMap["Ratnanagar Municipality"],
      collectedOn: new Date("2026-03-07"),
      dispatchedOn: new Date("2026-03-08"),
      status: "in_transit" as const,
      testType: "conventional" as const,
    },
    {
      sampleCode: "SMP-2026-0008",
      farmerId: insertedFarmers[10].id,
      cropId: cropMap["Rice"],
      submittedBy: "user_lab_02",
      originDistrictId: distMap["Jhapa"],
      originMuniId: muniMap["Birtamod Municipality"],
      collectedOn: new Date("2026-08-20"),
      receivedAt: new Date("2026-08-22"),
      receivedBy: "user_lab_02",
      testType: "molecular" as const,
      status: "testing" as const,
    },
    {
      sampleCode: "SMP-2026-0009",
      reportId: insertedReports[3].id,
      farmerId: insertedFarmers[1].id,
      cropId: cropMap["Chili"],
      submittedBy: "user_office_02",
      originDistrictId: distMap["Lalitpur"],
      originMuniId: muniMap["Lalitpur Metropolitan City"],
      collectedOn: new Date("2026-08-07"),
      status: "registered" as const,
      testType: "conventional" as const,
    },
    {
      sampleCode: "SMP-2026-0010",
      farmerId: insertedFarmers[7].id,
      cropId: cropMap["Mustard"],
      submittedBy: "user_office_01",
      originDistrictId: distMap["Nuwakot"],
      originMuniId: muniMap["Bidur Municipality"],
      collectedOn: new Date("2026-02-15"),
      dispatchedOn: new Date("2026-02-16"),
      receivedAt: new Date("2026-02-17"),
      receivedBy: "user_lab_01",
      testType: "both" as const,
      status: "result_ready" as const,
    },
  ];

  const insertedSamples = await db.insert(samples).values(samplesData).returning();
  console.log("✅ Samples seeded:", insertedSamples.length);

  // ------------------------------------------------------------------
  // 13. SAMPLE STATUS HISTORY
  // ------------------------------------------------------------------
  await db.insert(sampleStatusHistory).values([
    { sampleId: insertedSamples[0].id, oldStatus: null, newStatus: "registered", changedBy: "user_office_01", note: "Sample registered at field" },
    { sampleId: insertedSamples[0].id, oldStatus: "registered", newStatus: "in_transit", changedBy: "user_office_01", note: "Dispatched to central lab" },
    { sampleId: insertedSamples[0].id, oldStatus: "in_transit", newStatus: "received", changedBy: "user_lab_01", note: "Received in good condition" },
    { sampleId: insertedSamples[0].id, oldStatus: "received", newStatus: "testing", changedBy: "user_lab_01" },
    { sampleId: insertedSamples[0].id, oldStatus: "testing", newStatus: "result_ready", changedBy: "user_lab_01" },
    { sampleId: insertedSamples[0].id, oldStatus: "result_ready", newStatus: "released", changedBy: "user_scientist_01", note: "Result verified and released" },

    { sampleId: insertedSamples[1].id, oldStatus: null, newStatus: "registered", changedBy: "user_office_03" },
    { sampleId: insertedSamples[1].id, oldStatus: "registered", newStatus: "in_transit", changedBy: "user_office_03" },
    { sampleId: insertedSamples[1].id, oldStatus: "in_transit", newStatus: "received", changedBy: "user_lab_01" },
    { sampleId: insertedSamples[1].id, oldStatus: "received", newStatus: "testing", changedBy: "user_lab_01" },

    { sampleId: insertedSamples[2].id, oldStatus: null, newStatus: "registered", changedBy: "user_office_01" },
    { sampleId: insertedSamples[2].id, oldStatus: "registered", newStatus: "in_transit", changedBy: "user_office_01" },
    { sampleId: insertedSamples[2].id, oldStatus: "in_transit", newStatus: "received", changedBy: "user_lab_01" },
    { sampleId: insertedSamples[2].id, oldStatus: "received", newStatus: "testing", changedBy: "user_lab_01" },
    { sampleId: insertedSamples[2].id, oldStatus: "testing", newStatus: "result_ready", changedBy: "user_lab_01" },

    { sampleId: insertedSamples[3].id, oldStatus: null, newStatus: "registered", changedBy: "user_office_01" },
    { sampleId: insertedSamples[3].id, oldStatus: "registered", newStatus: "received", changedBy: "user_lab_01" },
    { sampleId: insertedSamples[3].id, oldStatus: "received", newStatus: "testing", changedBy: "user_lab_01" },
    { sampleId: insertedSamples[3].id, oldStatus: "testing", newStatus: "result_ready", changedBy: "user_lab_01" },
    { sampleId: insertedSamples[3].id, oldStatus: "result_ready", newStatus: "released", changedBy: "user_scientist_01" },
  ]);
  console.log("✅ Sample status history seeded");

  // ------------------------------------------------------------------
  // 14. LAB RESULTS
  // ------------------------------------------------------------------
  await db.insert(labResults).values([
    {
      sampleId: insertedSamples[0].id,
      diseaseId: diseaseMap["Rice Blast"],
      findingText: "Microscopic examination and culture confirmed Magnaporthe oryzae. PCR positive for blast pathogen.",
      method: "both" as const,
      recommendation: "Apply Tricyclazole 75% WP @ 0.6 g/L. Use resistant varieties (e.g. Sabitri, Hardinath) next season. Avoid excessive nitrogen.",
      enteredBy: "user_lab_01",
      verifiedBy: "user_scientist_01",
      verifiedAt: new Date("2026-07-20"),
      releasedBy: "user_scientist_01",
      releasedAt: new Date("2026-07-20"),
    },
    {
      sampleId: insertedSamples[2].id,
      diseaseId: diseaseMap["Bacterial Wilt"],
      findingText: "Bacterial streaming positive. PCR confirmed Ralstonia solanacearum (Race 1).",
      method: "molecular" as const,
      recommendation: "Uproot and destroy infected plants. Avoid continuous solanaceous crops. Apply bleaching powder in soil. Use resistant rootstocks if grafting.",
      enteredBy: "user_lab_01",
      verifiedBy: "user_scientist_01",
      verifiedAt: new Date("2026-06-28"),
    },
    {
      sampleId: insertedSamples[3].id,
      diseaseId: diseaseMap["Clubroot"],
      findingText: "Root galls characteristic of Plasmodiophora brassicae confirmed by microscopy.",
      method: "conventional" as const,
      recommendation: "Raise soil pH to 7.2 with agricultural lime. Practice 4–5 year rotation excluding brassicas. Use resistant varieties where available.",
      enteredBy: "user_lab_01",
      verifiedBy: "user_scientist_01",
      verifiedAt: new Date("2026-01-25"),
      releasedBy: "user_scientist_01",
      releasedAt: new Date("2026-01-25"),
    },
    {
      sampleId: insertedSamples[9].id,
      diseaseId: diseaseMap["Downy Mildew"],
      findingText: "Sporangiophores of Peronospora observed on lower leaf surface. Mild infection.",
      method: "conventional" as const,
      recommendation: "Improve air circulation. Apply copper oxychloride or metalaxyl-based fungicide if weather remains humid.",
      enteredBy: "user_lab_01",
      verifiedBy: "user_scientist_01",
      verifiedAt: new Date("2026-02-20"),
    },
  ]);
  console.log("✅ Lab results seeded");

  // ------------------------------------------------------------------
  // 15. QUERIES + MESSAGES
  // ------------------------------------------------------------------
  const insertedQueries = await db.insert(queries).values([
    {
      farmerId: insertedFarmers[0].id,
      createdBy: "user_farmer_01",
      reportId: insertedReports[0].id,
      cropId: cropMap["Rice"],
      subject: "Follow-up on Rice Blast treatment timing",
      status: "answered" as const,
    },
    {
      farmerId: insertedFarmers[2].id,
      createdBy: "user_farmer_03",
      reportId: insertedReports[1].id,
      cropId: cropMap["Potato"],
      subject: "When will sample result be ready?",
      status: "open" as const,
    },
    {
      farmerId: insertedFarmers[3].id,
      createdBy: "user_farmer_04",
      cropId: cropMap["Tomato"],
      subject: "Best fungicide for early blight in rainy season",
      status: "answered" as const,
    },
    {
      farmerId: insertedFarmers[5].id,
      createdBy: "user_farmer_06",
      reportId: insertedReports[5].id,
      cropId: cropMap["Cauliflower"],
      subject: "How long should I wait before planting brassicas again?",
      status: "answered" as const,
    },
    {
      farmerId: insertedFarmers[1].id,
      createdBy: "user_farmer_02",
      cropId: cropMap["Chili"],
      subject: "Anthracnose appearing again after spray – what to do?",
      status: "open" as const,
    },
    {
      farmerId: insertedFarmers[4].id,
      createdBy: "user_farmer_05",
      cropId: cropMap["Rice"],
      subject: "Is sheath blight spreading to neighboring plots?",
      status: "closed" as const,
    },
  ]).returning();

  await db.insert(queryMessages).values([
    {
      queryId: insertedQueries[0].id,
      senderId: "user_farmer_01",
      body: "Namaste, the lab recommended Tricyclazole. How many days after rain should I spray?",
    },
    {
      queryId: insertedQueries[0].id,
      senderId: "user_scientist_01",
      body: "Namaste Gopal ji. Spray as soon as the weather clears and leaves are dry. Ideally within 24–48 hours after rain stops. Repeat after 10–12 days if needed.",
    },
    {
      queryId: insertedQueries[1].id,
      senderId: "user_farmer_03",
      body: "Sample was collected on 12 Feb. Any update on the result?",
    },
    {
      queryId: insertedQueries[2].id,
      senderId: "user_farmer_04",
      body: "Rain is continuous. Which fungicide is safer and more effective for early blight?",
    },
    {
      queryId: insertedQueries[2].id,
      senderId: "user_office_04",
      body: "You can use Chlorothalonil or Azoxystrobin. Azoxystrobin has better rain-fastness. Follow label dose and pre-harvest interval.",
    },
    {
      queryId: insertedQueries[3].id,
      senderId: "user_farmer_06",
      body: "Lab confirmed clubroot. How many years should I avoid cauliflower and cabbage?",
    },
    {
      queryId: insertedQueries[3].id,
      senderId: "user_scientist_01",
      body: "Minimum 4 years, preferably 5. You can grow cereals, potato or legumes in between. Also apply lime to raise pH.",
    },
    {
      queryId: insertedQueries[4].id,
      senderId: "user_farmer_02",
      body: "I sprayed last week but new spots are still appearing on fruits. Should I change chemical?",
    },
    {
      queryId: insertedQueries[5].id,
      senderId: "user_farmer_05",
      body: "My neighbor’s field also has similar symptoms. Should we report together?",
    },
    {
      queryId: insertedQueries[5].id,
      senderId: "user_office_04",
      body: "Yes, please ask your neighbor to also submit a report or visit the office. Collective action helps in management.",
    },
  ]);
  console.log("✅ Queries & messages seeded");

  console.log("🎉 Seed completed successfully!");
}

seed()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
