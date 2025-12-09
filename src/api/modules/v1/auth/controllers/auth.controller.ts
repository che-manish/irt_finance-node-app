import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service';
import { ResponseHandler } from '../../../../../shared/utils/response';
import { AuthenticatedRequest } from '../../../../../shared/types/api.types';

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { email, password } = req.body;
      const ipAddress = req.ip || req.socket.remoteAddress || undefined;
      const userAgent = req.get('user-agent') || undefined;

      const result = await authService.login(email, password, ipAddress, userAgent);

      return ResponseHandler.success(
        res,
        result,
        'Login successful',
        200
      );
    } catch (error) {
      next(error);
    }
  }

  async register(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const result = await authService.register(req.body);

      return ResponseHandler.created(
        res,
        result,
        'User registered successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  async getCurrentUser(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> {
    try {
      if (!req.user) {
        return ResponseHandler.error(res, 'User not authenticated', 401);
      }

      const user = await authService.getCurrentUser(req.user.id);

      return ResponseHandler.success(
        res,
        user,
        'User retrieved successfully'
      );
    } catch (error) {
      next(error);
    }
  }

  async verifyToken(req: Request, res: Response, next: NextFunction): Promise<Response | void> {
    try {
      const { token } = req.body;
      const payload = await authService.verifyToken(token);

      return ResponseHandler.success(
        res,
        { valid: true, payload },
        'Token is valid'
      );
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();

