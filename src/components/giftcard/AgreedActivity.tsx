import { site } from "@/lib/content";
import { telUrl } from "@/lib/links";

export function AgreedActivity() {
  return (
    <p>
      Du kan också använda presentkortet för en avtalad aktivitet när {site.operator.legalName} är säljare.
      Ring <a href={telUrl()} className="font-semibold underline">{site.contact.phoneDisplay}</a> och säg att du har presentkort.
      Skicka inte koden.
    </p>
  );
}
