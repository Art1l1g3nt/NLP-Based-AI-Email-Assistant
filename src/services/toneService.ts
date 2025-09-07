import { geminiService } from './gemini';

interface EmailSample {
  id: string;
  subject: string;
  body: string;
  timestamp: Date;
}

interface ToneProfile {
  formality: 'formal' | 'casual' | 'mixed';
  responseLength: 'brief' | 'moderate' | 'detailed';
  commonPhrases: string[];
  signatureStyle: string;
  personalityTraits: string[];
  confidence: number;
}

class ToneService {
  private toneProfile: ToneProfile | null = null;
  private emailSamples: EmailSample[] = [];

  async analyzeToneFromEmails(emails: EmailSample[]): Promise<ToneProfile> {
    if (emails.length === 0) {
      throw new Error('No emails provided for tone analysis');
    }

    this.emailSamples = emails;

    const emailTexts = emails.map(email => `Subject: ${email.subject}\nBody: ${email.body}`).join('\n\n---\n\n');
    
    const analysisPrompt = `Analyze the writing style and tone from these email samples:

${emailTexts}

Based on these emails, provide a JSON analysis with:
{
  "formality": "formal|casual|mixed",
  "responseLength": "brief|moderate|detailed", 
  "commonPhrases": ["phrase1", "phrase2", "phrase3"],
  "signatureStyle": "description of how they sign emails",
  "personalityTraits": ["trait1", "trait2", "trait3"],
  "confidence": 0.85
}

Focus on actual patterns in word choice, sentence structure, and communication style.`;

    try {
      const response = await geminiService.generateResponse(analysisPrompt);
      
      // Extract JSON from response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        this.toneProfile = JSON.parse(jsonMatch[0]);
        this.saveToneProfile();
        return this.toneProfile!;
      }
      
      // Fallback if JSON parsing fails
      return this.createDefaultProfile();
      
    } catch (error) {
      console.error('Tone analysis error:', error);
      return this.createDefaultProfile();
    }
  }

  private createDefaultProfile(): ToneProfile {
    const profile: ToneProfile = {
      formality: 'mixed',
      responseLength: 'moderate',
      commonPhrases: ['Thanks', 'Best regards', 'I appreciate'],
      signatureStyle: 'Professional and friendly',
      personalityTraits: ['Polite', 'Direct', 'Helpful'],
      confidence: 0.3
    };
    
    this.toneProfile = profile;
    this.saveToneProfile();
    return profile;
  }

  async generateReplyInUserTone(
    originalSubject: string, 
    originalBody: string, 
    context?: string
  ): Promise<string> {
    if (!this.toneProfile) {
      this.toneProfile = this.loadToneProfile();
    }

    if (!this.toneProfile) {
      throw new Error('No tone profile available. Please analyze emails first.');
    }

    const toneGuidance = `
    Writing Style Guidelines:
    - Formality: ${this.toneProfile.formality}
    - Response Length: ${this.toneProfile.responseLength}
    - Common Phrases: ${this.toneProfile.commonPhrases.join(', ')}
    - Personality: ${this.toneProfile.personalityTraits.join(', ')}
    - Signature Style: ${this.toneProfile.signatureStyle}
    
    ${context ? `Additional Context: ${context}` : ''}`;

    const prompt = `Draft a reply to this email in the user's natural writing style:

Original Subject: ${originalSubject}
Original Body: ${originalBody}

${toneGuidance}

Write a reply that matches the user's typical communication style. Only provide the reply text, no explanations.`;

    return geminiService.generateResponse(prompt);
  }

  getToneProfile(): ToneProfile | null {
    if (!this.toneProfile) {
      this.toneProfile = this.loadToneProfile();
    }
    return this.toneProfile;
  }

  updateToneProfile(updates: Partial<ToneProfile>) {
    if (!this.toneProfile) {
      this.toneProfile = this.createDefaultProfile();
    }
    
    this.toneProfile = { ...this.toneProfile, ...updates };
    this.saveToneProfile();
  }

  private saveToneProfile() {
    if (this.toneProfile) {
      localStorage.setItem('user_tone_profile', JSON.stringify(this.toneProfile));
    }
  }

  private loadToneProfile(): ToneProfile | null {
    const stored = localStorage.getItem('user_tone_profile');
    return stored ? JSON.parse(stored) : null;
  }

  hasLearnedTone(): boolean {
    const profile = this.getToneProfile();
    return profile !== null && profile.confidence > 0.5;
  }

  getSampleEmails(): EmailSample[] {
    return this.emailSamples;
  }

  clearToneData() {
    this.toneProfile = null;
    this.emailSamples = [];
    localStorage.removeItem('user_tone_profile');
  }
}

export const toneService = new ToneService();
export type { ToneProfile, EmailSample };