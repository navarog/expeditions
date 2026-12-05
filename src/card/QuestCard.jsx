import { renderImagesInText } from "./Card.jsx";
import { expansionName, typeName } from "./words";

// The part of the map a quest is in: south, centre or north.
const locationNames = (t) => ({
  S: t("Location S"),
  C: t("Location C"),
  N: t("Location N"),
});

const QuestCard = ({ data, t }) => {
  const locationLetter =
    data.location > 6 ? (data.location > 13 ? "N" : "C") : "S";

  return (
    <div className="card">
      <div className="upper-container">
        <div className="left-column">
          <img
            className="core-icon"
            src={require(`../assets/icons/${data.core}-v2.webp`)}
            alt={t.symbol(data.core)}
          />
        </div>
        <div className="middle-column">
          <div className="name">{t.upper(data.name)}</div>
          <div className="type">{typeName(t, data.type)}</div>
        </div>
        <div className="right-column">
          <img
            className="type-icon-quest"
            src={require(`../assets/icons/Quest.webp`)}
            alt={t("Quest")}
          />
          <div className="location">{data.location}</div>
          <div className="quest-icons">
            <img
              className="quest-location-icon"
              src={require(`../assets/icons/Location-${locationLetter}.webp`)}
              alt={locationNames(t)[locationLetter]}
            />
            {data.conditions.split(", ").map((condition, index) => (
              <img
                className="quest-icon"
                key={index}
                src={require(`../assets/icons/${condition}.webp`)}
                alt={t.symbol(condition)}
              />
            ))}
            <img
              className="quest-icon"
              src={require(`../assets/icons/RedArrow.webp`)}
              alt={t("Red Arrow")}
            />
            {data.benefit.split(", ").map((benefit, index) => (
              <img
                className="quest-icon"
                key={index}
                src={require(`../assets/icons/${benefit}.webp`)}
                alt={t.symbol(benefit)}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="lower-container">
        <img
          className="worker"
          src={require(`../assets/icons/Worker${data.worker}-v2.webp`)}
          alt={t("meeple")}
        />
        <div className="card-id">{data.number}</div>
        <div className="ability">
          <div>{renderImagesInText(data.ability, t)}</div>
        </div>
      </div>
      {data.expansion !== "core" && <img className="expansion-icon" src={require(`../assets/icons/${data.expansion}-expansion.webp`)} alt={expansionName(t, data.expansion)}/>}
    </div>
  );
};

export default QuestCard;
