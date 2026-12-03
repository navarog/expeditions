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
import { nameSuggester, suggestIds } from "../suggest/suggest.mjs";
import { useEffect, useState, useMemo } from "react";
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

const fields = [
  "type",
  "core",
  "worker",
  // "conditions",
];

// Built on the first search that finds nothing, from the cards App holds
// (the same list for the whole visit); see src/suggest/suggest.mjs.
let names;

export function handleSearch(state, query) {
  const searchedIds = query.text
    ? searchIds(cardIndex, query.text)
    : state.allCards.map((card) => card.id);
  const passesFilters = (id) => {
    const card = state.allCards[id];
    return query.type[card.type] && query.expansion[card.expansion];
  };

  // A text that matched nothing at all, before any filter, is most often a
  // misspelt name: show the closest names that pass the same filters, in
  // order of closeness. A text that matched anything keeps its own result,
  // even when the filters leave nothing of it.
  if (query.text && !searchedIds.length && indexed === 2) {
    names = names || nameSuggester(state.allCards);
    const { ids, guess } = suggestIds(names, query.text, passesFilters);
    return { ...state, filteredCardIds: ids, guessFor: guess ? query.text : null };
  }

  const filteredIds = searchedIds.filter(passesFilters).sort((a, b) => {
    const typeOrder = {"character": 0, "companion": 0, "item": 1, "meteorite": 2, "quest": 3, "mech": 4};
    a = state.allCards[a];
    b = state.allCards[b];
    return (typeOrder[a.type] - typeOrder[b.type]) || (a.number - b.number) || (a.team - b.team) || a.id - b.id;
  });

  return { ...state, filteredCardIds: filteredIds, guessFor: null };
}

function Search({ cardState, triggerSearch }) {
  const defaultQuery = {
    text: "",
    type: {
      character: true,
      companion: true,
      item: true,
      meteorite: true,
      quest: true,
      mech: true,
    },
    core: {
      Power: true,
      Guile: true,
    },
    worker: {
      Yellow: true,
      Blue: true,
      Green: true,
      Red: true,
      Purple: true,
    },
    expansion: {
      core: true,
      gc: true,
    }
  };
  const [query, setQuery] = useState(defaultQuery);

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
                label="Search the card names, abilities, or numbers"
                className="search-input"
                value={query.text}
                onChange={(e) => setQuery({ ...query, text: e.target.value })}
                onClick={(e) => e.stopPropagation()}
                placeholder="For example, vanquish..."
              />
              <div className="search-count-container">
                <Tooltip title="Filter out all character and companion cards">
                  <div
                    className={`search-count ${
                      query.type.character ? "" : "disabled"
                    }`}
                    onClick={(e) => {
                      setQuery({
                        ...query,
                        type: { ...query.type, character: !query.type.character, companion: !query.type.companion },
                      });
                      e.stopPropagation();
                    }}
                  >
                    {(stats.type.character || 0) + (stats.type.companion || 0)}
                    <img src={TeamIcon} alt="Team Icon" />
                  </div>
                </Tooltip>
                <Tooltip title="Filter out all item cards">
                  <div
                    className={`search-count ${
                      query.type.item ? "" : "disabled"
                    }`}
                    onClick={(e) => {
                      setQuery({
                        ...query,
                        type: { ...query.type, item: !query.type.item },
                      });
                      e.stopPropagation();
                    }}
                  >
                    {stats.type.item || 0}
                    <img src={ItemIcon} alt="Item Icon" />
                  </div>
                </Tooltip>
                <Tooltip title="Filter out all meteorite cards">
                  <div
                    className={`search-count ${
                      query.type.meteorite ? "" : "disabled"
                    }`}
                    onClick={(e) => {
                      setQuery({
                        ...query,
                        type: { ...query.type, meteorite: !query.type.meteorite },
                      });
                      e.stopPropagation();
                    }}
                  >
                    {stats.type.meteorite || 0}
                    <img src={MeteoriteIcon} alt="Meteorite Icon" />
                  </div>
                </Tooltip>
                <Tooltip title="Filter out all quest cards">
                  <div
                    className={`search-count ${
                      query.type.quest ? "" : "disabled"
                    }`}
                    onClick={(e) => {
                      setQuery({
                        ...query,
                        type: { ...query.type, quest: !query.type.quest },
                      });
                      e.stopPropagation();
                    }}
                  >
                    {stats.type.quest || 0}
                    <img src={QuestIcon} alt="Quest Icon" />
                  </div>
                </Tooltip>
                <Tooltip title="Filter out all mechs (mech mats, not cards)">
                  <div
                    className={`search-count ${
                      query.type.mech ? "" : "disabled"
                    }`}
                    onClick={(e) => {
                      setQuery({
                        ...query,
                        type: { ...query.type, mech: !query.type.mech },
                      });
                      e.stopPropagation();
                    }}
                  >
                    {stats.type.mech || 0}
                    <span className="search-count-label">{stats.type.mech === 1 ? "mech" : "mechs"}</span>
                  </div>
                </Tooltip>
              </div>
            </div>
          </AccordionSummary>
          <AccordionDetails>
            <div className="search-details">
              <Tooltip title="Filter out expansions">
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
                    alt={`${expansion} expansion`}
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
