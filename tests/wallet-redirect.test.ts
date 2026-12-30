import { expect, it } from "vitest";
import { GET } from "@/app/min-planbok/route";
it("serves the shared wallet at a fixed private destination", () => {
  const result = GET();
  expect(result.status).toBe(307);
  expect(result.headers.get("location")).toBe("https://lifeisawesome.se/min-planbok");
  expect(result.headers.get("referrer-policy")).toBe("no-referrer");
  expect(result.headers.get("cache-control")).toContain("no-store");
});
