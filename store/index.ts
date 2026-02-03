import { create } from 'zustand';
import { Family, ShoppingList, ListItem } from '../types/index';
import { supabase } from '../lib/supabase';

interface AppState {
    currentFamily: Family | null;
    shoppingLists: ShoppingList[];
    currentList: ShoppingList | null;
    items: ListItem[];
    setCurrentFamily: (family: Family | null) => void;
    setShoppingLists: (lists: ShoppingList[]) => void;
    setCurrentList: (list: ShoppingList | null) => void;
    setItems: (items: ListItem[]) => void;
    fetchShoppingLists: () => Promise<void>;
    fetchItems: (listId: string) => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
    currentFamily: null,
    shoppingLists: [],
    currentList: null,
    items: [],
    setCurrentFamily: (family) => set({ currentFamily: family }),
    setShoppingLists: (lists) => set({ shoppingLists: lists }),
    setCurrentList: (list) => set({ currentList: list }),
    setItems: (items) => set({ items }),

    fetchShoppingLists: async () => {
        const { currentFamily } = get();
        if (!currentFamily) return;

        try {
            const { data, error } = await supabase
                .from('shopping_lists')
                .select('*')
                .eq('family_id', currentFamily.id)
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching shopping lists:', error);
                return;
            }

            if (data) {
                set({ shoppingLists: data });
            }
        } catch (e) {
            console.error('Error in fetchShoppingLists:', e);
        }
    },

    fetchItems: async (listId) => {
        try {
            const { data, error } = await supabase
                .from('list_items')
                .select('*')
                .eq('list_id', listId)
                .order('status', { ascending: true }) // Pending first
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching items:', error);
                return;
            }

            if (data) {
                set({ items: data });
            }
        } catch (e) {
            console.error('Error in fetchItems:', e);
        }
    },
}));
