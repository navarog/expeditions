import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  TextField,
  ThemeProvider,
  Tooltip,
  createTheme,
} from "@mui/material";
import { createIndex, searchIds } from "./textSearch.mjs";
import { kindOf } from "./address.mjs";
import { nameSuggester, suggestIds } from "../suggest/suggest.mjs";
import { useT } from "../i18n/language";
import { expansionName } from "../card/words";
import { KindChips, ShownKinds } from "../kinds/Kinds";
import { useEffect, useMemo } from "react";
import "./Search.css";
import TeamIcon from "../assets/icons/Team.webp";
import ItemIcon from "../assets/icons/Item.webp";
import MeteoriteIcon from "../assets/icons/Meteorite.webp";
import QuestIcon from "../assets/icons/Quest.webp";

const cardIndex = createIndex();

// How many of the two lists are in the index. Until both are, a text that
// finds nothing may only be early, so no names are guessed for it.
let indexed = 0;

import("../assets/cards.json").then((cards) => {
  cards.default
    .forEach((card) => cardIndex.add(card));
  indexed++;
});

import("../assets/mechs.json").then((mechs) => {
  mechs.default.forEach((mech) => cardIndex.add(mech));
  indexed++;
});

// The count chips of the header, in the order they are drawn: one per value
// of the "type" group in address.mjs. See src/kinds/. `one`, `many` and
// `tip` are the kind's name in English; `says` gives the same words through
// the lookup `t`, and `face` what the chip draws after its number.
export const KINDS = [
  {
    key: "team",
    one: "character or companion card",
    many: "character and companion cards",
    says: (t) => ({
      counted: (count) => t.plural(count, "{count} character or companion card", "{count} character and companion cards"),
      many: t("character and companion cards"),
    }),
    face: (count, t) => <img src={TeamIcon} alt={t("Team Icon")} />,
  },
  {
    key: "item",
    one: "item card",
    many: "item cards",
    says: (t) => ({
      counted: (count) => t.plural(count, "{count} item card", "{count} item cards"),
      many: t("item cards"),
    }),
    face: (count, t) => <img src={ItemIcon} alt={t("Item Icon")} />,
  },
  {
    key: "meteorite",
    one: "meteorite card",
    many: "meteorite cards",
    says: (t) => ({
      counted: (count) => t.plural(count, "{count} meteorite card", "{count} meteorite cards"),
      many: t("meteorite cards"),
    }),
    face: (count, t) => <img src={MeteoriteIcon} alt={t("Meteorite Icon")} />,
  },
  {
    key: "quest",
    one: "quest card",
    many: "quest cards",
    says: (t) => ({
      counted: (count) => t.plural(count, "{count} quest card", "{count} quest cards"),
      many: t("quest cards"),
    }),
    face: (count, t) => <img src={QuestIcon} alt={t("Quest Icon")} />,
  },
  {
    // Mechs have no icon of their own in the game's icon set, so a word
    // stands in. It is "mechs" as the kind's name is, and not the same
    // thing: a language may say the two differently, so the word on the
    // chip has a note (src/i18n/i18n.mjs).
    key: "mech",
    one: "mech",
    many: "mechs",
    tip: "mechs (mech mats, not cards)",
    says: (t) => ({
      counted: (count) => t.plural(count, "{count} mech", "{count} mechs"),
      many: t("mechs"),
      tip: t("mechs (mech mats, not cards)"),
    }),
    face: (count, t) => (
      <span className="search-count-label">
        {t.plural(count, "mech|after the number on its chip", "mechs|after the number on its chip")}
      </span>
    ),
  },
];

const fields = [
  "type",
  "core",
  "worker",
  // "conditions",
];

// Built on the first search that finds nothing, from the English cards (the
// same list for the whole visit); see src/suggest/suggest.mjs.
let names;

