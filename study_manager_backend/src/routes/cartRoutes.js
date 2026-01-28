//src/routes/cartRoutes.js
/**
 * @openapi
 * /cart/items:
 *   post:
 *     tags: [Cart]
 *     summary: Thêm biến thể vào giỏ
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [variant_id, quantity]
 *             properties:
 *               variant_id: { type: integer }
 *               quantity: { type: integer, minimum: 1 }
 *     responses:
 *       200:
 *         description: Trả về giỏ sau khi thêm
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Cart' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
