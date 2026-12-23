import {
  Armchair, Bus, Calendar, Car, Compass, Globe, Heart, MapPin, MapPinned,
  Mountain, PartyPopper, Route, Sparkles, Users,
} from "lucide-react";

export const services = [
  {
    kind: "VEHICLE",
    title: "Vehicle Booking",
    lines: ["Vehicle", "Booking"],
    category: "Transport",
    summary: ["Chauffeur-driven cars, coaches", "and Tempo Travellers"],
    description: "Share your pickup point, destination and group size. We’ll help you choose a vehicle for the route.",
    offerings: [
      { label: "Chauffeur-driven cars", icon: Car },
      { label: "Tempo Travellers", icon: Armchair },
      { label: "Tourist buses", icon: Bus },
      { label: "Airport transfers", icon: MapPin },
      { label: "Outstation journeys", icon: Route },
    ],
    photos: [
      { src: "/journey/services/vehicles.webp", caption: "Coach travel", alt: "A white tourist coach on a tree-lined road" },
      { src: "/story/bend.webp", caption: "Hill routes", alt: "A van rounding a bend in a forested hillside" },
      { src: "/landing/kerala-van-interior.jpg", caption: "Inside the cabin", alt: "Rows of cream seats beside panoramic windows in a passenger van" },
    ],
    icon: "M12 29H6V18Q6 16 9 16H14L23 6Q24 5 26 5H50L61 16H68Q74 16 76 22V29H70M24 29H57M14 16H61M37 10V22M33 25H36M11 29a6 6 0 1 0 12 0a6 6 0 1 0-12 0M58 29a6 6 0 1 0 12 0a6 6 0 1 0-12 0",
    href: "/fleet",
    catalogueLabel: "View the fleet",
  },
  {
    kind: "TOUR",
    title: "Tour Packages",
    lines: ["Tour", "Packages"],
    category: "Travel",
    summary: ["Domestic and international trips", "for families and groups"],
    description: "Tell us where you’d like to go and how much time you have. We’ll plan the stops around your interests.",
    offerings: [
      { label: "Domestic and international tours", icon: Globe },
      { label: "Sightseeing and day trips", icon: MapPinned },
      { label: "Pilgrimage tours", icon: Mountain },
      { label: "School, college and industrial visits", icon: Bus },
      { label: "Corporate, family and group travel", icon: Users },
    ],
    photos: [
      { src: "/journey/services/tours.webp", caption: "The tea hills", alt: "A traveller overlooking misty green hills" },
      { src: "/landing/kerala-athirappilly.jpg", caption: "Forest waterfalls", alt: "A waterfall cascading through dense green forest" },
      { src: "/story/lagoon.webp", caption: "Backwater evenings", alt: "An illuminated houseboat on still water at dusk" },
    ],
    icon: "M3 37 21 19 26 23M3 37H68M17 37 42 5 56 25M43 29 60 16 77 37",
    href: "/packages",
    catalogueLabel: "View tour packages",
  },
  {
    kind: "EVENT",
    title: "Event Management",
    lines: ["Event", "Management"],
    category: "Celebrations",
    summary: ["Weddings, birthdays and", "corporate gatherings"],
    description: "Start with the occasion, date and guest count. We’ll help you plan a setting that suits your gathering.",
    offerings: [
      { label: "Weddings", icon: Heart },
      { label: "Corporate events", icon: Users },
      { label: "Birthday celebrations", icon: PartyPopper },
      { label: "Special occasions", icon: Sparkles },
    ],
    photos: [
      { src: "/journey/services/events.webp", caption: "Garden ceremonies", alt: "A floral wedding arch with seating at sunset" },
      { src: "/landing/kerala-event-backwater.jpg", caption: "By the water", alt: "A draped wedding pavilion beside the backwaters" },
      { src: "/story/wedding.webp", caption: "Evening receptions", alt: "A couple walking through a garden reception lit by chandeliers" },
    ],
    icon: "M24 6H56Q60 6 60 10V37Q60 39 57 39H23Q20 39 20 36V10Q20 6 24 6ZM20 15H60M30 2V10M50 2V10M40 19 42 24 48 24 43 28 45 34 40 30 35 34 37 28 32 24 38 24Z",
    href: "/events",
    catalogueLabel: "View event services",
  },
  {
    kind: "PLAN",
    title: "Plan With Us",
    lines: ["Plan", "With Us"],
    category: "Enquiries",
    summary: ["Bring your trip, transport", "and event plans together"],
    description: "Planning a celebration away from home? Share the dates and location so we can coordinate guest travel with the event.",
    offerings: [
      { label: "Tour packages", icon: Compass },
      { label: "Vehicle booking", icon: Car },
      { label: "Event management", icon: Calendar },
    ],
    photos: [
      { src: "/journey/services/backwaters.webp", caption: "The backwaters", alt: "A houseboat on the Kerala backwaters at sunset" },
      { src: "/story/hills.webp", caption: "Tea garden walks", alt: "A path through tea gardens in the early morning mist" },
      { src: "/landing/kerala-event-beach.jpg", caption: "Coastal celebrations", alt: "A flower-covered arch facing the sea at sunset" },
    ],
    icon: "M11 3H69V37H11ZM11 4 40 26 69 4",
    href: "/contact",
    catalogueLabel: "Contact us",
  },
] as const;

export const servicePhones = [
  { display: "+91 79077 28858", href: "tel:+917907728858" },
  { display: "+91 95443 39577", href: "tel:+919544339577" },
];

export type Service = (typeof services)[number];
