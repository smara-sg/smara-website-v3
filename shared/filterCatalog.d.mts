export type FilterDefinition = {
  number: string; name: string; slug: string; image: string; video: string;
  embeddedLogo?: boolean; embeddedNarration?: boolean; newRow?: boolean; free?: boolean; shop: boolean;
};
export const filters: FilterDefinition[];
export const shopFilters: FilterDefinition[];
export const paidFilters: FilterDefinition[];
