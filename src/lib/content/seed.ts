/**
 * DEMONSTRATION SEED CONTENT
 * ---------------------------------------------------------------
 * Everything here is sample content for presentation. It becomes the Prisma
 * seed and is then fully editable from the admin dashboard.
 * - Prices marked `illustrative: true` are NOT company quotations.
 * - Vehicle registration, luggage and rates are left null on purpose.
 * - Testimonials are marked `demo: true` and must be replaced with real reviews.
 */
import { media } from "./media";
import type {
  BusinessSettings, CateringMenu, Destination, EventCategory, EventPackageTier,
  Faq, PricingRule, Testimonial, TourPackage, Vehicle,
} from "./types";

const illus = (amount: number) => ({ amount, currency: "INR" as const, illustrative: true });

export const settings: BusinessSettings = {
  name: "Happiness Projects",
  tagline: "Events & Tour Planners",
  phoneDisplay: "+91 89213 63027",
  phoneE164: "+918921363027",
  whatsappE164: "918921363027",
  email: "allinalexmyladoor@gmail.com",
  city: "Thrissur",
  region: "Kerala",
  country: "India",
  streetAddress: null,
  geo: { lat: 10.5276, lng: 76.2144 },
  social: {},
};

export const destinations: Destination[] = [
  { slug: "munnar", name: "Munnar", scope: "kerala", state: "Kerala", approxKmFromThrissur: 155, geo: { lat: 10.0889, lng: 77.0595 }, image: media.munnar,
    summary: "Tea-carpeted hills, cool mornings and viewpoints above the clouds." },
  { slug: "alleppey", name: "Alleppey", scope: "kerala", state: "Kerala", approxKmFromThrissur: 125, geo: { lat: 9.4981, lng: 76.3388 }, image: media.alleppey,
    summary: "Slow days on the backwaters aboard a traditional kettuvallam." },
  { slug: "varkala", name: "Varkala", scope: "kerala", state: "Kerala", approxKmFromThrissur: 245, geo: { lat: 8.7379, lng: 76.7163 }, image: media.varkala,
    summary: "Laterite cliffs, sea breeze and sunsets over the Arabian Sea." },
  { slug: "wayanad", name: "Wayanad", scope: "kerala", state: "Kerala", approxKmFromThrissur: 200, geo: { lat: 11.6854, lng: 76.132 }, image: media.wayanad,
    summary: "Misty peaks, waterfalls and forest trails in the Western Ghats." },
  { slug: "thekkady", name: "Thekkady", scope: "kerala", state: "Kerala", approxKmFromThrissur: 190, geo: { lat: 9.6031, lng: 77.1615 }, image: media.thekkady,
    summary: "Periyar's forests, spice gardens and quiet lakeside mornings." },
  { slug: "kochi", name: "Kochi", scope: "kerala", state: "Kerala", approxKmFromThrissur: 80, geo: { lat: 9.9658, lng: 76.2421 }, image: media.kochi,
    summary: "Fishing nets, colonial lanes and the heritage of Fort Kochi." },
  { slug: "kumarakom", name: "Kumarakom", scope: "kerala", state: "Kerala", approxKmFromThrissur: 115, geo: { lat: 9.6175, lng: 76.43 }, image: media.backwaters2,
    summary: "Lakeside calm on Vembanad, birdlife and village canals." },
  { slug: "athirappilly", name: "Athirappilly", scope: "kerala", state: "Kerala", approxKmFromThrissur: 60, geo: { lat: 10.2851, lng: 76.5698 }, image: media.athirappilly,
    summary: "Cascading rainforest waterfalls along the Chalakudy river." },
  { slug: "goa", name: "Goa", scope: "india", state: "Goa", approxKmFromThrissur: 830, geo: { lat: 15.2993, lng: 74.124 }, image: media.goa,
    summary: "Beaches, old churches and easy coastal evenings." },
  { slug: "rajasthan", name: "Rajasthan", scope: "india", state: "Rajasthan", approxKmFromThrissur: 2200, geo: { lat: 24.5854, lng: 73.7125 }, image: media.rajasthan,
    summary: "Palaces, forts and desert colour from Udaipur to Jaipur." },
  { slug: "hampi", name: "Hampi", scope: "india", state: "Karnataka", approxKmFromThrissur: 700, geo: { lat: 15.335, lng: 76.46 }, image: media.hampi,
    summary: "Boulder landscapes and the ruins of the Vijayanagara empire." },
];