// `state` is the catalogue of the language shown (catalogue.js): the cards,
// and for a language other than English its own text index and name guesser.
export function handleSearch(state, query) {
  const searchedIds = query.text
    ? state.searchText
      ? state.searchText(query.text)
      : searchIds(cardIndex, query.text)
    : state.allCards.map((card) => card.id);
  // A text that matched nothing at all, before any filter, is most often a
  // misspelt name: show the closest names that pass the same filters, in
  // order of closeness. A text that matched anything keeps its own result,
  // even when the filters leave nothing of it.
  // Another language brings its own name guesser and has no index to wait for.
  const nothingMatches = !!query.text && !searchedIds.length && (!!state.names || indexed === 2);

  // The list with the kinds of `type` in it.
  const listFor = (type) => {
    const passesFilters = (id) => {
      const card = state.allCards[id];
      return type[kindOf(card)] && query.expansion[card.expansion];
    };

    if (nothingMatches) {
      if (!state.names) names = names || nameSuggester(state.allCards);
      const { ids, guess } = suggestIds(state.names || names, query.text, passesFilters);
      return { filteredCardIds: ids, guessFor: guess ? query.text : null };
    }

    const filteredIds = searchedIds.filter(passesFilters).sort((a, b) => {
      const typeOrder = {"character": 0, "companion": 0, "item": 1, "meteorite": 2, "quest": 3, "mech": 4};
      a = state.allCards[a];
      b = state.allCards[b];
      return (typeOrder[a.type] - typeOrder[b.type]) || (a.number - b.number) || (a.team - b.team) || a.id - b.id;
    });

    return { filteredCardIds: filteredIds, guessFor: null };
  };

  // What each kind that is not in the list would add to it. Its count chip
  // shows that number, and the page offers these when the list is empty
  // (src/kinds/).
  const hiddenIds = {};
  for (const kind of Object.keys(query.type).filter((kind) => !query.type[kind]))
    hiddenIds[kind] = listFor({ ...query.type, [kind]: true }).filteredCardIds.filter(
      (id) => kindOf(state.allCards[id]) === kind
    );

  return { ...state, ...listFor(query.type), hiddenIds, nothingMatches };
}

// The view itself (`query`) is kept by App, which keeps it in the address
// bar; see useViewInAddress.js and address.mjs.
function Search({ cardState, triggerSearch, query, setQuery }) {
  const t = useT();

  useEffect(() => {
    triggerSearch(query);
  }, [query, triggerSearch]);

  const stats = useMemo(() => {
    return cardState.filteredCardIds
      .map((id) => cardState.allCards[id])
      .reduce(
        (acc, card) => {
          fields.forEach((field) => {
            if (!acc[field][card[field]]) acc[field][card[field]] = 0;
            acc[field][card[field]]++;
          });
          return acc;
        },
        fields.reduce((obj, field) => ({ ...obj, [field]: {} }), {})
      );
  }, [cardState]);

  // A chip counts what the list holds of its kind, or would hold if the
  // kind were in it.
  const kindCounts = {
    team: (stats.type.character || 0) + (stats.type.companion || 0),
    item: stats.type.item,
    meteorite: stats.type.meteorite,
    quest: stats.type.quest,
    mech: stats.type.mech,
  };
  for (const [kind, ids] of Object.entries(cardState.hiddenIds || {})) kindCounts[kind] = ids.length;
  const setKinds = (type) => setQuery({ ...query, type });

  const theme = createTheme({
    typography: {
      fontFamily: "'League Gothic', sans-serif",
      fontSize: 16,
    },
  });

  return (
    <ThemeProvider theme={theme}>
      <div className="search-container">
        <Accordion className="accordion">
          <AccordionSummary
            expandIcon={<ExpandMoreIcon />}
            aria-controls="panel1-content"
            id="panel1-header"
          >
            <div className="search-summary">
              <TextField
                variant="standard"
                label={t("Search the card names, abilities, or numbers")}
                className="search-input"
                value={query.text}
                onChange={(e) => setQuery({ ...query, text: e.target.value })}
                onClick={(e) => e.stopPropagation()}
                placeholder={t("For example, vanquish...")}
              />
              <KindChips kinds={KINDS} selection={query.type} counts={kindCounts} onChange={setKinds} />
            </div>
            <ShownKinds kinds={KINDS} selection={query.type} onChange={setKinds} />
          </AccordionSummary>
          <AccordionDetails>
            <div className="search-details">
              <Tooltip title={t("Filter out expansions")}>
                <div className="row reverse">
                  {Object.keys(query.expansion).map((expansion) => (
                  <img
                    className={`expansion ${
                      query.expansion[expansion] ? "" : "disabled"
                    }`}
                    key={expansion}
                    onClick={() => 
                      setQuery({
                        ...query,
                        expansion: { ...query.expansion, [expansion]: !query.expansion[expansion] },
                      })
                    }
                    src={require(`../assets/icons/${expansion}-expansion.webp`)}
                    alt={expansionName(t, expansion)}
                  />
                  ))}
                </div>
              </Tooltip>
            </div>
          </AccordionDetails>
        </Accordion>
      </div>
    </ThemeProvider>
  );
}

export default Search;
