import React, { useMemo, useState } from "react";
import { STOCK_MODELS } from "../../../../../lib/stock-library";
import { AssetCardsGrid } from "../../../../asset-cards-grid";
import { ScrollableSection } from "../../../../scrollable-section";
import { NotFound } from "../../../components/not-found";
import { Card } from "./card";
import { Filters } from "../../filters";
import { Card as OfficialCard } from "../official/card";

const categories = [
  { value: "street", title: "Street" },
  { value: "home", title: "Home" },
  { value: "light", title: "Lights" },
];

export default function Model3D({ width }) {
  //
  const [category, setCategory] = useState<string[]>([]);

  const [searchQuery, setSearchQuery] = useState<string | null>(null);

  const data = useMemo(() => {
    const query = (searchQuery ?? "").toLowerCase();

    return STOCK_MODELS.filter(
      (it) =>
        (!category.length || it.tags.some((tag) => category.includes(tag))) &&
        [it.name, ...it.tags].some((text) => text.toLowerCase().includes(query)),
    );
  }, [searchQuery, category]);

  const handleChangeFilter = (val: string) => {
    setCategory(
      category.includes(val)
        ? category.filter((el) => el !== val)
        : [...category, val],
    );
  };

  return (
    <React.Fragment>
      <Filters
        items={categories}
        filters={category}
        query={searchQuery}
        setSearchQuery={setSearchQuery}
        handleChangeFilter={handleChangeFilter}
        width={width}
      />

      <OfficialCard type="mesh" className="shrink-0" />

      <ScrollableSection>
        {!data.length ? (
          <NotFound />
        ) : (
          <AssetCardsGrid display="square" skipScrollableSection={true}>
            {data.map((it) => (
              <Card key={it.id} libraryItem={it} />
            ))}
          </AssetCardsGrid>
        )}
      </ScrollableSection>
    </React.Fragment>
  );
}
