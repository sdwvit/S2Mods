/**
 * Regenerates `raw/Stalker2/Content/MutantLootReputation-localization.uasset`: the name and description
 * of each vendor's reputation token, in every language the game ships. The token is listed in the
 * hand-in reply ("[...] [6500] [Reputation: Scientists +10]"), so its name says what it gives.
 *
 * Built from the game's own words (`vanillaText.json`, extracted from the retail `.locres` files:
 * sid_tutorial_tutorial_reputation_head and sid_misc_faction_*), so each language keeps the official
 * wording.
 *
 * Not runnable on its own: `transformQuestItemPrototypes` calls it once per `prepare-configs` run.
 */
import { itemLocalization, writeModLocalization, type TemplateByLanguage } from "../../src/localization/text.mts";
import vanillaText from "./vanillaText.json" with { type: "json" };

type Words = { reputation: string; Scientists: string; Neutrals: string };
/** Shorter faction names than the game's (user's wording, 2026-11-27). */
const OVERRIDES: Record<string, Partial<Words>> = {
  English: { Neutrals: "Loners" },
  Ukrainian: { Neutrals: "Вільні" },
};
const WORDS = Object.fromEntries(
  Object.entries(vanillaText as Record<string, Words>).map(([language, w]) => [language, { ...w, ...OVERRIDES[language] }]),
) as Record<string, Words>;

const perLanguage = (text: (w: Words) => string) =>
  Object.fromEntries(Object.entries(WORDS).map(([language, w]) => [language, text(w)])) as TemplateByLanguage;

export function writeTokenLocalization(tokens: { token: string; faction: "Scientists" | "Neutrals"; delta: number }[]) {
  return writeModLocalization(
    import.meta.url,
    tokens.flatMap(({ token, faction, delta }) => {
      const name = perLanguage((w) => `${w.reputation}: ${w[faction]} +${delta}`);
      return itemLocalization(token, { name, description: name });
    }),
  );
}
