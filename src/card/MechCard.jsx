import { renderImagesInText } from "./Card.jsx";
import { lookupFor, textMarks } from "../i18n/provenance.mjs";
import { expansionName } from "./words";

// A mech is a mech mat, not a card in the deck. The starting power and guile
// are printed on the mech cards of the Gears of Corruption expansion; without
// the expansion every mech starts at 0.
const MechCard = ({ data, t }) => {
  return (
    <div className="card mech-card">
      {/* The name and the texts carry what the card's note about its
          translation needs of them (src/i18n/provenance.mjs): nothing, on a
          card that has no note. */}
      <div className="upper-container">
        <div className="left-column mech-start">
          {["Power", "Guile"].map((resource) => (
            <div className="mech-resource" key={resource}>
              <img
                src={require(`../assets/icons/${resource}-v2.webp`)}
                alt={t.symbol(resource)}
              />
              <span>{data[resource.toLowerCase()]}</span>
            </div>
          ))}
        </div>
        <div className="middle-column">
          <div className="name" {...textMarks(data, "name")}>{lookupFor(data, "name", t).upper(data.name)}</div>
          <div className="type">{t("mech mat")}</div>
        </div>
        <div className="right-column" />
      </div>
      <div className="mech-start-note">
        {t("Starting power and guile with Gears of Corruption, plus 1 hero worker")}
      </div>
      <div className="mech-ability">
        <div {...textMarks(data, "ability")}>{renderImagesInText(data.ability, lookupFor(data, "ability", t))}</div>
        {data.note && <div className="mech-note" {...textMarks(data, "note")}>{data.note}</div>}
      </div>
      {data.expansion !== "core" && <img className="expansion-icon" src={require(`../assets/icons/${data.expansion}-expansion.webp`)} alt={expansionName(t, data.expansion)}/>}
    </div>
  );
};

export default MechCard;
