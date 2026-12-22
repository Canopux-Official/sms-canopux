import { Response } from "express";
import { AuthRequest } from "../middlewares/verifyAuth";
import TargetExam from "../models/TargetExam";
import { FAIR_USE, fairUseBlock } from '../utils/fairUse';

export const getAllExams = async (req: AuthRequest, res: Response) => {
    try {
        const exams = await TargetExam.find({ organizationId: req.user?.organizationId }).sort({ name: 1 });
        return res.status(200).json(exams);
    } catch (error) {
        return res.status(500).json({ message: "Error fetching exams", error });
    }
};

export const addExam = async (req: AuthRequest, res: Response) => {
    try {
        const { name, isActive } = req.body;
        if (!name) return res.status(400).json({ message: "Name is required" });

        const examLimit = await fairUseBlock(TargetExam, req.user?.organizationId, FAIR_USE.targetExams, 'target exams');
        if (examLimit) return res.status(403).json({ message: examLimit });

        const newExam = await TargetExam.create({ name, isActive, organizationId: req.user?.organizationId });
        return res.status(201).json(newExam);
    } catch (error: any) {
        if (error?.code === 11000) return res.status(409).json({ message: "This name already exists" });
        return res.status(500).json({ message: "Error adding exam", error });
    }
};

export const updateExam = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const updates: { name?: string; isActive?: boolean } = {};
        if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
        if (req.body.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);
        const updatedExam = await TargetExam.findOneAndUpdate(
            { _id: id, organizationId: req.user?.organizationId },
            { $set: updates },
            { returnDocument: 'after', runValidators: true }
        );
        if (!updatedExam) return res.status(404).json({ message: "Exam not found" });
        return res.status(200).json(updatedExam);
    } catch (error: any) {
        if (error?.code === 11000) return res.status(409).json({ message: "This name already exists" });
        return res.status(500).json({ message: "Error updating exam", error });
    }
};

export const deleteExam = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const deleted = await TargetExam.findOneAndDelete({ _id: id, organizationId: req.user?.organizationId });
        if (!deleted) return res.status(404).json({ message: "Exam not found" });
        return res.status(200).json({ message: "Exam deleted successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Error deleting exam", error });
    }
};
export const getAllActiveExams = async (req: AuthRequest, res: Response) => {
    try {
        const exams = await TargetExam.find({ isActive: true, organizationId: req.user?.organizationId }).sort({ name: 1 });
        return res.status(200).json(exams);
    } catch (error) {
        return res.status(500).json({ message: "Error fetching exams", error });
    }
};
export const getTargetExamCount = async (organizationId: string) => {
    try {
        const count = await TargetExam.countDocuments({ organizationId });
        return count;
    } catch (error) {
        return {
            message: "Error fetching target exam count",
            error
        };
    }
};
export const getActiveTargetExamCount = async (organizationId: string) => {
    try {
        const count = await TargetExam.countDocuments({ isActive: true, organizationId });
        return count
    } catch (error) {
        return {
            message: "Error fetching active target exam count",
            error
        };
    }
};
