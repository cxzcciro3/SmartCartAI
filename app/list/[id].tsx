import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, Stack, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { ListItem } from '../../types';

export default function ListScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { items, setItems, fetchItems } = useStore();
    const [newItemName, setNewItemName] = useState('');
    const [newItemQuantity, setNewItemQuantity] = useState('');
    const [newItemUnit, setNewItemUnit] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (id) {
            fetchItems(id as string);

            const subscription = supabase
                .channel('list_items_channel')
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'list_items', filter: `list_id=eq.${id}` },
                    (payload) => {
                        fetchItems(id as string);
                    }
                )
                .subscribe();

            return () => {
                subscription.unsubscribe();
            };
        }
    }, [id]);

    const handleAddItem = async () => {
        if (!newItemName.trim() || !id) return;
        setLoading(true);

        const qty = newItemQuantity ? parseFloat(newItemQuantity.replace(',', '.')) : null;

        const { error } = await supabase
            .from('list_items')
            .insert([{
                list_id: id,
                name: newItemName.trim(),
                quantity: qty,
                unit: newItemUnit.trim() || null
            }]);

        if (error) {
            Alert.alert('Erro', 'Não foi possível adicionar o item.');
        } else {
            setNewItemName('');
            setNewItemQuantity('');
            setNewItemUnit('');
        }
        setLoading(false);
    };

    const toggleStatus = async (item: ListItem) => {
        const { error } = await supabase
            .from('list_items')
            .update({ status: !item.status })
            .eq('id', item.id);

        if (error) Alert.alert('Erro', 'Não foi possível atualizar o item.');
    };

    const deleteItem = async (itemId: string) => {
        const performDelete = async () => {
            const { error } = await supabase
                .from('list_items')
                .delete()
                .eq('id', itemId);

            if (error) Alert.alert('Erro', 'Não foi possível remover o item.');
        };

        if (Platform.OS === 'web') {
            if (window.confirm("Remover este item?")) {
                performDelete();
            }
        } else {
            performDelete();
        }
    };

    const renderItem = ({ item }: { item: ListItem }) => (
        <View style={[styles.itemCard, item.status && styles.itemPurchased]}>
            <TouchableOpacity onPress={() => toggleStatus(item)} style={styles.checkbox}>
                <MaterialCommunityIcons
                    name={item.status ? "checkbox-marked" : "checkbox-blank-outline"}
                    size={24}
                    color={item.status ? "#aaa" : "#007AFF"}
                />
            </TouchableOpacity>
            <View style={styles.itemContent}>
                <Text style={[styles.itemName, item.status && styles.textPurchased]}>{item.name}</Text>
                {(item.quantity || item.unit) && (
                    <Text style={styles.itemMeta}>
                        {item.quantity} {item.unit}
                    </Text>
                )}
            </View>
            <TouchableOpacity onPress={() => deleteItem(item.id)} style={styles.deleteButton}>
                <MaterialCommunityIcons name="close" size={20} color="#999" />
            </TouchableOpacity>
        </View>
    );

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.container}
            keyboardVerticalOffset={100}
        >
            <Stack.Screen options={{ title: 'Lista de Compras' }} />
            <StatusBar style="auto" />

            <FlatList
                data={items}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
            />

            <View style={styles.inputContainer}>
                <View style={styles.row}>
                    <TextInput
                        style={[styles.input, { flex: 2 }]}
                        placeholder="Item (ex: Leite)"
                        value={newItemName}
                        onChangeText={setNewItemName}
                    />
                    <TextInput
                        style={[styles.input, { flex: 0.8, marginHorizontal: 8 }]}
                        placeholder="Qtd"
                        value={newItemQuantity}
                        onChangeText={setNewItemQuantity}
                        keyboardType="numeric"
                    />
                    <TextInput
                        style={[styles.input, { flex: 0.8 }]}
                        placeholder="Un"
                        value={newItemUnit}
                        onChangeText={setNewItemUnit}
                    />
                </View>
                <TouchableOpacity
                    style={[styles.addButton, !newItemName.trim() && styles.disabledButton]}
                    onPress={handleAddItem}
                    disabled={!newItemName.trim() || loading}
                >
                    <Text style={styles.addButtonText}>Adicionar</Text>
                </TouchableOpacity>
            </View>

            {/* Floating Action Button for AI Chat */}
            <TouchableOpacity
                style={styles.fab}
                onPress={() => router.push(`/chat?listId=${id}`)}
            >
                <MaterialCommunityIcons name="robot-excited" size={28} color="#fff" />
            </TouchableOpacity>

        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    list: {
        padding: 16,
        paddingBottom: 100,
    },
    itemCard: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        padding: 12,
        borderRadius: 8,
        marginBottom: 8,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#eee',
    },
    itemPurchased: {
        backgroundColor: '#f9f9f9',
        borderColor: '#eee',
    },
    checkbox: {
        marginRight: 12,
    },
    itemContent: {
        flex: 1,
    },
    itemName: {
        fontSize: 16,
        color: '#333',
    },
    textPurchased: {
        textDecorationLine: 'line-through',
        color: '#aaa',
    },
    itemMeta: {
        fontSize: 12,
        color: '#888',
        marginTop: 2,
    },
    deleteButton: {
        padding: 8,
    },
    inputContainer: {
        padding: 16,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#ddd',
    },
    row: {
        flexDirection: 'row',
        marginBottom: 10,
    },
    input: {
        height: 44,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        paddingHorizontal: 12,
        backgroundColor: '#fafafa',
    },
    addButton: {
        height: 44,
        backgroundColor: '#007AFF',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    disabledButton: {
        backgroundColor: '#ccc',
    },
    addButtonText: {
        color: '#fff',
        fontWeight: '600',
        fontSize: 16,
    },
    fab: {
        position: 'absolute',
        right: 20,
        bottom: 150, // Above input container area roughly? No, input container is at bottom. 
        // Wait, wrapper is KeyboardAvoidingView, input is at bottom of view. 
        // FAB should be above input.
        backgroundColor: '#7B2CBF', // Purple for AI
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
    }
});
