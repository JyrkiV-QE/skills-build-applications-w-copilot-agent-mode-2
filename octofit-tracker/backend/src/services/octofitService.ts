import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (
    typeof userId !== 'string'
    || typeof teamId !== 'string'
    || typeof type !== 'string'
    || typeof minutes !== 'number'
  ) {
    throw Object.assign(new Error('Invalid activity input'), { status: 400 });
  }

  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw Object.assign(new Error('Invalid activity reference'), { status: 400 });
  }

  const [user, team] = await Promise.all([
    User.findById(userId).lean(),
    Team.findById(teamId).lean(),
  ]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity references a missing user or team'), { status: 404 });
  }

  const activity = new Activity({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
  try {
    await activity.validate();
  } catch (error) {
    throw Object.assign(error as Error, { status: 400 });
  }
  return activity.save();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  const { name, mascot, members = [] } = input as Record<string, unknown>;
  if (
    typeof name !== 'string'
    || typeof mascot !== 'string'
    || !Array.isArray(members)
  ) {
    throw Object.assign(new Error('Invalid team input'), { status: 400 });
  }

  if (members.some((memberId) => typeof memberId !== 'string' || !mongoose.isValidObjectId(memberId))) {
    throw Object.assign(new Error('Invalid team member reference'), { status: 400 });
  }

  const memberIds = [...new Set(members as string[])];
  if (memberIds.length > 0) {
    const memberCount = await User.countDocuments({ _id: { $in: memberIds } });
    if (memberCount !== memberIds.length) {
      throw Object.assign(new Error('Team references a missing user'), { status: 404 });
    }
  }

  const team = new Team({ name, mascot, members: memberIds });
  try {
    await team.validate();
  } catch (error) {
    throw Object.assign(error as Error, { status: 400 });
  }

  await team.save();
  if (memberIds.length > 0) {
    await User.updateMany(
      { _id: { $in: memberIds } },
      { $set: { team: team._id } },
    );
  }
  return team;
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ _id: mongoose.Types.ObjectId; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
  ]);
  const teams = await Team.find({
    _id: { $in: totals.map(({ _id }) => _id) },
  }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return totals
    .map((entry) => ({
      teamName: teamNames.get(entry._id.toString()) ?? '',
      totalPoints: entry.totalPoints,
    }))
    .filter(({ teamName }) => teamName !== '')
    .sort((left, right) => right.totalPoints - left.totalPoints)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(10)
    .lean();

  const activityFocuses = recentActivities.map(({ type }) => {
    const normalizedType = type.toLowerCase();
    if (normalizedType === 'run' || normalizedType === 'cycle') return 'endurance';
    if (normalizedType === 'strength') return 'strength';
    return normalizedType;
  });

  const fitnessGoal = typeof user.fitnessGoal === 'string'
    ? user.fitnessGoal.toLowerCase()
    : '';
  const focusOrder = [...new Set([fitnessGoal, ...activityFocuses].filter(Boolean))];
  const workouts = await Workout.find({
    focus: { $in: focusOrder },
  }).lean();

  const workout = focusOrder
    .map((focus) => ({
      focus,
      workout: workouts.find((candidate) => candidate.focus.toLowerCase() === focus),
    }))
    .find(({ workout: candidate }) => candidate)?.workout;

  if (!workout) {
    return [];
  }

  const matchesGoal = workout.focus.toLowerCase() === fitnessGoal;
  const reason = matchesGoal
    ? `Matches your ${fitnessGoal} fitness goal`
    : `Matches your recent ${recentActivities[0]?.type ?? workout.focus} activity`;

  return [{ ...workout, reason }];
}

export { User };
