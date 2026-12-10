// Assemblage des services : chacun reçoit les repositories et les autres services dont il a besoin.
// Règle : un service ne connaît ni HTTP (pas de req/res) ni le système de fichiers (il passe par les repositories).

import { AccountService } from './account-service.mjs';
import { AdminService } from './admin-service.mjs';
import { AnalyticsService } from './analytics-service.mjs';
import { AuthService } from './auth-service.mjs';
import { CardService } from './card-service.mjs';
import { EconomyService } from './economy-service.mjs';
import { FriendService } from './friend-service.mjs';
import { GameEventService } from './game-event-service.mjs';
import { createMailer } from './mailer.mjs';
import { Invitations, Presence } from './presence.mjs';
import { ProfileService } from './profile-service.mjs';
import { RankingService } from './ranking-service.mjs';
import { RoomService } from './room-service.mjs';
import { SaveService } from './save-service.mjs';
import { StatsService } from './stats-service.mjs';
import { TextService } from './text-service.mjs';
import { CampaignService } from './campaign-service.mjs';

/** Fréquence du ménage des salons. */
const ROOM_SWEEP_EVERY_MS = 3_600_000;

/**
 * @param {import('../repositories/index.mjs').Repos} repos
 * @param {{ maxSessions: number }} options
 */
export function createServices(repos, { maxSessions }) {
    const mailer = createMailer(repos);
    const presence = new Presence();
    const invitations = new Invitations();

    const auth = new AuthService({ repos, mailer, maxSessions });
    const account = new AccountService({ repos, mailer, auth });
    const saves = new SaveService({ repos, auth });

    const ranking = new RankingService({ repos });
    const stats = new StatsService({ repos });
    const profiles = new ProfileService({ repos, stats, ranking });
    const gameEvents = new GameEventService({ repos });

    const economy = new EconomyService({ repos });
    const rooms = new RoomService({ repos, ranking, economy, invitations });
    keepRoomsTidy(rooms);
    const friends = new FriendService({ repos, presence, invitations, rooms });

    const analytics = new AnalyticsService({ repos });
    const admin = new AdminService({ repos, profiles, stats, saves, analytics });
    const cards = new CardService({ repos });
    const texts = new TextService({ repos });
    const campaigns = new CampaignService({ repos });

    return {
        auth,
        account,
        saves,
        economy,
        ranking,
        stats,
        profiles,
        gameEvents,
        rooms,
        friends,
        admin,
        cards,
        texts,
        campaigns,
    };
}

/** Ménage des salons finis ou abandonnés : au démarrage, puis toutes les heures. */
function keepRoomsTidy(rooms) {
    const sweep = () => rooms.sweepRooms().catch((error) => console.error('ménage des salons :', error));

    sweep();
    setInterval(sweep, ROOM_SWEEP_EVERY_MS).unref();
}

/** @typedef {ReturnType<typeof createServices>} Services */
