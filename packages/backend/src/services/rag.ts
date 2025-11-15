import axios from 'axios';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config/index.js';
import type { Email, SuggestedReply } from '../types/index.js';

export class RAGService {
  private gemini: GoogleGenerativeAI | null = null;
  private embeddingModel: any = null;
  private textModel: any = null;
  private chromaUrl: string;
  private collectionName: string;
  private useMock: boolean = false;

  constructor() {
    this.chromaUrl = config.chroma.url;
    this.collectionName = config.chroma.collectionName;

    if (config.gemini.apiKey) {
      this.gemini = new GoogleGenerativeAI(config.gemini.apiKey);
      this.embeddingModel = this.gemini.getGenerativeModel({ model: 'embedding-001' });
      this.textModel = this.gemini.getGenerativeModel({ model: config.gemini.model });
      console.log('✅ RAG service initialized with Gemini AI');
    } else {
      this.useMock = true;
      console.log('⚠️  No Gemini API key, RAG will use mock responses');
    }
  }

  /**
   * Initialize Chroma collection
   */
  async initialize(): Promise<void> {
    try {
      // Check if collection exists
      const response = await axios.get(`${this.chromaUrl}/api/v1/collections`);
      const collections = response.data;

      const exists = collections.some((c: any) => c.name === this.collectionName);

      if (!exists) {
        // Create collection
        await axios.post(`${this.chromaUrl}/api/v1/collections`, {
          name: this.collectionName,
          metadata: { description: 'Email context for RAG' },
        });

        console.log(`✅ Chroma collection '${this.collectionName}' created`);

        // Add sample product/outreach context
        await this.addSampleContext();
      } else {
        console.log(`✅ Chroma collection '${this.collectionName}' already exists`);
      }
    } catch (error: any) {
      console.error('❌ Failed to initialize RAG service:', error.message);
      console.log('⚠️  RAG features will be limited without Chroma');
    }
  }

  /**
   * Add sample product/outreach agenda to vector DB
   */
  private async addSampleContext(): Promise<void> {
    const contexts = [
      {
        id: 'product-1',
        text: 'Our company offers an AI-powered email aggregation platform that helps sales teams manage multiple inboxes efficiently. Key features include real-time IMAP sync, AI categorization, and intelligent reply suggestions.',
        metadata: { type: 'product', category: 'overview' },
      },
      {
        id: 'product-2',
        text: 'Pricing: We offer three tiers - Starter ($49/mo for 2 accounts), Pro ($99/mo for 10 accounts), and Enterprise (custom pricing for unlimited accounts with dedicated support).',
        metadata: { type: 'product', category: 'pricing' },
      },
      {
        id: 'outreach-1',
        text: 'When prospects express interest, we typically schedule a 30-minute demo to showcase the platform. We can accommodate their timezone and preferred meeting platform (Zoom, Google Meet, or Teams).',
        metadata: { type: 'outreach', category: 'demo' },
      },
      {
        id: 'outreach-2',
        text: 'For meeting booking responses, confirm the time, send calendar invite, and offer to answer any preliminary questions they might have before the meeting.',
        metadata: { type: 'outreach', category: 'meeting' },
      },
      {
        id: 'template-1',
        text: 'Template for interested leads: Thank them for their interest, briefly highlight 1-2 key benefits relevant to their inquiry, and propose specific times for a demo call.',
        metadata: { type: 'template', category: 'interested' },
      },
    ];

    try {
      for (const ctx of contexts) {
        // Generate embedding if Gemini is available
        let embedding: number[] | undefined;

        if (this.embeddingModel) {
          const result = await this.embeddingModel.embedContent(ctx.text);
          embedding = result.embedding.values;
        }

        // Add to Chroma
        await axios.post(`${this.chromaUrl}/api/v1/collections/${this.collectionName}/add`, {
          ids: [ctx.id],
          documents: [ctx.text],
          metadatas: [ctx.metadata],
          embeddings: embedding ? [embedding] : undefined,
        });
      }

      console.log('✅ Sample context added to vector DB');
    } catch (error: any) {
      console.error('Failed to add sample context:', error.message);
    }
  }

  /**
   * Generate suggested reply for an email using RAG
   */
  async generateSuggestedReply(email: Email): Promise<SuggestedReply> {
    if (this.useMock || !this.embeddingModel || !this.textModel) {
      return this.mockSuggestedReply(email);
    }

    try {
      // 1. Generate embedding for the email
      const emailContext = `${email.subject}\n\n${email.bodyText.substring(0, 500)}`;

      const embeddingResult = await this.embeddingModel.embedContent(emailContext);
      const queryEmbedding = embeddingResult.embedding.values;

      // 2. Query Chroma for relevant context
      const queryResponse = await axios.post(
        `${this.chromaUrl}/api/v1/collections/${this.collectionName}/query`,
        {
          query_embeddings: [queryEmbedding],
          n_results: 3,
        }
      );

      const relevantDocs = queryResponse.data.documents[0] || [];
      const relevantContext = relevantDocs.join('\n\n');

      // 3. Generate reply using Gemini with retrieved context
      const prompt = `You are a helpful email assistant. Generate a professional, concise reply to the email below. Use the provided context about our product and outreach strategy to inform your response. Keep the tone friendly and professional.

Context:
${relevantContext}

Generate a reply for this email:

From: ${email.from}
Subject: ${email.subject}
Body:
${email.bodyText}`;

      const result = await this.textModel.generateContent(prompt);
      const response = await result.response;
      const suggestedReply = response.text() || 'Thank you for your email.';

      return {
        emailId: email.id,
        suggestedReply,
        relevantContext: relevantDocs,
        timestamp: new Date().toISOString(),
      };
    } catch (error: any) {
      console.error('RAG generation failed:', error.message);
      return this.mockSuggestedReply(email);
    }
  }

  /**
   * Mock suggested reply for development
   */
  private mockSuggestedReply(email: Email): SuggestedReply {
    const label = email.labels[0] || 'Not Interested';

    let reply = '';

    switch (label) {
      case 'Interested':
        reply = `Hi ${email.from.split('<')[0].trim()},\n\nThank you for your interest in our email aggregation platform! I'd love to schedule a quick 30-minute demo to show you how we can help streamline your inbox management.\n\nWould any of these times work for you?\n- Tomorrow at 2 PM\n- Thursday at 10 AM\n- Friday at 3 PM\n\nLooking forward to connecting!\n\nBest regards`;
        break;
      case 'Meeting Booked':
        reply = `Hi ${email.from.split('<')[0].trim()},\n\nPerfect! I've confirmed our meeting and sent a calendar invite. I'm looking forward to our conversation.\n\nFeel free to reach out if you have any questions before we meet.\n\nBest regards`;
        break;
      default:
        reply = `Hi ${email.from.split('<')[0].trim()},\n\nThank you for your email. I wanted to follow up and see if you had any questions or if there's anything I can help with.\n\nBest regards`;
    }

    return {
      emailId: email.id,
      suggestedReply: reply,
      relevantContext: ['Mock context - product overview', 'Mock context - outreach strategy'],
      timestamp: new Date().toISOString(),
    };
  }
}

export const ragService = new RAGService();
