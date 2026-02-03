import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, Alert } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useState, useRef } from 'react';
import { sendMessageToAI } from '../services/ai';
import { supabase } from '../lib/supabase';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { AISuggestion } from '../types';

type Message = {
    id: string;
    role: 'user' | 'assistant';
    content: string; // User message or AI text
    suggestion?: AISuggestion; // Optional AI suggestion
};

export default function ChatScreen() {
    const { listId } = useLocalSearchParams<{ listId: string }>();
    const router = useRouter();
    const [messages, setMessages] = useState<Message[]>([
        { id: '1', role: 'assistant', content: 'Olá! Sou sua IA assistente de compras. O que você gostaria de adicionar à lista hoje? (Ex: "Ingredientes para lasanha" ou "Café da manhã")' }
    ]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(false);
    const flatListRef = useRef<FlatList>(null);

    const handleSend = async () => {
        if (!inputText.trim()) return;

        const userText = inputText.trim();
        const userMsg: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: userText
        };

        setMessages(prev => [...prev, userMsg]);
        setInputText('');
        setLoading(true);

        try {
            // Get last 6 messages for context
            const history = messages.slice(-6).map(m => ({
                role: m.role,
                content: m.content
            }));

            const response = await sendMessageToAI(userText, history);

            const aiMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: response.text,
                suggestion: response.suggestion
            };
            setMessages(prev => [...prev, aiMsg]);
        } catch (error) {
            console.error(error);
            if (Platform.OS === 'web') {
                window.alert('Erro ao falar com a IA. Tente novamente.');
            } else {
                Alert.alert('Erro', 'Falha ao comunicar com a IA.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleAddItems = async (items: { name: string, quantity?: number, unit?: string }[]) => {
        if (!listId) return;

        try {
            const itemsToInsert = items.map(item => ({
                list_id: listId,
                name: item.name,
                quantity: item.quantity,
                unit: item.unit,
                status: false
            }));

            const { error } = await supabase
                .from('list_items')
                .insert(itemsToInsert);

            if (error) throw error;

            if (Platform.OS === 'web') {
                window.alert('Itens adicionados à lista!');
                router.back();
            } else {
                Alert.alert('Sucesso', 'Itens adicionados à lista!', [
                    { text: 'OK', onPress: () => router.back() }
                ]);
            }
        } catch (error) {
            console.error(error);
            if (Platform.OS === 'web') {
                window.alert('Erro: Não foi possível adicionar os itens.');
            } else {
                Alert.alert('Erro', 'Não foi possível adicionar os itens.');
            }
        }
    };

    const renderMessage = ({ item }: { item: Message }) => {
        const isUser = item.role === 'user';

        return (
            <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.aiBubble]}>
                <Text style={[styles.messageText, isUser ? styles.userText : styles.aiText]}>
                    {item.content}
                </Text>

                {!isUser && item.suggestion && (
                    <View style={styles.suggestionCard}>
                        <Text style={[styles.messageText, { fontWeight: 'bold', marginBottom: 5 }]}>
                            Sugestões:
                        </Text>
                        {item.suggestion.items.map((suggestionItem, index) => (
                            <View key={index} style={styles.suggestionItem}>
                                <Text style={styles.suggestionText}>
                                    • {suggestionItem.name}
                                    {suggestionItem.quantity ? ` (${suggestionItem.quantity} ${suggestionItem.unit || ''})` : ''}
                                </Text>
                            </View>
                        ))}
                        <TouchableOpacity
                            style={styles.addButton}
                            onPress={() => handleAddItems(item.suggestion!.items)}
                        >
                            <Text style={styles.addButtonText}>Adicionar à Lista</Text>
                        </TouchableOpacity>
                    </View>
                )}
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={styles.container}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
            <Stack.Screen
                options={{
                    title: 'Assistente IA',
                    presentation: 'modal',
                    headerLeft: () => (
                        <TouchableOpacity onPress={() => router.back()} style={{ marginLeft: 10, flexDirection: 'row', alignItems: 'center' }}>
                            <MaterialCommunityIcons name="chevron-left" size={28} color="#007AFF" />
                            <Text style={{ color: '#007AFF', fontSize: 17 }}>Voltar</Text>
                        </TouchableOpacity>
                    )
                }}
            />
            <StatusBar style="auto" />

            <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderMessage}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.list}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            />

            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    placeholder="Digite sua mensagem..."
                    value={inputText}
                    onChangeText={setInputText}
                    onSubmitEditing={handleSend}
                />
                <TouchableOpacity
                    style={[styles.sendButton, (!inputText.trim() || loading) && styles.disabledButton]}
                    onPress={handleSend}
                    disabled={!inputText.trim() || loading}
                >
                    {loading ? (
                        <ActivityIndicator color="#fff" size="small" />
                    ) : (
                        <MaterialCommunityIcons name="send" size={20} color="#fff" />
                    )}
                </TouchableOpacity>
            </View>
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
    },
    messageBubble: {
        maxWidth: '80%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 12,
    },
    userBubble: {
        alignSelf: 'flex-end',
        backgroundColor: '#007AFF',
        borderBottomRightRadius: 4,
    },
    aiBubble: {
        alignSelf: 'flex-start',
        backgroundColor: '#fff',
        borderBottomLeftRadius: 4,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 1,
    },
    messageText: {
        fontSize: 16,
    },
    userText: {
        color: '#fff',
    },
    aiText: {
        color: '#333',
    },
    suggestionCard: {
        marginTop: 10,
        backgroundColor: '#f9f9f9',
        padding: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#eee',
    },
    suggestionItem: {
        marginBottom: 4,
    },
    suggestionText: {
        fontSize: 14,
        color: '#555',
    },
    addButton: {
        marginTop: 10,
        backgroundColor: '#34C759', // Green
        padding: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    addButtonText: {
        color: '#fff',
        fontWeight: '600',
    },
    inputContainer: {
        flexDirection: 'row',
        padding: 16,
        backgroundColor: '#fff',
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: '#ddd',
    },
    input: {
        flex: 1,
        height: 44,
        backgroundColor: '#f0f0f0',
        borderRadius: 22,
        paddingHorizontal: 16,
        marginRight: 10,
    },
    sendButton: {
        width: 44,
        height: 44,
        backgroundColor: '#007AFF',
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    disabledButton: {
        backgroundColor: '#ccc',
    }
});
