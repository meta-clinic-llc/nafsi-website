import { Fragment } from "react";
import * as Cards from "../templates/cards/index.js";
import catalogue from "../../content/site/recommendations.json";

export default function RecommendedCards({ ids }) {
  return ids.map((id, i) => {
    const entry = catalogue[id];
    if (!entry) throw new Error(`Unknown recommended article: ${id}`);
    const { card, ...p } = entry;
    const Card = Cards[card];
    if (!Card) throw new Error(`Unknown recommended card: ${card}`);
    return <Fragment key={i}><Card p={p} />{" "}</Fragment>;
  });
}
