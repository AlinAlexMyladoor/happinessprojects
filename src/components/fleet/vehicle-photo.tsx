import type { Vehicle } from "@/lib/content/types";

const studioVehicles = new Set([
  "cars",
  "toyota-innova",
  "force-urbania",
  "force-urbania-16",
  "traveller-14-seater",
  "traveller-17-seater",
  "traveller-20-seater",
  "traveller-26-seater",
  "bus-49-seater",
  "bharatbenz-35-seater",
  "bharatbenz-45-seater",
  "bharatbenz-53-seater",
]);

const studioByCategory = {
  car: "cars",
  muv: "toyota-innova",
  traveller: "traveller-17-seater",
  van: "force-urbania",
  bus: "bus-49-seater",
};

const referencePhotos: Partial<Record<string, string>> = {
  "force-urbania": "urbania-12-reference",
  "traveller-26-seater": "traveller-26-reference",
  "bharatbenz-53-seater": "glider-53-reference",
  "traveller-12-seater": "traveller-14-seater",
  "traveller-19-seater": "traveller-20-seater",
};

export function VehiclePhoto({ vehicle, className }: { vehicle: Vehicle; className?: string }) {
  const { image, category, slug } = vehicle;
  const uploaded = image.src?.startsWith("/media/") ? image.src : undefined;
  const file = referencePhotos[slug] ?? (studioVehicles.has(slug) ? slug : studioByCategory[category]);
  const studio = `/journey/fleet/studio/${file}.webp`;

  return (
    <img key={slug} src={uploaded ?? studio} alt="" className={className}
      onError={(event) => {
        const photo = event.currentTarget;
        if (uploaded && photo.getAttribute("src") === uploaded) photo.src = studio;
      }} />
  );
}
