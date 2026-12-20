import dotenv from "dotenv";
import mongoose from "mongoose";

import TestRun from "./models/TestRun.js";
import { runWebsiteTest } from "./engine/testEngine.js";

dotenv.config();

const POLL_INTERVAL = Number(
  process.env.WORKER_POLL_INTERVAL || 3000
);

let shuttingDown = false;

async function processTest(testRun) {
  console.log("--------------------------------");
  console.log(`Starting test: ${testRun._id}`);
  console.log(`Website: ${testRun.normalizedUrl}`);

  try {
    const testResults = await runWebsiteTest(testRun);

    await TestRun.findByIdAndUpdate(testRun._id, {
      $set: {
        status: "completed",
        results: testResults.results,
        issues: testResults.issues,
        screenshots: testResults.screenshots,
        errorMessage: null,
        completedAt: new Date()
      }
    });

    console.log(`Test completed: ${testRun._id}`);
    console.log("Results:", testResults.results);

  } catch (error) {
    console.error("Test execution failed:", error.message);

    await TestRun.findByIdAndUpdate(testRun._id, {
      $set: {
        status: "failed",
        errorMessage: error.message,
        completedAt: new Date()
      }
    });
  }
}

async function findNextTest() {
  return TestRun.findOneAndUpdate(
    {
      status: "queued"
    },
    {
      $set: {
        status: "running",
        startedAt: new Date(),
        errorMessage: null
      }
    },
    {
      sort: {
        createdAt: 1
      },
      new: true
    }
  );
}

async function startWorker() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from worker/.env");
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("Worker connected to MongoDB.");
    console.log("Waiting for queued website tests...");

    while (!shuttingDown) {
      try {
        const testRun = await findNextTest();

        if (testRun) {
          await processTest(testRun);
        } else {
          await new Promise((resolve) =>
            setTimeout(resolve, POLL_INTERVAL)
          );
        }

      } catch (error) {
        console.error("Worker polling error:", error.message);

        await new Promise((resolve) =>
          setTimeout(resolve, POLL_INTERVAL)
        );
      }
    }

  } catch (error) {
    console.error("Worker startup failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
}

process.on("SIGINT", () => {
  console.log("Worker shutdown requested...");
  shuttingDown = true;
});

process.on("SIGTERM", () => {
  shuttingDown = true;
});

startWorker();