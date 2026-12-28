import { Router, type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { MAX_IMAGES_PER_VISIT, MAX_IMAGE_SIZE_BYTES } from '../../config/rules.js';
import { AppError } from '../../lib/errors.js';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validate } from '../../middlewares/validate.js';
import {
  appointmentIdParamsSchema,
  imageIdParamsSchema,
  saveExamResultBodySchema,
  type SaveExamResultBody,
} from './schema.js';
import {
  assertCanUploadExamImages,
  deleteDoctorExamImage,
  getDoctorExamResult,
  saveDoctorExamResult,
  uploadDoctorExamImages,
} from './service.js';

const upload = multer({
  storage: multer.memoryStorage(),
  // Trình duyệt gửi tên tệp bằng UTF-8; mặc định của multer là latin1 nên tên tiếng Việt bị rối.
  defParamCharset: 'utf8',
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: MAX_IMAGES_PER_VISIT,
  },
});

const uploadImagesMiddleware = upload.array('images', MAX_IMAGES_PER_VISIT);

function handleImagesUpload(req: Request, res: Response, next: NextFunction): void {
  uploadImagesMiddleware(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }
    if (err instanceof multer.MulterError) {
      next(new AppError('FILE_INVALID'));
      return;
    }
    next(err);
  });
}

export const examResultRouter = Router();

examResultRouter.get(
  '/:id/exam-result',
  requireAuth,
  requireRole('DOCTOR'),
  validate(appointmentIdParamsSchema, 'params'),
  async (req, res) => {
    const { id } = appointmentIdParamsSchema.parse(req.params);
    const result = await getDoctorExamResult(req.user!.doctorId, id);
    res.status(200).json(result);
  },
);

examResultRouter.put(
  '/:id/exam-result',
  requireAuth,
  requireRole('DOCTOR'),
  validate(appointmentIdParamsSchema, 'params'),
  validate(saveExamResultBodySchema, 'body'),
  async (req, res) => {
    const { id } = appointmentIdParamsSchema.parse(req.params);
    const result = await saveDoctorExamResult(
      req.user!.doctorId,
      id,
      req.body as SaveExamResultBody,
    );
    res.status(200).json(result);
  },
);

examResultRouter.post(
  '/:id/images',
  requireAuth,
  requireRole('DOCTOR'),
  validate(appointmentIdParamsSchema, 'params'),
  async (req, _res, next) => {
    const { id } = appointmentIdParamsSchema.parse(req.params);
    await assertCanUploadExamImages(req.user!.doctorId, id);
    next();
  },
  handleImagesUpload,
  async (req, res) => {
    const { id } = appointmentIdParamsSchema.parse(req.params);
    const files = Array.isArray(req.files) ? req.files : [];
    const uploaded = await uploadDoctorExamImages(req.user!.doctorId, id, files);
    res.status(201).json(uploaded);
  },
);

examResultRouter.delete(
  '/:id/images/:imageId',
  requireAuth,
  requireRole('DOCTOR'),
  validate(imageIdParamsSchema, 'params'),
  async (req, res) => {
    const { id, imageId } = imageIdParamsSchema.parse(req.params);
    await deleteDoctorExamImage(req.user!.doctorId, id, imageId);
    res.status(204).send();
  },
);
