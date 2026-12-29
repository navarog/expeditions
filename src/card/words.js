// The words for values of the card data that are shown or read out, in the
// language of the lookup `t` (src/i18n/i18n.mjs). A value without an entry
// here is put together the way the English site always did.

/** The kind of card, as the card prints it under its name. */
export const typeName = (t, type) =>
  ({
    character: t("character"),
    companion: t("companion"),
    item: t("item"),
    meteorite: t("meteorite"),
    quest: t("quest"),
  })[type] || type;

/** The worker of a colour, for those who cannot see it. */
export const workerName = (t, colour) =>
  ({
    Yellow: t("Yellow worker"),
    Blue: t("Blue worker"),
    Green: t("Green worker"),
    Red: t("Red worker"),
    Purple: t("Purple worker"),
  })[colour] || t("{colour} worker", { colour });

/** The expansion a card comes from, by its short name in the data. */
export const expansionName = (t, expansion) =>
  ({
    core: t("core expansion"),
    gc: t("gc expansion"),
    dm: t("dm expansion"),
  })[expansion] || t("{expansion} expansion", { expansion });
