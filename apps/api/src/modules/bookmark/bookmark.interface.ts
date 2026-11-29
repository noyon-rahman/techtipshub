import { Document, Types } from "mongoose";

export interface IBookmark extends Document {
  user: Types.ObjectId;
  /** Same naming convention as the vote model: `post` references a blog. */
  post: Types.ObjectId;
}
