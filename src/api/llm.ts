// LLM API integration for open-source models
// This is a placeholder implementation that can be connected to various open-source LLMs

export interface LLMConfig {
  model: 'ollama' | 'huggingface' | 'openai-compatible';
  endpoint: string;
  apiKey?: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export class LLMService {
  private config: LLMConfig;

  constructor(config: LLMConfig) {
    this.config = config;
  }

  async sendMessage(messages: ChatMessage[]): Promise<string> {
    try {
      switch (this.config.model) {
        case 'ollama':
          return await this.sendToOllama(messages);
        case 'huggingface':
          return await this.sendToHuggingFace(messages);
        case 'openai-compatible':
          return await this.sendToOpenAICompatible(messages);
        default:
          throw new Error('Unsupported model type');
      }
    } catch (error) {
      console.error('Error sending message to LLM:', error);
      return 'Sorry, I encountered an error processing your request. Please try again.';
    }
  }

  private async sendToOllama(messages: ChatMessage[]): Promise<string> {
    const response = await fetch(`${this.config.endpoint}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'llama2', // or any other model available in Ollama
        messages: messages,
        stream: false,
      }),
    });

    const data = await response.json();
    return data.message?.content || 'No response received';
  }

  private async sendToHuggingFace(messages: ChatMessage[]): Promise<string> {
    const prompt = messages.map(m => `${m.role}: ${m.content}`).join('\n');
    
    const response = await fetch(this.config.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: prompt,
        parameters: {
          max_new_tokens: 512,
          temperature: 0.7,
        },
      }),
    });

    const data = await response.json();
    return data[0]?.generated_text || 'No response received';
  }

  private async sendToOpenAICompatible(messages: ChatMessage[]): Promise<string> {
    const response = await fetch(`${this.config.endpoint}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo', // or any compatible model
        messages: messages,
        temperature: 0.7,
        max_tokens: 512,
      }),
    });

    const data = await response.json();
    return data.choices?.[0]?.message?.content || 'No response received';
  }
}

// Default configurations for popular open-source LLM providers
export const defaultConfigs: Record<string, LLMConfig> = {
  ollama: {
    model: 'ollama',
    endpoint: 'http://localhost:11434',
  },
  huggingface: {
    model: 'huggingface',
    endpoint: 'https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium',
    apiKey: 'YOUR_HF_API_KEY',
  },
  localai: {
    model: 'openai-compatible',
    endpoint: 'http://localhost:8080',
  },
};

