import React, { useReducer, useState, useMemo } from "react";
import InfiniteScroll from "react-infinite-scroll-component";
import "./App.css";
import cards from "./assets/cards.json";
import mechs from "./assets/mechs.json";
import Card from "./card/Card";
import Search, { KINDS, handleSearch } from "./search/Search";
import useViewInAddress from "./search/useViewInAddress";
import { addressWithoutView, toSearchParams } from "./search/address.mjs";
import Footer, { SiteNote } from "./footer/Footer";
import ConsentBanner from "./consent/ConsentBanner";
import { setPageAddress } from "./consent/consent";
import SuggestionNote from "./suggest/SuggestionNote";
import { HiddenMatches } from "./kinds/Kinds";

const DISPLAYED_CARDS_INCREMENT = 30;

// Google Analytics is told the page's address without the view: the address
// it was told before the view was kept there.
setPageAddress(() => addressWithoutView(window.location));

function App() {
  // The search text and the filters, all kept in the address bar.
  const [query, setQuery, viewInAddress] = useViewInAddress();

  // Starts with the list of the view the address opens with, so a link to a
  // filtered view never shows the full list first.
  const [cardState, triggerSearch] = useReducer(handleSearch, query, (view) =>
    handleSearch(
      // Cards are looked up by id, so ids must match positions in this list.
      { allCards: [...cards, ...mechs].sort((a, b) => a.id - b.id) },
      view
    )
  );

  const [displayedCardsCount, setDisplayedCardsCount] = useState(
    DISPLAYED_CARDS_INCREMENT
  );

  // The sister sites share this site's origin, so a link to one would hand
  // it the view in the referrer. While the address holds a view, or is
  // about to, it is told the origin only.
  const linkReferrer =
    viewInAddress || toSearchParams(query) ? "origin" : undefined;

  const displayedCardIds = useMemo(
    () => cardState.filteredCardIds.slice(0, displayedCardsCount),
    [cardState.filteredCardIds, displayedCardsCount]
  );

  const hasMore = displayedCardIds.length < cardState.filteredCardIds.length;

  function displayMoreCards() {
    setDisplayedCardsCount(displayedCardsCount + DISPLAYED_CARDS_INCREMENT);
  }

  return (
    <div className="App">
      <Search
        cardState={cardState}
        triggerSearch={triggerSearch}
        query={query}
        setQuery={setQuery}
      />
      <ConsentBanner site="expeditions" measurementId="G-61D8ZC6NQQ" />
      <div className="page-bar page-edge">
        <SiteNote site="expeditions" referrerPolicy={linkReferrer} />
      </div>
      {cardState.guessFor && cardState.filteredCardIds.length > 0 && (
        <div className="page-edge">
          <SuggestionNote text={cardState.guessFor} />
        </div>
      )}
      {/* An empty list whose matches are of kinds the count chips keep out
          of it says so, and shows them in one click. */}
      <div className="page-edge">
        <HiddenMatches
          kinds={KINDS}
          selection={query.type}
          hiddenIds={cardState.filteredCardIds.length ? null : cardState.hiddenIds}
          guess={cardState.nothingMatches}
          onChange={(type) => setQuery({ ...query, type })}
        />
      </div>
      <InfiniteScroll
        dataLength={displayedCardIds.length}
        next={displayMoreCards}
        hasMore={hasMore}
      >
        <div className="cards-container">
          {displayedCardIds.map((id) => (
            <Card key={id} data={cardState.allCards[id]} />
          ))}
        </div>
      </InfiniteScroll>
      {/* The footer waits until the whole list is shown; while more cards
          load on scroll it would keep jumping away. SiteNote above the
          cards carries the sister links meanwhile. */}
      {!hasMore && (
        <div className="page-edge">
          <Footer site="expeditions" referrerPolicy={linkReferrer} />
        </div>
      )}
    </div>
  );
}

export default App;
