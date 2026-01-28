// src/docs/swagger.js
const swaggerJsdoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'ShoeStore API',
      version: '1.0.0',
      description: 'API cho hệ thống bán giày (catalog, cart, checkout, orders)',
    },
    servers: [
      { url: '/api', description: 'Base path (đang mount /api ở app.js)' }
    ],
    tags: [
      { name: 'Auth' }, { name: 'Products' }, { name: 'Cart' }, { name: 'Orders' }, { name: 'Admin' }
    ],
    components: {
      securitySchemes: {
        BearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
      responses: {
        Unauthorized: { description: 'Unauthorized' },
        NotFound: { description: 'Not Found' },
        BadRequest: { description: 'Bad Request' },
      },
      parameters: {
        PaginationPage: { in: 'query', name: 'page', schema: { type: 'integer', minimum: 1 }, description: 'Trang' },
        PaginationLimit:{ in: 'query', name: 'limit',schema:{ type:'integer', minimum:1, maximum:100 },description:'Số item/trang'}
      },
      schemas: {
        Product: {
          type: 'object',
          properties: {
            product_id:{ type:'integer' }, name:{ type:'string' }, slug:{ type:'string' },
            description:{ type:'string' }, brand:{ type:'string' }, category:{ type:'string' },
            variants:{ type:'array', items:{ $ref:'#/components/schemas/ProductVariant' } }
          }
        },
        ProductVariant: {
          type:'object',
          properties:{ variant_id:{type:'integer'}, sku:{type:'string'},
            color:{type:'string'}, size:{type:'string'}, price:{type:'number', format:'float'} }
        },
        CartItem: {
          type:'object',
          properties:{ id:{type:'integer'}, variant_id:{type:'integer'}, quantity:{type:'integer'}, price:{type:'number'} }
        },
        Cart: {
          type:'object',
          properties:{ id:{type:'integer'}, items:{ type:'array', items:{ $ref:'#/components/schemas/CartItem' } },
            subtotal:{type:'number'} }
        },
        OrderItem:{
          type:'object',
          properties:{ variant_id:{type:'integer'}, price:{type:'number'}, quantity:{type:'integer'} }
        },
        Order:{
          type:'object',
          properties:{
            order_id:{type:'integer'}, status:{type:'string', enum:['draft','paid','fulfilled','cancelled']},
            subtotal:{type:'number'}, shipping_fee:{type:'number'}, total:{type:'number'},
            items:{ type:'array', items:{ $ref:'#/components/schemas/OrderItem'} }
          }
        }
      }
    }
  },
  // >>> Quan trọng: thêm đường dẫn chứa JSDoc
  apis: [
    './src/routes/**/*.js',
    './src/controllers/**/*.js'
  ],
};

module.exports = swaggerJsdoc(options);
