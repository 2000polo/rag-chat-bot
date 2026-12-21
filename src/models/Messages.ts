
import mongoose, {
  Schema,
  Document as MongooseDocument,
} from "mongoose";

interface IRetrievalMetadata {
  semanticRank: number | null;
  keywordRank: number | null;
  fusedScore: number;
}

interface IMessageSource {
  source: number;
  chunkId: number;
  chunkIndex: number | null;
  startIndex: number | null;
  similarity: number;
  content: string;
  retrieval?: IRetrievalMetadata;
}

export interface IMessage extends MongooseDocument {
  chatId: mongoose.Types.ObjectId;
  role: "user" | "assistant";
  content: string;
  sources: IMessageSource[];
  createdAt: Date;
  updatedAt: Date;
}

const RetrievalSchema = new Schema<IRetrievalMetadata>(
  {
    semanticRank: {
      type: Number,
      default: null,
    },
    keywordRank: {
      type: Number,
      default: null,
    },
    fusedScore: {
      type: Number,
      required: true,
    },
  },
  {
    _id: false,
  }
);

const SourceSchema = new Schema<IMessageSource>(
  {
    source: {
      type: Number,
      required: true,
    },
    chunkId: {
      type: Number,
      required: true,
    },
    chunkIndex: {
      type: Number,
      default: null,
    },
    startIndex: {
      type: Number,
      default: null,
    },
    similarity: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    retrieval: {
      type: RetrievalSchema,
      default: undefined,
    },
  },
  {
    _id: false,
  }
);

const MessageSchema = new Schema<IMessage>(
  {
    chatId: {
      type: Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    sources: {
      type: [SourceSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Efficiently retrieve messages in conversation order.
MessageSchema.index({ chatId: 1, createdAt: 1 });

const Message =
  mongoose.models.Message ||
  mongoose.model<IMessage>("Message", MessageSchema);

export default Message;
