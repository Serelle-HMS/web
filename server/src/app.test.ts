import { describe, expect, it } from 'vitest';
import { api, expectApiError } from './test/api.js';

describe('server/src/app.ts', () => {
  it('GET /api/health trả 200 với trạng thái ok', async () => {
    const res = await api().get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('GET /api/khong-ton-tai trả 404 NOT_FOUND', async () => {
    const res = await api().get('/api/khong-ton-tai');

    expectApiError(res, 404, 'NOT_FOUND');
  });

  it('POST /api/auth/login với JSON hỏng trả 400 VALIDATION_ERROR', async () => {
    const res = await api()
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{email:');

    expectApiError(res, 400, 'VALIDATION_ERROR');
    expect(res.body.error.message).toBe('Dữ liệu JSON không hợp lệ.');
  });
});
