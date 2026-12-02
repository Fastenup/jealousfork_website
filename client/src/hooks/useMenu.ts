import { useQuery } from '@tanstack/react-query';
import type { Modifier } from '@/services/squareService';

export interface MenuModifierList {
  id: string;
  name: string;
  selectionType: 'SINGLE' | 'MULTIPLE';
  modifiers: Modifier[];
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  categoryId?: string;
  inStock: boolean;
  imageUrl?: string;
  modifierLists?: MenuModifierList[];
}

interface MenuResponse {
  items: MenuItem[];
  popularIds?: string[];
  upsellIds?: string[];
}

// One shared query for the live Square menu (ordering page, cart drawer, checkout upsells)
export function useMenu() {
  const query = useQuery<MenuResponse>({
    queryKey: ['/api/menu'],
    staleTime: 60_000,
    refetchInterval: false,
  });
  const items = query.data?.items || [];
  const byId = new Map(items.map(i => [i.id, i]));
  const pick = (ids?: string[]) => (ids || []).map(id => byId.get(id)).filter((i): i is MenuItem => !!i);
  return {
    ...query,
    items,
    popular: pick(query.data?.popularIds),
    upsells: pick(query.data?.upsellIds),
  };
}
