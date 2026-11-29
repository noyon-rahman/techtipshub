import { model, Schema } from "mongoose";
import { IBookmark } from "./bookmark.interface";

const bookmarkSchema = new Schema<IBookmark>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User Id is required"],
    },
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: [true, "Blog Id is required"],
    },
  },
  { timestamps: true },
);

bookmarkSchema.index({ user: 1, post: 1 }, { unique: true });

const Bookmark = model<IBookmark>("Bookmark", bookmarkSchema, "bookmarks");
export default Bookmark;
