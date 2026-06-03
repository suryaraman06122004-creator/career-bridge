import json
import random

PREFIXES = [
    "National", "Central", "Global", "Royal", "St.", "Sri", "Anna",
    "Bharath", "Vellore", "Madurai", "Coimbatore", "Chennai", "Green",
    "Sunrise", "Unity", "Premier", "Excel", "Alpha", "Omega", "Delta",
]

TYPES = [
    "Engineering College", "Arts & Science College", "Medical College",
    "Law College", "Commerce College", "Polytechnic College",
    "Institute of Technology", "College of Education", "Dental College",
    "Nursing College", "Agricultural College", "Pharmacy College",
]

CITIES = [
    ("Chennai", "Tamil Nadu"), ("Coimbatore", "Tamil Nadu"),
    ("Madurai", "Tamil Nadu"), ("Salem", "Tamil Nadu"),
    ("Trichy", "Tamil Nadu"), ("Erode", "Tamil Nadu"),
    ("Bangalore", "Karnataka"), ("Mysore", "Karnataka"),
    ("Hyderabad", "Telangana"), ("Kochi", "Kerala"),
    ("Thiruvananthapuram", "Kerala"), ("Pune", "Maharashtra"),
    ("Mumbai", "Maharashtra"), ("Delhi", "Delhi"),
    ("Jaipur", "Rajasthan"), ("Lucknow", "Uttar Pradesh"),
    ("Patna", "Bihar"), ("Bhubaneswar", "Odisha"),
    ("Guwahati", "Assam"), ("Indore", "Madhya Pradesh"),
]

random.seed(42)

colleges = []
for i in range(1, 1001):
    city, state = CITIES[i % len(CITIES)]
    prefix = PREFIXES[i % len(PREFIXES)]
    ctype = TYPES[i % len(TYPES)]
    fees = random.choice([25000, 35000, 45000, 55000, 65000, 75000, 85000, 95000, 120000, 150000, 200000, 250000])
    hostel = random.choice([20000, 30000, 40000, 50000, 60000, 70000, 80000])
    mobile = f"9{random.randint(100000000, 999999999)}"

    colleges.append({
        "id": f"college-{i:04d}",
        "name": f"{prefix} {ctype} #{i}",
        "place": f"{city}, {state}",
        "mobileNumber": mobile,
        "feesStructure": f"₹{fees:,} per year",
        "hostelFees": f"₹{hostel:,} per year",
        "photo": f"https://picsum.photos/seed/college{i}/400/250",
    })

out_path = __file__.replace("scripts\\generate-colleges.py", "data\\colleges.json").replace(
    "scripts/generate-colleges.py", "data/colleges.json"
)
import os
base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out_path = os.path.join(base, "data", "colleges.json")

with open(out_path, "w", encoding="utf-8") as f:
    json.dump(colleges, f, indent=2, ensure_ascii=False)

print(f"Generated {len(colleges)} colleges -> {out_path}")
