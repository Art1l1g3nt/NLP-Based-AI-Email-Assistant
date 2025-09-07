interface GeminiMessage {
  role: 'user' | 'model';
  parts: { text: string }[];
}

interface GeminiResponse {
  candidates: {
    content: {
      parts: { text: string }[];
    };
  }[];
}

class GeminiService {
  private apiKey: string | null = null;

  constructor() {
    this.apiKey = localStorage.getItem('gemini_api_key');
  }

  setApiKey(apiKey: string) {
    this.apiKey = apiKey;
    localStorage.setItem('gemini_api_key', apiKey);
  }

  isConfigured(): boolean {
    return !!this.apiKey && this.apiKey.length > 10;
  }

  async generateResponse(prompt: string, context?: string): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('Gemini API key not configured');
    }

    const systemPrompt = `You are an AI email assistant. You help users manage their emails by:
    1. Analyzing email content and intent
    2. Drafting replies in the user's natural tone
    3. Learning user preferences and remembering them
    4. Providing voice interaction capabilities
    
    ${context ? `Context: ${context}` : ''}
    
    Keep responses concise and helpful.`;

    const fullPrompt = `${systemPrompt}\n\nUser: ${prompt}`;

    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: fullPrompt }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500,
          }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Gemini API request failed');
      }

      const data: GeminiResponse = await response.json();
      return data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated';
      
    } catch (error) {
      console.error('Gemini API Error:', error);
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

export const geminiService = new GeminiService();