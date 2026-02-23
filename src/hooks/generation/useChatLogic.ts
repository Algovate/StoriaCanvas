import { useState, useRef, useEffect } from 'react';
import { ChatMode, ChatMessage } from '@/types/chat';
import { getOrInitTextLLM } from '@/services/textllm';

const INITIAL_MESSAGE: ChatMessage = {
    id: 'welcome',
    role: 'assistant',
    content: "Hi! I'm your creative assistant. Select a mode below to start: plan a storyboard, gather mood board ideas, or just chat for inspiration.",
    mode: 'chat',
    timestamp: Date.now()
};

export const useChatLogic = () => {
    const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
    const [input, setInput] = useState('');
    const [mode, setMode] = useState<ChatMode>('chat');
    const [isLoading, setIsLoading] = useState(false);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
        }
    }, [input]);

    const sendMessage = async () => {
        if (!input.trim()) return;

        const userMsg: ChatMessage = {
            id: Date.now().toString(),
            role: 'user',
            content: input,
            mode: mode,
            timestamp: Date.now()
        };

        setMessages(prev => [...prev, userMsg]);
        const currentInput = input;
        setInput('');
        setIsLoading(true);

        try {
            const llm = getOrInitTextLLM();
            let systemPrompt = '';
            let userPrompt = currentInput;

            if (mode === 'storyboard-planning') {
                systemPrompt = `You are a professional storyboard artist and director. 
                Analyze the user's request and create a detailed storyboard plan.
                
                IMPORTANT: You MUST return a VALID JSON object with the following structure:
                {
                    "title": "Title of the sequence",
                    "shots": [
                        {
                            "id": 1,
                            "visual": "Description of the visual elements",
                            "audio": "Description of audio/dialogue",
                            "note": "Director's notes or emotional beats"
                        }
                    ]
                }
                Do not include markdown formatting or explanations outside the JSON.`;
                userPrompt = `Create a storyboard for: ${currentInput}`;
            } else if (mode === 'mood-board') {
                systemPrompt = `You are a visual design expert. 
                Suggest a mood board concept based on the user's description. 
                Focus on color palettes, lighting, textures, and key visual references.
                Keep it concise and inspiring.`;
            } else if (mode === 'inspiration') {
                systemPrompt = `You are a creative muse. 
                Brainstorm wild, unique, and out-of-the-box ideas based on the user's input. 
                Encourage divergent thinking.`;
            } else {
                systemPrompt = `You are a helpful creative assistant for a storytelling tool. 
                Keep responses concise and relevant to video production and storytelling.`;
            }

            const responseText = await llm.generateText({
                prompt: userPrompt,
                systemPrompt: systemPrompt,
                temperature: mode === 'inspiration' ? 0.9 : 0.7
            });

            let aiContent = responseText;
            let data: any = undefined;

            if (mode === 'storyboard-planning') {
                try {
                    // Start parsing from the first '{' to the last '}'
                    const firstBrace = responseText.indexOf('{');
                    const lastBrace = responseText.lastIndexOf('}');
                    if (firstBrace !== -1 && lastBrace !== -1) {
                        const jsonStr = responseText.substring(firstBrace, lastBrace + 1);
                        data = JSON.parse(jsonStr);
                        aiContent = "Here is the storyboard plan based on your request.";
                    } else {
                        console.warn("No JSON found in response");
                    }
                } catch (e) {
                    console.error("Failed to parse JSON", e);
                    aiContent += "\n\n(Note: Failed to parse structured data from AI response)";
                }
            }

            const aiMsg: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: aiContent,
                mode: mode,
                timestamp: Date.now(),
                data
            };

            setMessages(prev => [...prev, aiMsg]);
        } catch (error: any) {
            console.error(error);
            const errorMsg: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: `Error: ${error.message || 'Failed to generate response'}. Please check your API settings.`,
                mode: mode,
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsLoading(false);
        }
    };

    const clearHistory = () => {
        setMessages([INITIAL_MESSAGE]);
    };

    return {
        messages,
        input,
        setInput,
        mode,
        setMode,
        isLoading,
        sendMessage,
        clearHistory,
        messagesEndRef,
        textareaRef
    };
};
