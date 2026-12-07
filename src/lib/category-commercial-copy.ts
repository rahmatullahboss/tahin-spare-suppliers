/** Category-specific procurement copy. Existing listings are not stock guarantees. */
export type CategoryCommercialCopy = {
  subtitle: string;
  question: string;
  answer: string;
};
const COPY: Readonly<Record<string, CategoryCommercialCopy>> = {
  turbocharger: {
    subtitle: "Browse marine exhaust-gas turbochargers by maker and model. Request a matching unit or component quotation.",
    question: "How do I request a marine turbocharger replacement or spare part?",
    answer: "Send the maker, full turbocharger type, specification or HT number, engine model and nameplate photos. Specify whether you need a complete turbocharger or a component such as a rotor or nozzle ring. We can check the requested part against listed equipment; confirm availability, condition, fitment and supporting documentation before purchase.",
  },
  "marine-pump": {
    subtitle: "Browse shipboard cooling, seawater, fuel-transfer and test-pump listings. Request a quote for your required duty.",
    question: "What information is needed for a marine pump quotation?",
    answer: "Specify the liquid and service, pump maker and model, required flow, head or pressure, RPM, connection sizes and material requirements. For fuel-valve test pumps or hydraulic power units, provide the exact equipment reference and pressure requirement instead of relying on a general pump capacity. Confirm the offered unit's configuration, condition and availability.",
  },
  "auxiliary-engine": {
    subtitle: "Compare marine auxiliary diesel engine listings by maker, model and application. Request technical details and a quotation.",
    question: "How do I identify a replacement marine auxiliary engine?",
    answer: "Share the engine maker, complete model and serial number, rated power and RPM, the driven equipment and installation constraints. For a generator application, also send the alternator and electrical requirements. Ask for the offered engine's nameplate, configuration, available condition evidence and current availability before purchase.",
  },
};
export function getCategoryCommercialCopy(slug: string): CategoryCommercialCopy | undefined {
  return Object.hasOwn(COPY, slug) ? COPY[slug] : undefined;
}
