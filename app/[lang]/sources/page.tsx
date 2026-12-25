import { PageHead } from "@/components/PageHead";
import { getText } from "@/lib/i18n";
const SOURCES = [
  ["Wiktionary in English and Russian, via kaikki.org (Wiktextract)", "CC BY-SA 4.0", "https://kaikki.org/dictionary/"],
  ["Uzbek Wiktionary (Vikilug'at): Russian-Uzbek and Uzbek-Russian articles", "CC BY-SA 4.0", "https://uz.wiktionary.org/"],
  ["UzWordNet, Agostini et al. 2021 (Uzbek words of WordNet)", "CC BY-SA 4.0", "https://github.com/LDKR-Group/UzWordnet"],
  ["PanLex, The Long Now Foundation", "CC0", "https://panlex.org/"],
  ["Uzbek Wikipedia: names of places, people and things", "CC BY-SA 4.0", "https://uz.wikipedia.org/"],
  ["Russian Wikipedia: names of places, people and things", "CC BY-SA 4.0", "https://ru.wikipedia.org/"],
  ["Wikidata (words that are not in the dictionary)", "CC0", "https://www.wikidata.org/"],
  ["FrequencyWords, Hermit Dave (how often words are used)", "CC BY-SA 4.0", "https://github.com/hermitdave/FrequencyWords"],
  ["WordNet 3.0, Princeton University", "WordNet License", "https://wordnet.princeton.edu/"],
  ["CEFR-J Wordlist 1.5, compiled by Yukio Tono, Tokyo University of Foreign Studies", "Free with citation", "http://www.cefr-j.org/download.html"],
  ["Octanove Vocabulary Profile C1/C2 1.0, Octanove Labs", "CC BY-SA 4.0", "https://github.com/openlanguageprofiles/olp-en-cefrj"],
  ["Fluent Emoji 3D, Microsoft (word pictures)", "MIT", "https://github.com/microsoft/fluentui-emoji"],
  ["Phosphor Icons (interface icons)", "MIT", "https://phosphoricons.com"],
  ["Canva (pictures of people)", "AI", "https://www.canva.com"],
  ["three.js (3D drawing)", "MIT", "https://threejs.org"],
  ["Tesseract.js and Tesseract core (reading words in pictures)", "Apache 2.0", "https://github.com/naptha/tesseract.js"],
  ["Tesseract.js language data for English, Uzbek and Russian", "MIT", "https://github.com/naptha/tessdata"],
];
export default async function Sources() {
  const { t } = await getText();
  return <><PageHead title={t.sources} lead={t.sourcesLead} art="book" back="/profile" backLabel={t.back} /><ul className="mx-auto max-w-3xl space-y-3">
    {SOURCES.map(([name, licence, url], i) => <li key={name} className="tile rise p-5" style={{ "--i": i } as React.CSSProperties}><a href={url} className="font-semibold text-blue underline underline-offset-4">{name}</a><p className="mt-1 text-soft">{licence}</p></li>)}
    <li className="tile p-5"><b className="font-semibold">{t.ownWords}</b><p className="mt-1 text-soft">{t.ownWordsText}</p></li>
    <li className="tile p-5"><b className="font-semibold">{t.dataLicence}</b><p className="mt-1 text-soft">{t.dataLicenceText}</p></li></ul></>;
}
