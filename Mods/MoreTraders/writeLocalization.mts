/**
 * The crew's own names (user, 2026-11-29): `sid_character_<NPC prototype SID>` for each crew member's NPC prototype,
 * set as its NameTextKey (crew.mts and guides.mts transformNPCPrototypes). Ukrainian is the user's wording; English
 * follows vanilla's style of translating the nickname (Kolya Crystal, Romchyk Dogman); a surname is transliterated.
 *
 * Not runnable on its own: the NPC prototype transformer calls writeCrewLocalization() once per prepare-configs run.
 * One call writes every name: writeModLocalization replaces the whole asset.
 */
import { localized, writeModLocalization, type TemplateByLanguage } from "../../src/localization/text.mts";

/** Name per crew NPC prototype SID: traders and technician (crew.mts), guides (guides.mts). */
export const CREW_NAMES: Record<string, TemplateByLanguage> = {
  SpecialistMerchants_DepotTechnicianNPC: { Ukrainian: "Захар Шомпол", English: "Zakhar Ramrod" },
  MoreTraders_DepotTraderNPC: { Ukrainian: "Вася Маклер", English: "Vasya Broker" },
  SpecialistMerchants_FleaTraderNPC: { Ukrainian: "Вовчик Розміняй", English: "Vovchyk Change" },
  SpecialistMerchants_DepotGuideNPC: { Ukrainian: "Коля Тамбур", English: "Kolya Tambour" },
  SpecialistMerchants_FleaGuideNPC: { Ukrainian: "Томаш Марцінків", English: "Tomash Martsinkiv" },
};

export const crewNameKey = (npcSID: string) => `sid_character_${npcSID}`;

let written = false;
/** Writes the crew's names once per prepare-configs run, whichever transformer gets there first. */
export function writeCrewLocalization() {
  if (written) return;
  written = true;
  writeModLocalization(
    import.meta.url,
    Object.entries(CREW_NAMES).map(([sid, name]) => ({ SID: crewNameKey(sid), LanguagesToLocalizedStrings: localized(name) })),
  );
}
