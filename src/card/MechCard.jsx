import { renderImagesInText } from "./Card.jsx";

// A mech is a mech mat, not a card in the deck. The starting power and guile
// are printed on the mech cards of the Gears of Corruption expansion; without
// the expansion every mech starts at 0.
const MechCard = ({ data }) => {
  return (
    <div className="card mech-card">
      <div className="upper-container">
        <div className="left-column mech-start">
          {["Power", "Guile"].map((resource) => (
            <div className="mech-resource" key={resource}>
              <img
                src={require(`../assets/icons/${resource}-v2.webp`)}
                alt={resource}
              />
              <span>{data[resource.toLowerCase()]}</span>
            </div>
          ))}
        </div>
        <div className="middle-column">
          <div className="name">{data.name.toUpperCase()}</div>
          <div className="type">mech mat</div>
        </div>
        <div className="right-column" />
      </div>
      <div className="mech-start-note">
        Starting power and guile with Gears of Corruption, plus 1 hero worker
      </div>
      <div className="mech-ability">
        <div>{renderImagesInText(data.ability)}</div>
        {data.note && <div className="mech-note">{data.note}</div>}
      </div>
      {data.expansion !== "core" && <img className="expansion-icon" src={require(`../assets/icons/${data.expansion}-expansion.webp`)} alt={`${data.expansion} expansion`}/>}
    </div>
  );
};

export default MechCard;
