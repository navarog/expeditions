// The languages this site can be shown in besides English, each with a file
// of its own beside this one: { code: "de" } has i18n/de.js, and
// i18n/de.rulings.js where it says `rulings: true` (README, "Languages").
// Every one is a machine translation that no person has read. This list and
// the files are made outside the repository, by the tools that translate,
// and are not edited by hand: an entry here is the one that was made with
// its language's file.
export default [
  { code: "de", name: "Deutsch", english: "German", rulings: false, state: "shipped", offer: "Diese Seite gibt es auch auf Deutsch, als maschinelle Übersetzung." },
  { code: "es", name: "español", english: "Spanish", rulings: false, state: "shipped", offer: "Esta web también está en español, como traducción automática." },
  { code: "it", name: "italiano", english: "Italian", rulings: false, state: "shipped", offer: "Questo sito è disponibile anche in italiano, con traduzione automatica." },
];
