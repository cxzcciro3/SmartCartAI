import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, Alert, Share, Platform } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { useStore } from '../../store';
import { supabase } from '../../lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { ShoppingList } from '../../types';
import QRCode from 'react-native-qrcode-svg';

export default function FamilyScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const { currentFamily, shoppingLists, setShoppingLists, fetchShoppingLists } = useStore();
    const [newListName, setNewListName] = useState('');
    const [creating, setCreating] = useState(false);
    const [showQR, setShowQR] = useState(false);

    useEffect(() => {
        if (id) {
            fetchShoppingLists();

            // Subscribe to changes
            const subscription = supabase
                .channel('shopping_lists_channel')
                .on(
                    'postgres_changes',
                    { event: '*', schema: 'public', table: 'shopping_lists', filter: `family_id=eq.${id}` },
                    (payload) => {
                        fetchShoppingLists();
                    }
                )
                .subscribe();

            return () => {
                subscription.unsubscribe();
            };
        }
    }, [id]);

    const handleCreateList = async () => {
        if (!newListName.trim() || !currentFamily) return;

        setCreating(true);
        const { data, error } = await supabase
            .from('shopping_lists')
            .insert([{ family_id: currentFamily.id, name: newListName.trim() }])
            .select();

        if (error) {
            Alert.alert('Erro', 'Não foi possível criar a lista.');
        } else {
            setNewListName('');
        }
        setCreating(false);
    };

    const handleDeleteList = async (listId: string) => {
        const performDelete = async () => {
            const { error } = await supabase
                .from('shopping_lists')
                .delete()
                .eq('id', listId);

            if (error) Alert.alert('Erro', 'Não foi possível excluir a lista.');
        };

        if (Platform.OS === 'web') {
            if (window.confirm("Tem certeza que deseja excluir esta lista?")) {
                performDelete();
            }
        } else {
            Alert.alert(
                "Excluir lista",
                "Tem certeza que deseja excluir esta lista?",
                [
                    { text: "Cancelar", style: "cancel" },
                    { text: "Excluir", style: "destructive", onPress: performDelete }
                ]
            );
        }
    };

    const shareKey = async () => {
        if (!currentFamily) return;
        try {
            await Share.share({
                message: `Entre na minha lista de compras no SmartCartAI com o código: ${currentFamily.access_key}`,
            });
        } catch (error) {
            console.error(error);
        }
    };

    const renderItem = ({ item }: { item: ShoppingList }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => router.push(`/list/${item.id}`)}
        >
            <View style={styles.cardContent}>
                <MaterialCommunityIcons name="format-list-bulleted" size={24} color="#007AFF" />
                <Text style={styles.cardTitle}>{item.name}</Text>
            </View>
            <TouchableOpacity onPress={() => handleDeleteList(item.id)} style={styles.deleteButton}>
                <MaterialCommunityIcons name="trash-can-outline" size={20} color="#FF3B30" />
            </TouchableOpacity>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <Stack.Screen
                options={{
                    title: 'Listas da Família',
                    headerRight: () => (
                        <View style={{ flexDirection: 'row' }}>
                            <TouchableOpacity onPress={() => setShowQR(!showQR)} style={{ marginRight: 15 }}>
                                <MaterialCommunityIcons name={showQR ? "qrcode-remove" : "qrcode"} size={24} color="#007AFF" />
                            </TouchableOpacity>
                            <TouchableOpacity onPress={shareKey} style={{ marginRight: 10 }}>
                                <MaterialCommunityIcons name="share-variant" size={24} color="#007AFF" />
                            </TouchableOpacity>
                        </View>
                    )
                }}
            />
            <StatusBar style="auto" />

            {showQR && currentFamily && (
                <View style={styles.qrContainer}>
                    <Text style={styles.qrTitle}>QR Code da Família</Text>
                    <View style={styles.qrWrapper}>
                        <QRCode
                            value={currentFamily.access_key}
                            size={200}
                        />
                    </View>
                    <Text style={styles.qrCodeText}>{currentFamily.access_key}</Text>
                </View>
            )}

            {!showQR && (
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Código: {currentFamily?.access_key}</Text>
                    <Text style={styles.headerSubtitle}>Compartilhe este código com sua família</Text>
                </View>
            )}

            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholder="Nova lista..."
                    value={newListName}
                    onChangeText={setNewListName}
                />
                <TouchableOpacity
                    style={[styles.addButton, (!newListName.trim() || creating) && styles.disabledButton]}
                    onPress={handleCreateList}
                    disabled={!newListName.trim() || creating}
                >
                    <MaterialCommunityIcons name="plus" size={24} color="#fff" />
                </TouchableOpacity>
            </View>

            <FlatList
                data={shoppingLists}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                contentContainerStyle={styles.list}
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>Nenhuma lista criada.</Text>
                    </View>
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    header: {
        padding: 16,
        backgroundColor: '#fff',
        marginBottom: 10,
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
    },
    qrContainer: {
        padding: 20,
        backgroundColor: '#fff',
        marginBottom: 10,
        alignItems: 'center',
    },
    qrTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
        color: '#333',
    },
    qrWrapper: {
        padding: 10,
        backgroundColor: '#fff',
        borderRadius: 10,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    qrCodeText: {
        marginTop: 15,
        fontSize: 22,
        fontWeight: 'bold',
        letterSpacing: 2,
        color: '#333',
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 16,
        backgroundColor: '#fff',
        alignItems: 'center',
    },
    input: {
        flex: 1,
        height: 44,
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        paddingHorizontal: 12,
        marginRight: 10,
        backgroundColor: '#fafafa',
    },
    addButton: {
        width: 44,
        height: 44,
        backgroundColor: '#007AFF',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
    },
    disabledButton: {
        backgroundColor: '#ccc',
    },
    list: {
        padding: 16,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        alignItems: 'center',
        justifyContent: 'space-between',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    cardContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    cardTitle: {
        fontSize: 18,
        marginLeft: 12,
        fontWeight: '500',
        color: '#333',
    },
    deleteButton: {
        padding: 8,
    },
    emptyContainer: {
        alignItems: 'center',
        marginTop: 40,
    },
    emptyText: {
        color: '#999',
        fontSize: 16,
    }
});
