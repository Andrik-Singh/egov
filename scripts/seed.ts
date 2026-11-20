import "dotenv/config";
import { auth } from "../src/lib/auth";
import { db } from "../src/lib/db";
import {
  crops,
  diseases,
  districts,
  municipalities,
  userRoles,
} from "../src/lib/db/schema/business-schema";

async function main() {
  console.log("Seeding reference data...");

  // Seed crops (tomato, potato first as per BUILD-PLAN)
  await db
    .insert(crops)
    .values([
      { nameEn: "Tomato", nameNe: "गोलभेडा" },
      { nameEn: "Potato", nameNe: "आलु" },
      { nameEn: "Rice", nameNe: "धान" },
      { nameEn: "Maize", nameNe: "मकै" },
      { nameEn: "Wheat", nameNe: "गहुँ" },
      { nameEn: "Cauliflower", nameNe: "काउली" },
      { nameEn: "Cabbage", nameNe: "बन्दा" },
      { nameEn: "Bitter Gourd", nameNe: "करेला" },
    ])
    .onConflictDoNothing();

  console.log("Crops seeded.");

  // Seed a few common diseases
  await db
    .insert(diseases)
    .values([
      {
        nameEn: "Late Blight",
        nameNe: "पछिल्लो झुल्सा",
        pathogenName: "Phytophthora infestans",
        pathogenType: "fungus",
      },
      {
        nameEn: "Early Blight",
        nameNe: "अर्ली ब्लाइट",
        pathogenName: "Alternaria solani",
        pathogenType: "fungus",
      },
      {
        nameEn: "Bacterial Wilt",
        nameNe: "ब्याक्टेरियल विल्ट",
        pathogenName: "Ralstonia solanacearum",
        pathogenType: "bacterium",
      },
      {
        nameEn: "Tomato Mosaic Virus",
        nameNe: "टमेटो मोझेक भाइरस",
        pathogenName: "Tomato mosaic virus",
        pathogenType: "virus",
      },
      {
        nameEn: "Potato Virus Y",
        nameNe: "पटेटो भाइरस Y",
        pathogenName: "Potato virus Y",
        pathogenType: "virus",
      },
      {
        nameEn: "Root Knot Nematode",
        nameNe: "रुट नट नेमाटोड",
        pathogenName: "Meloidogyne spp.",
        pathogenType: "nematode",
      },
    ])
    .onConflictDoNothing();

  console.log("Diseases seeded.");

  // Seed a few districts (sample - NPPRC will provide full list)
  await db
    .insert(districts)
    .values([
      { nameEn: "Kathmandu", nameNe: "काठमाडौं", province: "Bagmati" },
      { nameEn: "Lalitpur", nameNe: "ललितपुर", province: "Bagmati" },
      { nameEn: "Bhaktapur", nameNe: "भक्तपुर", province: "Bagmati" },
      { nameEn: "Kavrepalanchok", nameNe: "काभ्रेपलान्चोक", province: "Bagmati" },
      { nameEn: "Sindhupalchok", nameNe: "सिन्धुपाल्चोक", province: "Bagmati" },
      { nameEn: "Dolakha", nameNe: "दोलखा", province: "Bagmati" },
      { nameEn: "Ramechhap", nameNe: "रामेछाप", province: "Bagmati" },
      { nameEn: "Sindhuli", nameNe: "सिन्धुली", province: "Bagmati" },
      { nameEn: "Makwanpur", nameNe: "मकवानपुर", province: "Bagmati" },
      { nameEn: "Chitwan", nameNe: "चितवन", province: "Bagmati" },
    ])
    .onConflictDoNothing();

  console.log("Districts seeded.");

  // Seed a few municipalities (sample)
  await db
    .insert(municipalities)
    .values([
      {
        districtId: 1,
        nameEn: "Kathmandu Metropolitan City",
        nameNe: "काठमाडौं महानगरपालिका",
        type: "metropolitan",
      },
      {
        districtId: 2,
        nameEn: "Lalitpur Metropolitan City",
        nameNe: "ललितपुर महानगरपालिका",
        type: "metropolitan",
      },
      {
        districtId: 3,
        nameEn: "Bhaktapur Municipality",
        nameNe: "भक्तपुर नगरपालिका",
        type: "municipality",
      },
      {
        districtId: 4,
        nameEn: "Dhulikhel Municipality",
        nameNe: "धुलिखेल नगरपालिका",
        type: "municipality",
      },
      {
        districtId: 5,
        nameEn: "Barhabise Municipality",
        nameNe: "बारहबिसे नगरपालिका",
        type: "municipality",
      },
    ])
    .onConflictDoNothing();

  console.log("Municipalities seeded.");

  // Create first administrator
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@npprc.gov.np";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";
  const adminName = "NPPRC Admin";

  console.log(`Creating admin user: ${adminEmail}`);

  try {
    const res = await auth.api.signUpEmail({
      body: {
        name: adminName,
        email: adminEmail,
        password: adminPassword,
      },
    });

    await db
      .insert(userRoles)
      .values({ userId: res.user.id, roles: "admin" })
      .onConflictDoNothing();

    console.log("First administrator created and granted admin role.");
    console.log(`Email: ${adminEmail}`);
    console.log(`Password: ${adminPassword}`);
    console.log("IMPORTANT: Change the password after first login!");
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("UNIQUE constraint failed")
    ) {
      console.log("Admin user already exists, skipping.");
    } else {
      throw error;
    }
  }

  console.log("Seeding complete!");
}

main()
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exit(1);
  })
  .finally(() => {
    process.exit(0);
  });
