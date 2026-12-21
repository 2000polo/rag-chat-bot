
import mongoose, { Schema, model, models } from "mongoose";

const DocumentSchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    status: {
      type: String,
      enum: ["uploaded", "processing", "ready", "failed"],
      default: "uploaded",
    },
    chunkCount: { type: Number, default: 0 },
    extractedText: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const Document =
  models.Document || model("Document", DocumentSchema);

export default Document;
