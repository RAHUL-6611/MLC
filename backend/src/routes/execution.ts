import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { executeCode } from '../services/executor';
import { optionalAuth, AuthRequest } from '../middleware/auth';
import { pool } from '../db/connection';
import crypto from 'crypto';

export const executionRouter = Router();

const executeSchema = z.object({
  language: z.enum(['python', 'javascript', 'java', 'cpp', 'c']),
  code: z.string().min(1).max(100000), // 100KB max
  input: z.string().optional(),
});

executionRouter.post(
  '/',
  optionalAuth,
  async (req: AuthRequest, res: Response) => {
    try {
      const { language, code, input } = executeSchema.parse(req.body);

      // Validate code for security
      if (!validateCode(code, language)) {
        return res.status(400).json({
          error: 'Code contains prohibited operations',
        });
      }

      const startTime = Date.now();
      let executionResult;

      try {
        executionResult = await executeCode(language, code, input || '');
      } catch (error: any) {
        executionResult = {
          output: '',
          error: error.message || 'Execution failed',
          exitCode: 1,
        };
      }

      const executionTime = Date.now() - startTime;

      // Log execution (async, don't wait)
      if (req.userId) {
        const codeHash = crypto
          .createHash('sha256')
          .update(code)
          .digest('hex');
        pool.query(
          'INSERT INTO execution_logs (user_id, language, code_hash, execution_time_ms, status, error_message) VALUES ($1, $2, $3, $4, $5, $6)',
          [
            req.userId,
            language,
            codeHash,
            executionTime,
            executionResult.exitCode === 0 ? 'success' : 'error',
            executionResult.error || null,
          ]
        ).catch(console.error);
      }

      res.json({
        ...executionResult,
        executionTime,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      console.error('Execution error:', error);
      res.status(500).json({ error: 'Execution failed' });
    }
  }
);

function validateCode(code: string, language: string): boolean {
  const prohibitedPatterns = [
    /import\s+os\s*\./,
    /import\s+subprocess/,
    /import\s+sys\s*\./,
    /eval\s*\(/,
    /exec\s*\(/,
    /__import__/,
    /open\s*\(/,
    /file\s*\(/,
    /require\s*\(\s*['"]child_process['"]/,
    /require\s*\(\s*['"]fs['"]/,
    /System\.(exit|gc)/,
    /Runtime\.getRuntime/,
    /ProcessBuilder/,
    /system\s*\(/,
    /popen/,
    /fork/,
    /execve/,
  ];

  // Language-specific validations
  if (language === 'python') {
    prohibitedPatterns.push(/import\s+ctypes/);
    prohibitedPatterns.push(/import\s+multiprocessing/);
  }

  const lowerCode = code.toLowerCase();
  return !prohibitedPatterns.some((pattern) => pattern.test(lowerCode));
}


