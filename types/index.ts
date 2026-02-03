export type Family = {
  id: string;
  access_key: string;
  created_at: string;
};

export type ShoppingList = {
  id: string;
  family_id: string;
  name: string;
  created_at: string;
};

export type ListItem = {
  id: string;
  list_id: string;
  name: string;
  quantity?: number;
  unit?: string;
  status: boolean; // false = pending, true = purchased
  created_at: string;
};

export type AISuggestion = {
  action: 'suggest_items';
  items: {
    name: string;
    quantity?: number;
    unit?: string;
  }[];
};

export type AIChatResponse = {
  text: string;
  suggestion?: AISuggestion;
};
