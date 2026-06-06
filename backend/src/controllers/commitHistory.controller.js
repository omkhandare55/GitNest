import path from 'path';
import simpleGit from 'simple-git';
import Repository from '../models/Repository.model.js';

import asyncHandler from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/responseHandlers.js';

import { getCommitHistory } from '../services/commitHistory.service.js';

export const fetchCommitHistory = asyncHandler(
  async (req, res, next) => {
    const { repoName } = req.params;

    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;

    const repository = await Repository.findOne({
      owner: req.user.id,
      name: repoName,
    });

    if (!repository) {
      return next(new AppError('Repository not found', 404));
    }

    const history = await getCommitHistory(
      req.user.id,
      repository.name,
      page,
      limit
    );

    sendSuccess(
      res,
      200,
      history,
      'Commit history fetched successfully!!!'
    );
  }
);

export const compareBranches = asyncHandler(async (req, res, next) => {
  const { repoName } = req.params;
  const { targetBranch, sourceBranch } = req.query;

  if (!targetBranch || !sourceBranch) {
    return next(new AppError('targetBranch and sourceBranch query params are required', 400));
  }

  const repository = await Repository.findOne({
    owner: req.user.id,
    name: repoName,
  });

  if (!repository) {
    return next(new AppError('Repository not found', 404));
  }

  const repoPath = path.resolve(
    process.cwd(),
    'repositories',
    req.user.id.toString(),
    repository.name
  );

  const git = simpleGit(repoPath);

  try {
    const diffSummary = await git.diff(['--name-status', `${targetBranch}..${sourceBranch}`]);
    const lines = diffSummary.trim().split('\n').filter(Boolean);

    const changedFiles = [];

    for (const line of lines) {
      const parts = line.split('\t');
      if (parts.length < 2) continue;
      const status = parts[0];
      const filePath = parts[1];

      let originalContent = '';
      let modifiedContent = '';

      if (status !== 'A') {
        try {
          originalContent = await git.show([`${targetBranch}:${filePath}`]);
        } catch (err) {
          originalContent = '';
        }
      }

      if (status !== 'D') {
        try {
          modifiedContent = await git.show([`${sourceBranch}:${filePath}`]);
        } catch (err) {
          modifiedContent = '';
        }
      }

      changedFiles.push({
        filePath,
        fileName: path.basename(filePath),
        status,
        originalContent,
        modifiedContent,
      });
    }

    sendSuccess(res, 200, { files: changedFiles }, 'Compare fetched successfully');
  } catch (error) {
    return next(new AppError(`Git comparison failed: ${error.message}`, 500));
  }
});
