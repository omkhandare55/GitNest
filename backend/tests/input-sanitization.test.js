import request from 'supertest';
import app from '../src/app.js';
import PullRequest from '../src/models/PullRequest.model.js';
import Repository from '../src/models/Repository.model.js';
import User from '../src/models/User.model.js';
import {
  sanitizeHtmlText,
  sanitizePlainText,
} from '../src/utils/sanitizeInput.js';

process.env.JWT_SECRET = 'test_jwt_secret';
process.env.NODE_ENV = 'test';

const register = async (username, email) => {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({ username, email, password: 'Password123' });

  if (![200, 201].includes(res.status) || !res.body?.data?.token || !res.body?.data?._id) {
    throw new Error(
      `Registration failed with status ${res.status}: ${JSON.stringify(res.body)}`,
    );
  }

  return {
    token: res.body.data.token,
    userId: res.body.data._id,
  };
};

describe('repository and comment input sanitization', () => {
  test('keeps plain-text angle brackets while HTML sanitizer removes markup', () => {
    expect(sanitizePlainText('  Use a < b in docs\0  ')).toBe('Use a < b in docs');
    expect(sanitizeHtmlText('  Use <branch> when documenting git flow  '))
      .toBe('Use <branch> when documenting git flow');
    expect(sanitizeHtmlText('<button onclick=alert(1)>Looks good</button><script>alert(2)</script>'))
      .toBe('Looks good');
  });

  test('rejects path traversal repository names before storage', async () => {
    const { token } = await register('secureuser', 'secureuser@gitnest.com');

    const res = await request(app)
      .post('/api/v1/repos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: '../escape',
        description: 'normal description',
        visibility: 'public',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'name' }),
      ]),
    );
  });

  test('strips script and event-handler markup from repository descriptions', async () => {
    const { token, userId } = await register('repocreator', 'repo@gitnest.com');

    const res = await request(app)
      .post('/api/v1/repos')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'safe_repo',
        description: '<img src=x onerror=alert(1)>Helpful docs<script>alert(2)</script>',
        visibility: 'public',
      });

    expect(res.statusCode).toBe(201);

    const repo = await Repository.findOne({ owner: userId, name: 'safe_repo' });
    expect(repo.description).toBe('Helpful docs');
    expect(repo.description).not.toContain('onerror');
    expect(repo.description).not.toContain('<script');
  });

  test('sanitizes pull request comments before persistence', async () => {
    const { token, userId } = await register('commenter', 'commenter@gitnest.com');
    const repository = await Repository.create({
      name: 'review_repo',
      owner: userId,
      visibility: 'public',
    });
    const pullRequest = await PullRequest.create({
      number: 1,
      title: 'Update docs',
      repository: repository._id,
      author: userId,
      sourceBranch: 'feature',
      targetBranch: 'main',
    });

    const res = await request(app)
      .post(`/api/v1/pull-requests/${pullRequest._id}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        body: '<button onclick=alert(1)>Looks good</button><script>alert(2)</script>',
        type: 'review',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.data.body).toBe('Looks good');
    expect(res.body.data.body).not.toContain('onclick');
    expect(res.body.data.body).not.toContain('<script');
  });

  test('returns validation errors for Mongo operator shaped comment payloads', async () => {
    const { token, userId } = await register('operatoruser', 'operator@gitnest.com');
    const repository = await Repository.create({
      name: 'operator_repo',
      owner: userId,
      visibility: 'public',
    });
    const pullRequest = await PullRequest.create({
      number: 1,
      title: 'Patch',
      repository: repository._id,
      author: userId,
      sourceBranch: 'feature',
      targetBranch: 'main',
    });

    const res = await request(app)
      .post(`/api/v1/pull-requests/${pullRequest._id}/comments`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        body: { $ne: '' },
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'body' }),
      ]),
    );
  });
});
