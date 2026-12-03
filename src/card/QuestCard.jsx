import { renderImagesInText } from "./Card.jsx";

const QuestCard = ({ data }) => {
  const locationLetter =
    data.location > 6 ? (data.location > 13 ? "N" : "C") : "S";

  return (
    <div className="card">
      <div className="upper-container">
        <div className="left-column">
          <img
            className="core-icon"
            src={require(`../assets/icons/${data.core}-v2.webp`)}
            alt={data.core}
          />
        </div>
        <div className="middle-column">
          <div className="name">{data.name.toUpperCase()}</div>
          <div className="type">{data.type}</div>
        </div>
        <div className="right-column">
          <img
            className="type-icon-quest"
            src={require(`../assets/icons/Quest.webp`)}
            alt="Quest"
          />
          <div className="location">{data.location}</div>
          <div className="quest-icons">
            <img
              className="quest-location-icon"
              src={require(`../assets/icons/Location-${locationLetter}.webp`)}
              alt={`Location ${locationLetter}`}
            />
            {data.conditions.split(", ").map((condition, index) => (
              <img
                className="quest-icon"
                key={index}
                src={require(`../assets/icons/${condition}.webp`)}
                alt={condition}
              />
            ))}
            <img
              className="quest-icon"
              src={require(`../assets/icons/RedArrow.webp`)}
              alt="Red Arrow"
            />
            {data.benefit.split(", ").map((benefit, index) => (
              <img
                className="quest-icon"
                key={index}
                src={require(`../assets/icons/${benefit}.webp`)}
                alt={benefit}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="lower-container">
        <img
          className="worker"
          src={require(`../assets/icons/Worker${data.worker}-v2.webp`)}
          alt="meeple"
        />
        <div className="card-id">{data.number}</div>
        <div className="ability">
          <div>{renderImagesInText(data.ability)}</div>
        </div>
      </div>
      {data.expansion !== "core" && <img className="expansion-icon" src={require(`../assets/icons/${data.expansion}-expansion.webp`)} alt={`${data.expansion} expansion`}/>}
    </div>
  );
};

export default QuestCard;
