import { NextFunction, Response, Router } from 'express';
import { UnauthorizedError } from '../domain/errors.js';
import { AuthenticatedRequest } from '../middleware/authMiddleware.js';
import { BookingService } from '../services/bookingService.js';

export function createBookingRoutes(
  bookingService: BookingService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void,
  idempotency: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/me', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const bookings = await bookingService.getUserBookings(req.user.sub);
      res.status(200).json(bookings);
    } catch (error) {
      next(error);
    }
  });

  router.post(
    '/:id/cancel',
    idempotency,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const cancelled = await bookingService.cancelBooking(req.user.sub, String(req.params.id));
      res.status(200).json(cancelled);
    } catch (error) {
      next(error);
    }
  });

  return router;
}
