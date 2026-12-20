import mongoose from "mongoose";

const testRunSchema = new mongoose.Schema(
  {
    targetUrl: String,
    normalizedUrl: String,

    status: {
      type: String,
      enum: ["queued", "running", "completed", "failed"]
    },

    results: {
      pagesVisited: Number,
      linksChecked: Number,
      buttonsChecked: Number,
      formsChecked: Number,
      errorsFound: Number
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
        createdAt: Date
      }
    ],

    errorMessage: String,
    startedAt: Date,
    completedAt: Date
  },
  {
    timestamps: true
  }
);

const TestRun = mongoose.model("TestRun", testRunSchema);

export default TestRun;