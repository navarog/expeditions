import React, { useReducer, useState, useMemo } from "react";
import InfiniteScroll from "react-infinite-scroll-component";
import "./App.css";
import cards from "./assets/cards.json";
import mechs from "./assets/mechs.json";
import Card from "./card/Card";
import Search, { handleSearch } from "./search/Search";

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

  function displayMoreCards() {
    setDisplayedCardsCount(displayedCardsCount + DISPLAYED_CARDS_INCREMENT);
  }

  return (
    <div className="App">
      <Search cardState={cardState} triggerSearch={triggerSearch} />
      <InfiniteScroll
        dataLength={displayedCardIds.length}
        next={displayMoreCards}
        hasMore={displayedCardIds.length < cardState.filteredCardIds.length}
      >
        <div className="cards-container">
          {displayedCardIds.map((id) => (
            <Card key={id} data={cardState.allCards[id]} />
          ))}
        </div>
      </InfiniteScroll>
    </div>
  );
}

export default App;
