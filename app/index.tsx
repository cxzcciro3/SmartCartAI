import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, useColorScheme } from 'react-native';
import { useRouter } from 'expo-router';
import { useState, useEffect } from 'react';
import { createFamily, joinFamily, getStoredFamily } from '../services/family';
import { useStore } from '../store';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';

export default function Index() {
    const router = useRouter();
    const [accessKey, setAccessKey] = useState('');
    const [loading, setLoading] = useState(true);
    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const { setCurrentFamily } = useStore();

    useEffect(() => {
        checkExistingSession();
    }, []);

    const checkExistingSession = async () => {
        const family = await getStoredFamily();
        if (family) {
            setCurrentFamily(family);
            router.replace(`/family/${family.id}`);
        } else {
            setLoading(false);
        }
    };

    const handleCreate = async () => {
        console.log('Iniciando criacao de familia...');
        setLoading(true);
        try {
            const family = await createFamily();
            console.log('Resposta de createFamily:', family);
            if (family) {
                setCurrentFamily(family);
                console.log('Navegando para:', `/family/${family.id}`);
                router.replace(`/family/${family.id}`);
            } else {
                console.log('Falha ao criar familia (retornou null)');
                Alert.alert('Erro', 'Não foi possível criar a família. Verifique sua conexão e tente novamente.');
                setLoading(false);
            }
        } catch (error) {
            console.error('Erro fatal em handleCreate:', error);
            Alert.alert('Erro Fatal', String(error));
            setLoading(false);
        }
    };

    const handleJoin = async () => {
        if (!accessKey.trim()) {
            Alert.alert('Erro', 'Por favor, digite uma chave válida.');
            return;
        }
        setLoading(true);
        const family = await joinFamily(accessKey.trim().toUpperCase());
        if (family) {
            setCurrentFamily(family);
            router.replace(`/family/${family.id}`);
        } else {
            Alert.alert('Erro', 'Chave inválida ou não encontrada.');
            setLoading(false);
        }
    };

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
            backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5',
        },
        title: {
            fontSize: 32,
            fontWeight: 'bold',
            marginBottom: 10,
            color: isDark ? '#fff' : '#333',
            textAlign: 'center',
        },
        subtitle: {
            fontSize: 16,
            color: isDark ? '#ccc' : '#666',
            marginBottom: 40,
            textAlign: 'center',
        },
        inputContainer: {
            width: '100%',
            marginBottom: 20,
        },
        label: {
            fontSize: 14,
            marginBottom: 8,
            color: isDark ? '#aaa' : '#555',
            fontWeight: '600',
        },
        input: {
            width: '100%',
            height: 50,
            borderWidth: 1,
            borderColor: isDark ? '#444' : '#ddd',
            borderRadius: 12,
            paddingHorizontal: 16,
            marginBottom: 16,
            backgroundColor: isDark ? '#333' : '#fff',
            color: isDark ? '#fff' : '#000',
            fontSize: 16,
        },
        button: {
            width: '100%',
            height: 56,
            backgroundColor: '#007AFF', // iOS Blue
            borderRadius: 14,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 16,
            shadowColor: "#000",
            shadowOffset: {
                width: 0,
                height: 2,
            },
            shadowOpacity: 0.1,
            shadowRadius: 3.84,
            elevation: 5,
        },
        buttonText: {
            color: '#fff',
            fontSize: 18,
            fontWeight: 'bold',
        },
        secondaryButton: {
            width: '100%',
            height: 56,
            backgroundColor: 'transparent',
            borderWidth: 2,
            borderColor: '#007AFF',
            borderRadius: 14,
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 16,
        },
        secondaryButtonText: {
            color: '#007AFF',
            fontSize: 18,
            fontWeight: '600',
        },
        divider: {
            flexDirection: 'row',
            alignItems: 'center',
            marginVertical: 24,
            width: '100%',
        },
        line: {
            flex: 1,
            height: 1,
            backgroundColor: isDark ? '#444' : '#ddd',
        },
        dividerText: {
            marginHorizontal: 10,
            color: isDark ? '#888' : '#999',
        },
        qrButton: {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
        },
        qrText: {
            marginLeft: 8,
            color: isDark ? '#fff' : '#333',
            fontSize: 16,
            fontWeight: '500',
        }
    });

    if (loading) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color="#007AFF" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar style={isDark ? "light" : "dark"} />
            <View style={{ marginBottom: 40, alignItems: 'center' }}>
                <MaterialCommunityIcons name="cart-variant" size={80} color="#007AFF" />
                <Text style={styles.title}>SmartCartAI</Text>
                <Text style={styles.subtitle}>Listas de compras inteligentes{'\n'}para sua família</Text>
            </View>

            <Text style={styles.label}>Já tem um código?</Text>
            <TextInput
                style={styles.input}
                placeholder="Digite o código da família"
                placeholderTextColor={isDark ? "#888" : "#999"}
                value={accessKey}
                onChangeText={setAccessKey}
                autoCapitalize="characters"
            />

            <TouchableOpacity style={styles.secondaryButton} onPress={handleJoin}>
                <Text style={styles.secondaryButtonText}>Entrar com Código</Text>
            </TouchableOpacity>

            <View style={styles.divider}>
                <View style={styles.line} />
                <Text style={styles.dividerText}>OU</Text>
                <View style={styles.line} />
            </View>

            <TouchableOpacity style={styles.button} onPress={handleCreate}>
                <Text style={styles.buttonText}>Criar Nova Lista</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.qrButton}
                onPress={() => router.push('/scan')}
            >
                <MaterialCommunityIcons name="qrcode-scan" size={24} color={isDark ? "#fff" : "#333"} />
                <Text style={styles.qrText}>Escanear QR Code</Text>
            </TouchableOpacity>
        </View>
    );
}
