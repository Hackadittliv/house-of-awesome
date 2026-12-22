import pageFaqsData from "../../content/page-faqs.json";
import { formatDuration, site } from "@/lib/content";
import { membershipStatus } from "@/lib/membership-sales";
import type { FaqItem, Service } from "@/lib/types";

export type PageFaqKey = keyof typeof pageFaqsData;

export function getPageFaqs(key: PageFaqKey): FaqItem[] {
  if (key !== "medlemskap") return pageFaqsData[key];
  return pageFaqsData[key].map(item => item.id === "medlemskap-bindning"
    ? { ...item, answer: membershipStatus() + " " + item.answer }
    : item);
}

/**
 * Bygger tre faktabaserade frågor direkt ur tjänstens verifierade katalogdata.
 */
export function getServiceFaqs(service: Service): FaqItem[] {
  const duration = formatDuration(service);
  const priceText = service.priceLabel
    ? `Priset är ${service.priceLabel}.`
    : "Pris och upplägg lämnas enligt förfrågan innan du bokar.";
  const durationText = duration ? `Ett pass är ${duration}. ` : "";
  const locationText =
    service.location === "digital"
      ? "Samtalet sker digitalt via videosamtal så att du kan delta oavsett var du bor."
      : `Besöket sker på plats hos ${site.name} på ${site.address.street} i ${site.address.city}.`;

  const bookingAnswer = service.bookable
    ? `Du bokar en ledig tid direkt online via bokningsknappen på sidan. Bokning och betalning hanteras hos ${site.operator.legalName}, som driver ${site.name}. ${locationText}`
    : `Den här tjänsten bokas efter en kort förfrågan eller via ett kostnadsfritt inledande videosamtal på 10 minuter där vi hittar en tid som passar. ${locationText}`;

  const preparationAnswer = service.healthDeclaration
    ? "Före din första session i tryckkammaren fyller du i en hälsodeklaration som vi går igenom tillsammans innan du börjar. Vid symtom eller diagnos ska du alltid kontakta vården för medicinsk bedömning."
    : service.slug === "vitamindropp"
      ? "Intravenös vitaminbehandling är ett medicinskt ingrepp och erbjuds endast när ansvarig, behörig vårdgivare bedömer att det är lämpligt. Indikation, risker, interaktioner och kontraindikationer gås igenom före behandling, som ges av legitimerad personal."
      : service.slug === "blodprov"
        ? "Vilka prover som erbjuds beror på din frågeställning, ansvarig vårdgivare och laboratoriets utbud. Du får information om syfte, metod, begränsningar och pris före beställning, och provtagning utförs av behörig personal när det krävs."
        : `${service.points.join(". ")}. Vid medicinska symtom eller diagnos hänvisar vi alltid till vården.`;

  return [
    {
      id: `${service.slug}-innehall`,
      question: `Vad innebär ${service.shortName} hos ${site.name}?`,
      answer: `${service.lead} ${service.body[0] ?? ""}`.trim(),
    },
    {
      id: `${service.slug}-pris-och-tid`,
      question: `Hur lång tid tar ${service.shortName} och vad kostar det?`,
      answer: `${durationText}${priceText} ${locationText}`.trim(),
    },
    {
      id: `${service.slug}-bokning`,
      question: `Hur bokar jag ${service.shortName} och vad behöver jag veta före besöket?`,
      answer: `${bookingAnswer} ${preparationAnswer}`.trim(),
    },
  ];
}
