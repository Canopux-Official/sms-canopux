import { Response } from "express";
import { AuthRequest } from "../middlewares/verifyAuth";
import Subject from "../models/Subject";
import { escapeRegex } from "../utils/parseInput";
import { FAIR_USE, fairUseBlock } from '../utils/fairUse';

export const getAllSubjects = async (req: AuthRequest, res: Response) => {
    try {
        const subjects = await Subject.find({ organizationId: req.user?.organizationId }).sort({ name: 1 });
        return res.status(200).json({ subjects });
    } catch (error) {
        console.error("Error fetching subjects:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};

export const addSubject = async (req: AuthRequest, res: Response) => {
    try {
        const { name, isActive } = req.body;
        if (typeof name !== 'string' || !name.trim()) return res.status(400).json({ message: "Name is required" });

        const trimmedName = name.trim();

        const existingSubject = await Subject.findOne({
            organizationId: req.user?.organizationId,
            name: { $regex: new RegExp(`^${escapeRegex(trimmedName)}$`, 'i') }
        });

        if (existingSubject) {
            return res.status(409).json({ message: `Subject "${existingSubject.name}" already exists` });
        }

        const subjectLimit = await fairUseBlock(Subject, req.user?.organizationId, FAIR_USE.subjects, 'subjects');
        if (subjectLimit) return res.status(403).json({ message: subjectLimit });

        const newSubject = await Subject.create({ name: trimmedName, isActive, organizationId: req.user?.organizationId });
        return res.status(201).json(newSubject);
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Subject with this name already exists" });
        }
        return res.status(500).json({ message: "Error adding subject", error });
    }
};

export const updateSubject = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const updateData: { name?: string; isActive?: boolean } = {};
        if (req.body.name !== undefined) updateData.name = String(req.body.name);
        if (req.body.isActive !== undefined) updateData.isActive = Boolean(req.body.isActive);

        if (updateData.name) {
            updateData.name = updateData.name.trim();
            if (!updateData.name) return res.status(400).json({ message: "Name cannot be empty" });

            const existingSubject = await Subject.findOne({
                organizationId: req.user?.organizationId,
                name: { $regex: new RegExp(`^${escapeRegex(updateData.name)}$`, 'i') },
                _id: { $ne: id }
            });

            if (existingSubject) {
                return res.status(409).json({ message: `Subject "${existingSubject.name}" already exists` });
            }
        }

        const updatedSubject = await Subject.findOneAndUpdate(
            { _id: id, organizationId: req.user?.organizationId },
            updateData,
            { returnDocument: 'after' }
        );
        if (!updatedSubject) return res.status(404).json({ message: "Subject not found" });
        return res.status(200).json(updatedSubject);
    } catch (error: any) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "Subject with this name already exists" });
        }
        return res.status(500).json({ message: "Error updating subject", error });
    }
};

export const deleteSubject = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const deleted = await Subject.findOneAndDelete({ _id: id, organizationId: req.user?.organizationId });
        if (!deleted) return res.status(404).json({ message: "Subject not found" });
        return res.status(200).json({ message: "Subject deleted successfully" });
    } catch (error) {
        return res.status(500).json({ message: "Error deleting subject", error });
    }
};
export const getAllActiveSubjects = async (req: AuthRequest, res: Response) => {
    try {
        const subjects = await Subject.find({ isActive: true, organizationId: req.user?.organizationId }).sort({ name: 1 });
        return res.status(200).json({ subjects });
    } catch (error) {
        console.error("Error fetching subjects:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};
export const getSubjectCount = async (organizationId: string) => {
    try {
        const count = await Subject.countDocuments({ organizationId });
        return count;
    } catch (error) {
        return {
            message: "Error fetching subject count",
            error
        };
    }
};
export const getActiveSubjectCount = async (organizationId: string) => {
    try {
        const count = await Subject.countDocuments({ isActive: true, organizationId });
        return count;
    } catch (error) {
        return {
            message: "Error fetching active ssubject count",
            error
        };
    }
};
