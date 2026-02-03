import { supabase } from '../lib/supabase';
import { v4 as uuidv4 } from 'uuid';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Family } from '../types/index';

const FAMILY_STORAGE_KEY = 'smartcartai_family_key';

export const generateUniqueKey = async (): Promise<string> => {
    let key = '';
    let isUnique = false;

    while (!isUnique) {
        // Generate a simple 6-character code for easier typing, or use UUID.
        // For families, a shorter code is friendlier if typing is needed.
        // Let's use a 8-char alphanumeric code uppercase.
        key = Math.random().toString(36).substring(2, 10).toUpperCase();

        const { data, error } = await supabase
            .from('families')
            .select('access_key')
            .eq('access_key', key)
            .single();

        if (error && error.code === 'PGRST116') {
            // PGRST116 means no rows returned, so the key is unique
            isUnique = true;
        } else if (error) {
            console.error('Error checking key uniqueness:', error);
            // Fallback to UUID if DB check fails repeatedly or other error
            return uuidv4();
        }
    }
    return key;
};

export const createFamily = async (): Promise<Family | null> => {
    try {
        const accessKey = await generateUniqueKey();

        const { data, error } = await supabase
            .from('families')
            .insert([{ access_key: accessKey }])
            .select()
            .single();

        if (error) {
            console.error('Error creating family:', error);
            console.log('Error details:', JSON.stringify(error, null, 2));
            return null;
        }

        if (data) {
            console.log('Family created successfully:', data);
            await saveFamilyLocally(data);
            return data;
        }
    } catch (e) {
        console.error('Error in createFamily:', e);
    }
    return null;
};

export const joinFamily = async (accessKey: string): Promise<Family | null> => {
    try {
        const { data, error } = await supabase
            .from('families')
            .select('*')
            .eq('access_key', accessKey)
            .single();

        if (error) {
            console.error('Error joining family:', error);
            return null;
        }

        if (data) {
            await saveFamilyLocally(data);
            return data;
        }
    } catch (e) {
        console.error('Error in joinFamily:', e);
    }
    return null;
};

export const saveFamilyLocally = async (family: Family) => {
    try {
        await AsyncStorage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(family));
    } catch (e) {
        console.error('Error saving family locally:', e);
    }
};

export const getStoredFamily = async (): Promise<Family | null> => {
    try {
        const jsonValue = await AsyncStorage.getItem(FAMILY_STORAGE_KEY);
        return jsonValue != null ? JSON.parse(jsonValue) : null;
    } catch (e) {
        console.error('Error reading stored family:', e);
        return null;
    }
};

export const clearStoredFamily = async () => {
    try {
        await AsyncStorage.removeItem(FAMILY_STORAGE_KEY);
    } catch (e) {
        console.error('Error clearing stored family:', e);
    }
}
