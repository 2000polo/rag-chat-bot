
import mongoose, { Schema, Document as MongooseDocument } from "mongoose";

export interface IChat extends MongooseDocument {
  documentId: mongoose.Types.ObjectId;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

const ChatSchema = new Schema<IChat>(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: "New conversation",
    },
  },
  {
    timestamps: true,
  }
);

const Chat =
  mongoose.models.Chat ||
  mongoose.model<IChat>("Chat", ChatSchema);

export default Chat;
