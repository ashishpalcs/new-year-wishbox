import "server-only";
import { headers } from "next/headers";
import { keyedHash } from "./auth";
import { hit } from "./store";

// Generous on purpose: hostels, offices and mobile networks share one address.
const RULES = {
  create: { max: 20, minutes: 60 },
  gift: { max: 60, minutes: 60 },
  code: { max: 20, minutes: 15 },
};

export async function allowed(action: keyof typeof RULES) {
  const h = await headers();
  const ip = h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const { max, minutes } = RULES[action];
  return (await hit(keyedHash(`ip-${action}`, ip), minutes)) <= max;
}
