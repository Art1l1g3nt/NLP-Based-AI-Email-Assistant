interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAIResponse {
  choices: {
    message: {
      content: string;
    };
  }[];
}

class OpenAIService {
  private apiKey: string | null = null;

  constructor() {
    this.apiKey = localStorage.getItem('openai_api_key');
  }

  setApiKey(apiKey: string) {
    this.apiKey = apiKey;
    localStorage.setItem('openai_api_key', apiKey);
  }

  isConfigured(): boolean {
    return !!this.apiKey && this.apiKey.startsWith('sk-');
  }

  async generateResponse(prompt: string, context?: string): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key not configured');
    }

    const messages: OpenAIMessage[] = [
      {
        role: 'system',
        content: `You are an AI email assistant. You help users manage their emails by:
        1. Analyzing email content and intent
        2. Drafting replies in the user's natural tone
        3. Learning user preferences and remembering them
        4. Providing voice interaction capabilities
        
        ${context ? `Context: ${context}` : ''}
        
        Keep responses concise and helpful.`
      },
      {
        role: 'user',
        content: prompt
      }
    ];

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages,
          max_tokens: 500,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'OpenAI API request failed');
      }

      const data: OpenAIResponse = await response.json();
      return data.choices[0]?.message?.content || 'No response generated';
      
    } catch (error) {
      console.error('OpenAI API Error:', error);
      throw error;
    }
  }

  async analyzeEmail(subject: string, body: string, userPreferences?: string[]): Promise<{
    intent: string;
    suggestedReply: string;
    confidence: number;
  }> {
    const prompt = `Analyze this email and suggest a reply:
    
    Subject: ${subject}
    Body: ${body}
    
    ${userPreferences?.length ? `User preferences: ${userPreferences.join(', ')}` : ''}
    
    Please provide:
    1. The intent/purpose of this email
    2. A suggested reply in a natural, professional tone
    3. Confidence score (0-1)
    
    Format as JSON: {"intent": "...", "suggestedReply": "...", "confidence": 0.8}`;

    try {
      const response = await this.generateResponse(prompt);
      return JSON.parse(response);
    } catch (error) {
      // Fallback if JSON parsing fails
      return {
        intent: "Unable to analyze email",
        suggestedReply: "Thank you for your email. I'll get back to you soon.",
        confidence: 0.1
      };
    }
  }

  async processVoiceCommand(transcript: string, context?: string): Promise<string> {
    const prompt = `Process this voice command for an email assistant: "${transcript}"
    
    ${context ? `Context: ${context}` : ''}
    
    Determine what the user wants to do and provide a helpful response. 
    Common tasks: check emails, draft replies, set preferences, ask questions.
    
    Respond naturally as if speaking to the user.`;

    return this.generateResponse(prompt, context);
  }
}

export const openAIService = new OpenAIService();