export const packages: TourPackage[] = [
  {
    slug: "munnar-escape-3-days", title: "Munnar Escape", locationLabel: "Munnar, Kerala", destinationSlugs: ["munnar"],
    days: 3, nights: 2, categories: ["kerala", "family", "honeymoon", "weekend"], featured: true, status: "published",
    highlights: ["Tea plantations", "Scenic viewpoints", "Waterfalls", "Nature walks"],
    overview: "A gentle escape into the high ranges — tea estates, misty viewpoints and unhurried time in the hills.",
    itinerary: [
      { day: 1, title: "Thrissur → Munnar", description: "Scenic drive up the ghats with waterfall stops on the way. Evening at leisure." },
      { day: 2, title: "Munnar sightseeing", description: "Tea estates, viewpoints and lakes at an easy pace." },
      { day: 3, title: "Munnar → Thrissur", description: "Morning walk among the plantations, then the drive home." },
    ],
    inclusions: ["Private vehicle with driver", "Sightseeing as per itinerary"],
    exclusions: ["Entry tickets", "Meals unless specified", "Personal expenses"],
    startingPrice: illus(8500), image: media.munnar,
  },
  {
    slug: "kerala-backwater-retreat-3-days", title: "Kerala Backwater Retreat", locationLabel: "Alleppey & Kumarakom", destinationSlugs: ["alleppey", "kumarakom"],
    days: 3, nights: 2, categories: ["kerala", "honeymoon", "family"], featured: true, status: "published",
    highlights: ["Houseboat experience", "Village canals", "Lakeside stay"],
    overview: "Drift through palm-fringed canals and watch village life unfold from the deck of a houseboat.",
    itinerary: [
      { day: 1, title: "Thrissur → Kumarakom", description: "Arrive at the lakeside. Sunset by Vembanad." },
      { day: 2, title: "Houseboat day", description: "Board a traditional houseboat and cruise the Alleppey backwaters." },
      { day: 3, title: "Alleppey → Thrissur", description: "Morning by the water, then the drive home." },
    ],
    inclusions: ["Private vehicle with driver", "Houseboat arrangement on request"],
    exclusions: ["Entry tickets", "Personal expenses"],
    startingPrice: illus(11000), image: media.alleppey,
  },
  {
    slug: "wayanad-nature-trails-3-days", title: "Wayanad Nature Trails", locationLabel: "Wayanad, Kerala", destinationSlugs: ["wayanad"],
    days: 3, nights: 2, categories: ["kerala", "group", "family"], featured: true, status: "published",
    highlights: ["Waterfalls", "Mountain viewpoints", "Light adventure"],
    overview: "Forest air, waterfalls and viewpoints across the Western Ghats — ideal for friends and families.",
    itinerary: [
      { day: 1, title: "Thrissur → Wayanad", description: "Drive via the Thamarassery ghat. Evening at leisure." },
      { day: 2, title: "Waterfalls & viewpoints", description: "A full day of nature sights at a comfortable pace." },
      { day: 3, title: "Wayanad → Thrissur", description: "Morning stop, then the return drive." },
    ],
    inclusions: ["Private vehicle with driver", "Sightseeing as per itinerary"],
    exclusions: ["Entry and activity tickets", "Personal expenses"],
    startingPrice: illus(9000), image: media.wayanad,
  },
  {
    slug: "thekkady-wildlife-2-days", title: "Thekkady Wildlife Experience", locationLabel: "Thekkady, Kerala", destinationSlugs: ["thekkady"],
    days: 2, nights: 1, categories: ["kerala", "weekend", "family"], featured: false, status: "published",
    highlights: ["Periyar forests", "Spice plantations", "Local experiences"],
    overview: "A short forest break with spice gardens and the calm of Periyar.",
    itinerary: [
      { day: 1, title: "Thrissur → Thekkady", description: "Arrive by afternoon; spice garden visit." },
      { day: 2, title: "Thekkady → Thrissur", description: "Early nature experience, then the drive back." },
    ],
    inclusions: ["Private vehicle with driver"],
    exclusions: ["Entry and activity tickets", "Personal expenses"],
    startingPrice: illus(6000), image: media.thekkady,
  },
  {
    slug: "kerala-grand-tour-6-days", title: "Kerala Grand Tour", locationLabel: "Munnar · Thekkady · Alleppey · Kochi", destinationSlugs: ["munnar", "thekkady", "alleppey", "kochi"],
    days: 6, nights: 5, categories: ["kerala", "family", "group"], featured: true, status: "published",
    highlights: ["Hills, forest, backwaters & heritage", "Houseboat day", "Fort Kochi walk"],
    overview: "The classic Kerala circuit in one unhurried journey — from tea hills to backwaters to the old port of Kochi.",
    itinerary: [
      { day: 1, title: "Thrissur → Munnar", description: "Drive into the high ranges." },
      { day: 2, title: "Munnar", description: "Tea estates and viewpoints." },
      { day: 3, title: "Munnar → Thekkady", description: "Spice country and Periyar." },
      { day: 4, title: "Thekkady → Alleppey", description: "Down to the backwaters." },
      { day: 5, title: "Alleppey → Kochi", description: "Fort Kochi heritage and fishing nets." },
      { day: 6, title: "Kochi → Thrissur", description: "Return home." },
    ],
    inclusions: ["Private vehicle with driver", "Sightseeing as per itinerary"],
    exclusions: ["Entry tickets", "Personal expenses"],
    startingPrice: illus(24000), image: media.backwaters2,
  },
  {
    slug: "goa-holiday-escape-4-days", title: "Goa Holiday Escape", locationLabel: "Goa", destinationSlugs: ["goa"],
    days: 4, nights: 3, categories: ["india", "group", "honeymoon"], featured: true, status: "published",
    highlights: ["Beaches", "Old Goa sightseeing", "Leisure time"],
    overview: "Sun, sand and the slow rhythm of the Konkan coast — arranged end to end from Kerala.",
    itinerary: [
      { day: 1, title: "Arrival in Goa", description: "Check in and an evening on the beach." },
      { day: 2, title: "North Goa", description: "Beaches and forts." },
      { day: 3, title: "South Goa & Old Goa", description: "Churches, heritage and quieter shores." },
      { day: 4, title: "Departure", description: "Return journey." },
    ],
    inclusions: ["Local transfers and sightseeing"],
    exclusions: ["Travel to Goa unless arranged", "Entry tickets", "Personal expenses"],
    startingPrice: illus(15000), image: media.goa,
  },
];

