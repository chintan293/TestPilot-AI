import mongoose from "mongoose";
import TestRun from "../models/TestRun.js";
import { validateWebsiteUrl } from "../services/urlValidation.service.js";

//create a new test request
export const createTest = async (req, res, next) => {
    try {
        const { websiteUrl } = req.body;

        if(!websiteUrl) {
            return res.status(400).json({
                success: false,
                message: "websiteUrl is required."
            });
        }

        const normalizedUrl = await validateWebsiteUrl(websiteUrl);

        const testRun = await TestRun.create({
            targetUrl: websiteUrl.trim(),
            normalizedUrl
        });

        return res.status(201).json({
            success: true,
            message: "Website test request created successfully.",
            data: testRun
        });

    } catch (error) {
        next(error);
    }
};

// Get all test requests
export const getAllTests = async (req, res, next) => {
  try {
    const tests = await TestRun.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.status(200).json({
      success: true,
      count: tests.length,
      data: tests
    });
  } catch (error) {
    next(error);
  }
};

// Get one test request by ID
export const getTestById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid test ID."
      });
    }

    const test = await TestRun.findById(id);

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test request not found."
      });
    }

    res.status(200).json({
      success: true,
      data: test
    });
  } catch (error) {
    next(error);
  }
};