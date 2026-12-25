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
  private preferredModel: string | null = null;

  constructor() {
    this.apiKey = localStorage.getItem('gemini_api_key');
    this.preferredModel = localStorage.getItem('gemini_model');
  }

  setApiKey(apiKey: string) {
    this.apiKey = apiKey;
    localStorage.setItem('gemini_api_key', apiKey);
  }

  setPreferredModel(model: string) {
    this.preferredModel = model;
    localStorage.setItem('gemini_model', model);
  }

  private getCandidateModels(): string[] {
    const models = [
      'gemini-2.5-flash-lite',
      'gemini-2.0-flash-lite',
      'gemini-1.5-flash-8b',
      'gemini-1.5-flash',
      'gemini-1.5-pro'
    ];
    if (this.preferredModel && models.includes(this.preferredModel)) {
      // Move preferred to front
      return [this.preferredModel, ...models.filter(m => m !== this.preferredModel)];
    }
    return models;
  }

  isConfigured(): boolean {
    return !!this.apiKey && this.apiKey.length > 20 && this.apiKey.startsWith('AIza');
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
      // Try candidate models on v1 endpoint until one succeeds
      const candidateModels = this.getCandidateModels();
      let lastError: any = null;
      for (const model of candidateModels) {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${this.apiKey}`, {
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

        if (response.ok) {
          const data: GeminiResponse = await response.json();
          const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (responseText) {
            // Remember working model
            this.setPreferredModel(model);
            return responseText;
          }
          // If empty, treat as error and try next
          lastError = new Error('No response generated from Gemini API');
          continue;
        }

        // Non-OK: collect error and try next if 404/400 indicates model/method not supported
        const errorBody = await response.json().catch(() => ({}));
        const message = errorBody?.error?.message || `Gemini API request failed (${response.status})`;
        lastError = new Error(message);

        if (!(response.status === 404 || response.status === 400)) {
          // For rate limit, forbidden, etc., stop early
          if (response.status === 429) throw new Error('API rate limit exceeded. Please try again later.');
          if (response.status === 403) throw new Error('API access forbidden. Please check your API key permissions in Google AI Studio.');
          throw lastError;
        }
        // else try next model
      }

      // If we exhausted models
      throw lastError || new Error('No available Gemini models responded successfully.');

    } catch (error) {
      console.error('Gemini API Error:', error);
      
      // Provide more specific error messages
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Network error. Please check your internet connection.');
      }
      
      throw error;
    }
  }

  async analyzeEmail(subject: string, body: string, userPreferences?: string[]): Promise<{
    intent: string;
    suggestedReply: string;
    confidence: number;
  }> {
    const prompt = `You are an expert email assistant. Analyze this email and create a personalized, contextual reply.

EMAIL TO ANALYZE:
Subject: ${subject}
Body: ${body}

${userPreferences?.length ? `User preferences: ${userPreferences.join(', ')}` : ''}

TASK: Create a thoughtful, personalized reply that:
1. Acknowledges the specific content of the email
2. Addresses the sender's intent and needs
3. Shows understanding of the context
4. Uses appropriate tone (professional but warm)
5. Provides relevant information or next steps

IMPORTANT: 
- Do NOT use generic phrases like "Thank you for your email" unless appropriate
- Make the reply specific to the email content
- Show you understand what the sender is asking for
- Be helpful and actionable

Analyze the email intent and create a personalized reply. Return ONLY the reply text, no JSON formatting, no quotes, just the plain reply text.`;

    try {
      const response = await this.generateResponse(prompt);
      
      // Clean up the response - remove any JSON formatting if present
      let cleanReply = response.trim();
      
      // Remove common JSON artifacts
      cleanReply = cleanReply.replace(/^["']|["']$/g, ''); // Remove quotes
      cleanReply = cleanReply.replace(/^\{.*\}/s, ''); // Remove JSON objects
      cleanReply = cleanReply.replace(/\\n/g, '\n'); // Convert \n to actual newlines
      cleanReply = cleanReply.replace(/\\"/g, '"'); // Unescape quotes
      cleanReply = cleanReply.trim();
      
      // If the response is too short, use fallback
      if (cleanReply.length < 10) {
        throw new Error('Response too short');
      }
      
      return {
        intent: "Email reply generated",
        suggestedReply: cleanReply,
        confidence: 0.9
      };
      
    } catch (error) {
      console.error('Email analysis error:', error);
      
      // Create a more contextual fallback based on email content
      let fallbackReply = "I received your email about: " + subject;
      
      if (body.toLowerCase().includes('urgent') || body.toLowerCase().includes('asap')) {
        fallbackReply = "Thank you for reaching out. I understand this is urgent and I'll prioritize your request.";
      } else if (body.toLowerCase().includes('meeting') || body.toLowerCase().includes('schedule')) {
        fallbackReply = "Thank you for the meeting request. I'll review the details and get back to you with my availability.";
      } else if (body.toLowerCase().includes('question') || body.toLowerCase().includes('help')) {
        fallbackReply = "Thank you for your question. I'll look into this and provide you with a detailed response.";
      } else if (body.toLowerCase().includes('invitation') || body.toLowerCase().includes('invite')) {
        fallbackReply = "Thank you for the invitation. I'll review the details and let you know my response.";
      }
      
      return {
        intent: "Email requires response",
        suggestedReply: fallbackReply,
        confidence: 0.3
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