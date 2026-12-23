import { Router } from 'express';
import { validate } from '../../middlewares/validate.js';
import { articlesQuerySchema } from './schema.js';
import { getArticle, listArticles } from './service.js';

export const articlesRouter = Router();

articlesRouter.get('/', validate(articlesQuerySchema, 'query'), async (req, res) => {
  const { specialtyId } = articlesQuerySchema.parse(req.query);
  res.status(200).json(await listArticles(specialtyId));
});

articlesRouter.get('/:slug', async (req, res) => {
  res.status(200).json(await getArticle(req.params.slug));
});
