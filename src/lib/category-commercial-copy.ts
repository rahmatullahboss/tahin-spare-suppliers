/** Category-specific procurement copy. Existing listings are not stock guarantees. */
export type CategoryCommercialCopy = {
  subtitle: string;
  question: string;
  answer: string;
};
const COPY: Readonly<Record<string, CategoryCommercialCopy>> = {
  "marine-generator-set": {
    subtitle: "Browse shipboard generator set listings by engine and alternator model. Request a quotation for your vessel's electrical duty.",
    question: "What information is needed for a marine generator set quotation?",
    answer: "Send the engine and alternator maker and model, serial numbers, required kVA or kW, voltage, frequency, RPM, duty and installation requirements. Specify whether the request is for a complete generator set or an individual engine or alternator. Confirm the offered configuration, electrical ratings, condition and available test records.",
  },
  "alternator": {
    subtitle: "Compare marine and industrial alternator listings by maker and model. Request a quotation for your required electrical configuration.",
    question: "How do I identify a matching replacement alternator?",
    answer: "Provide the maker, model and serial number, required kVA, voltage, frequency, phase, RPM, mounting, coupling and excitation requirements. Include nameplate photos and the existing voltage regulator reference if applicable. Confirm the offered alternator's configuration, condition and compatibility before purchase.",
  },
  "navigation-equipment": {
    subtitle: "Browse marine navigation and automation equipment listings by maker and model. Request identification and quotation details for your vessel.",
    question: "What should I provide when enquiring about marine navigation or automation equipment?",
    answer: "Send the maker, exact model, part number, hardware or software revision, serial number, supply voltage and required interfaces where applicable. Specify whether you need a complete unit or replacement module. Confirm compatibility, documented condition and any applicable approval requirements with the responsible vessel personnel before purchase.",
  },
  "marine-gearbox": {
    subtitle: "Compare marine reduction and reverse gearboxes by maker and model. Request a quotation for your propulsion installation.",
    question: "What information is needed to match a marine gearbox?",
    answer: "Send the maker, exact model and serial number, reduction ratio, engine input power and RPM, rotation, coupling and installation dimensions. Include the nameplate and existing gearbox reference. Confirm the offered unit's configuration, condition and available inspection or test records before ordering.",
  },
  "marine-propulsion-engine": {
    subtitle: "Browse marine propulsion engine listings by maker and model. Request a quotation for your vessel's operating requirements.",
    question: "How do I request a matching marine propulsion engine?",
    answer: "Provide the maker, complete engine model and serial number, rated power and RPM, vessel duty, rotation, cooling and installation requirements. Include the gearbox or coupling reference if relevant. Ask for current photos, recorded condition and any documented running hours, inspection or test evidence for the offered engine.",
  },
  "hydraulic-deck-crane-equipment": {
    subtitle: "Browse marine deck crane and hydraulic equipment listings by maker and model. Request a quotation for a complete unit or replacement component.",
    question: "What should I provide when enquiring about marine crane equipment?",
    answer: "For a crane, send the maker, model, serial number, required safe working load, outreach and installation details. For a hydraulic component, provide the part number, pressure, flow and interface details where applicable. Request item-specific condition and documentation; lifting suitability requires verification by qualified personnel against vessel requirements.",
  },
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
