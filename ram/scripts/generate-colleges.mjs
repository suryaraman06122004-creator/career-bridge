import { writeFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const PREFIXES = [
  "National", "Central", "Global", "Royal", "St.", "Sri", "Anna",
  "Bharath", "Vellore", "Green", "Sunrise", "Unity", "Premier", "Excel",
];
const TYPES = [
  "Engineering College", "Arts & Science College", "Medical College",
  "Law College", "Commerce College", "Polytechnic College",
  "Institute of Technology", "College of Education", "Dental College",
  "Nursing College", "Agricultural College", "Pharmacy College",
];
const CITIES = [
  ["Chennai", "Tamil Nadu"], ["Coimbatore", "Tamil Nadu"], ["Madurai", "Tamil Nadu"],
  ["Salem", "Tamil Nadu"], ["Trichy", "Tamil Nadu"], ["Bangalore", "Karnataka"],
  ["Hyderabad", "Telangana"], ["Kochi", "Kerala"], ["Pune", "Maharashtra"],
  ["Delhi", "Delhi"],
];
const FEES = [25000, 35000, 45000, 55000, 65000, 75000, 85000, 95000, 120000, 150000, 200000, 250000];
const HOSTEL = [20000, 30000, 40000, 50000, 60000, 70000, 80000];

const colleges = [];
for (let i = 1; i <= 1000; i++) {
  const [city, state] = CITIES[i % CITIES.length];
  const fees = FEES[i % FEES.length];
  const hostel = HOSTEL[i % HOSTEL.length];
  const mobile = "9" + String(100000000 + ((i * 7919) % 900000000));
  colleges.push({
    id: "college-" + String(i).padStart(4, "0"),
    name: `${PREFIXES[i % PREFIXES.length]} ${TYPES[i % TYPES.length]} #${i}`,
    place: `${city}, ${state}`,
    mobileNumber: mobile,
    feesStructure: `₹${fees.toLocaleString("en-IN")} per year`,
    hostelFees: `₹${hostel.toLocaleString("en-IN")} per year`,
    photo: `https://picsum.photos/seed/college${i}/400/250`,
  });
}

const outPath = join(__dirname, "..", "data", "colleges.json");
writeFileSync(outPath, JSON.stringify(colleges, null, 2), "utf-8");
console.log(`Generated ${colleges.length} colleges -> ${outPath}`);
