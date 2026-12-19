import { buildPageMetadata } from "./seo";

export const landingPages = {
  baramatiProperty: {
    path: "/baramati/property",
    title: "Property for Sale in Baramati | Flats, Houses & Plots",
    description:
      "Browse property classifieds in Baramati for flats, houses, plots and commercial property. Check current advertisements and contact the advertiser directly.",
    h1: "Property for Sale in Baramati",
    eyebrow: "Baramati Real Estate",
    categorySlug: "real-estate",
    citySlug: "baramati",
    searchHref: "/ads?category=real-estate&city=baramati",
    introEn:
      "Find local property advertisements in Baramati, including flats, houses, plots and commercial property posted by users and reviewed under My Classifieds moderation rules.",
    introMr:
      "बारामतीमध्ये विक्रीसाठी फ्लॅट, घर, प्लॉट व व्यावसायिक मालमत्तेच्या जाहिराती पाहा. मालकीची कागदपत्रे व लागू परवानग्या स्वतंत्रपणे तपासा.",
    note:
      "My Classifieds does not verify title, ownership, RERA status or transaction documents. Buyers and tenants should independently verify all documents before payment.",
    breadcrumb: [
      { name: "Home", path: "/" },
      { name: "Property", path: "/baramati/property" }
    ]
  },
  baramatiJobs: {
    path: "/baramati/jobs",
    title: "Jobs in Baramati | Local Job Vacancies | My Classifieds",
    description:
      "Find local job vacancies in Baramati, including office, retail, field, teaching and service roles when listed. Browse current classifieds or post a hiring ad.",
    h1: "Jobs in Baramati",
    eyebrow: "Local Employment",
    categorySlug: "jobs",
    citySlug: "baramati",
    searchHref: "/ads?category=jobs&city=baramati",
    introEn:
      "Browse user-posted job advertisements in Baramati for local employment and work opportunities. Contact employers directly and verify the role before sharing documents or making any payment.",
    introMr:
      "बारामतीमधील नोकरी व कामाच्या संधींसाठी स्थानिक जाहिराती पाहा. कागदपत्रे किंवा पैसे देण्यापूर्वी नोकरीची व नियोक्त्याची स्वतंत्र खात्री करा.",
    note:
      "Never pay for a job offer without independent verification. My Classifieds does not guarantee employment, salary or employer identity.",
    breadcrumb: [
      { name: "Home", path: "/" },
      { name: "Jobs", path: "/baramati/jobs" }
    ]
  },
  baramatiUsedVehicles: {
    path: "/baramati/used-vehicles",
    title: "Used Cars & Bikes in Baramati | My Classifieds",
    description:
      "Browse approved used vehicle classifieds in Baramati for two-wheelers, cars and local vehicle listings.",
    h1: "Used Cars, Bikes & Vehicles in Baramati",
    eyebrow: "Vehicles",
    categorySlug: "vehicles",
    citySlug: "baramati",
    searchHref: "/ads?category=vehicles&city=baramati",
    introEn:
      "Find used vehicle advertisements in Baramati for two-wheelers, cars and other local vehicle listings. Check documents, ownership and vehicle condition before paying.",
    introMr:
      "बारामतीमधील वापरलेली वाहने, दुचाकी, कार व इतर वाहनांच्या स्थानिक जाहिराती येथे पाहा. पैसे देण्यापूर्वी कागदपत्रे, मालकी व वाहनाची स्थिती तपासा.",
    note:
      "Verify RC, insurance, loan/hypothecation status, challans and physical condition before purchase.",
    breadcrumb: [
      { name: "Home", path: "/" },
      { name: "Used Vehicles", path: "/baramati/used-vehicles" }
    ]
  },
  baramatiLocalServices: {
    path: "/baramati/local-services",
    title: "Local Services & Repairs in Baramati | My Classifieds",
    description:
      "Browse approved local service classifieds in Baramati for household, business, repair and professional services.",
    h1: "Local Services in Baramati",
    eyebrow: "Services Near You",
    categorySlug: "local-services",
    citySlug: "baramati",
    searchHref: "/ads?category=local-services&city=baramati",
    introEn:
      "Discover local service advertisements in Baramati for household help, repairs, business support and professional services. Speak directly with the service provider and agree scope, price and timeline clearly.",
    introMr:
      "बारामतीमधील घरगुती, दुरुस्ती, व्यवसाय सहाय्य व व्यावसायिक सेवांच्या जाहिराती येथे पाहा. सेवा, दर व वेळापत्रक स्पष्टपणे ठरवूनच व्यवहार करा.",
    note:
      "My Classifieds facilitates advertisements only and does not certify service quality, licence or performance.",
    breadcrumb: [
      { name: "Home", path: "/" },
      { name: "Local Services", path: "/baramati/local-services" }
    ]
  },
  baramatiRentals: {
    path: "/baramati/rentals",
    title: "Rooms, PG & Flats for Rent in Baramati | My Classifieds",
    description: "Browse room rental, PG accommodation, flats and houses for rent in Baramati. Compare listed rent, location and amenities or post a rental ad.",
    h1: "Rooms, PG Accommodation & Flats for Rent in Baramati",
    eyebrow: "Rent / Let",
    categorySlug: "to-rent-let",
    citySlug: "baramati",
    searchHref: "/ads?category=to-rent-let&city=baramati",
    introEn: "Looking for a room, paying guest accommodation, flat, house or shop on rent in Baramati? Browse current rental classifieds and contact the advertiser directly. Students and working residents can compare location, rent and facilities where the information has been supplied.",
    introMr: "बारामतीमध्ये भाड्याने खोली, पीजी, फ्लॅट, घर किंवा दुकान शोधत आहात? विद्यार्थी व नोकरी करणाऱ्यांसाठी भाडे, ठिकाण आणि सुविधा यांची माहिती जाहिरातींमधून पाहा.",
    note: "Visit the premises and verify the owner's authority before paying a deposit. Confirm rent, utility charges, notice period and registration requirements for the agreement.",
    breadcrumb: [{ name: "Home", path: "/" }, { name: "Baramati Rentals", path: "/baramati/rentals" }]
  },
  baramatiElectronics: {
    path: "/baramati/electronics",
    title: "Used Mobiles, Electronics & Appliances in Baramati",
    description: "Browse electronics, used mobiles, computers, appliances and repair service classifieds in Baramati. See current ads and contact sellers directly.",
    h1: "Electronics, Used Mobiles & Appliances in Baramati",
    eyebrow: "Buy, sell and repair",
    categorySlug: "electronics",
    citySlug: "baramati",
    searchHref: "/ads?category=electronics&city=baramati",
    introEn: "Browse electronics advertisements in Baramati for mobiles, computers, appliances, accessories and related services when listed. Compare the model, price, condition and any warranty terms before contacting the seller.",
    introMr: "बारामतीतील जुने मोबाईल, संगणक, इलेक्ट्रॉनिक उपकरणे, घरगुती उपकरणे व दुरुस्ती सेवांच्या जाहिराती पाहा. मॉडेल, किंमत आणि वस्तूची स्थिती तपासा.",
    note: "Test the item, check the serial number and proof of purchase. Do not send advance payments to unverified sellers.",
    breadcrumb: [{ name: "Home", path: "/" }, { name: "Baramati Electronics", path: "/baramati/electronics" }]
  },
  baramatiEducation: {
    path: "/baramati/education",
    title: "Tuition, Classes & Education in Baramati | My Classifieds",
    description: "Find Baramati education classifieds for tuition, coaching classes, training courses, educational resources and related opportunities.",
    h1: "Tuition, Classes & Education in Baramati",
    eyebrow: "Learning and training",
    categorySlug: "education",
    citySlug: "baramati",
    searchHref: "/ads?category=education&city=baramati",
    introEn: "Explore education-related advertisements in Baramati, including tuition, coaching, skill training, educational materials and opportunities when available. Compare course content and suitability before speaking with the advertiser.",
    introMr: "बारामतीतील शिकवणी, कोचिंग क्लासेस, कौशल्य प्रशिक्षण, अभ्यासक्रम आणि शैक्षणिक साहित्याच्या उपलब्ध जाहिराती पाहा.",
    note: "Verify qualifications, fees, schedule, refund terms and any certification or admission claims before enrolling.",
    breadcrumb: [{ name: "Home", path: "/" }, { name: "Baramati Education", path: "/baramati/education" }]
  },
  maharashtraAgricultureEquipment: {
    path: "/maharashtra/agriculture-equipment",
    title: "Farm Machinery & Agriculture Equipment in Maharashtra",
    description:
      "Browse approved agriculture equipment classifieds in Maharashtra, including farm machinery and local farm-use equipment listings.",
    h1: "Agriculture Equipment & Farm Machinery in Maharashtra",
    eyebrow: "Farm and Agriculture",
    categorySlug: "agriculture-equipment",
    citySlug: null,
    searchHref: "/ads?category=agriculture-equipment",
    introEn:
      "Browse agriculture equipment advertisements across Maharashtra, including farm machinery and tools posted by users. Check ownership, condition, serviceability and documents before payment.",
    introMr:
      "महाराष्ट्रातील शेती उपकरणे, यंत्रे व farm-use साधनांच्या जाहिराती येथे पाहा. पैसे देण्यापूर्वी मालकी, स्थिती, वापरयोग्यता व कागदपत्रे तपासा.",
    note:
      "Inspect equipment personally where possible and avoid advance payments without reliable verification.",
    breadcrumb: [
      { name: "Home", path: "/" },
      {
        name: "Agriculture Equipment",
        path: "/maharashtra/agriculture-equipment"
      }
    ]
  }
};

export function getLandingPageMetadata(config) {
  return buildPageMetadata({
    title: config.title,
    description: config.description,
    path: config.path
  });
}

export const landingPageSitemapRoutes = Object.values(landingPages).map((page) => page.path);

export const baramatiLandingPages = Object.values(landingPages).filter((page) => page.citySlug === "baramati");
export function getLocalLandingPage(categorySlug, citySlug) {
  return Object.values(landingPages).find((page) => page.citySlug === citySlug && page.categorySlug === categorySlug) || null;
}