// Keep the existing booking slugs when a vehicle’s public name or seating changes.
export const vehicles: Vehicle[] = [
  { slug: "force-urbania", name: "Urbania 12", category: "van", seats: 12, luggage: null, airConditioned: null, status: "active",
    amenities: ["Premium cabin"], suitableFor: ["Family holidays", "Airport pickups", "Corporate guests"],
    summary: "Give your group a comfortable start to a Kerala holiday, from the airport pickup to the last resort transfer.", image: media.traveller, startingPrice: null },
  { slug: "traveller-14-seater", name: "Traveller 12", category: "traveller", seats: 12, luggage: null, airConditioned: null, status: "active",
    amenities: ["Pushback seats", "Music system"], suitableFor: ["Family day trips", "Pilgrimages", "Weekend getaways"],
    summary: "Keep the family together for temple visits, sightseeing stops, or a weekend away in one vehicle.", image: media.traveller, startingPrice: null },
  { slug: "traveller-17-seater", name: "Traveller 17", category: "traveller", seats: 17, luggage: null, airConditioned: null, status: "active",
    amenities: ["Pushback seats", "Music system"], suitableFor: ["Wedding transfers", "Team outings", "Group sightseeing"],
    summary: "A practical choice for moving a mid-sized group between hotels, venues, and sightseeing stops.", image: media.traveller, startingPrice: null },
  { slug: "traveller-20-seater", name: "Traveller 19", category: "traveller", seats: 19, luggage: null, airConditioned: null, status: "active",
    amenities: [], suitableFor: ["Family reunions", "Group day trips", "Multi-stop tours"],
    summary: "Travel together across longer itineraries with enough seats for larger family parties and tour groups.", image: media.traveller, startingPrice: null },
  { slug: "traveller-26-seater", name: "Traveller 26", category: "traveller", seats: 26, luggage: null, airConditioned: null, status: "active",
    amenities: ["Pushback seats", "Music system"], suitableFor: ["School and college trips", "Event shuttles", "Large family groups"],
    summary: "Take a larger party in one vehicle for campus trips, event shuttles, or a family celebration.", image: media.traveller, startingPrice: null },
  { slug: "bus-49-seater", name: "Bus 49", category: "bus", seats: 49, luggage: null, airConditioned: null, status: "active",
    amenities: ["Luggage space", "Music system"], suitableFor: ["Institutional tours", "Wedding transport", "Large group trips"],
    summary: "Keep large groups on one schedule for coach tours, wedding transfers, and trips between cities.", image: media.bus, startingPrice: null },
  { slug: "force-urbania-16", name: "Urbania 16", category: "van", seats: 16, luggage: null, airConditioned: null, status: "active",
    amenities: [], suitableFor: ["Corporate retreats", "Resort transfers", "Private group tours"],
    summary: "An Urbania for larger private groups travelling together on resort transfers, retreats, and tours across Kerala.", image: media.traveller, startingPrice: null },
  { slug: "toyota-innova", name: "Innova Crysta", category: "muv", seats: 7, luggage: null, airConditioned: null, status: "active",
    amenities: ["Spacious cabin"], suitableFor: ["Family holidays", "Airport transfers", "Business trips"],
    summary: "A versatile choice for families who want more room on airport runs, hill-station drives, and multi-stop holidays.", image: media.muv, startingPrice: null },
  { slug: "cars", name: "Compact Sedan", category: "car", seats: 4, luggage: null, airConditioned: null, status: "active",
    amenities: [], suitableFor: ["City transfers", "Couples’ getaways", "Small families"],
    summary: "A straightforward choice for couples and small families heading to the airport, a hotel, or a day out in the city.", image: media.muv, startingPrice: null },
  { slug: "bharatbenz-35-seater", name: "BharatBenz 35", category: "bus", seats: 35, luggage: null, airConditioned: null, status: "active",
    amenities: [], suitableFor: ["Corporate groups", "Wedding shuttles", "Organised day tours"],
    summary: "A touring coach for groups moving between hotels, venues, and sightseeing stops on a shared itinerary.", image: media.bus, startingPrice: null },
  { slug: "bharatbenz-45-seater", name: "BharatBenz 45", category: "bus", seats: 45, luggage: null, airConditioned: null, status: "active",
    amenities: [], suitableFor: ["Conference groups", "Wedding guests", "Multi-day tours"],
    summary: "Bring a larger group together for conference transfers, wedding travel, and multi-day tours across Kerala.", image: media.bus, startingPrice: null },
  { slug: "bharatbenz-53-seater", name: "BharatBenz Glider 53", category: "bus", seats: 53, luggage: null, airConditioned: null, status: "active",
    amenities: [], suitableFor: ["Large event groups", "Institutional trips", "Intercity tours"],
    summary: "A 53-seat coach for coordinating transport for large guest lists, student groups, and intercity tour parties.", image: media.bus, startingPrice: null },
];

