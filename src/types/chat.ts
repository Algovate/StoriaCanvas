export type ChatMode = 'chat' | 'storyboard-planning' | 'mood-board' | 'inspiration';

export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    mode: ChatMode;
    timestamp: number;
    // For specific modes like Storyboard Planning, we might want structured data
    data?: any;
}

export interface ChatModeOption {
    key: ChatMode;
    label: string;
    icon?: React.ReactNode;
    estimate?: string; // e.g., "1min", "30s"
}
