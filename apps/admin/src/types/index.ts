export type {
  IBlog,
  ICategory,
  IVoteResult,
  TVoteType,
  IFollowResult,
  ILoggedInUser,
  ILoggedInUser as TLoggedInUser,
  IReaderInterests,
  IUser,
  TFeedReason,
  TSocialLink,
  TSocialPlatform,
  TUserGender,
  TUserRole,
  TUserStatus,
} from "@techtipshub/shared";

export * from "./admin.type";

export interface IFollower {
  _id: string;
  fullName: string;
  username: string;
  email: string;
  designation: string;
  profilePicture: string;
  totalFollowers: number;
  totalFollowing: number;
}
