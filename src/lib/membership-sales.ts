// This only changes the wording and links on HOA. LIA verifies eligibility
// and the server's checkout status before accepting any payment.
export function liveSales247() {
  return process.env.VITE_LIA247_LIVE_SALES === "enabled";
}

export function membershipStatus() {
  return liveSales247()
    ? "Välj medlemskap och logga in hos Life Is Awesome för att se om du kan gå vidare till köp."
    : "Försäljningen har ännu inte öppnat för alla. Du kan anmäla intresse hos Life Is Awesome kostnadsfritt och utan bindning.";
}
