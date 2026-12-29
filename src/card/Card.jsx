import React from "react";
import "./Card.css";
import StartingCard from "./StartingCard";
import ItemCard from "./ItemCard";
import MeteoriteCard from "./MeteoriteCard";
import QuestCard from "./QuestCard";
import MechCard from "./MechCard";
import { useT } from "../i18n/language";
import { sentencesOf } from "./sentences.mjs";

// `t` is the lookup of the language shown (src/i18n/i18n.mjs): it names
// the symbols for those who cannot see them, and says where a sentence ends.
function renderImagesInText(text, t, splitSentences = false) {
  if (!text) {
    return text;
  }

  const parts = text.split(/\[(.*?)\]/g);
  return parts.map((part, index) => {
    if (index % 2 === 1) {
      // If it's an odd index, it's an image id
      return (
        <img
          className="icon"
          key={index}
          src={require(`../assets/icons/${part}.webp`)}
          alt={t.symbol(part)}
        />
      );
    } else {
      if (splitSentences) {
        // Sentence by sentence, with the line's end behind the last one
        // (src/card/sentences.mjs).
        return sentencesOf(part, t.sentenceEnd).map(({ text, breaks }, index) =>
          index === 0 ? (
            text
          ) : (
            <span key={index}>
              {text}
              {breaks && <br />}
            </span>
          )
        );
      }

      return part;
    }
  });
}

const Card = ({ data }) => {
  const t = useT();

  if (data.type === "character" || data.type === "companion") {
    return <StartingCard data={data} t={t} />;
  }

  if (data.type === "item") {
    return <ItemCard data={data} t={t} />;
  }

  if (data.type === "meteorite") {
    return <MeteoriteCard data={data} t={t} />;
  }

  if (data.type === "quest") {
    return <QuestCard data={data} t={t} />;
  }

  if (data.type === "mech") {
    return <MechCard data={data} t={t} />;
  }
};

export { renderImagesInText };
export default Card;
