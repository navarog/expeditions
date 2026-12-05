import { renderImagesInText } from "./Card.jsx";
import { expansionName, typeName } from "./words";

const MeteoriteCard = ({ data, t }) => {
  return (
    <div className="card">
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
          <div className="name">{t.upper(data.name)}</div>
          <div className="type">{typeName(t, data.type)}</div>
        </div>
        <div className="right-column">
          <img
            className="meteorite-bar"
            src={require(`../assets/icons/MeteoriteBar.webp`)}
            alt={t("Meteorite Bar")}
          />
          <div className="meld">{data.meld}</div>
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
          <div>{renderImagesInText(data.ability, t, true)}</div>
        </div>
      </div>
      {data.expansion !== "core" && <img className="expansion-icon" src={require(`../assets/icons/${data.expansion}-expansion.webp`)} alt={expansionName(t, data.expansion)}/>}
    </div>
  );
};

export default MeteoriteCard;
