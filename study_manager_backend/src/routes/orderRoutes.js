/**
 * @openapi
 * /checkout:
 *   post:
 *     tags: [Orders]
 *     summary: Tạo đơn hàng (draft) & khởi tạo thanh toán
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [payment_method, shipping_address_id]
 *             properties:
 *               payment_method: { type: string, enum: ['cod','vnpay','momo'] }
 *               shipping_address_id: { type: integer }
 *     responses:
 *       201:
 *         description: Đơn hàng được tạo
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Order' }
 *       400: { $ref: '#/components/responses/BadRequest' }
 *       401: { $ref: '#/components/responses/Unauthorized' }
 */
