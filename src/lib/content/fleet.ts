import type { Vehicle } from "./types";

// Ordered by the Fleet display lineup, independently of seat count or catalogue status.
const fleetOrder = new Map([
  ["cars", 0],
  ["toyota-innova", 1],
  ["force-urbania", 2],
  ["force-urbania-16", 3],
  ["traveller-12-seater", 4],
  ["traveller-14-seater", 4],
  ["traveller-17-seater", 5],
  ["traveller-19-seater", 6],
  ["traveller-20-seater", 6],
  ["traveller-26-seater", 7],
  ["bus-49-seater", 8],
  ["bharatbenz-35-seater", 9],
  ["bharatbenz-45-seater", 10],
  ["bharatbenz-53-seater", 11],
]);

export function getPublicFleet(vehicles: readonly Vehicle[]) {
  return vehicles.filter((vehicle) => vehicle.status !== "archived")
    .sort((a, b) => (fleetOrder.get(a.slug) ?? fleetOrder.size) - (fleetOrder.get(b.slug) ?? fleetOrder.size) || a.seats - b.seats);
}
