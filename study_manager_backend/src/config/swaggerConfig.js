const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Study Life API',
      version: '1.0.0',
      description: 'API documentation for the Study Life management application.',
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      }
    ],
    // Định nghĩa 'Bearer Token' để có thể test các API cần đăng nhập
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        }
      }
    },
    // Áp dụng bảo mật Bearer Token cho toàn bộ API
    security: [{
      bearerAuth: []
    }],
    paths: {
      // --- Auth (Không cần bảo mật) ---
      '/api/auth/register': {
        post: { tags: ['Auth'], summary: 'Register a new user', security: [], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { username: { type: 'string' }, email: { type: 'string' }, password: { type: 'string' } } } } } }, responses: { '201': { description: 'User created' } } }
      },
      '/api/auth/login': {
        post: { tags: ['Auth'], summary: 'Log in an existing user', security: [], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' }, password: { type: 'string' } } } } } }, responses: { '200': { description: 'Login successful' } } }
      },

      // --- Tasks & Tags ---
      '/api/tasks': { /* ... Đã có ... */ },
      '/api/tasks/{taskId}': { /* ... Đã có ... */ },
      '/api/tasks/{taskId}/tags': {
        post: { tags: ['Tasks & Tags'], summary: 'Attach a tag to a task', parameters: [{ name: 'taskId', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { tagId: { type: 'integer' } } } } } }, responses: { '201': { description: 'Tag attached' } } }
      },
      '/api/tags': {
        post: { tags: ['Tasks & Tags'], summary: 'Create a new tag', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { tag_name: { type: 'string' }, color_code: { type: 'string' } } } } } }, responses: { '201': { description: 'Tag created' } } },
        get: { tags: ['Tasks & Tags'], summary: 'Get all tags for the user', responses: { '200': { description: 'List of tags' } } }
      },

      // --- Decks & Flashcards ---
      '/api/decks': {
        get: { tags: ['Decks & Flashcards'], summary: 'Get all decks', responses: { '200': { description: 'List of decks' } } },
        post: { tags: ['Decks & Flashcards'], summary: 'Create a new deck', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { deck_name: { type: 'string' } } } } } }, responses: { '201': { description: 'Deck created' } } }
      },
      '/api/decks/{deckId}': {
        put: { tags: ['Decks & Flashcards'], summary: 'Update a deck', parameters: [{ name: 'deckId', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { deck_name: { type: 'string' } } } } } }, responses: { '200': { description: 'Deck updated' } } },
        delete: { tags: ['Decks & Flashcards'], summary: 'Delete a deck', parameters: [{ name: 'deckId', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '204': { description: 'Deck deleted' } } }
      },
      '/api/decks/{deckId}/flashcards': {
        get: { tags: ['Decks & Flashcards'], summary: 'Get all flashcards from a deck', parameters: [{ name: 'deckId', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '200': { description: 'List of flashcards' } } },
        post: { tags: ['Decks & Flashcards'], summary: 'Create a flashcard in a deck', parameters: [{ name: 'deckId', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { front_content: { type: 'string' }, back_content: { type: 'string' } } } } } }, responses: { '201': { description: 'Flashcard created' } } }
      },
      '/api/decks/{deckId}/flashcards/{cardId}': {
        put: { tags: ['Decks & Flashcards'], summary: 'Update a flashcard', parameters: [{ name: 'deckId', in: 'path', required: true, schema: { type: 'integer' } }, { name: 'cardId', in: 'path', required: true, schema: { type: 'integer' } }], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { front_content: { type: 'string' } } } } } }, responses: { '200': { description: 'Flashcard updated' } } },
        delete: { tags: ['Decks & Flashcards'], summary: 'Delete a flashcard', parameters: [{ name: 'deckId', in: 'path', required: true, schema: { type: 'integer' } }, { name: 'cardId', in: 'path', required: true, schema: { type: 'integer' } }], responses: { '204': { description: 'Flashcard deleted' } } }
      },

      // --- User Settings ---
      '/api/settings': {
        get: { tags: ['User Settings'], summary: 'Get user settings', responses: { '200': { description: 'User settings data' } } },
        put: { tags: ['User Settings'], summary: 'Update user settings', requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { theme: { type: 'string', enum: ['light', 'dark'] } } } } } }, responses: { '200': { description: 'Settings updated' } } }
      }
    }
  },
  apis: [],
};

const specs = swaggerJsdoc(options);
module.exports = specs;