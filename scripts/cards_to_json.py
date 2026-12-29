import os

import pandas as pd

scripts_dir = os.path.dirname(os.path.realpath(__file__))
df = pd.read_excel(os.path.join(scripts_dir, "cards.xlsx"), sheet_name="Master")
# An id is a card's place in the site's one list of cards and mech mats
# (src/search/catalogue.js). The mech mats of src/assets/mechs.json have the
# ids 115 to 121, so a card added after them goes on from 122.
MECH_IDS = range(115, 122)
df["id"] = [row if row < MECH_IDS.start else row + len(MECH_IDS) for row in df.index]
df.sort_values(by=["id"], inplace=True)
# A quest of Duel of Meloch prints two location numbers ("1/6") and is kept
# as printed; a single location stays the number it always was.
df["location"] = df["location"].map(lambda x: float(x) if isinstance(x, (int, float)) and not pd.isnull(x) else x).astype(object)
df["number"] = df["number"].map(lambda x: '{:03d}'.format(int(x)) if not pd.isnull(x) else x)
df.to_json(os.path.join(scripts_dir, "../src/assets/cards.json"), orient="records", indent=2)
