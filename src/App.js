import React, { useReducer, useState, useMemo } from "react";
import InfiniteScroll from "react-infinite-scroll-component";
import "./App.css";
import cards from "./assets/cards.json";
import mechs from "./assets/mechs.json";
import Card from "./card/Card";
import Search, { handleSearch } from "./search/Search";
import Footer, { SiteNote } from "./footer/Footer";
import ConsentBanner from "./consent/ConsentBanner";
import SuggestionNote from "./suggest/SuggestionNote";

const DISPLAYED_CARDS_INCREMENT = 30;

function App() {
  const [cardState, triggerSearch] = useReducer(handleSearch, {
    // Cards are looked up by id, so ids must match positions in this list.
    allCards: [...cards, ...mechs].sort((a, b) => a.id - b.id),
    filteredCardIds: [...cards, ...mechs].map((card) => card.id),
  });

  const [displayedCardsCount, setDisplayedCardsCount] = useState(
    DISPLAYED_CARDS_INCREMENT
  );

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
      <Search cardState={cardState} triggerSearch={triggerSearch} />
      <ConsentBanner site="expeditions" measurementId="G-61D8ZC6NQQ" />
      <div className="page-bar page-edge">
        <SiteNote site="expeditions" />
      </div>
      {cardState.guessFor && cardState.filteredCardIds.length > 0 && (
        <div className="page-edge">
          <SuggestionNote text={cardState.guessFor} />
        </div>
      )}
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
          cards carries the disclaimer and the sister links meanwhile. */}
      {!hasMore && (
        <div className="page-edge">
          <Footer site="expeditions" />
        </div>
      )}
    </div>
  );
}

export default App;
