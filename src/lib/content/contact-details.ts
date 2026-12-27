import type { BusinessSettings } from "./types";

type ContactDetails = Pick<BusinessSettings, "phoneDisplay" | "phoneE164" | "whatsappE164" | "email">;

export const defaultContactDetails: ContactDetails = {
  phoneDisplay: "+91 79077 28858",
  phoneE164: "+917907728858",
  whatsappE164: "917907728858",
  email: "happinessprojects.in@gmail.com",
};

const previousNumber = (value: string) => /^(?:91)?(?:8921363027|9544339577)$/.test(value.replace(/\D/g, ""));

// Existing databases can still contain the former public contact details.
export function currentContactDetails(settings: ContactDetails): ContactDetails {
  const useCurrentPhone = previousNumber(settings.phoneDisplay) || previousNumber(settings.phoneE164);
  return {
    phoneDisplay: useCurrentPhone ? defaultContactDetails.phoneDisplay : settings.phoneDisplay,
    phoneE164: useCurrentPhone ? defaultContactDetails.phoneE164 : settings.phoneE164,
    whatsappE164: previousNumber(settings.whatsappE164) ? defaultContactDetails.whatsappE164 : settings.whatsappE164,
    email: settings.email.trim().toLowerCase() === "allinalexmyladoor@gmail.com" ? defaultContactDetails.email : settings.email,
  };
}
