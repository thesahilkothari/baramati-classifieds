// Editorial descriptions address search intent, not a claim that specific listings are available.
const content = {
  "jobs": {
    title: "Job Vacancies & Hiring in Maharashtra",
    description: "Browse local job vacancies, part-time and full-time work, and employer classifieds in Maharashtra. Check current listings and contact employers directly.",
    introMr: "महाराष्ट्रातील नोकरीच्या संधी, स्थानिक भरती आणि अर्धवेळ व पूर्णवेळ कामांच्या जाहिराती पाहा.",
    tips: "Check the job location, schedule, salary terms and employer identity. Never pay for an interview or share sensitive documents before verifying the employer.",
    localPath: "/baramati/jobs", localLabel: "Jobs in Baramati"
  },
  "real-estate": {
    title: "Property for Sale & Real Estate in Maharashtra",
    description: "Browse houses, flats, plots and commercial property classifieds in Maharashtra. Contact advertisers directly and independently verify property documents.",
    introMr: "महाराष्ट्रातील घर, फ्लॅट, प्लॉट आणि व्यावसायिक मालमत्तेच्या जाहिराती पाहा.",
    tips: "Check ownership, title documents, applicable MahaRERA registration, sanctioned plans, charges and location before paying any advance.",
    localPath: "/baramati/property", localLabel: "Property in Baramati"
  },
  "to-rent-let": {
    title: "Rooms, Flats, PG & Property for Rent in Maharashtra",
    description: "Find rental classifieds for rooms, paying guest accommodation, flats, houses and commercial premises in Maharashtra. Browse current ads by location.",
    introMr: "महाराष्ट्रातील भाड्याने खोली, फ्लॅट, घर, पीजी आणि दुकानांच्या जाहिराती पाहा.",
    tips: "Compare rent, deposit, notice periods, utilities and access to amenities. Visit the premises and verify the owner before transferring money.",
    localPath: "/baramati/rentals", localLabel: "Rooms and flats for rent in Baramati"
  },
  "vehicles": {
    title: "Used Cars, Bikes & Vehicle Classifieds in Maharashtra",
    description: "Browse local vehicle ads in Maharashtra for cars, bikes, two-wheelers and other vehicles. Confirm condition and ownership directly with the advertiser.",
    introMr: "महाराष्ट्रातील जुनी कार, दुचाकी आणि इतर वाहनांच्या जाहिराती पाहा.",
    tips: "Inspect the vehicle personally and check registration, insurance, loan status, transfer paperwork and maintenance history.",
    localPath: "/baramati/used-vehicles", localLabel: "Used cars and bikes in Baramati"
  },
  "electronics": {
    title: "Used Electronics, Mobiles & Appliances in Maharashtra",
    description: "Browse electronics classifieds for mobiles, computers, appliances, accessories and repair services in Maharashtra. Check price and condition before buying.",
    introMr: "महाराष्ट्रातील मोबाईल, संगणक, घरगुती उपकरणे आणि इलेक्ट्रॉनिक वस्तूंच्या जाहिराती पाहा.",
    tips: "Check model, condition, serial number, battery health and proof of purchase. Test second-hand equipment before paying.",
    localPath: "/baramati/electronics", localLabel: "Electronics in Baramati"
  },
  "education": {
    title: "Classes, Courses & Education Classifieds in Maharashtra",
    description: "Discover local classes, tuition, training courses, learning resources and education-related advertisements in Maharashtra.",
    introMr: "महाराष्ट्रातील शिकवणी, क्लासेस, प्रशिक्षण अभ्यासक्रम व शैक्षणिक साहित्याच्या जाहिराती पाहा.",
    tips: "Compare schedules, fees, course content and teacher qualifications; verify any accreditation or certification claims independently.",
    localPath: "/baramati/education", localLabel: "Classes and education in Baramati"
  },
  "agriculture-equipment": {
    title: "Tractors, Farm Machinery & Agriculture Equipment in Maharashtra",
    description: "Browse farm equipment and agriculture machinery classifieds in Maharashtra, including tractors, implements and farm tools when listed.",
    introMr: "महाराष्ट्रातील ट्रॅक्टर, शेती यंत्रे आणि कृषी उपकरणांच्या जाहिराती पाहा.",
    tips: "Inspect the machine, ownership documents, parts availability, service history, operating condition and suitability for your farm.",
    localPath: "/maharashtra/agriculture-equipment", localLabel: "Agriculture equipment in Maharashtra"
  },
  "local-services": {
    title: "Local Service Providers & Repair Services in Maharashtra",
    description: "Browse local service provider classifieds for repairs, household services and business support in Maharashtra. Contact providers to compare scope and charges.",
    introMr: "महाराष्ट्रातील घरगुती सेवा, दुरुस्ती, कौशल्याधारित आणि व्यावसायिक सेवांच्या जाहिराती पाहा.",
    tips: "Confirm the scope, service area, written quotation, required qualifications and payment schedule before hiring.",
    localPath: "/baramati/local-services", localLabel: "Local services in Baramati"
  },
  "business-commercial": {
    title: "Business & Commercial Classifieds in Maharashtra",
    description: "Browse business advertisements, commercial opportunities, goods and business-to-business services in Maharashtra. Verify business and transaction details.",
    introMr: "महाराष्ट्रातील व्यवसाय, व्यावसायिक वस्तू आणि व्यवसायांसाठी सेवांच्या जाहिराती पाहा.",
    tips: "Check business registration, applicable licences, written terms, product specifications and invoices before committing to a transaction."
  }
};

export function getCategorySeo(slug, name) {
  return (Object.prototype.hasOwnProperty.call(content, slug) ? content[slug] : null) || {
    title: `${name} Classified Ads in Maharashtra`,
    description: `Browse active ${name} advertisements in Maharashtra and contact advertisers directly.`,
    introMr: "",
    tips: "Confirm details and independently verify advertisers before making payments."
  };
}
