import {
  loadFixtureEvents,
  type EventRecord,
  type UserRecord,
} from '@nx-playground/api-fixtures';

export const usersSeed: { users: UserRecord[] } = {
  users: [
    {
      id: 'user_admin',
      email: 'admin@nx-playground.local',
      name: '管理員',
      role: 'admin',
      status: 'active',
    },
    {
      id: 'user_organizer',
      email: 'organizer@nx-playground.local',
      name: '活動主辦人',
      role: 'organizer',
      status: 'active',
    },
    {
      id: 'user_demo',
      email: 'user@nx-playground.local',
      name: '一般用戶',
      role: 'user',
      status: 'active',
    },
  ],
};

export const eventsSeed: {
  events: Omit<EventRecord, 'createdAt' | 'updatedAt'>[];
} = {
  events: loadFixtureEvents().map(
    ({ createdAt: _createdAt, updatedAt: _updatedAt, ...event }) => event
  ),
};
