import { View, StyleSheet, Text, Button, Alert } from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { joinFamily } from '../services/family';
import { useStore } from '../store';
import { StatusBar } from 'expo-status-bar';

export default function ScanScreen() {
    const [permission, requestPermission] = useCameraPermissions();
    const [scanned, setScanned] = useState(false);
    const router = useRouter();
    const { setCurrentFamily } = useStore();

    if (!permission) {
        // Camera permissions are still loading.
        return <View />;
    }

    if (!permission.granted) {
        // Camera permissions are not granted yet.
        return (
            <View style={styles.container}>
                <Text style={styles.message}>Precisamos da sua permissão para usar a câmera</Text>
                <Button onPress={requestPermission} title="Conceder Permissão" />
            </View>
        );
    }

    const handleBarCodeScanned = async ({ data }: { data: string }) => {
        setScanned(true);
        // Assuming the QR code contains just the access key or a deep link like "smartcartai://join?key=XYZ"
        // For now, let's assume it's just the key.
        // If it's a link, we need to parse it. 
        // Let's support both simple key and a simple JSON format.

        let key = data;
        try {
            // Try to parse as JSON first
            const json = JSON.parse(data);
            if (json.key) key = json.key;
        } catch (e) {
            // Not JSON, treat as raw string
        }

        const family = await joinFamily(key);
        if (family) {
            setCurrentFamily(family);
            Alert.alert("Sucesso", "Você entrou na família!", [
                { text: "OK", onPress: () => router.replace(`/family/${family.id}`) }
            ]);
        } else {
            Alert.alert("Erro", "Código inválido.", [
                { text: "Tentar Novamente", onPress: () => setScanned(false) }
            ]);
        }
    };

    return (
        <View style={styles.container}>
            <StatusBar style="light" />
            <CameraView
                style={styles.camera}
                facing="back"
                onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
                barcodeScannerSettings={{
                    barcodeTypes: ["qr"],
                }}
            >
                <View style={styles.overlay}>
                    <View style={styles.scanFrame} />
                    <Text style={styles.instructions}>Aponte para o QR Code da família</Text>
                </View>
            </CameraView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
    },
    message: {
        textAlign: 'center',
        paddingBottom: 10,
    },
    camera: {
        flex: 1,
    },
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    scanFrame: {
        width: 250,
        height: 250,
        borderWidth: 2,
        borderColor: '#fff',
        backgroundColor: 'transparent',
        borderRadius: 20,
    },
    instructions: {
        color: '#fff',
        marginTop: 20,
        fontSize: 16,
        fontWeight: 'bold',
    }
});
