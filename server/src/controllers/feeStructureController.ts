import { Response } from 'express';
import { AuthRequest } from '../middlewares/verifyAuth';
import FeeStructure from '../models/FeeStructure';
import { ownsRefs } from '../utils/ownRefs';
import { FAIR_USE, fairUseBlock } from '../utils/fairUse';

const sumInstallments = (installments: any[]): number =>
  (installments || []).reduce((sum, i) => sum + Number(i.amount || 0), 0);

const hasForeignRefs = async (organizationId: any, stream: any, targetExam: any): Promise<boolean> =>
  !await ownsRefs(organizationId, { streams: stream, targetExams: targetExam });

export const getAllFeeStructures = async (req: AuthRequest, res: Response) => {
  try {
    const structures = await FeeStructure.find({ organizationId: req.user?.organizationId })
      .populate('stream', 'name')
      .populate('targetExam', 'name')
      .sort({ classType: 1, academicSession: -1 });

    return res.status(200).json({ success: true, data: structures });
  } catch (error) {
    console.error('Error fetching fee structures:', error);
    return res.status(500).json({ success: false, message: 'Error fetching fee structures' });
  }
};

export const getActiveFeeStructures = async (req: AuthRequest, res: Response) => {
  try {
    const structures = await FeeStructure.find({ isActive: true, organizationId: req.user?.organizationId })
      .populate('stream', 'name')
      .populate('targetExam', 'name')
      .sort({ classType: 1 });

    return res.status(200).json({ success: true, data: structures });
  } catch (error) {
    console.error('Error fetching active fee structures:', error);
    return res.status(500).json({ success: false, message: 'Error fetching active fee structures' });
  }
};

export const addFeeStructure = async (req: AuthRequest, res: Response) => {
  try {
    const { classType, stream, targetExam, academicSession, installments } = req.body;

    const missing: string[] = [];
    if (!classType) missing.push('classType');
    if (!targetExam) missing.push('targetExam');
    if (!academicSession) missing.push('academicSession');
    if (!Array.isArray(installments) || installments.length === 0) missing.push('installments');

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missing.join(', ')}`
      });
    }

    const resolvedStream = ['9', '10'].includes(classType) ? null : (stream || null);

    const organizationId = req.user?.organizationId;
    if (await hasForeignRefs(organizationId, resolvedStream, targetExam)) {
      return res.status(400).json({ success: false, message: 'Unknown stream or target exam' });
    }

    const existing = await FeeStructure.findOne({
      organizationId,
      classType,
      stream: resolvedStream,
      targetExam,
      academicSession
    });

    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'A fee structure already exists for this class, stream, exam and session.'
      });
    }

    const structureLimit = await fairUseBlock(FeeStructure, organizationId, FAIR_USE.feeStructures, 'fee structures');
    if (structureLimit) return res.status(403).json({ success: false, message: structureLimit });

    const structure = await FeeStructure.create({
      organizationId,
      classType,
      stream: resolvedStream,
      targetExam,
      academicSession,
      installments,
      totalAmount: sumInstallments(installments)
    });

    const populated = await FeeStructure.findById(structure._id)
      .populate('stream', 'name')
      .populate('targetExam', 'name');

    return res.status(201).json({
      success: true,
      message: 'Fee structure created successfully',
      data: populated
    });
  } catch (error: any) {
    console.error('Error creating fee structure:', error);
    return res.status(500).json({
      success: false,
      message: 'Error creating fee structure',
      error: error.message
    });
  }
};

export const updateFeeStructure = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const organizationId = req.user?.organizationId;
    const { classType, stream, targetExam, academicSession, installments, isActive } = req.body;
    const updates: any = Object.fromEntries(
      Object.entries({ classType, stream, targetExam, academicSession, installments, isActive }).filter(([, v]) => v !== undefined)
    );

    if (Array.isArray(updates.installments)) {
      updates.totalAmount = sumInstallments(updates.installments);
    }

    if (updates.classType && ['9', '10'].includes(updates.classType)) {
      updates.stream = null;
    }

    if (await hasForeignRefs(organizationId, updates.stream, updates.targetExam)) {
      return res.status(400).json({ success: false, message: 'Unknown stream or target exam' });
    }

    const updated = await FeeStructure.findOneAndUpdate({ _id: id, organizationId }, { $set: updates }, {
      returnDocument: 'after',
      runValidators: true
    })
      .populate('stream', 'name')
      .populate('targetExam', 'name');

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Fee structure not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Fee structure updated successfully',
      data: updated
    });
  } catch (error: any) {
    console.error('Error updating fee structure:', error);
    return res.status(500).json({
      success: false,
      message: 'Error updating fee structure',
      error: error.message
    });
  }
};

export const deleteFeeStructure = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const deleted = await FeeStructure.findOneAndDelete({ _id: id, organizationId: req.user?.organizationId });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Fee structure not found' });
    }

    return res.status(200).json({ success: true, message: 'Fee structure deleted successfully' });
  } catch (error) {
    console.error('Error deleting fee structure:', error);
    return res.status(500).json({ success: false, message: 'Error deleting fee structure' });
  }
};

export default {
  getAllFeeStructures,
  getActiveFeeStructures,
  addFeeStructure,
  updateFeeStructure,
  deleteFeeStructure
};