export const eventCategories: EventCategory[] = [
  { slug: "weddings", name: "Weddings", image: media.weddingStage, summary: "End-to-end wedding planning — stage, décor, catering and guest logistics.", services: ["Stage & mandap", "Floral décor", "Catering", "Guest transport"] },
  { slug: "engagements", name: "Engagements", image: media.floralArch, summary: "Elegant engagement settings, from intimate to grand.", services: ["Stage design", "Florals", "Catering"] },
  { slug: "baptism-first-communion", name: "Baptism & First Communion", image: media.reception, summary: "Graceful décor and hospitality for sacred family occasions.", services: ["Church & hall décor", "Catering", "Cake tables"] },
  { slug: "birthdays", name: "Birthdays", image: media.birthday, summary: "Themed birthday celebrations for every age.", services: ["Theme décor", "Balloon art", "Catering"] },
  { slug: "receptions-anniversaries", name: "Receptions & Anniversaries", image: media.reception, summary: "Evenings designed around light, florals and good food.", services: ["Venue styling", "Lighting", "Catering"] },
  { slug: "kerala-sadya", name: "Catering & Kerala Sadya", image: media.sadya, summary: "Traditional sadya and custom menus for every occasion.", services: ["Sadya on banana leaf", "Veg & non-veg menus", "Live counters"] },
  { slug: "corporate", name: "Corporate & Private Events", image: media.kathakali, summary: "Offsites, cultural evenings and private gatherings.", services: ["Planning", "Cultural performances", "Transport"] },
];

export const eventTiers: EventPackageTier[] = [
  { slug: "essential", name: "Essential Celebration", summary: "Beautiful basics, thoughtfully coordinated.", inclusions: ["Stage décor", "Standard florals", "Coordination on the day"], startingPrice: null },
  { slug: "signature", name: "Signature Celebration", summary: "Our most-requested balance of décor and hospitality.", inclusions: ["Custom stage design", "Premium florals", "Lighting", "Catering coordination"], startingPrice: null },
  { slug: "grand", name: "Grand Celebration", summary: "Statement décor and full-service hospitality.", inclusions: ["Bespoke stage & entrance", "Lighting design", "Catering", "Guest transport add-on"], startingPrice: null },
  { slug: "bespoke", name: "Bespoke Celebration", summary: "Designed from a blank page around your story.", inclusions: ["Dedicated planner", "Concept & moodboard", "Everything, tailored"], startingPrice: null },
];

