import { SearchInput } from "../../../../ui/search-input";

/** Search field with the filters of the open section below it. */
export function CollapseFilters({ search, children, onSearchChange, filterItems = [] }) {
  return (
    <div className="collapse-filters flex shrink-0 flex-col gap-2">
      {onSearchChange && <SearchInput value={search} onChange={onSearchChange} />}
      {filterItems?.length > 0 && children}
    </div>
  );
}
