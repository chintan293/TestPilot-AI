import mongoose from "mongoose";

const testRunSchema = new mongoose.Schema(
  {
    targetUrl: {
      type: String,
      required: true,
      trim: true
    },

    normalizedUrl: {
      type: String,
      required: true,
      trim: true
    },

    status: {
      type: String,
      enum: ["queued", "running", "completed", "failed"],
      default: "queued"
    },

    results: {
      pagesVisited: { type: Number, default: 0 },
      linksChecked: { type: Number, default: 0 },
      buttonsChecked: { type: Number, default: 0 },
      formsChecked: { type: Number, default: 0 },
      errorsFound: { type: Number, default: 0 }
    },

    issues: [
      {
        type: String,
        message: String,
        pageUrl: String
      }
    ],

    screenshots: [
      {
        pageUrl: String,
        filePath: String,
        createdAt: {
          type: Date,
          default: Date.now
        }
      }
    ],

    errorMessage: {
      type: String,
      default: null
    },

    startedAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

const TestRun = mongoose.model("TestRun", testRunSchema);

export default TestRun;