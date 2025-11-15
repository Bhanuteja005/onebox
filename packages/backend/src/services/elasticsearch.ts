import { Client } from '@elastic/elasticsearch';
import { config } from '../config/index.js';
import type { Email, SearchEmailsQuery, SearchEmailsResponse } from '../types/index.js';

export class ElasticsearchService {
  private client: Client;
  private indexName = config.elasticsearch.indexName;

  constructor() {
    this.client = new Client({ node: config.elasticsearch.url });
  }

  /**
   * Initialize Elasticsearch index with mapping
   */
  async initialize(): Promise<void> {
    try {
      const indexExists = await this.client.indices.exists({ index: this.indexName });

      if (!indexExists) {
        await this.client.indices.create({
          index: this.indexName,
          body: {
            settings: {
              number_of_shards: 1,
              number_of_replicas: 0,
              analysis: {
                analyzer: {
                  email_analyzer: {
                    type: 'standard',
                    stopwords: '_english_',
                  },
                },
              },
            },
            mappings: {
              properties: {
                accountId: { type: 'keyword' },
                folder: { type: 'keyword' },
                messageId: { type: 'keyword' },
                from: { type: 'text', analyzer: 'email_analyzer' },
                to: { type: 'keyword' },
                cc: { type: 'keyword' },
                subject: { type: 'text', analyzer: 'email_analyzer' },
                bodyText: { type: 'text', analyzer: 'email_analyzer' },
                bodyHtml: { type: 'text', analyzer: 'email_analyzer' },
                attachments: {
                  type: 'nested',
                  properties: {
                    filename: { type: 'text' },
                    contentType: { type: 'keyword' },
                    size: { type: 'integer' },
                  },
                },
                date: { type: 'date' },
                labels: { type: 'keyword' },
                createdAt: { type: 'date' },
                updatedAt: { type: 'date' },
              },
            },
          },
        });

        console.log(`✅ Elasticsearch index '${this.indexName}' created`);
      } else {
        console.log(`✅ Elasticsearch index '${this.indexName}' already exists`);
      }
    } catch (error: any) {
      console.error('❌ Failed to initialize Elasticsearch:', error.message);
      throw error;
    }
  }

  /**
   * Index an email document
   */
  async indexEmail(email: Email): Promise<void> {
    try {
      await this.client.index({
        index: this.indexName,
        id: email.id,
        document: {
          accountId: email.accountId,
          folder: email.folder,
          messageId: email.messageId,
          from: email.from,
          to: email.to,
          cc: email.cc,
          subject: email.subject,
          bodyText: email.bodyText,
          bodyHtml: email.bodyHtml,
          attachments: email.attachments,
          date: email.date,
          labels: email.labels,
          createdAt: email.createdAt,
          updatedAt: email.updatedAt,
        },
      });

      console.log(`📇 Indexed email: ${email.id} - "${email.subject}"`);
    } catch (error: any) {
      console.error(`Failed to index email ${email.id}:`, error.message);
      throw error;
    }
  }

  /**
   * Search emails with filters
   */
  async searchEmails(query: SearchEmailsQuery): Promise<SearchEmailsResponse> {
    const page = query.page || 1;
    const size = query.size || 20;
    const from = (page - 1) * size;

    const must: any[] = [];
    const filter: any[] = [];

    // Full-text search
    if (query.q) {
      must.push({
        multi_match: {
          query: query.q,
          fields: ['subject^3', 'bodyText^2', 'from', 'to'],
          type: 'best_fields',
        },
      });
    }

    // Filter by account
    if (query.account) {
      filter.push({ term: { accountId: query.account } });
    }

    // Filter by folder
    if (query.folder) {
      filter.push({ term: { folder: query.folder } });
    }

    // Filter by label
    if (query.label) {
      filter.push({ term: { labels: query.label } });
    }

    // Filter by from
    if (query.from) {
      filter.push({ match: { from: query.from } });
    }

    // Filter by to
    if (query.to) {
      filter.push({ term: { to: query.to } });
    }

    try {
      const result = await this.client.search({
        index: this.indexName,
        from,
        size,
        body: {
          query: {
            bool: {
              must: must.length > 0 ? must : [{ match_all: {} }],
              filter,
            },
          },
          sort: [{ date: { order: 'desc' } }],
        },
      });

      const emails = result.hits.hits.map((hit: any) => ({
        id: hit._id,
        ...hit._source,
      }));

      return {
        emails,
        total: typeof result.hits.total === 'number' ? result.hits.total : result.hits.total?.value || 0,
        page,
        size,
      };
    } catch (error: any) {
      console.error('Search failed:', error.message);
      throw error;
    }
  }

  /**
   * Update email labels in the index
   */
  async updateEmailLabels(emailId: string, labels: string[]): Promise<void> {
    try {
      await this.client.update({
        index: this.indexName,
        id: emailId,
        body: {
          doc: {
            labels,
            updatedAt: new Date().toISOString(),
          },
        },
      });

      console.log(`📝 Updated labels for email ${emailId}`);
    } catch (error: any) {
      console.error(`Failed to update email ${emailId}:`, error.message);
      throw error;
    }
  }

  /**
   * Delete email from index
   */
  async deleteEmail(emailId: string): Promise<void> {
    try {
      await this.client.delete({
        index: this.indexName,
        id: emailId,
      });
    } catch (error: any) {
      console.error(`Failed to delete email ${emailId}:`, error.message);
    }
  }

  /**
   * Check if Elasticsearch is healthy
   */
  async healthCheck(): Promise<boolean> {
    try {
      const health = await this.client.cluster.health();
      return health.status === 'green' || health.status === 'yellow';
    } catch (error) {
      return false;
    }
  }
}

export const elasticsearchService = new ElasticsearchService();
