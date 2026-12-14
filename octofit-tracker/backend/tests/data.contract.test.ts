import { describe, expect, it } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { seed } from '../src/scripts/seed.js';
import { Activity, Team, User, Workout } from '../src/models/index.js';

describe('OctoFit data contract', () => {
  it('requires meaningful user identity and goals', async () => {
    const user = new User({});
    const error = user.validateSync();
    expect(error?.errors.name).toBeDefined();
    expect(error?.errors.email).toBeDefined();
    expect(error?.errors.fitnessGoal).toBeDefined();
  });

it('trims user name and email', () => {
  const user = new User({
    name: '  Mona  ',
    email: '  MONA@EXAMPLE.COM  ',
    fitnessGoal: 'endurance',
  });

  expect(user.name).toBe('Mona');
  expect(user.email).toBe('mona@example.com');
});

it('converts email to lowercase', () => {
  const user = new User({
    name: 'Mona',
    email: 'MONA@EXAMPLE.COM',
    fitnessGoal: 'endurance',
  });

  expect(user.email).toBe('mona@example.com');
});

it('rejects invalid email format', () => {
  const user = new User({
    name: 'Mona',
    email: 'mona.example.com',
    fitnessGoal: 'endurance',
  });

  const error = user.validateSync();

  expect(error?.errors.email).toBeDefined();
});

it('allows optional team reference', () => {
  const user = new User({
    name: 'Mona',
    email: 'mona@example.com',
    fitnessGoal: 'endurance',
  });

  expect(user.validateSync()).toBeUndefined();
  expect(user.team).toBeUndefined();
});

  it('requires teams to have a name, mascot, and members array', () => {
  const team = new Team({
    name: 'Octocats',
    mascot: 'Mona',
    members: [],
  });

    expect(team.validateSync()).toBeUndefined();
    // Members defaults to an empty array
  const defaulted = new Team({
    name: 'Robocats',
    mascot: 'Hubot',
  });

    expect(Array.isArray(defaulted.members)).toBe(true);
    expect(defaulted.members).toHaveLength(0);
  // Members accepts User ObjectIds
  const memberId = new mongoose.Types.ObjectId();
  const withMember = new Team({
    name: 'Codecats',
    mascot: 'Copilot',
    members: [memberId.toString()],
  });

    expect(withMember.members.map((member) => member.toString())).toEqual([memberId.toString()]);
  // Name and mascot are trimmed
  const trimmed = new Team({
    name: '  Test Team  ',
    mascot: '  Test Mascot  ',
  });

  expect(trimmed.name).toBe('Test Team');
  expect(trimmed.mascot).toBe('Test Mascot');

  // Name and mascot are required
  const missing = new Team({}).validateSync();

    expect(missing?.errors.name).toBeDefined();
    expect(missing?.errors.mascot).toBeDefined();
  });

  it('requires activities to connect users, teams, types, minutes, points, and dates', () => {
    const activity = new Activity({});
    const error = activity.validateSync();

    expect(error?.errors.type).toBeDefined();
    expect(error?.errors.user).toBeDefined();
    expect(error?.errors.team).toBeDefined();
    expect(error?.errors.minutes).toBeDefined();
    expect(error?.errors.points).toBeDefined();

    expect(activity.occurredAt).toBeInstanceOf(Date);
    expect(error?.errors.occurredAt).toBeUndefined();
  });

  it('trims and converts activity type to lowercase', () => {
  const activity = new Activity({
    type: '  RUN  ',
  });

  expect(activity.type).toBe('run');
});

it('rejects invalid activity minutes and points', () => {
  const activity = new Activity({
    user: new mongoose.Types.ObjectId(),
    team: new mongoose.Types.ObjectId(),
    type: 'run',
    minutes: 0,
    points: -5,
    occurredAt: new Date(),
  });

  const error = activity.validateSync();

  expect(error?.errors.minutes).toBeDefined();
  expect(error?.errors.points).toBeDefined();
});

it('accepts a custom activity date', () => {
  const customDate = new Date('2026-01-15T10:00:00.000Z');

  const activity = new Activity({
    user: new mongoose.Types.ObjectId(),
    team: new mongoose.Types.ObjectId(),
    type: 'run',
    minutes: 30,
    points: 50,
    occurredAt: customDate,
  });

  expect(activity.validateSync()).toBeUndefined();
  expect(activity.occurredAt.getTime()).toBe(customDate.getTime());
});

it('requires whole numbers for minutes and points', () => {
  const activity = new Activity({
    user: new mongoose.Types.ObjectId(),
    team: new mongoose.Types.ObjectId(),
    type: 'run',
    minutes: 10.5,
    points: 20.5,
    occurredAt: new Date(),
  });

  const error = activity.validateSync();

  expect(error?.errors.minutes).toBeDefined();
  expect(error?.errors.points).toBeDefined();
});

  it('defines workout suggestions with focus, duration, and difficulty', () => {
    const workout = new Workout({ title: 'Intervals' });
    const error = workout.validateSync();
    expect(error?.errors.title).toBeUndefined();
    expect(error?.errors.focus).toBeDefined();
    expect(error?.errors.minutes).toBeDefined();
    expect(error?.errors.difficulty).toBeDefined();
  });

  it('trims workout title and focus and converts focus to lowercase', () => {
  const workout = new Workout({
    title: '  Interval Training  ',
    focus: '  ENDURANCE  ',
    minutes: 30,
    difficulty: 'easy',
  });

  expect(workout.title).toBe('Interval Training');
  expect(workout.focus).toBe('endurance');
});

it('converts difficulty to lowercase', () => {
  const workout = new Workout({
    title: 'Intervals',
    focus: 'endurance',
    minutes: 30,
    difficulty: 'HARD',
  });

  expect(workout.difficulty).toBe('hard');
});

it('accepts only valid difficulty levels', () => {
  const workout = new Workout({
    title: 'Intervals',
    focus: 'endurance',
    minutes: 30,
    difficulty: 'extreme',
  });

  const error = workout.validateSync();

  expect(error?.errors.difficulty).toBeDefined();
});

it('rejects invalid workout duration', () => {
  const workout = new Workout({
    title: 'Intervals',
    focus: 'endurance',
    minutes: 0,
    difficulty: 'easy',
  });

  const error = workout.validateSync();

  expect(error?.errors.minutes).toBeDefined();
});

it('rejects fractional workout duration', () => {
  const workout = new Workout({
    title: 'Intervals',
    focus: 'endurance',
    minutes: 15.5,
    difficulty: 'easy',
  });

  const error = workout.validateSync();

  expect(error?.errors.minutes).toBeDefined();
});

it('accepts a valid workout suggestion', () => {
  const workout = new Workout({
    title: 'Morning Run',
    focus: 'endurance',
    minutes: 30,
    difficulty: 'moderate',
  });

  expect(workout.validateSync()).toBeUndefined();
});

  it('seeds representative data for all four capabilities idempotently', async () => {
    const mongo = await MongoMemoryServer.create();
    const mongoUri = mongo.getUri();
    const previousUri = process.env.MONGODB_URI;
    process.env.MONGODB_URI = mongoUri;
    try {
      await mongoose.connect(mongoUri);
      const sentinelTeam = await Team.create({ name: 'Unrelated team', mascot: 'Keep', members: [] });
      const sentinelUser = await User.create({
        name: 'Unrelated user',
        email: 'unrelated@example.com',
        team: sentinelTeam._id,
        fitnessGoal: 'mobility',
      });
      await Team.updateOne({ _id: sentinelTeam._id }, { $addToSet: { members: sentinelUser._id } });
      const previousTeam = await Team.create({ name: 'Previous team', mascot: 'Mona', members: [] });
      const existingMona = await User.create({
        name: 'Mona',
        email: 'mona@example.com',
        team: previousTeam._id,
        fitnessGoal: 'endurance',
      });
      await Team.updateOne({ _id: previousTeam._id }, { $addToSet: { members: existingMona._id } });
      const sentinelActivity = await Activity.create({
        user: sentinelUser._id,
        team: sentinelTeam._id,
        type: 'walk',
        minutes: 10,
        points: 10,
        occurredAt: new Date('2026-01-01T12:00:00.000Z'),
      });
      const sentinelWorkout = await Workout.create({
        title: 'Unrelated workout',
        focus: 'mobility',
        minutes: 15,
        difficulty: 'easy',
      });
      await mongoose.disconnect();

      const counts = async () => {
        await mongoose.connect(mongoUri);
        const result = {
          users: await User.countDocuments(),
          teams: await Team.countDocuments(),
          activities: await Activity.countDocuments(),
          workouts: await Workout.countDocuments(),
        };
        await mongoose.disconnect();
        return result;
      };
      await seed();
      const first = await counts();
      expect(first.users).toBeGreaterThanOrEqual(3);
      expect(first.teams).toBeGreaterThanOrEqual(4);
      expect(first.activities).toBeGreaterThanOrEqual(3);
      expect(first.workouts).toBeGreaterThanOrEqual(3);
      await mongoose.connect(mongoUri);
      const seededMona = await User.findOne({ email: 'mona@example.com' });
      const seededTeam = await Team.findOne({ name: 'Octocats' });
      const retainedPreviousTeam = await Team.findById(previousTeam._id);
      expect(seededMona).toBeTruthy();
      expect(seededTeam).toBeTruthy();
      expect(retainedPreviousTeam).toBeTruthy();
      if (!seededMona || !seededTeam || !seededMona.team || !retainedPreviousTeam) throw new Error('Seed did not create linked Octocats fixtures');
      expect(seededMona.team.toString()).toBe(seededTeam._id.toString());
      expect(seededTeam.members.map((member) => member.toString())).toContain(seededMona._id.toString());
      expect(retainedPreviousTeam.members.map((member) => member.toString())).not.toContain(seededMona._id.toString());
      expect(await Activity.exists({ user: seededMona._id, team: seededTeam._id, type: 'run' })).toBeTruthy();
      expect(await User.exists({ _id: sentinelUser._id })).toBeTruthy();
      expect(await Team.exists({ _id: sentinelTeam._id })).toBeTruthy();
      expect(await Activity.exists({ _id: sentinelActivity._id })).toBeTruthy();
      expect(await Workout.exists({ _id: sentinelWorkout._id })).toBeTruthy();
      expect(await Workout.exists({ title: 'Intervals', focus: 'endurance', minutes: 30, difficulty: 'moderate',}),).toBeTruthy();
      await mongoose.disconnect();
      await seed();
      expect(await counts()).toEqual(first);
    } finally {
      if (previousUri === undefined) delete process.env.MONGODB_URI;
      else process.env.MONGODB_URI = previousUri;
      await mongoose.disconnect();
      await mongo.stop();
    }
  }, 60_000);
});
