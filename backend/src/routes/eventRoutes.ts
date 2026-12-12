import { NextFunction, Response, Router } from 'express';
import { UnauthorizedError, ValidationError } from '../domain/errors.js';
import { EventSearchFilters } from '../domain/types.js';
import { AuthenticatedRequest, requireAdmin } from '../middleware/authMiddleware.js';
import { BookingService } from '../services/bookingService.js';
import { EventService } from '../services/eventService.js';

function parseOptionalNumber(raw: unknown, fieldName: string): number | undefined {
  if (raw === undefined || raw === '') {
    return undefined;
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) {
    throw new ValidationError(`${fieldName} must be a valid number`);
  }
  return num;
}

export function createEventRoutes(
  eventService: EventService,
  bookingService: BookingService,
  authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void,
  idempotency: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void
): Router {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
      const events = await eventService.listUpcomingEvents(includePast);
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  });

  // Search must be registered before parameterized :id routes
  router.get('/search', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const filters: EventSearchFilters = {
        q: typeof req.query.q === 'string' ? req.query.q : undefined,
        name: typeof req.query.name === 'string' ? req.query.name : undefined,
        venue: typeof req.query.venue === 'string' ? req.query.venue : undefined,
        category: typeof req.query.category === 'string' ? req.query.category : undefined,
        startDate: typeof req.query.startDate === 'string' ? req.query.startDate : undefined,
        endDate: typeof req.query.endDate === 'string' ? req.query.endDate : undefined,
        minPrice: parseOptionalNumber(req.query.minPrice, 'minPrice'),
        maxPrice: parseOptionalNumber(req.query.maxPrice, 'maxPrice')
      };
      const events = await eventService.searchEvents(filters);
      res.status(200).json(events);
    } catch (error) {
      next(error);
    }
  });

  router.post('/', requireAdmin, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const created = await eventService.createEvent(req.body ?? {});
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  });

  router.put('/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const updated = await eventService.updateEvent(String(req.params.id), req.body ?? {});
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      await eventService.deleteEvent(String(req.params.id));
      res.status(200).json({ message: 'Event deleted successfully' });
    } catch (error) {
      next(error);
    }
  });

  router.post(
    '/:id/book',
    idempotency,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new UnauthorizedError();
      }
      const booking = await bookingService.bookTickets(
        req.user.sub,
        String(req.params.id),
        req.body?.tickets
      );
      res.status(201).json(booking);
    } catch (error) {
      next(error);
    }
  });

  router.post(
    '/:id/add-seats',
    requireAdmin,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
      try {
        const updated = await bookingService.addSeats(String(req.params.id), req.body?.seats);
        res.status(200).json(updated);
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
