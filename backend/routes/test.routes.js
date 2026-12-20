import express from "express";

import {
    createTest,
    getAllTests,
    getTestById
} from "../controllers/test.controller.js";

const router = express.Router();

router.post("/", createTest);
router.get("/", getAllTests);
router.get("/:id", getTestById);

export default router;