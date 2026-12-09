import { renderImagesInText } from "./Card.jsx";
import { lookupFor, textMarks } from "../i18n/provenance.mjs";
import { expansionName, typeName } from "./words";
import { keptWithNext } from "./lastWord.mjs";

const ItemCard = ({ data, t }) => {
  // The coin lies on the lower right corner of the ability's box: the text
  // ends with room for it, and a symbol of its last word stays on the line
  // of the mark behind it (src/card/lastWord.mjs).
  const ability = renderImagesInText(data.ability, lookupFor(data, "ability", t)) || [];
  const kept = keptWithNext(ability);
  return (
    <div className="card">
      {/* The name and the texts carry what the card's note about its
          translation needs of them (src/i18n/provenance.mjs): nothing, on a
          card that has no note. */}
      <div className="upper-container">
        <div className="left-column">
          <img
            className="core-icon"
            src={require(`../assets/icons/${data.core}-v2.webp`)}
            alt={t.symbol(data.core)}
          />
          <div className="benefit" {...textMarks(data, "benefit")}>
            {renderImagesInText(data.benefit, lookupFor(data, "benefit", t))}
          </div>
        </div>
        <div className="middle-column">
          <div className="name" {...textMarks(data, "name")}>{lookupFor(data, "name", t).upper(data.name)}</div>
          <div className="type">{typeName(t, data.type)}</div>
        </div>
        <div className="right-column">
          <img
            className="type-icon"
            src={require(`../assets/icons/Item.webp`)}
            alt={t("item")}
          />
        </div>
      </div>
      <div className="lower-container">
        <img
          className="worker"
          src={require(`../assets/icons/Worker${data.worker}-v2.webp`)}
          alt={t("meeple")}
        />
        <div className="card-id">{data.number}</div>
        <div className="ability" {...textMarks(data, "ability")}>
          <div>
            {ability.map((piece, at) =>
              kept.has(at) ? <span className="keeps-next" key={at}>{piece}</span> : piece
            )}
            <span className="coin-room" />
          </div>
        </div>
        <div className="coin-wrapper">
          <img
            className="coin-icon"
            src={require(`../assets/icons/Coin.webp`)}
            alt={t("coin")}
          />
          <div className="coin-value">{data.coins}</div>
        </div>
      </div>
      {data.expansion !== "core" && <img className="expansion-icon" src={require(`../assets/icons/${data.expansion}-expansion.webp`)} alt={expansionName(t, data.expansion)}/>}
    </div>
  );
};

export default ItemCard;