export const cateringMenus: CateringMenu[] = [
  { slug: "traditional-sadya", name: "Traditional Kerala Sadya", diet: "veg", sample: true, image: media.sadya, pricePerPerson: null,
    description: "The classic feast on a banana leaf.", sampleDishes: ["Avial", "Sambar", "Thoran", "Olan", "Kalan", "Pal payasam"] },
  { slug: "wedding-feast", name: "Wedding Feast", diet: "mixed", sample: true, image: media.reception, pricePerPerson: null,
    description: "A celebratory spread for wedding receptions.", sampleDishes: ["Appam & stew", "Biryani", "Fish moilee", "Assorted desserts"] },
];

export const testimonials: Testimonial[] = [
  { demo: true, name: "Sample review", context: "Family tour · Munnar", quote: "Demonstration review — the team will replace this with genuine customer feedback before launch." },
  { demo: true, name: "Sample review", context: "Wedding · Thrissur", quote: "Demonstration review — real, consented reviews will appear here." },
  { demo: true, name: "Sample review", context: "Group trip · Goa", quote: "Demonstration review — real, consented reviews will appear here." },
];

export const faqs: Faq[] = [
  { q: "Is submitting an enquiry the same as a confirmed booking?", a: "No. Every enquiry is reviewed by our team. We confirm vehicle availability, share an official quotation and confirm your booking only after we speak with you." },
  { q: "Do you take payments online?", a: "No. We don't take payments on this website. Once you approve a quotation, our team will arrange the advance payment with you directly." },
  { q: "Do you arrange tours outside Kerala?", a: "Yes. Kerala is home, but we arrange journeys across India — Goa, Karnataka, Tamil Nadu, Rajasthan, Hyderabad and more." },
  { q: "Can I customise a package?", a: "Every package can be adjusted — dates, stops, vehicle and pace. Tell us what you have in mind and we'll shape the plan with you." },
  { q: "Do you handle both the event and guest transport?", a: "Yes. We can coordinate décor, catering and guest transport — including bridal cars, shuttles, Travellers and buses — under one plan." },
  { q: "How accurate is the trip cost estimate?", a: "It's indicative only. Final pricing depends on the exact route, dates, tolls, parking and vehicle availability, and is confirmed in our official quotation." },
];

/** DEMO RATES — placeholders so the estimator can be demonstrated. Replace in admin before launch. */
export const pricingRules: PricingRule[] = [
  { vehicleSlug: "cars", ratePerKm: 14, minKmPerDay: 250, driverAllowancePerDay: 700, nightChargePerNight: 300, demo: true },
  { vehicleSlug: "toyota-innova", ratePerKm: 19, minKmPerDay: 250, driverAllowancePerDay: 800, nightChargePerNight: 300, demo: true },
  { vehicleSlug: "force-urbania", ratePerKm: 30, minKmPerDay: 250, driverAllowancePerDay: 1000, nightChargePerNight: 400, demo: true },
  { vehicleSlug: "traveller-17-seater", ratePerKm: 27, minKmPerDay: 250, driverAllowancePerDay: 1000, nightChargePerNight: 400, demo: true },
  { vehicleSlug: "traveller-26-seater", ratePerKm: 34, minKmPerDay: 300, driverAllowancePerDay: 1100, nightChargePerNight: 500, demo: true },
  { vehicleSlug: "bus-49-seater", ratePerKm: 55, minKmPerDay: 300, driverAllowancePerDay: 1500, nightChargePerNight: 700, demo: true },
];

export const decorations: import("./types").DecorationItem[] = [
  { id: "d1", title: "Floral canopy ceremony", category: "Wedding stages", image: media.weddingStage },
  { id: "d2", title: "White floral archway", category: "Floral décor", image: media.floralArch },
  { id: "d3", title: "Draped outdoor reception", category: "Receptions", image: media.reception },
  { id: "d4", title: "Balloon birthday setting", category: "Birthday themes", image: media.birthday },
  { id: "d5", title: "Kerala cultural evening", category: "Traditional Kerala", image: media.kathakali },
  { id: "d6", title: "Sunset cliff-top setting", category: "Outdoor events", image: media.eventBeach },
];
