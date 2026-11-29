import mongoose from "mongoose";
import config from "../config";
import Follower from "../modules/follower/follower.model";
import User from "../modules/user/user.model";

/**
 * Rewrite every member's `totalFollowers` and `totalFollowing` from the follow
 * rows. Trashing or erasing a member used to delete their follow rows without
 * touching the counters of the people on the other side, so those counters
 * still count follows that no longer exist. The service recounts on those
 * paths now; this repairs the counts written before it did.
 *
 * Reads `User.collection` directly so trashed accounts are corrected too.
 *
 *   pnpm --filter @techtipshub/api migrate:recount-follows -- --dry
 *   pnpm --filter @techtipshub/api migrate:recount-follows -- --user <handle>
 *   pnpm --filter @techtipshub/api migrate:recount-follows
 */

const args = process.argv.slice(2);
const dryRun = args.includes("--dry");
const userFlag = args.indexOf("--user");
const onlyUser = userFlag >= 0 ? args[userFlag + 1] : undefined;

const countBy = async (field: "follower" | "following") => {
  const rows = await Follower.aggregate<{
    _id: mongoose.Types.ObjectId;
    n: number;
  }>([{ $group: { _id: `$${field}`, n: { $sum: 1 } } }]);
  return new Map(rows.map((row) => [String(row._id), row.n]));
};

const run = async () => {
  await mongoose.connect(config.DATABASE_URL);

  const [followersOf, followingOf] = await Promise.all([
    countBy("following"),
    countBy("follower"),
  ]);

  const users = await User.collection
    .find(onlyUser ? { username: onlyUser } : {})
    .project<{
      _id: mongoose.Types.ObjectId;
      username: string;
      totalFollowers?: number;
      totalFollowing?: number;
    }>({ username: 1, totalFollowers: 1, totalFollowing: 1 })
    .toArray();

  if (onlyUser && users.length === 0) {
    process.stdout.write(`No member with the handle ${onlyUser}.\n`);
    await mongoose.disconnect();
    return;
  }

  const drifted = users
    .map((user) => ({
      user,
      followers: followersOf.get(String(user._id)) ?? 0,
      following: followingOf.get(String(user._id)) ?? 0,
    }))
    .filter(
      ({ user, followers, following }) =>
        (user.totalFollowers ?? 0) !== followers ||
        (user.totalFollowing ?? 0) !== following,
    );

  for (const { user, followers, following } of drifted) {
    process.stdout.write(
      `@${user.username}: followers ${user.totalFollowers ?? 0} -> ${followers}, following ${user.totalFollowing ?? 0} -> ${following}\n`,
    );
  }

  if (dryRun) {
    process.stdout.write(
      `${drifted.length} of ${users.length} member(s) have counts that disagree with their follow rows. Nothing has changed.\n`,
    );
    await mongoose.disconnect();
    return;
  }

  if (drifted.length > 0) {
    await User.collection.bulkWrite(
      drifted.map(({ user, followers, following }) => ({
        updateOne: {
          filter: { _id: user._id },
          update: {
            $set: { totalFollowers: followers, totalFollowing: following },
          },
        },
      })),
    );
  }

  process.stdout.write(`${drifted.length}: member count(s) rewritten\n`);
  await mongoose.disconnect();
};

run().catch(async (error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
