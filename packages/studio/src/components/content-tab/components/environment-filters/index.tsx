import { Tab } from "../tab";

export function EnvironmentFilters({ items, activeValue, onChange }) {
  return <Tab items={items} currentTab={activeValue} onChange={onChange} />;
}
