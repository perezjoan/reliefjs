import React, { useMemo, useState } from "react";
import { useWorldSettings } from "../../../../../hooks/component-hooks";
import { AssetCardsGrid } from "../../../../asset-cards-grid";
import { useContentTab } from "../../../../../contexts/content-tab-context";
import { ScrollableSection } from "../../../../scrollable-section";
import { NotFound } from "../../../components/not-found";
import { Filters } from "../../filters";
import { Card } from "./card";

const childCategoryItems = [
  {
    value: "worldsettings",
    title: "World Settings",
  },
  {
    value: "items",
    title: "Items",
  },
  {
    value: "map",
    title: "Map & data",
  },
];

const MAP_TYPES = new Set(["geo-reference", "data-layer", "sun", "street-life"]);

const ITEM_TYPES = new Set(["terrain", "text", "portal", "token-gate", "chat-zone", "lift", "seat", "gravity-zone", "music-zone", "spline", "video-screen"]);

function categoryOf(type: string) {
  if (MAP_TYPES.has(type)) return "map";
  return ITEM_TYPES.has(type) ? "items" : "worldsettings";
}

export default function Official({ width }) {
  //
  const [childCategory, setChildCategory] = useState([]);

  const [searchQuery, setSearchQuery] = useState(null);

  const worldSettings = useWorldSettings();

  const { isReplaceToggled } = useContentTab();

  const data = useMemo(() => {
    //

    let result = worldSettings.slice();

    if (searchQuery) {
      result = result.filter(
        (it) =>
          it.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
          it.title.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (childCategory.length > 0) {
      result = result.filter((it) => childCategory.includes(categoryOf(it.type)));
    }

    const ordering = {
      background: 1,
      lighting: 2,
      terrain: 3,
      water: 4,
      spawn: 5,
      postprocessing: 6,
      fog: 7,
      godray: 8,
      bird: 9,
      camera: 10,
      batch: 11,
      envmap: 12,
      reflector: 13,
      grass: 14,
      rain: 15,
      text: 16,
      iframe: 17,
      portal: 18,
      //particles: 19,
    };

    result = result.sort((a, b) => {
      const o1 = ordering[a.type] ?? Infinity;
      const o2 = ordering[b.type] ?? Infinity;
      return o1 - o2;
    });

    return result;
  }, [worldSettings, childCategory, searchQuery]);

  const mapItems = data.filter((item) => MAP_TYPES.has(item.type));

  const handleChangeFilter = (val) => {
    //
    if (childCategory.includes(val)) {
      setChildCategory(childCategory.filter((el) => el !== val));
    } else {
      setChildCategory([...childCategory, val]);
    }
  };

  return (
    <React.Fragment>
      <Filters
        items={childCategoryItems}
        filters={childCategory}
        query={searchQuery}
        setSearchQuery={setSearchQuery}
        handleChangeFilter={handleChangeFilter}
        width={width}
      />

      {data.length === 0 ? (
        <NotFound />
      ) : (
        <ScrollableSection>
          <AssetCardsGrid display="rows" skipScrollableSection={true}>
            {data
              .filter((item) => !MAP_TYPES.has(item.type))
              .map((item) => (
                <Card key={item.type} type={item.type} disabled={isReplaceToggled} />
              ))}
          </AssetCardsGrid>
          {mapItems.length > 0 && (
            <section aria-label="Map and data">
              <h3 className="studio-label px-1 pb-1 pt-3">Map &amp; data</h3>
              <AssetCardsGrid display="rows" skipScrollableSection={true} className="!grid-cols-1">
                {mapItems.map((item) => (
                  <Card key={item.type} type={item.type} disabled={isReplaceToggled} />
                ))}
              </AssetCardsGrid>
              <p className="px-1 pt-2 text-[11px] leading-[15px] text-studio-faint">
                Or drop a GeoJSON or CSV file on the 3D view.
              </p>
            </section>
          )}
        </ScrollableSection>
      )}
    </React.Fragment>
  );
}
