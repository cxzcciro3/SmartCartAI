import { AIChatResponse, AISuggestion } from '../types';

const DEEPSEEK_API_KEY = process.env.EXPO_PUBLIC_DEEPSEEK_API_KEY;
const API_URL = 'https://api.deepseek.com/v1/chat/completions';

export const sendMessageToAI = async (
    userMessage: string,
    history: { role: 'user' | 'assistant', content: string }[] = []
): Promise<AIChatResponse> => {
    if (!DEEPSEEK_API_KEY) {
        throw new Error('Chave da API do DeepSeek não configurada no .env');
    }

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${DEEPSEEK_API_KEY}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [
                    {
                        role: 'system',
                        content: `Você é um assistente de compras inteligente para famílias.
                        
                        SUA MISSÃO:
                        - Conversar naturalmente com o usuário.
                        - Sugerir itens de compras quando solicitado ou pertinente.
                        
                        FORMATO DE RESPOSTA:
                        - Escreva sua resposta em TEXTO NORMAL (pode usar emojis).
                        - Se (e somente se) quiser sugerir itens para a lista, inclua um bloco JSON no final da mensagem seguindo ESTRITAMENTE este formato:
                        
                        <<<JSON_START>>>
                        {
                          "action": "suggest_items",
                          "items": [
                            { "name": "Nome", "quantity": 1, "unit": "kg" }
                          ]
                        }
                        <<<JSON_END>>>
                        
                        REGRAS:
                        1. Não invente blocos JSON se não for sugerir itens.
                        2. Se o usuário só estiver cumprimentando, responda apenas com texto.
                        3. Se sugerir itens, explique brevemente o porquê no texto antes do bloco JSON.
                        4. O bloco JSON deve ser válido e estar entre os marcadores <<<JSON_START>>> e <<<JSON_END>>>.`
                    },
                    ...history,
                    {
                        role: 'user',
                        content: userMessage
                    }
                ],
                // Removed strict json_object to allow free text
            })
        });

        if (!response.ok) {
            const errorBody = await response.text();
            console.error('DeepSeek API Error:', errorBody);
            throw new Error(`Erro na API: ${response.status}`);
        }

        const data = await response.json();
        const rawContent = data.choices[0].message.content || "";

        console.log('AI Raw Output:', rawContent);

        // Parse Logic
        const jsonStartMarker = '<<<JSON_START>>>';
        const jsonEndMarker = '<<<JSON_END>>>';

        let textResponse = rawContent;
        let suggestion: AISuggestion | undefined;

        const startIndex = rawContent.indexOf(jsonStartMarker);
        const endIndex = rawContent.indexOf(jsonEndMarker);

        if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
            // Extract JSON
            const jsonString = rawContent.substring(startIndex + jsonStartMarker.length, endIndex);
            try {
                suggestion = JSON.parse(jsonString);

                // Remove JSON block from text to show only the conversation part
                textResponse = rawContent.substring(0, startIndex).trim() +
                    rawContent.substring(endIndex + jsonEndMarker.length).trim();
            } catch (e) {
                console.error('Failed to parse embedded JSON suggestion:', e);
                // Keep textResponse as is, maybe append a warning or just ignore suggestion
            }
        }

        return {
            text: textResponse.trim() || "Recebi sua mensagem, mas não consegui processar a resposta.",
            suggestion
        };

    } catch (error) {
        console.error('Error in sendMessageToAI:', error);
        throw error;
    }
};
