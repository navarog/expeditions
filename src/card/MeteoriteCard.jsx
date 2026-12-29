import { renderImagesInText } from "./Card.jsx";
import { ENGLISH } from "../i18n/i18n.mjs";
import { lookupFor, textMarks } from "../i18n/provenance.mjs";
import useBarFit from "./useBarFit";
import { expansionName, typeName } from "./words";
import { keptWithNext } from "./lastWord.mjs";

const MeteoriteCard = ({ data, t }) => {
  // The text on the bar is as printed in English. In another language it
  // may be longer than the strip under the emblem, and is fitted to it
  // (useBarFit.js); not where it is the English text on that page, on the
  // visitor's wish or because the language has none. The English texts of
  // the base game all have their room and are drawn as they always were;
  // some of a later set are longer than the strip, so those are fitted too.
  const fitted = lookupFor(data, "meld", t).language !== ENGLISH || data.expansion !== "core";
  const meld = useBarFit(data.meld, fitted);
  // A symbol of the ability's last word stays on the line of the mark
  // behind it, as on an item (src/card/lastWord.mjs): a browser may end a
  // line behind a picture, and a full stop then stood on a line by itself.
  // The text is cut at its symbols the way renderImagesInText cuts it, so
  // the places are the same.
  const lookup = lookupFor(data, "ability", t);
  const ability = renderImagesInText(data.ability, lookup, true) || [];
  const kept = keptWithNext((data.ability || "").split(/\[(.*?)\]/g).map((part, at) => (at % 2 === 1 ? { symbol: part } : part)));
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
          {data.conditions.split(", ").map((condition, index) => (
            <div className="condition" key={index}>
              <img
                className="meld-icon"
                src={require(`../assets/icons/Meld-${index + 1}.webp`)}
                alt={t("meld-{number}", { number: index + 1 })}
              />
              <img
                className="condition-icon"
                src={require(`../assets/icons/${condition}-v2.webp`)}
                alt={t.symbol(condition)}
              />
            </div>
          ))}
        </div>
        <div className="middle-column">
          <div className="name" {...textMarks(data, "name")}>{lookupFor(data, "name", t).upper(data.name)}</div>
          <div className="type">{typeName(t, data.type)}</div>
        </div>
        <div className="right-column">
          <img
            className="meteorite-bar"
            src={require(`../assets/icons/MeteoriteBar.webp`)}
            alt={t("Meteorite Bar")}
          />
          <div className={fitted ? "meld meld-fit" : "meld"} ref={meld} {...textMarks(data, "meld")}>{data.meld}</div>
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
          </div>
        </div>
      </div>
      {data.expansion !== "core" && <img className="expansion-icon expansion-icon-left" src={require(`../assets/icons/${data.expansion}-expansion.webp`)} alt={expansionName(t, data.expansion)}/>}
    </div>
  );
};

export default MeteoriteCard;
