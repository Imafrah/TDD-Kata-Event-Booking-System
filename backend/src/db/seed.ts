import { AppConfig, loadConfig } from '../config/env.js';
import { SqliteEventRepository } from '../repositories/sqliteEventRepository.js';
import { SqliteUserRepository } from '../repositories/sqliteUserRepository.js';
import { AuthService } from '../services/authService.js';
import { EventService } from '../services/eventService.js';
import { AppDatabase } from './database.js';

function futureIso(daysFromNow: number, hourUtc = 18): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromNow);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

export async function seedInitialData(
  database: AppDatabase,
  config: AppConfig
): Promise<void> {
  const userRepo = new SqliteUserRepository(database);
  const eventRepo = new SqliteEventRepository(database);
  const authService = new AuthService(userRepo, config.jwtSecret, config.jwtExpiresIn);
  const eventService = new EventService(eventRepo);

  await authService.ensureUser({
    name: config.seedAdminName,
    email: config.seedAdminEmail,
    password: config.seedAdminPassword,
    role: 'admin'
  });

  await authService.ensureUser({
    name: 'Alex Rivera',
    email: 'alex@ticketpulse.com',
    password: 'User@123',
    role: 'user'
  });

  const existingEvents = await eventRepo.findAll();
  if (existingEvents.length > 0) {
    return;
  }

  const sampleEvents = [
    {
      eventCode: 'CONC-2027-01',
      name: 'Neon Horizons Live Tour',
      venue: 'Madison Square Arena',
      category: 'concert',
      dateTime: futureIso(12, 20),
      ticketPrice: 89.0,
      seatsAvailable: 140
    },
    {
      eventCode: 'CONF-2027-02',
      name: 'Global AI & Cloud Summit',
      venue: 'Moscone West Convention Center',
      category: 'conference',
      dateTime: futureIso(18, 9),
      ticketPrice: 249.0,
      seatsAvailable: 85
    },
    {
      eventCode: 'SPRT-2027-03',
      name: 'Premier Champions Cup Final',
      venue: 'Wembley National Stadium',
      category: 'sports',
      dateTime: futureIso(25, 19),
      ticketPrice: 135.0,
      seatsAvailable: 42
    },
    {
      eventCode: 'THTR-2027-04',
      name: 'The Clockwork Symphony',
      venue: 'Royal Lyric Theatre',
      category: 'theatre',
      dateTime: futureIso(9, 19),
      ticketPrice: 65.0,
      seatsAvailable: 28
    },
    {
      eventCode: 'CONC-2027-05',
      name: 'Acoustic Midnight Sessions',
      venue: 'Blue Note Jazz Lounge',
      category: 'concert',
      dateTime: futureIso(6, 21),
      ticketPrice: 54.5,
      seatsAvailable: 0
    },
    {
      eventCode: 'CONF-2027-06',
      name: 'Modern Software Craftsmanship Day',
      venue: 'TechHub Auditorium',
      category: 'conference',
      dateTime: futureIso(32, 10),
      ticketPrice: 120.0,
      seatsAvailable: 60
    }
  ];

  for (const evt of sampleEvents) {
    await eventService.createEvent(evt);
  }
}

if (typeof require !== 'undefined' && require.main === module) {
  const config = loadConfig();
  const database = new AppDatabase(config.dbPath);
  seedInitialData(database, config)
    .then(() => {
      console.log(`Seeded database at ${config.dbPath}`);
      database.close();
    })
    .catch((err) => {
      console.error('Failed to seed database:', err);
      database.close();
      process.exit(1);
    });
}
