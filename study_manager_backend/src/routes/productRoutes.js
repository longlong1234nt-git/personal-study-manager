/**
 * @openapi
 * /products:
 *   get:
 *     tags: [Products]
 *     summary: Danh sách sản phẩm (có lọc & phân trang)
 *     security: []
 *     parameters:
 *       - $ref: '#/components/parameters/PaginationPage'
 *       - $ref: '#/components/parameters/PaginationLimit'
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Từ khóa tìm kiếm
 *       - in: query
 *         name: brand
 *         schema: { type: string }
 *       - in: query
 *         name: category
 *         schema: { type: string }
 *       - in: query
 *         name: size
 *         schema: { type: string }
 *       - in: query
 *         name: color
 *         schema: { type: string }
 *       - in: query
 *         name: price_min
 *         schema: { type: number, format: float }
 *       - in: query
 *         name: price_max
 *         schema: { type: number, format: float }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: ['price.asc','price.desc','newest','popular'] }
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Product' }
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page: { type: integer }
 *                     limit: { type: integer }
 *                     total: { type: integer }
 */

/**
 * @openapi
 * /products/{slug}:
 *   get:
 *     tags: [Products]
 *     summary: Lấy chi tiết sản phẩm theo slug
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: OK
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Product' }
 *       404: { $ref: '#/components/responses/NotFound' }
 */
