import { renderImagesInText } from "./Card.jsx";
import { expansionName, typeName } from "./words";

const ItemCard = ({ data, t }) => {
  return (
    <div className="card">
      <div className="upper-container">
        <div className="left-column">
          <img
            className="core-icon"
            src={require(`../assets/icons/${data.core}-v2.webp`)}
            alt={t.symbol(data.core)}
          />
          <div className="benefit">{renderImagesInText(data.benefit, t)}</div>
        </div>
        <div className="middle-column">
          <div className="name">{t.upper(data.name)}</div>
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
        <div className="ability">
          <div>{renderImagesInText(data.ability, t)}</div>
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
