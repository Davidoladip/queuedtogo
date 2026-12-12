// Development harness: every sample job is a holiday-activation order (a keepsake, a name and a lettering
// colour), lettered through the same pipeline as real orders.
import { orderLettering } from "@/lib/embroidery/order";
import { showcaseByKey } from "@/lib/samples/showcase";
import type { Answer } from "@/lib/submission";

const PICKS: [string, string, string][] = [["Glass bauble", "Gold (#E2B04A)", ""], ["Knit stocking", "Berry red (#C8382E)", ""], ["Enamel mug", "Pine (#1E4D3A)", ""]];

export function devLettering(job: { number: number; customer?: { name?: string | null } | null }) {
  const form = showcaseByKey("holiday")!.build();
  const by = (label: string) => form.fields.find((f) => f.label === label)!;
  const [item, colour] = PICKS[job.number % PICKS.length];
  const name = (job.customer?.name ?? "Maya").split(/\s+/)[0].slice(0, 14) || "Maya";
  const answers: Record<string, Answer> = {
    [by("Keepsake").id]: { label: "Keepsake", type: "choice", value: item },
    [by("Name to add").id]: { label: "Name to add", type: "short", value: name },
    [by("Lettering colour").id]: { label: "Lettering colour", type: "colors", value: colour },
  };
  return orderLettering(form, answers);
}
